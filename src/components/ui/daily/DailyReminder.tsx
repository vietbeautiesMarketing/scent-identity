import { useEffect } from 'react';
import { getDailyKey, getDailyNow } from '../../../engine/dailyOrder';
import { hasPlayedToday } from '../../../engine/dailyStreak';
import { canClaimToday } from '../../../engine/checkin';
import { getUnseenTetStage } from '../../../engine/tetEvent';
import { isDailyUnlockedFor } from '../../../store/dailySlice';
import { hasPendingStoryBeat, isStoryBlocked } from '../../../store/storySlice';
import { useWorkshopStore, type WorkshopState } from '../../../store/useWorkshopStore';

const SETTLE_MS = 4000;

function isSettled(s: WorkshopState): boolean {
  return s.gamePhase === 'playing' && !isStoryBlocked(s) && !hasPendingStoryBeat(s);
}

/** The check-in calendar opens by itself once a day, but not before the first story level. */
function isCheckinDue(s: WorkshopState, key: string): boolean {
  const p = s.checkinProgress;
  if (!canClaimToday(p, key) || p.autoOpenedKey === key) return false;
  return s.storyProgress.freePlay || s.storyProgress.completedLevelIds.length > 0;
}

function isOrderReminderDue(s: WorkshopState, key: string): boolean {
  if (!isDailyUnlockedFor(s.storyProgress)) return false;
  return !hasPlayedToday(s.dailyProgress, key) && s.dailyProgress.remindedKey !== key;
}

type Due = 'season' | 'checkin' | 'order' | null;

function getDue(s: WorkshopState): Due {
  if (!isSettled(s)) return null;
  const key = getDailyKey(getDailyNow());
  if (getUnseenTetStage(s.tetProgress, key)) return 'season';
  // Then check-in; the order nudge waits until the calendar has been shown and closed.
  if (isCheckinDue(s, key)) return 'checkin';
  return isOrderReminderDue(s, key) ? 'order' : null;
}

/** Once a day, after the player has settled in: open the check-in calendar, then nudge toward today's order. */
export function DailyReminder() {
  useEffect(() => {
    let timer: number | null = null;
    const evaluate = (s: WorkshopState) => {
      const due = getDue(s);
      if (due && timer === null) {
        timer = window.setTimeout(() => {
          timer = null;
          const now = useWorkshopStore.getState();
          const dueNow = getDue(now);
          if (!dueNow) return;
          const key = getDailyKey(getDailyNow());
          if (dueNow === 'season') {
            now.announceTetStage();
            return;
          }
          if (dueNow === 'checkin') {
            now.markCheckinAutoOpened(key);
            now.openCheckin();
            return;
          }
          now.markDailyReminded(key);
          now.pushStoryNotice({
            kind: 'info',
            title: 'Anh Hoàng có đơn mới hôm nay 📦',
            body: 'Hỏi anh Hoàng ở xe giao hàng, hoặc mở tab Đơn hàng trong Studio để nhận đơn.',
          });
        }, SETTLE_MS);
      } else if (!due && timer !== null) {
        window.clearTimeout(timer);
        timer = null;
      }
    };
    evaluate(useWorkshopStore.getState());
    const unsub = useWorkshopStore.subscribe(evaluate);
    return () => {
      unsub();
      if (timer !== null) window.clearTimeout(timer);
    };
  }, []);
  return null;
}
