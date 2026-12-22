import { ZODIAC_PRODUCT_MAP } from '../data/zodiacCollection';
import {
  ALBUM_SIZE,
  countAlbumCards,
  recordAlbumCraft,
  type AlbumCraftResult,
  type AlbumProgress,
} from '../engine/zodiacAlbum';
import type { BlendEvaluation, FormulaDrop } from '../types/fragrance';
import type { WorkshopState } from './useWorkshopStore';

export interface AlbumSliceState {
  albumProgress: AlbumProgress;
  /** Files a finished diffuser into the 12-zodiac album, with its XP and notices. */
  recordAlbumCraft: (drops: FormulaDrop[], evaluation: BlendEvaluation) => AlbumCraftResult | null;
}

type SetFn = (partial: Partial<WorkshopState>) => void;
type GetFn = () => WorkshopState;

export function createAlbumSlice(set: SetFn, get: GetFn, initial: AlbumProgress): AlbumSliceState {
  return {
    albumProgress: initial,

    recordAlbumCraft: (drops, evaluation) => {
      const r = recordAlbumCraft(get().albumProgress, drops, evaluation.vibeVector);
      if (!r) return null;
      set({ albumProgress: r.progress });
      const zodiac = ZODIAC_PRODUCT_MAP[r.zodiacId];
      const stars = '★'.repeat(r.stars) + '☆'.repeat(3 - r.stars);
      if (r.isNewCard) {
        get().pushStoryNotice({
          kind: 'page',
          title: `Thẻ mới: ${zodiac.symbol} ${zodiac.nameVi} ${stars}`,
          body: `${countAlbumCards(r.progress)}/${ALBUM_SIZE} cung · +${r.xp} XP. Xem trong Sổ Hương, mục 12 Cung.`,
        });
      } else if (r.isMoreStars) {
        get().pushStoryNotice({ kind: 'page', title: `${zodiac.symbol} ${zodiac.nameVi} lên ${stars}` });
      }
      if (r.milestone) {
        get().pushStoryNotice({
          kind: 'level',
          title: `${r.milestone.emoji} Mốc ${r.milestone.cards} thẻ: ${r.milestone.labelVi}`,
          body: r.milestone.xp ? undefined : 'Chọn ở mục Trang trí bình tại Bàn Pha Chế.',
        });
      }
      if (r.xp > 0) get().grantStoryXp(r.xp);
      return r;
    },
  };
}
