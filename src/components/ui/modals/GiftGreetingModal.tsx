import { Gift, Sparkles, X } from 'lucide-react';
import { useEscapeClose } from '../../../hooks/useEscapeClose';
import { getGreetingYear, getSeason } from '../../../engine/season';
import { useDayKey } from '../../../hooks/useSeason';
import { useWorkshopStore } from '../../../store/useWorkshopStore';

export function GiftGreetingModal() {
  const isGiftCardOpen = useWorkshopStore((s) => s.isGiftCardOpen);
  const setGiftCardOpen = useWorkshopStore((s) => s.setGiftCardOpen);
  const playerName = useWorkshopStore((s) => s.playerName);

  const dayKey = useDayKey();
  const year = getGreetingYear(dayKey);
  const isTet = getSeason(dayKey) === 'tet';

  useEscapeClose(isGiftCardOpen, () => setGiftCardOpen(false));

  if (!isGiftCardOpen) return null;

  const displayName = playerName.trim() || 'bạn';

  return (
    <div
      role="dialog"
      aria-label={`Thiệp chúc mừng ngày mới và năm ${year}`}
      onClick={() => setGiftCardOpen(false)}
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#1C1626]/50 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-[28px] bg-[#FFFDF9] border-2 border-orange-200/90 shadow-2xl overflow-hidden animate-scene-pop-in"
      >
        {/* Festive Miyako Header */}
        <div className="bg-gradient-to-r from-[#1C1626] via-[#2B2138] to-[#1C1626] px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-[#FB923C] to-[#F97316] flex items-center justify-center text-white shadow-md shrink-0">
              <Gift className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase tracking-widest text-[#FDBA74]">
                QUÀ TẶNG MIYAKO HOME • {year}
              </p>
              <h2 className="text-sm font-black text-white truncate">
                {isTet ? `Chúc Xuân ${year} An Khang!` : `Chúc Mừng Ngày Mới & Năm ${year} Trọn Vẹn!`}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setGiftCardOpen(false)}
            aria-label="Đóng thiệp chúc mừng"
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Greeting Card Body */}
        <div className="p-5 sm:p-6 space-y-4">
          <div className="rounded-3xl bg-gradient-to-br from-[#FFF7ED] via-[#FFFBEB] to-[#FCE7F3]/60 border border-orange-200/80 p-4 sm:p-5 space-y-3 text-center">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-extrabold text-[#C2410C] shadow-sm border border-orange-100">
              <Sparkles className="w-3.5 h-3.5 text-[#F97316]" />
              <span>Gửi đến {displayName}</span>
            </div>

            <p className="text-sm sm:text-[15px] font-extrabold text-[#1E1726] leading-relaxed">
              Chào ngày mới thật nhiều năng lượng tích cực! ✨
            </p>

            <p className="text-xs sm:text-[13px] text-stone-700 leading-relaxed">
              Chúc năm {year} của <strong>{displayName}</strong> sẽ là một năm thật{' '}
              <strong className="text-[#C2410C]">trọn vẹn, bình an và ngập tràn niềm vui</strong>.
              Mong mỗi ngày thức dậy đều dịu dàng như nốt hương bạn yêu thích, mọi dự định đều hanh
              thông và luôn rạng rỡ hạnh phúc!
            </p>

            <p className="text-[11px] font-bold text-stone-500 pt-1">
              🎁 Chúc mừng năm mới {year} • Miyako Home Studio
            </p>
          </div>

          <button
            type="button"
            onClick={() => setGiftCardOpen(false)}
            className="w-full rounded-full bg-gradient-to-r from-[#FB923C] to-[#F97316] py-3 text-xs font-black text-white shadow-md hover:brightness-105 transition"
          >
            Nhận Lời Chúc &amp; Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
