import {
  AccountApiError,
  deleteAccount as apiDeleteAccount,
  disableMarketing,
  fetchProgress,
  isAccountFeatureEnabled,
  loadSession,
  logout as apiLogout,
  putProgress,
  saveSession,
  signInWithGoogleCredential,
  updateDisplayName,
  type AccountUser,
} from '../services/account/AccountClient';
import { disableGoogleAutoSelect } from '../services/account/googleIdentity';
import {
  clearProgressBackup,
  getProgressOwner,
  readProgressBackup,
  saveProgressBackup,
  setProgressOwner,
  wipeLocalGameData,
} from '../services/account/progressOwner';
import { createInitialCheckinProgress } from '../engine/checkin';
import { createInitialDailyProgress } from '../engine/dailyStreak';
import { createInitialFriendsProgress } from '../engine/friendship';
import { createInitialStoryProgress } from '../engine/storyEngine';
import { createInitialAlbumProgress } from '../engine/zodiacAlbum';
import { loadSavedPlayerName, savePlayerName } from '../services/playerNameStorage';
import { trackEvent } from '../utils/analytics';
import { isPlaceholderName, sanitizePlayerName } from '../utils/chatSafety';
import { buildCloudPayload, mergeCloudPayload, parseCloudPayload, type CloudPayload } from '../engine/cloudSave';
import { createInitialTetProgress } from '../engine/tetEvent';
import type { WorkshopState } from './useWorkshopStore';

export type SyncStatus = 'idle' | 'syncing' | 'saved' | 'offline';

export interface AccountSliceState {
  account: AccountUser | null;
  syncStatus: SyncStatus;
  accountError: string | null;
  isAccountPanelOpen: boolean;
  setAccountPanelOpen: (open: boolean) => void;
  /** Exchanges a Google ID token for a session, then merges local and cloud progress. */
  signInWithGoogle: (credential: string, marketingOptIn: boolean) => Promise<boolean>;
  /** Picks up a saved session on start-up and syncs once. */
  resumeAccountSession: () => Promise<void>;
  /** Pulls the cloud copy, merges it in, and writes the result back. */
  pullCloudSave: () => Promise<void>;
  /** Debounced upload of the current progress (called when progress changes). */
  scheduleCloudPush: () => void;
  /** Changes the character's name: saved to the account when signed in, else on this device. */
  renamePlayer: (name: string) => Promise<void>;
  signOut: () => Promise<void>;
  /**
   * For shared devices: uploads the progress, signs out and removes it from this device. Does
   * nothing (and returns false) if the upload fails, so progress is never lost.
   */
  signOutAndWipe: () => Promise<boolean>;
  turnOffMarketing: () => Promise<void>;
  deleteAccount: () => Promise<boolean>;
}

type SetFn = (
  partial: Partial<WorkshopState> | ((state: WorkshopState) => Partial<WorkshopState>)
) => void;
type GetFn = () => WorkshopState;

export const CLOUD_PUSH_DELAY_MS = 3000;

let pushTimer: ReturnType<typeof setTimeout> | null = null;
let applyingCloud = false;
let token: string | null = null;

/** True while a merged cloud copy is being written into the store (no level-up fanfare then). */
export function isApplyingCloudSave(): boolean {
  return applyingCloud;
}

function errorText(e: unknown): string {
  if (e instanceof AccountApiError) {
    if (e.status === 0) return 'Không kết nối được máy chủ. Thử lại sau nhé.';
    if (e.status === 503) return 'Đăng nhập đang tạm tắt.';
    if (e.status === 401) return 'Phiên đăng nhập đã hết hạn, hãy đăng nhập lại.';
  }
  if (e instanceof Error && e.message === 'backup_failed') {
    return 'Máy này hết chỗ để cất tiến trình của người chơi trước. Hãy xóa bớt dữ liệu trình duyệt rồi thử lại.';
  }
  return 'Có lỗi khi đăng nhập. Thử lại sau nhé.';
}

