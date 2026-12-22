/**
 * Shared diffusers: saving, listing, leaderboard and likes.
 *
 *   GET  /api/creations?limit=
 *   POST /api/creations              {roomId?, diffuser}
 *   POST /api/creations/:id/like     {deviceId, liked}
 *   GET  /api/leaderboard?challengeId=&limit=&dedupe=1
 *
 * Every diffuser goes through the game's own normalizeCreation(): unknown notes are dropped and
 * colours, archetype and challenge score are recomputed here, never taken from the sender.
 */
import { getDailyKey, parseDailyChallengeId, shiftDailyKey } from '../../src/engine/dailyOrder';
import { isValidCreationId, normalizeCreation } from '../../src/engine/creationGuard';
import type { CraftedDiffuser } from '../../src/types/fragrance';

export const MAX_CREATION_BODY_BYTES = 32 * 1024;

interface CreationRow {
  payload_json: string;
  like_count: number;
}

const LIKE_COUNT_SQL =
  '(SELECT COUNT(*) FROM creation_likes l WHERE l.creation_id = c.id) AS like_count';

/** Validates a submitted diffuser and stamps it with the server's clock. */
export function acceptCreation(raw: unknown, now: number): CraftedDiffuser | null {
  const item = normalizeCreation(raw, now);
  if (!item) return null;
  const accepted: CraftedDiffuser = { ...item, createdAt: now, likes: 0 };
  // Daily orders only count on their own day (or just after midnight for one taken late).
  const dailyKey = parseDailyChallengeId(accepted.challengeId);
  if (dailyKey) {
    const today = getDailyKey(now);
    if (dailyKey !== today && dailyKey !== shiftDailyKey(today, -1)) {
      accepted.challengeId = undefined;
      accepted.challengeScore = undefined;
    }
  }
  return accepted;
}

export async function saveCreation(
  db: D1Database | undefined,
  item: CraftedDiffuser,
  roomId: string
): Promise<void> {
  if (!db) return;
  // DO NOTHING: an existing creation can never be overwritten by someone reusing its id.
  await db
    .prepare(
      `INSERT INTO creations (
        id, room_id, creator_name, challenge_id, challenge_score, created_at, payload_json
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
      ON CONFLICT(id) DO NOTHING`
    )
    .bind(
      item.id,
      roomId,
      item.creatorName,
      item.challengeId ?? null,
      item.challengeScore ?? null,
      item.createdAt,
      JSON.stringify(item)
    )
    .run();
}

function readRows(rows: CreationRow[] | undefined, now: number): CraftedDiffuser[] {
  const items: CraftedDiffuser[] = [];
  for (const row of rows ?? []) {
    try {
      // Rows saved before validation existed are cleaned on the way out as well.
      const item = normalizeCreation(JSON.parse(row.payload_json), now);
      if (item) items.push({ ...item, likes: Number(row.like_count) || 0 });
    } catch {
      // Unreadable row: skip it.
    }
  }
  return items;
}

export async function listCreations(db: D1Database, limit: number, now: number): Promise<CraftedDiffuser[]> {
  const { results } = await db
    .prepare(`SELECT c.payload_json, ${LIKE_COUNT_SQL} FROM creations c ORDER BY c.created_at DESC LIMIT ?1`)
    .bind(limit)
    .all<CreationRow>();
  return readRows(results, now);
}

export async function listLeaderboard(
  db: D1Database,
  opts: { challengeId: string; limit: number; dedupe: boolean },
  now: number
): Promise<CraftedDiffuser[]> {
  // dedupe keeps each creator's best entry; `rn` is ignored without it.
  const { results } = await db
    .prepare(
      `SELECT c.payload_json, ${LIKE_COUNT_SQL} FROM (
         SELECT id, payload_json, challenge_score, created_at,
                ROW_NUMBER() OVER (
                  PARTITION BY creator_name ORDER BY challenge_score DESC, created_at ASC
                ) AS rn
         FROM creations
         WHERE challenge_score IS NOT NULL AND (?1 = 'all' OR challenge_id = ?1)
       ) c
       WHERE ?2 = 0 OR c.rn = 1
       ORDER BY c.challenge_score DESC, c.created_at ASC
       LIMIT ?3`
    )
    .bind(opts.challengeId, opts.dedupe ? 1 : 0, opts.limit)
    .all<CreationRow>();
  return readRows(results, now);
}

