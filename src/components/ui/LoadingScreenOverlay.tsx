import { useWorkshopStore } from '../../store/useWorkshopStore';

export function LoadingScreenOverlay() {
  const isTransitioningArea = useWorkshopStore((s) => s.isTransitioningArea);
  const loadingTipIndex = useWorkshopStore((s) => s.loadingTipIndex);

  return (
    <div
      aria-hidden={!isTransitioningArea}
      className={`fixed inset-0 z-[65] overflow-hidden bg-gradient-to-b from-[#FFF8F0] via-[#FFF1E0] to-[#FDE4C8] select-none transition-opacity ease-out ${
        isTransitioningArea
          ? 'opacity-100 pointer-events-auto duration-300'
          : 'opacity-0 pointer-events-none duration-500'
      }`}
    >
      {/* Subtle sunlit radial center glow matching the Title Screen */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 48%, rgba(255,253,248,0.9) 0%, rgba(255,237,213,0.45) 45%, rgba(253,228,200,0) 75%)',
        }}
      />

      <div
        className={`relative w-full min-h-full flex flex-col items-center justify-center gap-5 px-6 transition-transform duration-500 ease-out ${
          isTransitioningArea ? 'scale-100' : 'scale-95'
        }`}
      >
        {/* Compact Centered Mascot with Rotating Miyako-Orange Loader Ring */}
        <div className="relative w-36 h-36 sm:w-40 sm:h-40 flex items-center justify-center">
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-4 border-orange-200/60 border-t-[#F97316] border-b-[#FB923C] animate-spin"
          />
          <img
            src="/title-mascot-cutout.png"
            alt=""
            draggable={false}
            className="relative w-28 h-28 sm:w-32 sm:h-32 object-contain drop-shadow-[0_10px_18px_rgba(249,115,22,0.22)] animate-float-slow pointer-events-none"
          />
        </div>

        {/* Clean Progress Bar Directly Below the Mascot */}
        <div className="w-56 sm:w-64 h-3 rounded-full bg-white/90 border border-orange-200/90 p-0.5 shadow-md overflow-hidden">
          <div
            key={loadingTipIndex}
            className={`h-full rounded-full bg-gradient-to-r from-[#FDE68A] via-[#FB923C] to-[#F97316] ${
              isTransitioningArea ? 'animate-loading-bar' : 'w-full'
            }`}
          />
        </div>
      </div>
    </div>
  );
}
