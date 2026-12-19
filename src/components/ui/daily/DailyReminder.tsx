import { useEffect } from 'react';
import { getDailyKey, getDailyNow } from '../../../engine/dailyOrder';
import { hasPlayedToday } from '../../../engine/dailyStreak';
import { isDailyUnlockedFor } from '../../../store/dailySlice';
import { hasPendingStoryBeat, isStoryBlocked } from '../../../store/storySlice';
import { useWorkshopStore, type WorkshopState } from '../../../store/useWorkshopStore';

const SETTLE_MS = 4000;

function isReminderDue(s: WorkshopState): boolean {
  if (s.gamePhase !== 'playing' || !isDailyUnlockedFor(s.storyProgress)) return false;
  const key = getDailyKey(getDailyNow());
  if (hasPlayedToday(s.dailyProgress, key) || s.dailyProgress.remindedKey === key) return false;
  return !isStoryBlocked(s) && !hasPendingStoryBeat(s);
}

/** Once a day, after the player has settled in, nudge them toward today's order. */
export function DailyReminder() {
  useEffect(() => {
    let timer: number | null = null;
    const evaluate = (s: WorkshopState) => {
      const due = isReminderDue(s);
      if (due && timer === null) {
        timer = window.setTimeout(() => {
          timer = null;
          const now = useWorkshopStore.getState();
          if (!isReminderDue(now)) return;
          const key = getDailyKey(getDailyNow());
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
