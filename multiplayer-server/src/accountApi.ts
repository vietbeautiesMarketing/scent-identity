/**
 * Optional accounts: Google sign-in, cloud progress, marketing opt-in.
 *
 *   POST   /api/auth/google   {credential, playerName?, marketingOptIn?}
 *   POST   /api/auth/logout
 *   GET    /api/progress
 *   PUT    /api/progress      {payload: object}
 *   PATCH  /api/account       {marketingOptIn: false} or {displayName: string}
 *   DELETE /api/account
 *
 * Unlike the public endpoints, these only answer browsers whose Origin is in
 * env.ALLOWED_ORIGINS (comma-separated).
 */

import {
  AuthError,
  createSession,
  getSessionUser,
  verifyGoogleIdToken,
  type GoogleIdentity,
} from './auth';
import { isPlaceholderName } from '../../src/utils/chatSafety';
import { sanitizeName } from './text';

export interface AccountEnv {
  DB?: D1Database;
  GOOGLE_CLIENT_ID?: string;
  ALLOWED_ORIGINS?: string;
}

export interface AccountApiDeps {
  verifyIdToken?: (idToken: string, clientId: string) => Promise<GoogleIdentity>;
  now?: () => number;
}

const ACCOUNT_PATHS = new Set(['/api/auth/google', '/api/auth/logout', '/api/progress', '/api/account']);

const KNOWN_ROUTES = new Set([
  'POST /api/auth/google',
  'POST /api/auth/logout',
  'GET /api/progress',
  'PUT /api/progress',
  'PATCH /api/account',
  'DELETE /api/account',
]);

const MAX_NAME_LENGTH = 24;
const DEFAULT_NAME = 'Khách Miyako';
export const MAX_PROGRESS_BYTES = 64 * 1024;
const MAX_AUTH_BODY_BYTES = 16 * 1024;
// The PUT body wraps the payload as {"payload": ...}; allow a little slack.
const MAX_PROGRESS_BODY_BYTES = MAX_PROGRESS_BYTES + 1024;

export function isAccountApiPath(pathname: string): boolean {
  return ACCOUNT_PATHS.has(pathname) || pathname.startsWith('/api/auth/');
}

function parseAllowedOrigins(raw: string | undefined): Set<string> {
  return new Set(
    (raw || '')
      .split(',')
      .map((o) => o.trim().replace(/\/+$/, ''))
      .filter(Boolean)
  );
}

function corsHeadersFor(origin: string): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  };
}

const utf8 = new TextEncoder();

function byteLength(s: string): number {
  return utf8.encode(s).length;
}

class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string
  ) {
    super(code);
  }
}

async function readJsonBody(request: Request, maxBytes: number): Promise<Record<string, unknown>> {
  const declared = Number(request.headers.get('Content-Length'));
  if (Number.isFinite(declared) && declared > maxBytes) throw new HttpError(413, 'payload_too_large');
  const text = await request.text();
  if (byteLength(text) > maxBytes) throw new HttpError(413, 'payload_too_large');
  if (!text) return {};
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new HttpError(400, 'invalid_json');
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new HttpError(400, 'invalid_json');
  }
  return parsed as Record<string, unknown>;
}

interface UserRow {
  id: string;
  display_name: string | null;
  marketing_opt_in: number;
}

function toPublicUser(row: UserRow) {
  return {
    id: row.id,
    displayName: row.display_name ?? '',
    marketingOptIn: row.marketing_opt_in === 1,
  };
}

async function readProgress(
  db: D1Database,
  userId: string
): Promise<{ progress: unknown; updatedAt: number | null }> {
  const row = await db
    .prepare('SELECT payload_json, updated_at FROM progress WHERE user_id = ?1')
    .bind(userId)
    .first<{ payload_json: string; updated_at: number }>();
  if (!row) return { progress: null, updatedAt: null };
  try {
    return { progress: JSON.parse(row.payload_json), updatedAt: row.updated_at };
  } catch {
    return { progress: null, updatedAt: null };
  }
}

