import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { handleAccountApi } from '../src/accountApi';

const { DatabaseSync } = (process as unknown as {
  getBuiltinModule: (id: string) => { DatabaseSync: new (path: string) => any };
}).getBuiltinModule('node:sqlite');

const ORIGIN = 'https://studio.example';
let raw: any;
let env: any;

beforeEach(() => {
  const file = new URL('../migrations/', import.meta.url);
  raw = new DatabaseSync(':memory:');
  raw.exec(readFileSync(new URL('0002_accounts.sql', file), 'utf8'));
  const wrap = (sql: string, args: unknown[] = []): any => {
    const params = Object.fromEntries(args.map((v, i) => [`?${i + 1}`, v]));
    return {
      bind: (...a: unknown[]) => wrap(sql, a),
      run: async () => void raw.prepare(sql).run(params),
      first: async () => raw.prepare(sql).get(params) ?? null,
    };
  };
  const DB = { prepare: (sql: string) => wrap(sql), batch: async (st: any[]) => { for (const s of st) await s.run(); } };
  env = { DB, GOOGLE_CLIENT_ID: 'x', ALLOWED_ORIGINS: ORIGIN };
});

async function call(method: string, path: string, body?: unknown, token?: string, givenName: string | null = 'Thai') {
  const res = await handleAccountApi(
    new Request(`https://w.test${path}`, {
      method,
      headers: { Origin: ORIGIN, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
    env,
    { verifyIdToken: async () => ({ sub: 'g1', email: 'a@example.com', givenName, name: null }) }
  );
  return { status: res!.status, body: (await res!.json()) as any };
}
const signIn = (playerName: string, marketingOptIn = false, given?: string | null) =>
  call('POST', '/api/auth/google', { credential: 'c', playerName, marketingOptIn }, undefined, given);

describe('account names', () => {
  it('uses the Google name instead of the stand-in, and repairs accounts that stored it', async () => {
    expect((await signIn('Bạn')).body.user.displayName).toBe('Thai');
    raw.exec("UPDATE users SET display_name = 'Bạn'");
    expect((await signIn('')).body.user.displayName).toBe('Thai');
  });

  it('keeps a new player’s chosen name, and never renames on later sign-ins', async () => {
    expect((await signIn('Bé Bưởi')).body.user.displayName).toBe('Bé Bưởi');
    expect((await signIn('Người Khác')).body.user.displayName).toBe('Bé Bưởi');
    const again = await signIn('Người Khác', true);
    expect(again.body.user).toEqual({ id: 'g1', displayName: 'Bé Bưởi', marketingOptIn: true });
    expect(raw.prepare('SELECT email FROM users').get().email).toBe('a@example.com');
  });

  it('renames through PATCH without touching the email choice', async () => {
    const { token } = (await signIn('', true)).body;
    expect((await call('PATCH', '/api/account', { displayName: '  Mây   Xanh ' }, token)).body.user).toEqual({
      id: 'g1', displayName: 'Mây Xanh', marketingOptIn: true,
    });
    expect((await call('GET', '/api/progress', undefined, token)).body.user.displayName).toBe('Mây Xanh');
    expect((await call('PATCH', '/api/account', { displayName: 'Bạn' }, token)).status).toBe(400);
    expect((await call('PATCH', '/api/account', { displayName: 'X' })).status).toBe(401);
    expect((await call('PATCH', '/api/account', { marketingOptIn: false }, token)).body.user.displayName).toBe('Mây Xanh');
  });
});
