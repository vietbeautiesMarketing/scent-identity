import { useEffect } from 'react';
import { getArtisanLevel } from '../../../engine/artisanLevel';
import { getDailyKey, getDailyNow } from '../../../engine/dailyOrder';
import { getLiveStreak } from '../../../engine/dailyStreak';
import { isAccountFeatureEnabled } from '../../../services/account/AccountClient';
import { useWorkshopStore, type WorkshopState } from '../../../store/useWorkshopStore';

const NUDGE_FLAG_KEY = 'miyako_signin_nudged_v1';
const PULL_MIN_GAP_MS = 30_000;

function wasNudged(): boolean {
  try {
    return localStorage.getItem(NUDGE_FLAG_KEY) === '1';
  } catch {
    return true;
  }
}

function markNudged(): void {
  try {
    localStorage.setItem(NUDGE_FLAG_KEY, '1');
  } catch {
    // ignore
  }
}

/** Progress worth protecting: a 3-day streak or artisan level 5. */
function shouldNudge(s: WorkshopState): boolean {
  if (s.account || s.gamePhase !== 'playing') return false;
  if (getArtisanLevel(s.storyProgress.xp).level >= 5) return true;
  return getLiveStreak(s.dailyProgress, getDailyKey(getDailyNow())) >= 3;
}

/** Resumes a saved session, re-syncs when the tab comes back, and nudges guests once. */
export function AccountSync() {
  useEffect(() => {
    if (!isAccountFeatureEnabled()) return;
    void useWorkshopStore.getState().resumeAccountSession();

    let lastPull = Date.now();
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - lastPull < PULL_MIN_GAP_MS) return;
      lastPull = Date.now();
      void useWorkshopStore.getState().pullCloudSave();
    };
    document.addEventListener('visibilitychange', onVisible);

    let nudged = wasNudged();
    const check = (s: WorkshopState) => {
      if (nudged || !shouldNudge(s)) return;
      nudged = true;
      markNudged();
      s.pushStoryNotice({
        kind: 'info',
        title: '☁️ Đăng nhập Google để giữ tiến trình',
        body: 'Bấm vào tên của bạn trên góc phải để lưu cấp và chuỗi ngày lên đám mây.',
      });
    };
    check(useWorkshopStore.getState());
    const unsub = useWorkshopStore.subscribe(check);

    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      unsub();
    };
  }, []);
  return null;
}
