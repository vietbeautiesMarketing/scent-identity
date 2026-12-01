import { useWorkshopStore } from '../../store/useWorkshopStore';

const LOADING_TIPS = [
  'Mẹo Miyako Home: Bấm "Test Hương Que Giấy Blotter" ở Bàn Điều Chế để xem tầng hương & gợi ý không gian!',
  'Bao bì pha lê cải tiến của Miyako Home trong suốt tựa thủy tinh cao cấp, nhưng siêu nhẹ và chống rơi vỡ.',
  'Chọn 3 que cho góc bàn làm việc, 5 que cho boutique/phòng ngủ, hoặc 7 que để tỏa hương khắp sảnh lớn.',
  'Bạn có thể ngồi chill trên các băng ghế ngoài vườn cùng Trà Sữa, Gió Mát và Mochi trước khi bước vào Studio.',
  'Phối các nốt mùi liền kề hoặc tam giác đều trên Vòng Tròn Hương Thơm để đạt độ hòa quyện cao nhất!',
];

export function LoadingScreenOverlay() {
  const isTransitioningArea = useWorkshopStore((s) => s.isTransitioningArea);
  const loadingDestination = useWorkshopStore((s) => s.loadingDestination);
  const transitionLabel = useWorkshopStore((s) => s.transitionLabel);
  const loadingSubtitle = useWorkshopStore((s) => s.loadingSubtitle);
  const loadingTipIndex = useWorkshopStore((s) => s.loadingTipIndex);

  if (!isTransitioningArea) return null;

  const tip = LOADING_TIPS[loadingTipIndex % LOADING_TIPS.length];
  const artSrc =
    loadingDestination === 'interior'
      ? '/loading-studio-art.png'
      : '/loading-garden-art.png';

  return (
    <div className="fixed inset-0 z-[65] overflow-hidden bg-[#18A5B8] select-none pointer-events-auto">
      {/* Full-Bleed Destination 2D Cartoon Key Visual */}
      <img
        src={artSrc}
        alt={transitionLabel}
        draggable={false}
        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
      />

      {/* Sleek Bottom Scrim for Sharp Text Readability */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none bg-gradient-to-t from-[#161022]/90 via-[#161022]/30 to-transparent"
      />

      {/* Compact Top-Right Brand Mark */}
      <div className="fixed top-4 right-5 sm:top-5 sm:right-8 z-10 pointer-events-none text-right">
        <p className="text-xs font-black uppercase tracking-wider text-[#FB923C] drop-shadow">
          MIYAKO HOME
        </p>
        <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-white/95 drop-shadow">
          ĐỘC BẢN - CHUYÊN SÂU
        </p>
      </div>

      {/* Bottom HUD Loading Bar Dock */}
      <div className="fixed bottom-0 inset-x-0 z-10 px-5 sm:px-10 pb-5 sm:pb-7 pt-10 flex flex-col gap-2.5 max-w-4xl mx-auto">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="miyako-title text-base sm:text-xl drop-shadow">
              {transitionLabel}
            </p>
            <p className="miyako-subtitle text-[10px] sm:text-xs mt-0.5 drop-shadow">
              {loadingSubtitle}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1C1626]/90 border border-orange-400/50 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#FB923C] shadow animate-pulse">
            ĐANG TẢI...
          </span>
        </div>

        {/* Glowing Miyako Orange Progress Bar */}
        <div className="h-3 w-full rounded-full bg-[#1C1626]/80 border border-orange-300/45 p-0.5 shadow-lg overflow-hidden">
          <div
            key={loadingTipIndex}
            className="h-full rounded-full bg-gradient-to-r from-[#FDE68A] via-[#FB923C] to-[#F97316] animate-loading-bar"
          />
        </div>

        <p className="text-xs sm:text-[13px] font-semibold text-white/95 drop-shadow leading-snug">
          💡 {tip}
        </p>
      </div>
    </div>
  );
}
