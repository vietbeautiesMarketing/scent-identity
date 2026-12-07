import { Play } from 'lucide-react';
import { useCallback } from 'react';
import { soundEngine } from '../../../audio/soundEngine';
import { useWorkshopStore } from '../../../store/useWorkshopStore';

export function StartScreenOverlay() {
  const gamePhase = useWorkshopStore((s) => s.gamePhase);
  const startGame = useWorkshopStore((s) => s.startGame);

  const handlePlay = useCallback(() => {
    soundEngine.unlockAndStart();
    soundEngine.playUiClick();
    startGame();
  }, [startGame]);

  if (gamePhase !== 'title') return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto backdrop-blur-[3px] bg-gradient-to-b from-[#FFF8F0]/80 via-[#FFF1E0]/58 to-[#FDE4C8]/45 select-none pointer-events-auto">
      {/* Subtle sunlit radial center glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 48%, rgba(255,248,240,0.78) 0%, rgba(255,237,213,0.28) 42%, rgba(255,248,240,0) 75%)',
        }}
      />

      <div className="relative w-full min-h-full px-6 py-8 flex flex-col items-center justify-center text-center">
        <div className="inline-flex items-center gap-2.5 rounded-full bg-[#1E1726] px-5 py-2 shadow-md border border-orange-300/30">
          <span className="w-2.5 h-2.5 rounded-full bg-[#FB923C] shadow-[0_0_8px_#FB923C]" />
          <span className="text-xs sm:text-sm font-extrabold uppercase tracking-[0.2em] text-white">
            MIYAKO HOME • SCENT STUDIO
          </span>
        </div>

        <h1 className="mt-8 sm:mt-10 font-black uppercase tracking-normal leading-none whitespace-nowrap text-[clamp(44px,6.5vw,96px)] relative inline-block">
          <span
            aria-hidden="true"
            className="absolute inset-0 text-[#FFFDF9] translate-y-[4px]"
            style={{
              WebkitTextStroke: '10px #FFFDF9',
              filter: 'drop-shadow(0 8px 20px rgba(249,115,22,0.22))',
            }}
          >
            MIYAKO HOME
          </span>
          <span className="relative bg-gradient-to-b from-[#FB923C] via-[#F97316] to-[#EA580C] bg-clip-text text-transparent">
            MIYAKO HOME
          </span>
        </h1>

        <div className="mt-11 sm:mt-14 w-full max-w-[320px]">
          <button
            type="button"
            onClick={handlePlay}
            className="group relative w-full overflow-hidden flex items-center justify-center gap-3 rounded-2xl bg-gradient-to-b from-[#FB923C] to-[#F97316] px-8 py-4 text-xl font-black uppercase tracking-wider text-white border border-orange-300/70 shadow-[0_6px_0_#C2410C,0_16px_32px_rgba(249,115,22,0.38)] hover:brightness-105 active:translate-y-1 active:shadow-[0_2px_0_#C2410C,0_8px_18px_rgba(249,115,22,0.32)] transition-all"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-4 top-1 h-2.5 rounded-full bg-white/30"
            />
            <Play className="w-6 h-6 fill-white transition-transform group-hover:scale-110" />
            Play
          </button>
        </div>
      </div>
    </div>
  );
}