export function createAccountSlice(set: SetFn, get: GetFn): AccountSliceState {
  const current = (): CloudPayload => {
    const s = get();
    return buildCloudPayload({
      storyProgress: s.storyProgress,
      dailyProgress: s.dailyProgress,
      checkinProgress: s.checkinProgress,
      albumProgress: s.albumProgress,
      friendsProgress: s.friendsProgress,
      tetProgress: s.tetProgress,
      playerName: s.playerName || null,
    });
  };

  const apply = (merged: CloudPayload) => {
    applyingCloud = true;
    try {
      set({
        storyProgress: merged.story,
        dailyProgress: merged.daily,
        checkinProgress: merged.checkin,
        albumProgress: merged.album,
        friendsProgress: merged.friends,
        tetProgress: merged.tet,
      });
    } finally {
      applyingCloud = false;
    }
  };

  const freshPayload = (): CloudPayload => ({
    version: 1,
    story: createInitialStoryProgress(),
    daily: createInitialDailyProgress(),
    checkin: createInitialCheckinProgress(),
    album: createInitialAlbumProgress(),
    friends: createInitialFriendsProgress(),
    tet: createInitialTetProgress(),
    playerName: null,
  });

  const playAs = (name: string) => {
    const s = get();
    if (name !== s.playerName) s.setPlayerProfile(name, s.playerOutfitHex, s.playerAccessory);
  };

  /** Signed-in players go by their account's name, on every device. */
  const adoptAccountName = async () => {
    const { account, renamePlayer } = get();
    if (!account) return;
    if (!isPlaceholderName(account.displayName)) {
      playAs(account.displayName);
      return;
    }
    // Early sign-ins stored the stand-in "Bạn"; the name last played here belongs to this account.
    const saved = getProgressOwner() === account.id ? loadSavedPlayerName() : '';
    if (!isPlaceholderName(saved)) await renamePlayer(saved);
  };

  /** Only someone who is playing as a guest right now has a name worth keeping. */
  const guestNameToKeep = (): string => {
    const s = get();
    const isGuest = s.gamePhase === 'playing' && !s.account && !getProgressOwner();
    return isGuest && !isPlaceholderName(s.playerName) ? s.playerName : '';
  };

  /** Beats, results and bottles in flight belong to whoever was playing until now. */
  const dropSessionLeftovers = () =>
    set({
      storyDialogueQueue: [],
      activeStoryDialogue: null,
      chapterTitleCard: null,
      lastDailyResult: null,
      myCreations: [],
      gameMode: 'free',
    });

  /** Progress to merge with the account's cloud copy: never another account's. */
  const claimLocalProgress = (accountId: string): CloudPayload => {
    const owner = getProgressOwner();
    let mine = current();
    if (owner && owner !== accountId) {
      if (!saveProgressBackup(owner, mine)) throw new Error('backup_failed');
      mine = freshPayload();
      dropSessionLeftovers();
    }
    return mergeCloudPayload(mine, readProgressBackup(accountId));
  };

  const clearLocalSession = () => {
    if (pushTimer) clearTimeout(pushTimer);
    pushTimer = null;
    token = null;
    saveSession(null);
    set({ account: null, syncStatus: 'idle' });
  };

  const handleAuthError = (e: unknown) => {
    if (e instanceof AccountApiError && e.status === 401) {
      clearLocalSession();
      get().pushStoryNotice({
        kind: 'info',
        title: 'Phiên đăng nhập đã hết hạn',
        body: 'Tiến trình vẫn còn trên máy. Đăng nhập lại để tiếp tục lưu lên đám mây.',
      });
      return;
    }
    set({ syncStatus: 'offline' });
  };

  const push = async () => {
    if (!token) return;
    set({ syncStatus: 'syncing' });
    try {
      await putProgress(token, current());
      set({ syncStatus: 'saved' });
    } catch (e) {
      handleAuthError(e);
    }
  };

  return {
    account: null,
    syncStatus: 'idle',
    accountError: null,
    isAccountPanelOpen: false,

    setAccountPanelOpen: (isAccountPanelOpen) => set({ isAccountPanelOpen, accountError: null }),

    signInWithGoogle: async (credential, marketingOptIn) => {
      set({ syncStatus: 'syncing', accountError: null });
      try {
        const r = await signInWithGoogleCredential(credential, guestNameToKeep(), marketingOptIn);
        const local = claimLocalProgress(r.user.id);
        token = r.token;
        saveSession({ token: r.token, user: r.user });
        set({ account: r.user });
        apply(mergeCloudPayload(local, parseCloudPayload(r.progress)));
        setProgressOwner(r.user.id);
        clearProgressBackup(r.user.id);
        await adoptAccountName();
        trackEvent('sign_in', { method: 'google' });
        if (pushTimer) clearTimeout(pushTimer);
        pushTimer = null;
        await push();
        get().pushStoryNotice({
          kind: 'info',
          title: '☁️ Đã đăng nhập, tiến trình được lưu lên đám mây',
          body: 'Đăng nhập cùng tài khoản ở máy khác để chơi tiếp.',
        });
        return true;
      } catch (e) {
        set({ syncStatus: 'idle', accountError: errorText(e) });
        return false;
      }
    },

    resumeAccountSession: async () => {
      if (!isAccountFeatureEnabled()) return;
      const session = loadSession();
      if (!session) return;
      token = session.token;
      set({ account: session.user });
      // Sessions from before ownership was tracked: this device's progress is theirs.
      if (!getProgressOwner()) setProgressOwner(session.user.id);
      await get().pullCloudSave();
    },

    pullCloudSave: async () => {
      if (!token) return;
      set({ syncStatus: 'syncing' });
      try {
        const { progress, user } = await fetchProgress(token);
        if (user && token) {
          set({ account: user });
          saveSession({ token, user });
        }
        await adoptAccountName();
        apply(mergeCloudPayload(current(), parseCloudPayload(progress)));
        if (pushTimer) clearTimeout(pushTimer);
        pushTimer = null;
        await push();
      } catch (e) {
        handleAuthError(e);
      }
    },

    scheduleCloudPush: () => {
      if (!token) return;
      if (pushTimer) clearTimeout(pushTimer);
      pushTimer = setTimeout(() => {
        pushTimer = null;
        void push();
      }, CLOUD_PUSH_DELAY_MS);
    },

    renamePlayer: async (rawName) => {
      if (isPlaceholderName(rawName)) return;
      const name = sanitizePlayerName(rawName);
      playAs(name);
      const { account } = get();
      if (!token || !account) {
        savePlayerName(name);
        return;
      }
      if (name === account.displayName) return;
      try {
        const user = await updateDisplayName(token, name);
        set({ account: user });
        saveSession({ token, user });
      } catch (e) {
        if (!isPlaceholderName(account.displayName)) playAs(account.displayName);
        get().pushStoryNotice({
          kind: 'info',
          title: 'Chưa lưu được tên mới',
          body: 'Kiểm tra mạng rồi thử đổi lại nhé.',
        });
        if (e instanceof AccountApiError && e.status === 401) handleAuthError(e);
      }
    },

    signOut: async () => {
      const t = token;
      // Flush pending progress before the session goes away.
      if (pushTimer && t) {
        clearTimeout(pushTimer);
        pushTimer = null;
        await push();
      }
      clearLocalSession();
      disableGoogleAutoSelect();
      if (t) {
        try {
          await apiLogout(t);
        } catch {
          // The session expires on its own.
        }
      }
      get().pushStoryNotice({
        kind: 'info',
        title: 'Đã đăng xuất',
        body: 'Tiến trình vẫn còn trên máy này, nhưng không lưu lên đám mây nữa.',
      });
    },

    signOutAndWipe: async () => {
      const t = token;
      const id = get().account?.id;
      if (!t || !id) return false;
      set({ accountError: null });
      if (pushTimer) clearTimeout(pushTimer);
      pushTimer = null;
      await push();
      if (get().syncStatus !== 'saved') {
        set({ accountError: 'Chưa lưu được tiến trình lên đám mây nên chưa xóa. Kiểm tra mạng rồi thử lại.' });
        return false;
      }
      clearLocalSession();
      disableGoogleAutoSelect();
      try {
        await apiLogout(t);
      } catch {
        // The session expires on its own.
      }
      apply(freshPayload());
      dropSessionLeftovers();
      wipeLocalGameData(id);
      if (typeof window !== 'undefined') window.location?.reload?.();
      return true;
    },

    turnOffMarketing: async () => {
      if (!token) return;
      try {
        const user = await disableMarketing(token);
        set({ account: user });
        saveSession({ token, user });
      } catch (e) {
        set({ accountError: errorText(e) });
        handleAuthError(e);
      }
    },

    deleteAccount: async () => {
      if (!token) return false;
      try {
        await apiDeleteAccount(token);
        clearLocalSession();
        // The account is gone; what stays on this device is guest progress again.
        setProgressOwner(null);
        disableGoogleAutoSelect();
        get().pushStoryNotice({
          kind: 'info',
          title: 'Đã xóa tài khoản',
          body: 'Dữ liệu trên máy chủ đã được xóa. Tiến trình trên máy này vẫn còn.',
        });
        return true;
      } catch (e) {
        set({ accountError: errorText(e) });
        handleAuthError(e);
        return false;
      }
    },
  };
}

/** Test helper: forget the in-memory session and timers. */
export function resetAccountRuntimeForTests(): void {
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = null;
  token = null;
  applyingCloud = false;
}
