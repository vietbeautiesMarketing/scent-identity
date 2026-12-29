import { X } from 'lucide-react';
import { MAIN_FAMILY_MAP } from '../../../data/wheelConfig';
import { getTetStage, getTetYear } from '../../../engine/season';
import {
  canClaimLixi,
  countLixi,
  getTetFortune,
  getTetProgressFor,
  TET_LIXI_XP,
  TET_MILESTONES,
} from '../../../engine/tetEvent';
import { useEscapeClose } from '../../../hooks/useEscapeClose';
import { useDayKey } from '../../../hooks/useSeason';
import { useWorkshopStore } from '../../../store/useWorkshopStore';

const LAST_MILESTONE = TET_MILESTONES[TET_MILESTONES.length - 1].lixi;

/** Cây Lộc: today's lì xì with a wish and a lucky oil, plus the season's milestones. */
export function TetLocModal() {
  const isOpen = useWorkshopStore((s) => s.isTetLocOpen);
  const saved = useWorkshopStore((s) => s.tetProgress);
  const close = useWorkshopStore((s) => s.closeTetLoc);
  const claim = useWorkshopStore((s) => s.claimTetLixi);
  const blend = useWorkshopStore((s) => s.blendWithLuckyNote);
  const checkFamilyUnlocked = useWorkshopStore((s) => s.checkFamilyUnlocked);
  const dayKey = useDayKey();
  useEscapeClose(isOpen, close);

  if (!isOpen || getTetStage(dayKey) === 0) return null;

  const progress = getTetProgressFor(saved, dayKey);
  const lixi = countLixi(progress);
  const canPick = canClaimLixi(progress, dayKey, 'tree');
  const canOrder = canClaimLixi(progress, dayKey, 'order');
  const { wish, note } = getTetFortune(dayKey, checkFamilyUnlocked);

  return (
    <div
      role="dialog"
      aria-label="Hái Lộc Đầu Xuân"
      onClick={close}
      className="pointer-events-auto fixed inset-0 z-[58] flex items-center justify-center bg-[#1C1626]/45 p-3"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[420px] max-h-[90dvh] overflow-y-auto rounded-[26px] bg-[#FFFDF9] border-2 border-red-200 shadow-2xl"
      >
        <header className="sticky top-0 z-10 bg-[#B91C1C] text-white px-5 py-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-black leading-tight">Hái Lộc Đầu Xuân 🧧</h2>
            <p className="text-[11.5px] font-semibold text-amber-100">
              Tết {getTetYear(dayKey)} · bạn có {lixi} lộc
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Đóng bảng hái lộc"
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="p-4 space-y-3 text-studio-ink">
          {canPick ? (
            <button
              type="button"
              onClick={() => claim('tree')}
              className="group w-full rounded-2xl bg-gradient-to-b from-[#DC2626] to-[#B91C1C] px-4 py-6 text-center text-white shadow-md border-2 border-amber-300"
            >
              <span className="block text-5xl transition-transform group-hover:-translate-y-1" aria-hidden>
                🧧
              </span>
              <span className="mt-2 block text-base font-black">Mở lì xì hôm nay</span>
              <span className="block text-[12px] font-bold text-amber-100">+{TET_LIXI_XP} XP và một lời chúc</span>
            </button>
          ) : (
            <div className="rounded-2xl bg-[#FEF2F2] border border-red-200 px-4 py-4 text-center">
              <p className="text-[15px] font-black leading-snug text-[#991B1B]">“{wish}”</p>
              <p className="mt-3 text-[12px] font-semibold text-stone-600">Nốt hương may mắn hôm nay</p>
              <p className="mt-0.5 inline-flex items-center gap-2 text-sm font-black">
                <span
                  className="w-4 h-4 rounded-full border border-black/10"
                  style={{ backgroundColor: note.colorHex }}
                  aria-hidden
                />
                {note.nameVi}
                <span className="font-bold text-stone-500">· {MAIN_FAMILY_MAP[note.family].labelVi}</span>
              </p>
              <button
                type="button"
                onClick={blend}
                className="mt-3 w-full rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white font-black text-sm py-2.5 transition"
              >
                Pha với nốt này
              </button>
            </div>
          )}

          <div>
            <div className="h-2 rounded-full bg-red-100 overflow-hidden" aria-hidden>
              <div
                className="h-full rounded-full bg-[#DC2626] transition-[width] duration-500"
                style={{ width: `${Math.min(100, (lixi / LAST_MILESTONE) * 100)}%` }}
              />
            </div>
            <ul className="mt-2 grid grid-cols-3 gap-1.5">
              {TET_MILESTONES.map((m) => {
                const done = progress.unlocked.includes(m.id);
                return (
                  <li
                    key={m.id}
                    className={`rounded-xl border px-1.5 py-2 text-center ${
                      done ? 'bg-emerald-50 border-emerald-200' : 'bg-white border-stone-200'
                    }`}
                  >
                    <p className="text-xl leading-tight" aria-hidden>
                      {m.emoji}
                    </p>
                    <p className="text-[11px] font-extrabold leading-tight">{m.labelVi}</p>
                    <p className={`text-[11px] font-bold ${done ? 'text-emerald-700' : 'text-stone-500'}`}>
                      {done ? 'Đã mở' : `${m.lixi} lộc`}
                    </p>
                  </li>
                );
              })}
            </ul>
          </div>

          <p className="rounded-xl bg-[#FAF6F0] border border-stone-200 px-3 py-2.5 text-[12px] font-semibold text-stone-700">
            {canOrder
              ? 'Làm xong Đơn Hàng Hôm Nay để nhận thêm 1 lộc.'
              : canPick
                ? 'Đã nhận lộc từ đơn hàng hôm nay.'
                : 'Hôm nay đã nhận đủ 2 lộc. Mai quay lại nhé!'}
          </p>
        </div>
      </div>
    </div>
  );
}
