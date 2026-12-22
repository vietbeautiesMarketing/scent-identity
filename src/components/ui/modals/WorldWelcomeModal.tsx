import { ChevronRight, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import { soundEngine } from '../../../audio/soundEngine';
import { useEscapeClose } from '../../../hooks/useEscapeClose';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { GuidePortrait3D } from './GuidePortrait3D';

export function WorldWelcomeModal() {
  const isWorldWelcomeOpen = useWorkshopStore((s) => s.isWorldWelcomeOpen);
  const closeWorldWelcome = useWorkshopStore((s) => s.closeWorldWelcome);
  const playerName = useWorkshopStore((s) => s.playerName);
  const [step, setStep] = useState<0 | 1>(0);

  useEscapeClose(isWorldWelcomeOpen, closeWorldWelcome);

  if (!isWorldWelcomeOpen) return null;

  const displayName = playerName.trim() || 'bạn';

  return (
    <div
      role="dialog"
      aria-label="Chào mừng đến với thế giới Miyako Home"
      onClick={closeWorldWelcome}
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#1C1626]/55 p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[92vh] rounded-[28px] bg-[#FFFDF9] border-2 border-orange-200/90 shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-[0.92fr_1.18fr] animate-scene-pop-in"
      >
        {/* Left: Standing & Talking 3D Mascot_Guide */}
        <GuidePortrait3D isGreeting={step === 0} />

        {/* Right: Warm Welcome Story */}
        <div className="p-4 sm:p-6 flex flex-col justify-between gap-4 overflow-y-auto">
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-orange-100">
              <div className="flex items-center gap-2 min-w-0">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#1C1626] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#FB923C] shrink-0">
                  <Sparkles className="w-3 h-3" />
                  Chuyên Viên Miyako
                </span>
                <span className="text-[11px] font-bold text-stone-500 truncate">
                  Lời chào đầu tiên
                </span>
              </div>
              <button
                type="button"
                onClick={closeWorldWelcome}
                aria-label="Đóng lời chào"
                className="w-7 h-7 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-600 transition shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {step === 0 ? (
              <div className="space-y-3">
                <h2 className="text-base sm:text-lg font-black text-[#1E1726]">
                  Chào mừng {displayName} đến với Thế Giới Miyako Home! ✨
                </h2>
                <div className="rounded-3xl bg-gradient-to-br from-[#FFF7ED] to-[#FFFDF9] border border-orange-200/80 p-4 space-y-2.5 text-xs sm:text-[13px] font-medium text-[#1E1726] leading-relaxed">
                  <p>
                    Rất vui được gặp bạn và <strong>cảm ơn bạn thật nhiều vì đã ghé thăm</strong>{' '}
                    không gian trải nghiệm của Miyako Home hôm nay!
                  </p>
                  <p>
                    Thế giới nhỏ này là <strong>khu vườn hương thơm &amp; studio chế tác</strong>{' '}
                    — nơi bạn có thể thư giãn giữa thiên nhiên, trò chuyện cùng mọi người và tự tay
                    tạo nên bình tinh dầu khuếch tán mang dấu ấn riêng của chính mình.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <h2 className="text-base sm:text-lg font-black text-[#1E1726]">
                  Ở đây có gì chờ bạn khám phá? 🌿
                </h2>
                <div className="rounded-3xl bg-gradient-to-br from-[#FFF7ED] to-[#FFFDF9] border border-orange-200/80 p-4 space-y-2 text-xs sm:text-[13px] font-medium text-[#1E1726] leading-relaxed">
                  <p>
                    • <strong>Ngoài Sân Vườn:</strong> Dạo bước ngắm hồ cá Koi, nô đùa cùng chú chó
                    Mo Mo, mèo Bột và trò chuyện cùng Chị Nhã, Chị Nhi, Hoàng.
                  </p>
                  <p>
                    • <strong>Bên Trong Studio:</strong> Khám phá 48 nốt tinh dầu nguyên bản, tự tay
                    pha bình khuếch tán độc bản và tìm mùi hương 12 Cung Hoàng Đạo hợp gu nhất.
                  </p>
                  <p className="text-[#C2410C] font-bold pt-1">
                    Một lần nữa cảm ơn bạn đã ghé chơi, chúc bạn có những phút giây thật vui và thư
                    thái nhé!
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-orange-100 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              {[0, 1].map((idx) => (
                <span
                  key={idx}
                  className={`h-1.5 rounded-full transition-all ${
                    step === idx ? 'w-5 bg-[#F97316]' : 'w-2 bg-stone-300'
                  }`}
                />
              ))}
            </div>

            {step === 0 ? (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playChatPop();
                  setStep(1);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1C1626] text-white px-4 py-2.5 text-xs font-extrabold hover:brightness-110 transition"
              >
                <span>Nơi đây có gì thú vị nhỉ?</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={closeWorldWelcome}
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#FB923C] to-[#F97316] text-white px-5 py-2.5 text-xs font-black shadow-md hover:brightness-105 transition"
              >
                <span>Cảm ơn, bắt đầu khám phá ngay!</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
