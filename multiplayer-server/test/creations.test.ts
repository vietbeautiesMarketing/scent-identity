import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { handleCreationsApi, saveCreation } from '../src/creationsApi';
import { sanitizeText } from '../src/text';

// node:sqlite stands in for D1 (same SQL dialect).
const { DatabaseSync } = (process as unknown as {
  getBuiltinModule: (id: string) => { DatabaseSync: new (path: string) => any };
}).getBuiltinModule('node:sqlite');

function makeDb() {
  const db = new DatabaseSync(':memory:');
  for (const f of ['0001_creations.sql', '0003_likes.sql']) {
    db.exec(readFileSync(new URL(`../migrations/${f}`, import.meta.url), 'utf8'));
  }
  const wrap = (sql: string, args: unknown[] = []) => {
    // ?1-style parameters are bound by name so they can repeat.
    const params = Object.fromEntries(args.map((v, i) => [`?${i + 1}`, v]));
    const st = () => db.prepare(sql);
    return {
      bind: (...a: unknown[]) => wrap(sql, a),
      run: async () => void (args.length ? st().run(params) : st().run()),
      all: async () => ({ results: args.length ? st().all(params) : st().all() }),
      first: async () => (args.length ? st().get(params) : st().get()) ?? null,
    };
  };
  return { raw: db, d1: { prepare: (sql: string) => wrap(sql) } as unknown as D1Database };
}

const NOW = Date.UTC(2026, 11, 22, 5, 0, 0); // 12:00 on 2026-12-22 in Vietnam
const DEVICE = 'device-0123456789abcdef';

const craft = (over: Record<string, unknown> = {}) => ({
  id: 'c_test_0001',
  creatorName: 'An',
  createdAt: NOW,
  drops: [
    { noteId: 'bergamot', drops: 2 },
    { noteId: 'french_lavender', drops: 3 },
    { noteId: 'cedarwood', drops: 3 },
  ],
  design: { reedCount: 5, customName: 'Sương Sớm' },
  challengeId: 'daily_20261222',
  challengeScore: 100,
  ...over,
});

let db: ReturnType<typeof makeDb>;
beforeEach(() => {
  db = makeDb();
});

const call = (method: string, path: string, body?: unknown, env: Record<string, unknown> = {}) =>
  handleCreationsApi(
    new Request(`https://w.test${path}`, { method, body: body === undefined ? undefined : JSON.stringify(body) }),
    { DB: db.d1, ...env },
    { headers: {}, normalizeRoomId: (r) => r || 'public-1', now: NOW }
  );

const list = async (path: string) =>
  ((await (await call('GET', path))!.json()) as { items: Record<string, any>[] }).items;

describe('creations API', () => {
  it('stores a creation and scores it itself', async () => {
    const res = await call('POST', '/api/creations', { diffuser: craft({ challengeScore: 9999 }) });
    expect(res!.status).toBe(200);
    const [item] = await list('/api/creations');
    expect(item.design.customName).toBe('Sương Sớm');
    expect(item.challengeScore).toBeGreaterThanOrEqual(40);
    expect(item.challengeScore).toBeLessThanOrEqual(100);
    const honest = item.challengeScore;
    await call('POST', '/api/creations', { diffuser: craft({ id: 'c_test_0002', challengeScore: 40 }) });
    const items = await list('/api/creations');
    expect(items.every((i) => i.challengeScore === honest)).toBe(true);
  });

  it('never overwrites an existing creation', async () => {
    await call('POST', '/api/creations', { diffuser: craft() });
    await call('POST', '/api/creations', { diffuser: craft({ creatorName: 'Kẻ Phá' }) });
    const items = await list('/api/creations');
    expect(items).toHaveLength(1);
    expect(items[0].creatorName).toBe('An');
  });

  it('refuses malformed creations and hides broken rows already stored', async () => {
    for (const bad of [null, {}, craft({ id: 'x' }), craft({ drops: [{ noteId: 'toString', drops: 3 }] })]) {
      expect((await call('POST', '/api/creations', { diffuser: bad }))!.status).toBe(400);
    }
    db.raw
      .prepare('INSERT INTO creations VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run('broken_row', 'public-1', 'X', 'c', 99, NOW + 1, '{"id":"broken_row"}');
    expect(await list('/api/creations')).toEqual([]);
    expect(await list('/api/leaderboard?challengeId=all')).toEqual([]);
  });

  it('only scores daily orders on their own day', async () => {
    await call('POST', '/api/creations', { diffuser: craft({ challengeId: 'daily_20270101' }) });
    const [item] = await list('/api/creations');
    expect(item.challengeId).toBeUndefined();
    expect(await list('/api/leaderboard?challengeId=daily_20270101')).toEqual([]);
  });

  it('keeps one entry per player when deduping, on every tab', async () => {
    for (const n of [1, 2, 3]) await call('POST', '/api/creations', { diffuser: craft({ id: `c_test_000${n}` }) });
    await call('POST', '/api/creations', { diffuser: craft({ id: 'c_test_0009', creatorName: 'Bình' }) });
    expect(await list('/api/leaderboard?challengeId=all&dedupe=1')).toHaveLength(2);
    expect(await list('/api/leaderboard?challengeId=daily_20261222&dedupe=1')).toHaveLength(2);
    expect(await list('/api/leaderboard?challengeId=all')).toHaveLength(4);
  });

  it('counts one like per device', async () => {
    await call('POST', '/api/creations', { diffuser: craft({ likes: 500 }) });
    const like = async (deviceId: string, liked: boolean) =>
      (await (await call('POST', '/api/creations/c_test_0001/like', { deviceId, liked }))!.json()) as any;
    expect((await like(DEVICE, true)).likes).toBe(1);
    expect((await like(DEVICE, true)).likes).toBe(1);
    expect((await like(`${DEVICE}-2`, true)).likes).toBe(2);
    expect((await like(DEVICE, false)).likes).toBe(1);
    expect((await list('/api/creations'))[0].likes).toBe(1);
    expect((await call('POST', '/api/creations/c_missing/like', { deviceId: DEVICE, liked: true }))!.status).toBe(404);
  });

  it('answers 429 when the caller is over the limit', async () => {
    const env = { WRITE_LIMITER: { limit: async () => ({ success: false }) } };
    expect((await call('POST', '/api/creations', { diffuser: craft() }, env))!.status).toBe(429);
  });

  it('is a no-op without a database', async () => {
    await expect(saveCreation(undefined, craft() as never, 'public-1')).resolves.toBeUndefined();
  });
});

describe('sanitizeText', () => {
  it('uses the same word filter as the game', () => {
    expect(sanitizeText('Chào các bạn buổi sáng', 140)).toBe('Chào các bạn buổi sáng');
    expect(sanitizeText('vcl thật', 140)).toBe('*** thật');
  });
});