/** Sets or clears one device's like. Returns the new total, or null if there is no such creation. */
export async function setLike(
  db: D1Database,
  creationId: string,
  deviceId: string,
  liked: boolean,
  now: number
): Promise<number | null> {
  const exists = await db.prepare('SELECT 1 AS ok FROM creations WHERE id = ?1').bind(creationId).first();
  if (!exists) return null;
  if (liked) {
    await db
      .prepare(
        `INSERT INTO creation_likes (creation_id, device_id, created_at) VALUES (?1, ?2, ?3)
         ON CONFLICT(creation_id, device_id) DO NOTHING`
      )
      .bind(creationId, deviceId, now)
      .run();
  } else {
    await db
      .prepare('DELETE FROM creation_likes WHERE creation_id = ?1 AND device_id = ?2')
      .bind(creationId, deviceId)
      .run();
  }
  const row = await db
    .prepare('SELECT COUNT(*) AS n FROM creation_likes WHERE creation_id = ?1')
    .bind(creationId)
    .first<{ n: number }>();
  return Number(row?.n ?? 0);
}

function clampLimit(raw: string | null, fallback: number, max: number): number {
  const n = Math.floor(Number(raw ?? fallback));
  return Number.isFinite(n) ? Math.max(1, Math.min(max, n)) : fallback;
}

async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  const text = await request.text();
  if (text.length > MAX_CREATION_BODY_BYTES) return null;
  try {
    const d: unknown = JSON.parse(text);
    return d && typeof d === 'object' && !Array.isArray(d) ? (d as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export interface CreationsEnv {
  DB?: D1Database;
  /** Per-IP limit for public writes (Cloudflare Rate Limiting binding). */
  WRITE_LIMITER?: { limit(opts: { key: string }): Promise<{ success: boolean }> };
}

/** Handles the public creation endpoints, or returns null when the path is not one of them. */
export async function handleCreationsApi(
  request: Request,
  env: CreationsEnv,
  opts: { headers: Record<string, string>; normalizeRoomId: (raw: string) => string; now?: number }
): Promise<Response | null> {
  const url = new URL(request.url);
  const now = opts.now ?? Date.now();
  const json = (body: unknown, status = 200) => Response.json(body, { status, headers: opts.headers });
  const likeMatch = /^\/api\/creations\/([^/]+)\/like$/.exec(url.pathname);
  const isList = url.pathname === '/api/creations';

  if (request.method === 'GET' && (isList || url.pathname === '/api/leaderboard')) {
    if (!env.DB) return json({ items: [] });
    try {
      if (isList) return json({ items: await listCreations(env.DB, clampLimit(url.searchParams.get('limit'), 24, 50), now) });
      const items = await listLeaderboard(
        env.DB,
        {
          challengeId: url.searchParams.get('challengeId')?.trim() || 'all',
          limit: clampLimit(url.searchParams.get('limit'), 10, 30),
          dedupe: url.searchParams.get('dedupe') === '1',
        },
        now
      );
      return json({ items });
    } catch {
      return json({ items: [] });
    }
  }

  if (request.method !== 'POST' || (!isList && !likeMatch)) return null;

  if (env.WRITE_LIMITER) {
    const key = request.headers.get('CF-Connecting-IP') ?? 'unknown';
    const { success } = await env.WRITE_LIMITER.limit({ key });
    if (!success) return json({ ok: false, error: 'rate_limited' }, 429);
  }
  const body = await readBody(request);
  if (!body) return json({ ok: false, error: 'invalid_request' }, 400);

  try {
    if (isList) {
      const item = acceptCreation(body.diffuser, now);
      if (!item) return json({ ok: false, error: 'invalid_creation' }, 400);
      await saveCreation(env.DB, item, opts.normalizeRoomId(typeof body.roomId === 'string' ? body.roomId : ''));
      return json({ ok: true });
    }
    const creationId = likeMatch![1];
    const deviceId = body.deviceId;
    if (!isValidCreationId(creationId) || typeof deviceId !== 'string' || !/^[A-Za-z0-9-]{16,64}$/.test(deviceId)) {
      return json({ ok: false, error: 'invalid_request' }, 400);
    }
    if (!env.DB) return json({ ok: false, error: 'db_unavailable' }, 503);
    const likes = await setLike(env.DB, creationId, deviceId, body.liked === true, now);
    return likes === null ? json({ ok: false, error: 'not_found' }, 404) : json({ ok: true, likes });
  } catch {
    return json({ ok: false, error: 'server_error' }, 500);
  }
}
