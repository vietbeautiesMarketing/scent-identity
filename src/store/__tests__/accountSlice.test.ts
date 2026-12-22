import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useWorkshopStore } from '../useWorkshopStore';
import { CLOUD_PUSH_DELAY_MS, resetAccountRuntimeForTests } from '../accountSlice';
import { createInitialStoryProgress } from '../../engine/storyEngine';
import { createInitialDailyProgress } from '../../engine/dailyStreak';
import { createInitialCheckinProgress } from '../../engine/checkin';
import { SESSION_STORAGE_KEY } from '../../services/account/AccountClient';

const store = () => useWorkshopStore.getState();

interface Call {
  method: string;
  path: string;
  auth: string | null;
  body: unknown;
}

let calls: Call[];
let serverProgress: unknown;
let mem: Record<string, string>;

function mockServer(handler?: (c: Call) => { status?: number; body?: unknown } | undefined) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit = {}) => {
      const headers = (init.headers ?? {}) as Record<string, string>;
      const c: Call = {
        method: init.method ?? 'GET',
        path: new URL(url).pathname,
        auth: headers.Authorization ?? null,
        body: init.body ? JSON.parse(String(init.body)) : null,
      };
      calls.push(c);
      const custom = handler?.(c);
      let status = custom?.status ?? 200;
      let body = custom?.body;
      if (body === undefined) {
        if (c.path === '/api/auth/google') {
          body = {
            token: 'session-token-0123456789',
            user: { id: 'g-1', displayName: 'Lan', marketingOptIn: (c.body as { marketingOptIn: boolean }).marketingOptIn },
            progress: serverProgress,
            updatedAt: 1,
          };
        } else if (c.path === '/api/progress' && c.method === 'PUT') {
          serverProgress = (c.body as { payload: unknown }).payload;
          body = { ok: true, updatedAt: 2 };
        } else if (c.path === '/api/progress') {
          body = { progress: serverProgress, updatedAt: 2 };
        } else if (c.path === '/api/account' && c.method === 'PATCH') {
          body = { user: { id: 'g-1', displayName: 'Lan', marketingOptIn: false } };
        } else {
          body = { ok: true };
        }
      }
      return new Response(JSON.stringify(body), { status });
    })
  );
}

describe('account sign-in and cloud sync', () => {
  beforeEach(() => {
    calls = [];
    serverProgress = null;
    mem = {};
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test-client.apps.googleusercontent.com');
    vi.stubEnv('VITE_MULTIPLAYER_WS_URL', 'wss://worker.example.test');
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => (k in mem ? mem[k] : null),
      setItem: (k: string, v: string) => {
        mem[k] = v;
      },
      removeItem: (k: string) => {
        delete mem[k];
      },
    });
    resetAccountRuntimeForTests();
    useWorkshopStore.setState({
      account: null,
      syncStatus: 'idle',
      accountError: null,
      playerName: 'Lan',
      storyProgress: { ...createInitialStoryProgress({ freePlay: true }), xp: 120 },
      dailyProgress: createInitialDailyProgress(),
      checkinProgress: createInitialCheckinProgress(),
    });
    // Setting XP above may itself announce a level; start each test with no notices.
    useWorkshopStore.setState({ storyNotices: [] });
  });

  afterEach(() => {
    resetAccountRuntimeForTests();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('signs in, merges the cloud copy into local progress and uploads the result', async () => {
    serverProgress = {
      version: 1,
      story: { ...createInitialStoryProgress(), xp: 900, pagesFound: [2] },
      daily: createInitialDailyProgress(),
      checkin: { ...createInitialCheckinProgress(), lastClaimKey: '20261201', cycleDay: 3, totalClaims: 3 },
      playerName: 'Lan',
    };
    mockServer();
    expect(await store().signInWithGoogle('google-id-token', false)).toBe(true);

    const signIn = calls[0];
    expect(signIn.path).toBe('/api/auth/google');
    expect(signIn.body).toEqual({ credential: 'google-id-token', playerName: 'Lan', marketingOptIn: false });

    expect(store().account?.id).toBe('g-1');
    expect(store().storyProgress.xp).toBe(900);
    expect(store().storyProgress.pagesFound).toEqual([2]);
    expect(store().checkinProgress.totalClaims).toBe(3);
    // The cloud copy raised XP by several levels: no level-up fanfare for a sync.
    expect(store().storyNotices.some((n) => n.title.includes('Lên Cấp'))).toBe(false);

    const put = calls.find((c) => c.method === 'PUT');
    expect(put?.auth).toBe('Bearer session-token-0123456789');
    expect((put?.body as { payload: { story: { xp: number } } }).payload.story.xp).toBe(900);
    expect(store().syncStatus).toBe('saved');
    expect(JSON.parse(mem[SESSION_STORAGE_KEY]).token).toBe('session-token-0123456789');
  });

  it('uploads changes after a short delay, and stops after signing out', async () => {
    mockServer();
    await store().signInWithGoogle('google-id-token', true);
    vi.useFakeTimers();
    calls = [];

    store().grantStoryXp(15);
    store().grantStoryXp(15);
    expect(calls).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(CLOUD_PUSH_DELAY_MS + 10);
    const puts = calls.filter((c) => c.method === 'PUT');
    expect(puts).toHaveLength(1);
    expect((puts[0].body as { payload: { story: { xp: number } } }).payload.story.xp).toBe(150);

    await store().signOut();
    expect(store().account).toBeNull();
    expect(mem[SESSION_STORAGE_KEY]).toBeUndefined();
    expect(calls.some((c) => c.path === '/api/auth/logout')).toBe(true);
    calls = [];
    store().grantStoryXp(15);
    await vi.advanceTimersByTimeAsync(CLOUD_PUSH_DELAY_MS + 10);
    expect(calls).toHaveLength(0);
    expect(store().storyProgress.xp).toBe(165);
  });

  it('turns off marketing emails with a PATCH', async () => {
    mockServer();
    await store().signInWithGoogle('google-id-token', true);
    expect(store().account?.marketingOptIn).toBe(true);
    await store().turnOffMarketing();
    const patch = calls.find((c) => c.method === 'PATCH');
    expect(patch?.path).toBe('/api/account');
    expect(patch?.body).toEqual({ marketingOptIn: false });
    expect(store().account?.marketingOptIn).toBe(false);
  });

  it('resumes a saved session, and drops it when the server says it expired', async () => {
    mem[SESSION_STORAGE_KEY] = JSON.stringify({
      token: 'session-token-0123456789',
      user: { id: 'g-1', displayName: 'Lan', marketingOptIn: false },
    });
    mockServer((c) => (c.path === '/api/progress' && c.method === 'GET' ? { status: 401, body: { error: 'unauthorized' } } : undefined));
    await store().resumeAccountSession();
    expect(store().account).toBeNull();
    expect(mem[SESSION_STORAGE_KEY]).toBeUndefined();
    expect(store().storyProgress.xp).toBe(120);
  });

  it('keeps local progress and reports an error when sign-in fails', async () => {
    mockServer(() => ({ status: 503, body: { error: 'auth_disabled' } }));
    expect(await store().signInWithGoogle('google-id-token', false)).toBe(false);
    expect(store().account).toBeNull();
    expect(store().accountError).toContain('tạm tắt');
    expect(store().storyProgress.xp).toBe(120);
  });
});
