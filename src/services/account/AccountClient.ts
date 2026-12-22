import { readHttpBaseUrl } from '../presence/CloudflareMultiplayerClient';

/** Calls to the Worker's account endpoints (Google sign-in, cloud progress). */

export const SESSION_STORAGE_KEY = 'miyako_session_v1';

export interface AccountUser {
  id: string;
  displayName: string;
  marketingOptIn: boolean;
}

export interface SignInResponse {
  token: string;
  user: AccountUser;
  progress: unknown;
  updatedAt: number | null;
}

export class AccountApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string
  ) {
    super(`account api ${status} ${code}`);
  }
}

export function readGoogleClientId(): string {
  const id = typeof import.meta !== 'undefined' ? import.meta.env?.VITE_GOOGLE_CLIENT_ID : undefined;
  return typeof id === 'string' ? id.trim() : '';
}

/** Sign-in is offered only when both the Google client ID and the Worker URL are configured. */
export function isAccountFeatureEnabled(): boolean {
  return Boolean(readGoogleClientId() && readHttpBaseUrl());
}

export interface StoredSession {
  token: string;
  user: AccountUser;
}

export function loadSession(): StoredSession | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as Record<string, unknown>;
    if (typeof d.token !== 'string' || d.token.length < 16) return null;
    return { token: d.token, user: asUser(d.user) };
  } catch {
    return null;
  }
}

export function saveSession(session: StoredSession | null): void {
  try {
    if (typeof localStorage === 'undefined') return;
    if (session) localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    else localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Storage blocked: the session just won't survive a reload.
  }
}

async function request<T>(path: string, init: RequestInit & { token?: string | null } = {}): Promise<T> {
  const base = readHttpBaseUrl();
  if (!base || typeof fetch !== 'function') throw new AccountApiError(0, 'offline');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (init.token) headers.Authorization = `Bearer ${init.token}`;
  let res: Response;
  try {
    res = await fetch(`${base}${path}`, { ...init, headers });
  } catch {
    throw new AccountApiError(0, 'offline');
  }
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  if (!res.ok) {
    const code =
      body && typeof body === 'object' && typeof (body as { error?: unknown }).error === 'string'
        ? (body as { error: string }).error
        : 'error';
    throw new AccountApiError(res.status, code);
  }
  return body as T;
}

function asUser(raw: unknown): AccountUser {
  const u = (raw ?? {}) as Record<string, unknown>;
  return {
    id: String(u.id ?? ''),
    displayName: typeof u.displayName === 'string' ? u.displayName : '',
    marketingOptIn: u.marketingOptIn === true,
  };
}

export async function signInWithGoogleCredential(
  credential: string,
  playerName: string,
  marketingOptIn: boolean
): Promise<SignInResponse> {
  const r = await request<Record<string, unknown>>('/api/auth/google', {
    method: 'POST',
    body: JSON.stringify({ credential, playerName, marketingOptIn }),
  });
  if (typeof r.token !== 'string') throw new AccountApiError(500, 'bad_response');
  return {
    token: r.token,
    user: asUser(r.user),
    progress: r.progress ?? null,
    updatedAt: typeof r.updatedAt === 'number' ? r.updatedAt : null,
  };
}

export async function fetchProgress(token: string): Promise<{ progress: unknown; user: AccountUser | null }> {
  const r = await request<{ progress?: unknown; user?: unknown }>('/api/progress', { method: 'GET', token });
  return { progress: r.progress ?? null, user: r.user ? asUser(r.user) : null };
}

export async function updateDisplayName(token: string, displayName: string): Promise<AccountUser> {
  const r = await request<{ user?: unknown }>('/api/account', {
    method: 'PATCH',
    token,
    body: JSON.stringify({ displayName }),
  });
  return asUser(r.user);
}

export async function putProgress(token: string, payload: unknown): Promise<void> {
  await request('/api/progress', { method: 'PUT', token, body: JSON.stringify({ payload }) });
}

export async function disableMarketing(token: string): Promise<AccountUser> {
  const r = await request<{ user?: unknown }>('/api/account', {
    method: 'PATCH',
    token,
    body: JSON.stringify({ marketingOptIn: false }),
  });
  return asUser(r.user);
}

export async function logout(token: string): Promise<void> {
  await request('/api/auth/logout', { method: 'POST', token });
}

export async function deleteAccount(token: string): Promise<void> {
  await request('/api/account', { method: 'DELETE', token });
}
