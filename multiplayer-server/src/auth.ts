/**
 * Optional Google sign-in: ID-token verification (RS256 via WebCrypto, no deps)
 * and opaque bearer sessions stored hashed in D1.
 *
 * This module avoids `cloudflare:workers` imports so it runs under Node/vitest.
 */

export const GOOGLE_JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
export const GOOGLE_ISSUERS = new Set(['accounts.google.com', 'https://accounts.google.com']);
export const SESSION_TTL_MS = 60 * 24 * 60 * 60 * 1000; // 60 days

const DEFAULT_JWKS_MAX_AGE_SEC = 300;

export type AuthErrorCode = 'invalid_token' | 'jwks_unavailable';

export class AuthError extends Error {
  constructor(
    public readonly code: AuthErrorCode,
    message: string
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

export interface JwksResult {
  keys: JsonWebKey[];
  /** Seconds the key set may be cached (from Cache-Control max-age). */
  maxAgeSeconds?: number;
}

export type JwksFetcher = () => Promise<JwksResult>;

export interface GoogleIdentity {
  sub: string;
  email: string | null;
  givenName: string | null;
  name: string | null;
}

/** Fetches Google's signing keys; caching is handled by verifyGoogleIdToken. */
export const fetchGoogleJwks: JwksFetcher = async () => {
  const res = await fetch(GOOGLE_JWKS_URL);
  if (!res.ok) throw new AuthError('jwks_unavailable', `JWKS fetch failed: ${res.status}`);
  const body = (await res.json()) as { keys?: JsonWebKey[] };
  if (!body || !Array.isArray(body.keys)) {
    throw new AuthError('jwks_unavailable', 'JWKS response has no keys');
  }
  return { keys: body.keys, maxAgeSeconds: parseMaxAge(res.headers.get('Cache-Control')) };
};

export function parseMaxAge(cacheControl: string | null): number | undefined {
  if (!cacheControl) return undefined;
  const m = /(?:^|[,\s])max-age=(\d+)/i.exec(cacheControl);
  return m ? Number(m[1]) : undefined;
}

interface KeyCache {
  keys: Map<string, CryptoKey>;
  expiresAt: number;
}

// One cache per fetcher so tests with injected fetchers never share state
// with production (and each other).
const jwksCaches = new WeakMap<JwksFetcher, KeyCache>();

async function loadKeys(fetcher: JwksFetcher, now: number): Promise<KeyCache> {
  let result: JwksResult;
  try {
    result = await fetcher();
  } catch (err) {
    if (err instanceof AuthError) throw err;
    throw new AuthError('jwks_unavailable', `JWKS fetch failed: ${String(err)}`);
  }
  const keys = new Map<string, CryptoKey>();
  for (const jwk of result.keys) {
    const kid = (jwk as JsonWebKey & { kid?: string }).kid;
    if (!kid || jwk.kty !== 'RSA') continue;
    try {
      const key = await crypto.subtle.importKey(
        'jwk',
        { kty: 'RSA', n: jwk.n, e: jwk.e, alg: 'RS256', ext: true },
        { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
        false,
        ['verify']
      );
      keys.set(kid, key);
    } catch {
      // Skip malformed keys.
    }
  }
  const maxAge = result.maxAgeSeconds ?? DEFAULT_JWKS_MAX_AGE_SEC;
  const cache: KeyCache = { keys, expiresAt: now + maxAge * 1000 };
  jwksCaches.set(fetcher, cache);
  return cache;
}

async function getKey(fetcher: JwksFetcher, kid: string, now: number): Promise<CryptoKey | null> {
  let cache = jwksCaches.get(fetcher);
  if (!cache || cache.expiresAt <= now) {
    cache = await loadKeys(fetcher, now);
  }
  let key = cache.keys.get(kid);
  if (!key) {
    // Possible key rotation since the cache was filled: refresh once.
    cache = await loadKeys(fetcher, now);
    key = cache.keys.get(kid);
  }
  return key ?? null;
}

export function base64UrlToBytes(input: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]*$/.test(input)) throw new AuthError('invalid_token', 'Bad base64url');
  const b64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function bytesToBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeJsonSegment(segment: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(new TextDecoder().decode(base64UrlToBytes(segment)));
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) throw new Error();
    return parsed as Record<string, unknown>;
  } catch {
    throw new AuthError('invalid_token', 'Malformed JWT segment');
  }
}

/**
 * Verifies a Google Identity Services ID token (the `credential` from the
 * Sign in with Google button). Throws AuthError on any failure.
 *
 * @param now milliseconds since epoch (defaults to Date.now()).
 */