/**
 * Returns a Response for account API paths, or null if the path is not one
 * of them (caller falls through to its other routes).
 */
export async function handleAccountApi(
  request: Request,
  env: AccountEnv,
  deps: AccountApiDeps = {}
): Promise<Response | null> {
  const url = new URL(request.url);
  if (!isAccountApiPath(url.pathname)) return null;

  const origin = (request.headers.get('Origin') || '').replace(/\/+$/, '');
  const originAllowed = origin !== '' && parseAllowedOrigins(env.ALLOWED_ORIGINS).has(origin);
  const cors = originAllowed ? corsHeadersFor(origin) : { Vary: 'Origin' };
  const json = (body: unknown, status = 200) => Response.json(body, { status, headers: cors });

  if (request.method === 'OPTIONS') {
    return originAllowed
      ? new Response(null, { status: 204, headers: cors })
      : new Response(null, { status: 403, headers: cors });
  }
  if (!env.GOOGLE_CLIENT_ID) return json({ error: 'auth_disabled' }, 503);
  if (!originAllowed) return json({ error: 'origin_not_allowed' }, 403);
  if (!env.DB) return json({ error: 'db_unavailable' }, 503);

  const db = env.DB;
  const now = deps.now ?? Date.now;
  const verify =
    deps.verifyIdToken ?? ((token: string, clientId: string) => verifyGoogleIdToken(token, clientId));
  const route = `${request.method} ${url.pathname}`;
  if (!KNOWN_ROUTES.has(route)) return json({ error: 'not_found' }, 404);

  try {
    if (route === 'POST /api/auth/google') {
      const body = await readJsonBody(request, MAX_AUTH_BODY_BYTES);
      if (typeof body.credential !== 'string' || !body.credential) {
        return json({ error: 'invalid_request' }, 400);
      }
      let identity: GoogleIdentity;
      try {
        identity = await verify(body.credential, env.GOOGLE_CLIENT_ID);
      } catch (err) {
        if (err instanceof AuthError && err.code === 'jwks_unavailable') {
          return json({ error: 'google_unavailable' }, 502);
        }
        return json({ error: 'invalid_credential' }, 401);
      }

      const ts = now();
      const existing = await db
        .prepare('SELECT display_name FROM users WHERE id = ?1')
        .bind(identity.sub)
        .first<{ display_name: string | null }>();
      // An account keeps its name; signing in never renames it (PATCH /api/account does).
      const keptName =
        existing?.display_name && !isPlaceholderName(existing.display_name) ? existing.display_name : null;
      const displayName =
        keptName ||
        sanitizeName(body.playerName, MAX_NAME_LENGTH) ||
        sanitizeName(identity.givenName, MAX_NAME_LENGTH) ||
        sanitizeName(identity.name, MAX_NAME_LENGTH) ||
        DEFAULT_NAME;
      const optIn = body.marketingOptIn === true && identity.email !== null;

      // Email is stored only on an explicit opt-in. Without one, an existing
      // opt-in (and its email) is left exactly as it was.
      const upsert = optIn
        ? db
            .prepare(
              `INSERT INTO users (id, display_name, email, marketing_opt_in, opt_in_at, created_at, last_login_at)
               VALUES (?1, ?2, ?3, 1, ?4, ?4, ?4)
               ON CONFLICT(id) DO UPDATE SET
                 display_name = ?2,
                 email = ?3,
                 opt_in_at = CASE WHEN users.marketing_opt_in = 1 AND users.opt_in_at IS NOT NULL
                                  THEN users.opt_in_at ELSE ?4 END,
                 marketing_opt_in = 1,
                 last_login_at = ?4`
            )
            .bind(identity.sub, displayName, identity.email, ts)
        : db
            .prepare(
              `INSERT INTO users (id, display_name, email, marketing_opt_in, opt_in_at, created_at, last_login_at)
               VALUES (?1, ?2, NULL, 0, NULL, ?3, ?3)
               ON CONFLICT(id) DO UPDATE SET
                 display_name = ?2,
                 last_login_at = ?3`
            )
            .bind(identity.sub, displayName, ts);
      await upsert.run();

      const user = await db
        .prepare('SELECT id, display_name, marketing_opt_in FROM users WHERE id = ?1')
        .bind(identity.sub)
        .first<UserRow>();
      if (!user) return json({ error: 'server_error' }, 500);

      const { token } = await createSession(db, identity.sub, ts);
      const { progress, updatedAt } = await readProgress(db, identity.sub);
      return json({ token, user: toPublicUser(user), progress, updatedAt });
    }

    // Everything below needs a valid session.
    const sessionUser = await getSessionUser(request, db, now());
    if (!sessionUser) return json({ error: 'unauthorized' }, 401);
    const userId = sessionUser.id;

    if (route === 'POST /api/auth/logout') {
      await db.prepare('DELETE FROM sessions WHERE token_hash = ?1').bind(sessionUser.tokenHash).run();
      return json({ ok: true });
    }

    if (route === 'GET /api/progress') {
      const { id, displayName, marketingOptIn } = sessionUser;
      return json({ ...(await readProgress(db, userId)), user: { id, displayName, marketingOptIn } });
    }

    if (route === 'PUT /api/progress') {
      const body = await readJsonBody(request, MAX_PROGRESS_BODY_BYTES);
      const payload = body.payload;
      if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
        return json({ error: 'invalid_payload' }, 400);
      }
      const payloadJson = JSON.stringify(payload);
      if (byteLength(payloadJson) > MAX_PROGRESS_BYTES) {
        return json({ error: 'payload_too_large' }, 413);
      }
      const updatedAt = now();
      await db
        .prepare(
          `INSERT INTO progress (user_id, updated_at, payload_json) VALUES (?1, ?2, ?3)
           ON CONFLICT(user_id) DO UPDATE SET updated_at = ?2, payload_json = ?3`
        )
        .bind(userId, updatedAt, payloadJson)
        .run();
      return json({ ok: true, updatedAt });
    }

    if (route === 'PATCH /api/account') {
      const body = await readJsonBody(request, MAX_AUTH_BODY_BYTES);
      if (body.displayName !== undefined) {
        const displayName = sanitizeName(body.displayName, MAX_NAME_LENGTH);
        if (!displayName) return json({ error: 'invalid_name' }, 400);
        await db.prepare('UPDATE users SET display_name = ?2 WHERE id = ?1').bind(userId, displayName).run();
        return json({ user: { id: userId, displayName, marketingOptIn: sessionUser.marketingOptIn } });
      }
      // Opting in again goes through POST /api/auth/google with marketingOptIn: true.
      if (body.marketingOptIn !== false) return json({ error: 'invalid_request' }, 400);
      await db
        .prepare(
          'UPDATE users SET marketing_opt_in = 0, email = NULL, opt_in_at = NULL WHERE id = ?1'
        )
        .bind(userId)
        .run();
      return json({
        user: { id: userId, displayName: sessionUser.displayName, marketingOptIn: false },
      });
    }

    if (route === 'DELETE /api/account') {
      await db.batch([
        db.prepare('DELETE FROM progress WHERE user_id = ?1').bind(userId),
        db.prepare('DELETE FROM sessions WHERE user_id = ?1').bind(userId),
        db.prepare('DELETE FROM users WHERE id = ?1').bind(userId),
      ]);
      return json({ ok: true });
    }

    return json({ error: 'not_found' }, 404);
  } catch (err) {
    if (err instanceof HttpError) return json({ error: err.code }, err.status);
    return json({ error: 'server_error' }, 500);
  }
}
