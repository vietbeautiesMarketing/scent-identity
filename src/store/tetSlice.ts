import { soundEngine } from '../audio/soundEngine';
import { getDailyKey, getDailyNow } from '../engine/dailyOrder';
import { TET_STAGE_NEWS } from '../engine/season';
import {
  claimLixi,
  getTetFortune,
  getUnseenTetStage,
  markTetStageSeen,
  TET_LIXI_XP,
  type TetClaimResult,
  type TetLixiSource,
  type TetProgress,
} from '../engine/tetEvent';
import { trackEvent } from '../utils/analytics';
import type { WorkshopState } from './useWorkshopStore';

export interface TetSliceState {
  tetProgress: TetProgress;
  isTetLocOpen: boolean;
  isNearLocTree: boolean;
  setNearLocTree: (near: boolean) => void;
  openTetLoc: () => void;
  closeTetLoc: () => void;
  /** Takes today's lì xì from `source`; null if already taken or out of season. */
  claimTetLixi: (source: TetLixiSource) => TetClaimResult | null;
  /** Puts today's lucky oil on the tray and heads to the bench. */
  blendWithLuckyNote: () => void;
  announceTetStage: () => void;
}

type SetFn = (partial: Partial<WorkshopState>) => void;
type GetFn = () => WorkshopState;

export function createTetSlice(set: SetFn, get: GetFn, initial: TetProgress): TetSliceState {
  const today = () => getDailyKey(getDailyNow());

  return {
    tetProgress: initial,
    isTetLocOpen: false,
    isNearLocTree: false,

    setNearLocTree: (isNearLocTree) => set({ isNearLocTree }),

    openTetLoc: () => {
      soundEngine.playUiClick();
      set({ isTetLocOpen: true, isCheckinOpen: false });
    },

    closeTetLoc: () => set({ isTetLocOpen: false }),

    claimTetLixi: (source) => {
      const r = claimLixi(get().tetProgress, today(), source);
      if (!r) return null;
      set({ tetProgress: r.progress });
      if (source === 'tree') soundEngine.playTetMelody();
      get().pushStoryNotice({
        kind: 'level',
        title: `🧧 Lộc thứ ${r.lixi} · +${TET_LIXI_XP} XP`,
        body: source === 'order' ? 'Lộc Tết cho đơn hàng hôm nay.' : undefined,
      });
      get().grantStoryXp(TET_LIXI_XP);
      for (const m of r.newlyUnlocked) {
        get().pushStoryNotice({
          kind: 'page',
          title: `Mở khóa ${m.emoji} ${m.labelVi}`,
          body:
            m.collarStyle || m.reedStyle
              ? 'Chọn ở mục Trang trí bình tại Bàn Pha Chế.'
              : 'Huy hiệu hiện cạnh tên bạn.',
        });
      }
      trackEvent('tet_loc_claimed', { source, total: r.lixi });
      return r;
    },

    blendWithLuckyNote: () => {
      const s = get();
      const { note } = getTetFortune(today(), s.checkFamilyUnlocked);
      set({ isTetLocOpen: false });
      s.addNoteToTray(note.id);
      if (!get().drops.some((d) => d.noteId === note.id)) {
        s.pushStoryNotice({
          kind: 'info',
          title: 'Khay đã đủ 3 tinh dầu',
          body: `Bỏ bớt một lọ rồi thêm ${note.nameVi} ở kệ nhé.`,
        });
        return;
      }
      if (s.sceneArea === 'interior') {
        s.goToZone('bench');
      } else {
        s.pushStoryNotice({
          kind: 'info',
          title: `Đã đặt ${note.nameVi} vào khay`,
          body: 'Vào Studio và tới Bàn Pha Chế để pha.',
        });
      }
    },

    announceTetStage: () => {
      const key = today();
      const stage = getUnseenTetStage(get().tetProgress, key);
      if (!stage) return;
      set({ tetProgress: markTetStageSeen(get().tetProgress, key) });
      get().pushStoryNotice({ kind: 'info', ...TET_STAGE_NEWS[stage] });
    },
  };
}
