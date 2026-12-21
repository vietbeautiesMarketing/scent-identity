import { soundEngine } from '../audio/soundEngine';
import { getArtisanLevel, getArtisanTitle, getLevelRewards } from '../engine/artisanLevel';
import {
  CHECKIN_COSMETICS,
  canClaimToday,
  claimCheckin,
  recordCraftXp,
  type CheckinProgress,
  type CheckinReward,
} from '../engine/checkin';
import { getDailyKey, getDailyNow } from '../engine/dailyOrder';
import { COLLAR_STYLE_OPTIONS, REED_STYLE_OPTIONS } from '../data/diffuserStyles';
import type { WorkshopState } from './useWorkshopStore';

export interface CheckinSliceState {
  checkinProgress: CheckinProgress;
  isCheckinOpen: boolean;
  openCheckin: () => void;
  closeCheckin: () => void;
  /** Claims today's gift; returns it, or null if it was already claimed. */
  claimCheckin: () => CheckinReward | null;
  /** XP for a finished bottle (first few crafts each day); returns the XP granted. */
  grantCraftXp: () => number;
  markCheckinAutoOpened: (key: string) => void;
}

type SetFn = (
  partial: Partial<WorkshopState> | ((state: WorkshopState) => Partial<WorkshopState>)
) => void;
type GetFn = () => WorkshopState;

export function selectArtisanLevel(s: WorkshopState): number {
  return getArtisanLevel(s.storyProgress.xp).level;
}

export function selectCanClaimCheckin(s: WorkshopState): boolean {
  return canClaimToday(s.checkinProgress, getDailyKey(getDailyNow()));
}

export function createCheckinSlice(set: SetFn, get: GetFn, initial: CheckinProgress): CheckinSliceState {
  return {
    checkinProgress: initial,
    isCheckinOpen: false,

    openCheckin: () => {
      soundEngine.playUiClick();
      set({ isCheckinOpen: true });
    },

    closeCheckin: () => set({ isCheckinOpen: false }),

    claimCheckin: () => {
      const key = getDailyKey(getDailyNow());
      const r = claimCheckin(get().checkinProgress, key);
      if (!r) return null;
      set({ checkinProgress: r.progress });
      soundEngine.playGiftOpen();
      // Gift notice first; a level-up notice (fired by the XP change) follows it.
      get().pushStoryNotice({
        kind: 'level',
        title: `Điểm danh ngày ${r.reward.day} · +${r.reward.xp} XP`,
        body: `Bạn đã điểm danh ${r.progress.totalClaims} ngày.`,
      });
      get().grantStoryXp(r.reward.xp);
      for (const id of r.newlyUnlocked) {
        const meta = CHECKIN_COSMETICS[id];
        get().pushStoryNotice({
          kind: 'page',
          title: `Mở khóa ${meta.emoji} ${meta.labelVi}`,
          body: meta.kind === 'badge' ? 'Huy hiệu hiện cạnh tên bạn.' : 'Chọn ở mục Trang trí bình tại Bàn Pha Chế.',
        });
      }
      return r.reward;
    },

    grantCraftXp: () => {
      const key = getDailyKey(getDailyNow());
      const r = recordCraftXp(get().checkinProgress, key);
      if (r.xp <= 0) return 0;
      set({ checkinProgress: r.progress });
      get().grantStoryXp(r.xp);
      return r.xp;
    },

    markCheckinAutoOpened: (key) =>
      set((s) => ({ checkinProgress: { ...s.checkinProgress, autoOpenedKey: key } })),
  };
}

/** Notices for levels just reached: the new level, plus any title or decoration it brings. */
export function pushLevelUpNotices(get: GetFn, levels: number[]): void {
  if (levels.length === 0) return;
  const top = levels[levels.length - 1];
  const unlocks: string[] = [];
  for (const l of levels) {
    const reward = getLevelRewards(l);
    if (!reward) continue;
    if (reward.collarStyle) {
      const opt = COLLAR_STYLE_OPTIONS.find((o) => o.id === reward.collarStyle);
      if (opt) unlocks.push(`Khoen ${opt.labelVi}`);
    }
    if (reward.reedStyle) {
      const opt = REED_STYLE_OPTIONS.find((o) => o.id === reward.reedStyle);
      if (opt) unlocks.push(opt.labelVi);
    }
  }
  soundEngine.playMissionComplete();
  get().pushStoryNotice({
    kind: 'rank',
    title: `🎉 Lên Cấp ${top} · ${getArtisanTitle(top)}`,
    body: unlocks.length
      ? `Mở khóa: ${unlocks.join(', ')}. Chọn ở mục Trang trí bình tại Bàn Pha Chế.`
      : 'Tiếp tục pha bình, nhận đơn và điểm danh để lên cấp.',
  });
}
