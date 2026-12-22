import { DoorOpen, Sparkles, X } from 'lucide-react';
import { useEscapeClose } from '../../../hooks/useEscapeClose';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { StudioDoorCinematic3D } from './StudioDoorCinematic3D';

export function StudioEntryReadyModal() {
  const isStudioEntryPromptOpen = useWorkshopStore((s) => s.isStudioEntryPromptOpen);
  const isStudioDoorOpening = useWorkshopStore((s) => s.isStudioDoorOpening);
  const cancelStudioEntryPrompt = useWorkshopStore((s) => s.cancelStudioEntryPrompt);
  const confirmEnterStudioWithGlow = useWorkshopStore((s) => s.confirmEnterStudioWithGlow);
  const playerName = useWorkshopStore((s) => s.playerName);

  useEscapeClose(isStudioEntryPromptOpen, cancelStudioEntryPrompt);

  const displayName = playerName.trim() || 'bạn';

  return (
    <>
      {/* 1. First-Time Ready Confirmation Popup */}
      {isStudioEntryPromptOpen && (
        <div
          role="dialog"
          aria-label="Sẵn sàng vào Studio pha chế mùi hương"
          onClick={cancelStudioEntryPrompt}
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#1C1626]/55 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[28px] bg-[#FFFDF9] border-2 border-orange-200/90 shadow-2xl overflow-hidden animate-scene-pop-in"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-[#1C1626] via-[#2B2138] to-[#1C1626] px-5 py-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-[#FB923C] to-[#F97316] flex items-center justify-center text-white shadow-md shrink-0">
                  <DoorOpen className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-black uppercase tracking-widest text-[#FDBA74]">
                    CÁNH CỬA MIYAKO HOME STUDIO
                  </p>
                  <h2 className="text-sm font-black text-white truncate">
                    Bước Vào Thế Giới Chế Tác Hương
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={cancelStudioEntryPrompt}
                aria-label="Đóng thông báo vào Studio"
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 sm:p-6 space-y-4">
              <div className="rounded-3xl bg-gradient-to-br from-[#FFF7ED] via-[#FFFBEB] to-[#FCE7F3]/50 border border-orange-200/80 p-4 space-y-2.5 text-center">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-extrabold text-[#C2410C] shadow-sm border border-orange-100">
                  <Sparkles className="w-3.5 h-3.5 text-[#F97316]" />
                  <span>Chào {displayName}!</span>
                </div>

                <h3 className="text-base font-black text-[#1E1726] leading-snug">
                  Bạn đã sẵn sàng pha chế mùi hương của riêng mình chưa?
                </h3>

                <p className="text-xs sm:text-[13px] text-stone-700 leading-relaxed">
                  Phía sau cánh cửa này là <strong>Kệ 48 tinh dầu nguyên bản</strong>, bàn pha chế
                  chuyên sâu và bộ sưu tập <strong>12 Cung Hoàng Đạo</strong> đang chờ bạn tự tay
                  phối trộn nên bình khuếch tán độc bản của mình!
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-2">
                <button
                  type="button"
                  onClick={cancelStudioEntryPrompt}
                  className="w-full sm:w-auto flex-1 rounded-full bg-stone-100 hover:bg-stone-200 px-4 py-2.5 text-xs font-extrabold text-stone-700 transition"
                >
                  Chưa, dạo vườn thêm chút
                </button>
                <button
                  type="button"
                  onClick={confirmEnterStudioWithGlow}
                  className="tutorial-glow-ring w-full sm:w-auto flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#FB923C] to-[#F97316] px-4 py-2.5 text-xs font-black text-white shadow-md hover:brightness-105 transition"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Sẵn sàng! Mở cửa vào Studio</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. True 3D Dazzling Double-Door Opening Cinematic */}
      {isStudioDoorOpening && <StudioDoorCinematic3D />}
    </>
  );
}
