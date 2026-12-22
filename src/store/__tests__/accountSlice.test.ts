import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useWorkshopStore } from '../useWorkshopStore';
import { CLOUD_PUSH_DELAY_MS, resetAccountRuntimeForTests } from '../accountSlice';
import { createInitialStoryProgress } from '../../engine/storyEngine';
import { createInitialDailyProgress } from '../../engine/dailyStreak';
import { createInitialCheckinProgress } from '../../engine/checkin';
import { createInitialFriendsProgress } from '../../engine/friendship';
import { createInitialAlbumProgress } from '../../engine/zodiacAlbum';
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
      key: (i: number) => Object.keys(mem)[i] ?? null,
      get length() {
        return Object.keys(mem).length;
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
      albumProgress: createInitialAlbumProgress(),
      friendsProgress: createInitialFriendsProgress(),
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
    expect(signIn.body).toEqual({ credential: 'google-id-token', playerName: '', marketingOptIn: false });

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

  /** Server where every credential is its own account with its own save. */
  function mockAccounts() {
    const saves: Record<string, unknown> = {};
    let current = '';
    mockServer((c) => {
      if (c.path === '/api/auth/google') {
        current = (c.body as { credential: string }).credential;
        return {
          body: {
            token: `session-token-${current}`,
            user: { id: current, displayName: current, marketingOptIn: false },
            progress: saves[current] ?? null,
            updatedAt: 1,
          },
        };
      }
      if (c.path === '/api/progress' && c.method === 'PUT') {
        saves[c.auth!.replace('Bearer session-token-', '')] = (c.body as { payload: unknown }).payload;
        return { body: { ok: true, updatedAt: 2 } };
      }
      return undefined;
    });
    return saves as Record<string, { story: { xp: number } }>;
  }

  it('never mixes one player into another account on a shared device', async () => {
    const saves = mockAccounts();
    await store().signInWithGoogle('an', false);
    expect(saves.an.story.xp).toBe(120); // guest progress is claimed by the first account
    await store().signOut();
    store().grantStoryXp(30); // An keeps playing signed out

    await store().signInWithGoogle('binh', false);
    expect(store().storyProgress.xp).toBe(0);
    expect(saves.binh.story.xp).toBe(0);
    store().grantStoryXp(7);
    await store().signOut();

    // An comes back: cloud save plus what was set aside.
    await store().signInWithGoogle('an', false);
    expect(store().storyProgress.xp).toBe(150);
    expect(saves.an.story.xp).toBe(150);
    expect(saves.binh.story.xp).toBe(7);
  });

  it('treats a session from an older version as the owner of this device', async () => {
    const saves = mockAccounts();
    mem[SESSION_STORAGE_KEY] = JSON.stringify({
      token: 'session-token-an',
      user: { id: 'an', displayName: 'an', marketingOptIn: false },
    });
    await store().resumeAccountSession();
    await store().signOut();
    await store().signInWithGoogle('binh', false);
    expect(saves.binh.story.xp).toBe(0);
  });

  it('wipes this device only after the progress is safely uploaded', async () => {
    let online = false;
    mockServer((c) => (c.method === 'PUT' && !online ? { status: 500, body: { error: 'x' } } : undefined));
    await store().signInWithGoogle('google-id-token', false);
    expect(await store().signOutAndWipe()).toBe(false);
    expect(store().storyProgress.xp).toBe(120);
    expect(store().account).not.toBeNull();

    online = true;
    expect(await store().signOutAndWipe()).toBe(true);
    expect(store().account).toBeNull();
    expect(store().storyProgress.xp).toBe(0);
    expect(Object.keys(mem).filter((k) => k.startsWith('miyako_'))).toEqual([]);
    expect((serverProgress as { story: { xp: number } }).story.xp).toBe(120);
  });

  it('plays under the account name, not the stand-in or another guest name', async () => {
    mockServer();
    useWorkshopStore.setState({ playerName: 'Bạn', gamePhase: 'title' });
    await store().signInWithGoogle('google-id-token', false);
    expect((calls[0].body as { playerName: string }).playerName).toBe('');
    expect(store().playerName).toBe('Lan');
  });

  it('offers the name of a guest who signs in mid-game, but not one left by another account', async () => {
    mockServer();
    useWorkshopStore.setState({ playerName: 'Bé Bưởi', gamePhase: 'playing' });
    await store().signInWithGoogle('google-id-token', false);
    expect((calls[0].body as { playerName: string }).playerName).toBe('Bé Bưởi');
    await store().signOut();
    calls = [];
    await store().signInWithGoogle('google-id-token', false);
    expect((calls[0].body as { playerName: string }).playerName).toBe('');
    useWorkshopStore.setState({ gamePhase: 'title' });
  });

  it('repairs an account stuck on "Bạn" with the name last played here', async () => {
    mem[SESSION_STORAGE_KEY] = JSON.stringify({
      token: 'session-token-0123456789',
      user: { id: 'g-1', displayName: 'Bạn', marketingOptIn: false },
    });
    mem.miyako_player_name = 'Thái';
    mockServer((c) => {
      if (c.method === 'PATCH') {
        const { displayName } = c.body as { displayName: string };
        return { body: { user: { id: 'g-1', displayName, marketingOptIn: false } } };
      }
      return undefined;
    });
    await store().resumeAccountSession();
    expect(calls.find((c) => c.method === 'PATCH')?.body).toEqual({ displayName: 'Thái' });
    expect(store().account?.displayName).toBe('Thái');
    expect(store().playerName).toBe('Thái');
    expect(JSON.parse(mem[SESSION_STORAGE_KEY]).user.displayName).toBe('Thái');
  });

  it('saves a rename to the account, and goes back if that fails', async () => {
    let ok = true;
    mockServer((c) => {
      if (c.method !== 'PATCH') return undefined;
      const { displayName } = c.body as { displayName: string };
      return ok ? { body: { user: { id: 'g-1', displayName, marketingOptIn: false } } } : { status: 500, body: {} };
    });
    await store().signInWithGoogle('google-id-token', false);
    await store().renamePlayer('Mây Xanh');
    expect(store().account?.displayName).toBe('Mây Xanh');
    expect(mem.miyako_player_name).toBeUndefined();
    ok = false;
    await store().renamePlayer('Tên Khác');
    expect(store().playerName).toBe('Mây Xanh');
  });
});