export async function verifyGoogleIdToken(
  idToken: string,
  clientId: string,
  now: number = Date.now(),
  fetchJwks: JwksFetcher = fetchGoogleJwks
): Promise<GoogleIdentity> {
  if (typeof idToken !== 'string' || idToken.length > 8192) {
    throw new AuthError('invalid_token', 'Missing or oversized token');
  }
  const parts = idToken.split('.');
  if (parts.length !== 3) throw new AuthError('invalid_token', 'Not a JWT');
  const [headerB64, payloadB64, sigB64] = parts;

  const header = decodeJsonSegment(headerB64);
  if (header.alg !== 'RS256') throw new AuthError('invalid_token', 'Unsupported alg');
  if (typeof header.kid !== 'string' || !header.kid) {
    throw new AuthError('invalid_token', 'Missing kid');
  }
  const payload = decodeJsonSegment(payloadB64);
  const signature = base64UrlToBytes(sigB64);

  const key = await getKey(fetchJwks, header.kid, now);
  if (!key) throw new AuthError('invalid_token', 'Unknown signing key');

  const signedData = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
  const valid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, signature, signedData);
  if (!valid) throw new AuthError('invalid_token', 'Bad signature');

  if (payload.aud !== clientId) throw new AuthError('invalid_token', 'Wrong audience');
  if (typeof payload.iss !== 'string' || !GOOGLE_ISSUERS.has(payload.iss)) {
    throw new AuthError('invalid_token', 'Wrong issuer');
  }
  if (typeof payload.exp !== 'number' || payload.exp * 1000 <= now) {
    throw new AuthError('invalid_token', 'Token expired');
  }
  if (payload.email_verified !== true) {
    throw new AuthError('invalid_token', 'Email not verified');
  }
  if (typeof payload.sub !== 'string' || !payload.sub) {
    throw new AuthError('invalid_token', 'Missing sub');
  }

  return {
    sub: payload.sub,
    email: typeof payload.email === 'string' ? payload.email : null,
    givenName: typeof payload.given_name === 'string' ? payload.given_name : null,
    name: typeof payload.name === 'string' ? payload.name : null,
  };
}

// ---------------------------------------------------------------------------
// Sessions
// ---------------------------------------------------------------------------

export function generateSessionToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return bytesToBase64Url(bytes);
}

export async function hashSessionToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Creates a session for userId; also prunes that user's expired sessions. */
export async function createSession(
  db: D1Database,
  userId: string,
  now: number = Date.now()
): Promise<{ token: string; expiresAt: number }> {
  const token = generateSessionToken();
  const tokenHash = await hashSessionToken(token);
  const expiresAt = now + SESSION_TTL_MS;
  await db.batch([
    db.prepare('DELETE FROM sessions WHERE user_id = ?1 AND expires_at <= ?2').bind(userId, now),
    db
      .prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?1, ?2, ?3)')
      .bind(tokenHash, userId, expiresAt),
  ]);
  return { token, expiresAt };
}

/** 32 random bytes base64url-encoded = 43 chars. */
const SESSION_TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;

export function readBearerToken(request: Request): string | null {
  const header = request.headers.get('Authorization');
  if (!header) return null;
  const m = /^Bearer\s+(\S+)$/i.exec(header.trim());
  if (!m || !SESSION_TOKEN_RE.test(m[1])) return null;
  return m[1];
}

export interface SessionUser {
  id: string;
  displayName: string;
  marketingOptIn: boolean;
  tokenHash: string;
}

/** Resolves the Authorization bearer token to a user, or null if missing/invalid/expired. */
export async function getSessionUser(
  request: Request,
  db: D1Database,
  now: number = Date.now()
): Promise<SessionUser | null> {
  const token = readBearerToken(request);
  if (!token) return null;
  const tokenHash = await hashSessionToken(token);
  const row = await db
    .prepare(
      `SELECT u.id AS id, u.display_name AS display_name, u.marketing_opt_in AS marketing_opt_in,
              s.expires_at AS expires_at
         FROM sessions s JOIN users u ON u.id = s.user_id
        WHERE s.token_hash = ?1`
    )
    .bind(tokenHash)
    .first<{ id: string; display_name: string | null; marketing_opt_in: number; expires_at: number }>();
  if (!row) return null;
  if (row.expires_at <= now) {
    await db.prepare('DELETE FROM sessions WHERE token_hash = ?1').bind(tokenHash).run();
    return null;
  }
  return {
    id: row.id,
    displayName: row.display_name ?? '',
    marketingOptIn: row.marketing_opt_in === 1,
    tokenHash,
  };
}
