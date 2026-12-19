import { soundEngine } from '../audio/soundEngine';
import {
  dailyChallengeId,
  generateDailyChallenge,
  getDailyKey,
  getDailyNow,
  parseDailyChallengeId,
} from '../engine/dailyOrder';
import {
  DAILY_COSMETICS,
  getDailyBadgeEmoji,
  getNextMilestone,
  recordDailySubmission,
  type DailyCosmeticId,
  type DailyProgress,
} from '../engine/dailyStreak';
import { challengeStars } from '../engine/storyEngine';
import type { StoryProgress } from '../data/story/types';
import type { WorkshopState } from './useWorkshopStore';

/** Daily orders open once Chapter 2 is done (or in free play), so new players aren't swamped. */
export const DAILY_UNLOCK_LEVEL = 'c2_l6';

export function isDailyUnlockedFor(progress: StoryProgress): boolean {
  return (
    progress.freePlay ||
    progress.activeLevelId === null ||
    progress.completedLevelIds.includes(DAILY_UNLOCK_LEVEL)
  );
}

export function selectDailyUnlocked(s: WorkshopState): boolean {
  return isDailyUnlockedFor(s.storyProgress);
}

export interface DailyCraftResult {
  key: string;
  score: number;
  stars: number;
  streak: number;
  isFirstToday: boolean;
  isNewBest: boolean;
  xpGained: number;
  newlyUnlocked: DailyCosmeticId[];
}

export interface DailySliceState {
  dailyProgress: DailyProgress;
  /** Outcome of the latest daily-order submission, shown on the result card. */
  lastDailyResult: DailyCraftResult | null;
  /** Take today's order: switch to challenge mode and head to the bench when in the studio. */
  startDailyOrder: () => void;
  /** Open the orders tab with today's order selected (from NPC talk or reminders). */
  openDailyOrderPanel: () => void;
  /** Records a daily submission; returns the badge to show next to the creator, if any. */
  recordDailyCraft: (challengeId: string, score: number) => DailyCraftResult | null;
  markDailyReminded: (key: string) => void;
}

type SetFn = (
  partial: Partial<WorkshopState> | ((state: WorkshopState) => Partial<WorkshopState>)
) => void;
type GetFn = () => WorkshopState;

const XP_FIRST_SUBMISSION = 30;
const XP_PER_STAR = 10;

export function createDailySlice(set: SetFn, get: GetFn, initial: DailyProgress): DailySliceState {
  const pushLockedNotice = () =>
    get().pushStoryNotice({
      kind: 'lock',
      title: 'Đơn Hàng Hôm Nay đang khóa',
      body: 'Hoàn thành Chương 2 để nhận đơn mỗi ngày, hoặc bật "Chơi tự do" trong Sổ Hương.',
    });

  return {
    dailyProgress: initial,
    lastDailyResult: null,

    startDailyOrder: () => {
      if (!selectDailyUnlocked(get())) {
        pushLockedNotice();
        return;
      }
      const id = dailyChallengeId(getDailyKey(getDailyNow()));
      set({ gameMode: 'challenge', activeChallengeId: id, isMissionPanelOpen: false });
      if (get().sceneArea === 'interior') {
        get().goToZone('bench');
      } else {
        soundEngine.playUiClick();
        get().pushStoryNotice({
          kind: 'info',
          title: 'Đã nhận Đơn Hàng Hôm Nay',
          body: 'Vào Studio và tới Bàn Pha Chế để pha theo đơn.',
        });
      }
    },

    openDailyOrderPanel: () => {
      if (!selectDailyUnlocked(get())) {
        pushLockedNotice();
        return;
      }
      soundEngine.playUiClick();
      const key = getDailyKey(getDailyNow());
      set({
        isMissionPanelOpen: true,
        missionPanelTab: 'orders',
        gameMode: 'challenge',
        activeChallengeId: dailyChallengeId(key),
      });
      // The orders panel lives in the studio HUD; outside, hand the order over with a notice.
      if (get().sceneArea !== 'interior') {
        const ch = generateDailyChallenge(key);
        get().pushStoryNotice({
          kind: 'info',
          title: `📦 Đơn hôm nay: ${ch.emoji} ${ch.titleVi}`,
          body: 'Đã nhận đơn! Vào Studio, thẻ đơn sẽ mở sẵn ở bảng nhiệm vụ.',
        });
      }
    },

    recordDailyCraft: (challengeId, score) => {
      const key = parseDailyChallengeId(challengeId);
      // An order taken before midnight still scores, but only today's order counts toward streaks.
      if (!key || key !== getDailyKey(getDailyNow())) return null;

      const r = recordDailySubmission(get().dailyProgress, key, score);
      const stars = challengeStars(score);
      const xpGained = r.isFirstToday ? XP_FIRST_SUBMISSION + stars * XP_PER_STAR : 0;
      const result: DailyCraftResult = {
        key,
        score,
        stars,
        streak: r.progress.streak,
        isFirstToday: r.isFirstToday,
        isNewBest: r.isNewBest,
        xpGained,
        newlyUnlocked: r.newlyUnlocked,
      };
      set({ dailyProgress: r.progress, lastDailyResult: result });
      if (xpGained > 0) get().grantStoryXp(xpGained);

      if (r.isFirstToday) {
        const next = getNextMilestone(r.progress);
        get().pushStoryNotice({
          kind: 'level',
          title: `Chuỗi ${r.progress.streak} ngày 🔥 · +${xpGained} XP`,
          body: next
            ? `Còn ${next.streak - r.progress.streak} ngày nữa để mở ${DAILY_COSMETICS[next.rewards[0]].labelVi}.`
            : 'Bạn đã mở hết phần thưởng chuỗi ngày!',
        });
      } else if (r.isNewBest) {
        get().pushStoryNotice({ kind: 'info', title: `Kỷ lục mới hôm nay: ${score} điểm` });
      }
      for (const id of r.newlyUnlocked) {
        const meta = DAILY_COSMETICS[id];
        get().pushStoryNotice({
          kind: 'page',
          title: `Mở khóa ${meta.emoji} ${meta.labelVi}`,
          body: meta.kind === 'badge' ? 'Huy hiệu hiện cạnh tên bạn.' : 'Chọn ở mục Trang trí bình tại Bàn Pha Chế.',
        });
      }
      return result;
    },

    markDailyReminded: (key) =>
      set((s) => ({ dailyProgress: { ...s.dailyProgress, remindedKey: key } })),
  };
}

export function selectDailyBadgeEmoji(s: WorkshopState): string | null {
  return getDailyBadgeEmoji(s.dailyProgress);
}
