import { describe, expect, it, beforeAll } from 'vitest';
import {
  AuthError,
  bytesToBase64Url,
  hashSessionToken,
  generateSessionToken,
  parseMaxAge,
  readBearerToken,
  verifyGoogleIdToken,
  type JwksFetcher,
} from '../src/auth';

const CLIENT_ID = 'test-client.apps.googleusercontent.com';
const NOW = Date.UTC(2026, 11, 22, 12, 0, 0);
const KID = 'test-key-1';

let signingKey: CryptoKey;
let otherKey: CryptoKey;
let fetchJwks: JwksFetcher;
let fetchCount = 0;

async function genKeyPair() {
  return crypto.subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['sign', 'verify']
  );
}

function b64urlJson(obj: unknown): string {
  return bytesToBase64Url(new TextEncoder().encode(JSON.stringify(obj)));
}

async function signJwt(
  payload: Record<string, unknown>,
  key: CryptoKey = signingKey,
  header: Record<string, unknown> = { alg: 'RS256', kid: KID, typ: 'JWT' }
): Promise<string> {
  const data = `${b64urlJson(header)}.${b64urlJson(payload)}`;
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(data));
  return `${data}.${bytesToBase64Url(new Uint8Array(sig))}`;
}

function claims(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    iss: 'https://accounts.google.com',
    aud: CLIENT_ID,
    sub: '1234567890',
    email: 'player@example.com',
    email_verified: true,
    given_name: 'Lan',
    name: 'Lan Nguyen',
    iat: Math.floor(NOW / 1000) - 60,
    exp: Math.floor(NOW / 1000) + 3600,
    ...overrides,
  };
}

async function expectInvalid(token: string, message: RegExp) {
  const err = await verifyGoogleIdToken(token, CLIENT_ID, NOW, fetchJwks).catch((e) => e);
  expect(err).toBeInstanceOf(AuthError);
  expect((err as AuthError).code).toBe('invalid_token');
  expect((err as AuthError).message).toMatch(message);
}

beforeAll(async () => {
  const pair = await genKeyPair();
  signingKey = pair.privateKey;
  otherKey = (await genKeyPair()).privateKey;
  const jwk = await crypto.subtle.exportKey('jwk', pair.publicKey);
  fetchJwks = async () => {
    fetchCount++;
    return { keys: [{ ...jwk, kid: KID, alg: 'RS256', use: 'sig' } as JsonWebKey], maxAgeSeconds: 3600 };
  };
});

describe('verifyGoogleIdToken', () => {
  it('accepts a valid token and returns the identity', async () => {
    const token = await signJwt(claims());
    await expect(verifyGoogleIdToken(token, CLIENT_ID, NOW, fetchJwks)).resolves.toEqual({
      sub: '1234567890',
      email: 'player@example.com',
      givenName: 'Lan',
      name: 'Lan Nguyen',
    });
  });

  it('accepts the bare accounts.google.com issuer', async () => {
    const token = await signJwt(claims({ iss: 'accounts.google.com' }));
    await expect(verifyGoogleIdToken(token, CLIENT_ID, NOW, fetchJwks)).resolves.toMatchObject({
      sub: '1234567890',
    });
  });

  it('caches the JWKS between calls', async () => {
    const before = fetchCount;
    const token = await signJwt(claims());
    await verifyGoogleIdToken(token, CLIENT_ID, NOW, fetchJwks);
    await verifyGoogleIdToken(token, CLIENT_ID, NOW + 1000, fetchJwks);
    expect(fetchCount).toBe(before);
  });

  it('rejects the wrong audience', async () => {
    await expectInvalid(await signJwt(claims({ aud: 'someone-else' })), /audience/);
  });

  it('rejects an expired token', async () => {
    await expectInvalid(await signJwt(claims({ exp: Math.floor(NOW / 1000) - 1 })), /expired/);
  });

  it('rejects a bad signature (signed by another key)', async () => {
    await expectInvalid(await signJwt(claims(), otherKey), /signature/);
  });

  it('rejects a tampered payload', async () => {
    const [h, , s] = (await signJwt(claims())).split('.');
    await expectInvalid(`${h}.${b64urlJson(claims({ sub: 'attacker' }))}.${s}`, /signature/);
  });

  it('rejects the wrong issuer', async () => {
    await expectInvalid(await signJwt(claims({ iss: 'https://evil.example.com' })), /issuer/);
  });

  it('rejects an unverified email', async () => {
    await expectInvalid(await signJwt(claims({ email_verified: false })), /Email not verified/);
  });

  it('rejects non-RS256 algorithms', async () => {
    await expectInvalid(
      await signJwt(claims(), signingKey, { alg: 'none', kid: KID }),
      /alg/
    );
  });

  it('rejects an unknown kid', async () => {
    await expectInvalid(
      await signJwt(claims(), signingKey, { alg: 'RS256', kid: 'nope' }),
      /Unknown signing key/
    );
  });

  it('rejects garbage', async () => {
    await expectInvalid('not-a-jwt', /Not a JWT/);
  });

  it('reports JWKS failures as jwks_unavailable', async () => {
    const failing: JwksFetcher = async () => {
      throw new Error('network down');
    };
    const err = await verifyGoogleIdToken(await signJwt(claims()), CLIENT_ID, NOW, failing).catch(
      (e) => e
    );
    expect(err).toBeInstanceOf(AuthError);
    expect((err as AuthError).code).toBe('jwks_unavailable');
  });
});

describe('session helpers', () => {
  it('generates 43-char base64url tokens and hashes them to SHA-256 hex', async () => {
    const token = generateSessionToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(generateSessionToken()).not.toBe(token);
    expect(await hashSessionToken(token)).toMatch(/^[0-9a-f]{64}$/);
  });

  it('reads only well-formed bearer tokens', () => {
    const token = generateSessionToken();
    const req = (h?: string) =>
      new Request('https://x.test/api/progress', h ? { headers: { Authorization: h } } : {});
    expect(readBearerToken(req(`Bearer ${token}`))).toBe(token);
    expect(readBearerToken(req())).toBeNull();
    expect(readBearerToken(req('Bearer short'))).toBeNull();
    expect(readBearerToken(req(`Basic ${token}`))).toBeNull();
  });

  it('parses Cache-Control max-age', () => {
    expect(parseMaxAge('public, max-age=19876, must-revalidate, no-transform')).toBe(19876);
    expect(parseMaxAge('no-cache')).toBeUndefined();
    expect(parseMaxAge(null)).toBeUndefined();
  });
});
