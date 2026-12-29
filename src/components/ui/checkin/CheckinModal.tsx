import { useEffect } from 'react';
import { X } from 'lucide-react';
import {
  CHECKIN_COSMETICS,
  CHECKIN_CYCLE_DAYS,
  CRAFT_XP,
  getCheckinCalendarView,
  getCheckinReward,
  getCraftXpLeftToday,
  getNextCheckinMilestone,
} from '../../../engine/checkin';
import { getArtisanLevel, getArtisanTitle } from '../../../engine/artisanLevel';
import { getDailyKey, getDailyNow } from '../../../engine/dailyOrder';
import { getTetStage } from '../../../engine/season';
import { canClaimLixi, countLixi, getTetProgressFor } from '../../../engine/tetEvent';
import { useWorkshopStore } from '../../../store/useWorkshopStore';

/** Điểm danh 7 ngày: one gift per day, missing a day never resets the calendar. */
export function CheckinModal() {
  const isOpen = useWorkshopStore((s) => s.isCheckinOpen);
  const progress = useWorkshopStore((s) => s.checkinProgress);
  const xp = useWorkshopStore((s) => s.storyProgress.xp);
  const close = useWorkshopStore((s) => s.closeCheckin);
  const claim = useWorkshopStore((s) => s.claimCheckin);
  const tetProgress = useWorkshopStore((s) => s.tetProgress);
  const openTetLoc = useWorkshopStore((s) => s.openTetLoc);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, close]);

  if (!isOpen) return null;

  const key = getDailyKey(getDailyNow());
  const view = getCheckinCalendarView(progress, key);
  const level = getArtisanLevel(xp);
  const nextMilestone = getNextCheckinMilestone(progress);
  const craftLeft = getCraftXpLeftToday(progress, key);

  return (
    <div
      role="dialog"
      aria-label="Điểm danh hằng ngày"
      onClick={close}
      className="pointer-events-auto fixed inset-0 z-[58] flex items-center justify-center bg-[#1C1626]/45 p-3"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[520px] max-h-[90dvh] overflow-y-auto rounded-[26px] bg-[#FFFDF9] border-2 border-orange-200 shadow-2xl"
      >
        <header className="sticky top-0 z-10 bg-[#1C1626] text-white px-5 py-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-[0.25em] text-orange-300">Điểm danh</p>
            <h2 className="text-lg font-black leading-tight truncate">Quà mỗi ngày ở Miyako 🎁</h2>
            <p className="text-[11px] font-semibold text-white/70">
              Cấp {level.level} · {getArtisanTitle(level.level)} · bỏ ngày không mất ô
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Đóng bảng điểm danh"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="p-4 space-y-3">
          <ol className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
            {Array.from({ length: CHECKIN_CYCLE_DAYS }, (_, i) => {
              const day = i + 1;
              const reward = getCheckinReward(view.cycleIndex, day);
              const claimed = day <= view.claimedDays;
              const isToday = view.todayDay === day;
              const isBig = day === CHECKIN_CYCLE_DAYS;
              const gift = reward.cosmetic ? CHECKIN_COSMETICS[reward.cosmetic] : null;
              return (
                <li
                  key={day}
                  aria-current={isToday ? 'date' : undefined}
                  className={`relative rounded-2xl border px-1 py-2 text-center ${
                    claimed
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : isToday
                        ? 'bg-orange-50 border-orange-400 ring-2 ring-orange-300 text-[#1E1726]'
                        : isBig
                          ? 'bg-amber-50 border-amber-300 text-[#1E1726]'
                          : 'bg-white border-stone-200 text-stone-600'
                  }`}
                >
                  <p className="text-[9.5px] font-black uppercase tracking-wider">Ngày {day}</p>
                  <p className="text-xl leading-tight my-0.5" aria-hidden>
                    {claimed ? '✅' : gift ? gift.emoji : isBig ? '🎁' : '✨'}
                  </p>
                  <p className="text-[10.5px] font-extrabold">+{reward.xp} XP</p>
                  {gift && <p className="text-[9px] font-bold leading-tight mt-0.5">{gift.labelVi}</p>}
                </li>
              );
            })}
          </ol>

          {view.todayDay ? (
            <button
              type="button"
              onClick={() => claim()}
              className="w-full rounded-2xl bg-[#F97316] hover:bg-[#EA580C] text-white font-black text-sm py-3 shadow-md transition"
            >
              Nhận quà ngày {view.todayDay}
            </button>
          ) : (
            <p className="rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-center text-[12px] font-bold py-2.5">
              Hôm nay đã nhận quà. Quay lại ngày mai nhé!
            </p>
          )}

          {getTetStage(key) > 0 && (
            <button
              type="button"
              onClick={openTetLoc}
              className="w-full rounded-2xl bg-[#FEF2F2] hover:bg-red-100 border border-red-200 px-4 py-2.5 flex items-center justify-between gap-3 text-left text-[12.5px] font-bold text-[#991B1B] transition"
            >
              <span>🧧 Lộc Tết: {countLixi(getTetProgressFor(tetProgress, key))} lộc</span>
              <span className="shrink-0 font-black">
                {canClaimLixi(tetProgress, key, 'tree') ? 'Hái hôm nay' : 'Xem'}
              </span>
            </button>
          )}

          <div className="rounded-2xl bg-[#FAF6F0] border border-stone-200 p-3 text-[11.5px] font-semibold text-stone-700 space-y-1">
            <p>
              Đã điểm danh <b className="text-[#1C1626]">{progress.totalClaims}</b> ngày
              {nextMilestone && (
                <>
                  {' '}
                  · còn {nextMilestone.total - progress.totalClaims} ngày tới{' '}
                  {CHECKIN_COSMETICS[nextMilestone.reward].emoji} {CHECKIN_COSMETICS[nextMilestone.reward].labelVi}
                </>
              )}
            </p>
            <p>
              {level.isMax
                ? 'Bạn đã đạt cấp tối đa!'
                : `XP tới Cấp ${level.level + 1}: ${level.xpIntoLevel}/${level.xpForNext}`}
            </p>
            <p>
              Pha bình hôm nay: còn {craftLeft} lượt +{CRAFT_XP} XP
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
