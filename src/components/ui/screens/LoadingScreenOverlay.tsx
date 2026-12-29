import { Gift, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { soundEngine } from '../../../audio/soundEngine';
import { getSeason, type Season } from '../../../engine/season';
import { useDayKey } from '../../../hooks/useSeason';
import { useWorkshopStore } from '../../../store/useWorkshopStore';

const INTRO_DURATION_MS = 8200;

interface LoadingBeat {
  id: number;
  pillLabel: string;
  title: string;
  subtitle: string;
}

const GARDEN_BEAT: Record<Season, { pillLabel: string; title: string; icons: [string, string] }> = {
  christmas: { pillLabel: '🎄 Sân Vườn', title: 'Dạo Sân Vườn Noel', icons: ['🎄', '❄️'] },
  tet: { pillLabel: '🏮 Sân Vườn', title: 'Dạo Vườn Đón Tết', icons: ['🏮', '🌸'] },
  none: { pillLabel: '🌿 Sân Vườn', title: 'Dạo Sân Vườn Miyako', icons: ['🌿', '✨'] },
};

const LOADING_BEATS: LoadingBeat[] = [
  {
    id: 0,
    ...GARDEN_BEAT.none,
    subtitle: 'WASD / Joystick di chuyển • Space để nhảy',
  },
  {
    id: 1,
    pillLabel: '🧪 Pha Hương',
    title: 'Tự Tay Pha 48 Nốt Hương',
    subtitle: 'Chọn tầng hương Đầu – Giữa – Cuối của riêng bạn',
  },
  {
    id: 2,
    pillLabel: '🎁 Mở Quà',
    title: 'Bốc Quà & 12 Cung',
    subtitle: 'Hoàn thành bình hương để mở ưu đãi bí ẩn',
  },
];

const TRANSITION_TIPS = [
  'Nhấn Space để nhảy lên bàn pha chế hoặc ghế ngồi nhé!',
  'Chạm lọ tinh dầu trên kệ để thêm vào khay thử hương.',
  'Cắm que khuếch tán & chọn màu lọ để tạo dấu ấn riêng.',
  'Mở Khám Phá 12 Cung ở góc phải để tìm mùi hợp bản mệnh.',
];

const AMBIENT_SPARKS = [
  { top: '14%', left: '16%', size: 10, delay: '0s', kind: 'gold' },
  { top: '24%', left: '82%', size: 12, delay: '0.7s', kind: 'snow' },
  { top: '38%', left: '10%', size: 8, delay: '1.3s', kind: 'snow' },
  { top: '68%', left: '14%', size: 11, delay: '0.4s', kind: 'gold' },
  { top: '76%', left: '84%', size: 10, delay: '1.1s', kind: 'gold' },
  { top: '54%', left: '88%', size: 9, delay: '1.7s', kind: 'snow' },
  { top: '18%', left: '54%', size: 7, delay: '0.9s', kind: 'gold' },
  { top: '82%', left: '42%', size: 8, delay: '1.5s', kind: 'snow' },
] as const;

export function LoadingScreenOverlay() {
  const isTransitioningArea = useWorkshopStore((s) => s.isTransitioningArea);
  const loadingMode = useWorkshopStore((s) => s.loadingMode);
  const isIntroReady = useWorkshopStore((s) => s.isIntroReady);
  const transitionLabel = useWorkshopStore((s) => s.transitionLabel);
  const loadingSubtitle = useWorkshopStore((s) => s.loadingSubtitle);
  const loadingTipIndex = useWorkshopStore((s) => s.loadingTipIndex);
  const dismissIntroLoading = useWorkshopStore((s) => s.dismissIntroLoading);

  const season = getSeason(useDayKey());
  const beats = LOADING_BEATS.map((b) => (b.id === 0 ? { ...b, ...GARDEN_BEAT[season] } : b));

  const [progress, setProgress] = useState(0);
  const [manualBeat, setManualBeat] = useState<number | null>(null);

  const isIntroMode = loadingMode === 'intro';

  useEffect(() => {
    if (!isTransitioningArea || !isIntroMode) {
      setProgress(0);
      setManualBeat(null);
      return;
    }

    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const linear = Math.min(1, elapsed / INTRO_DURATION_MS);
      // Smooth gentle progress 0 -> 100 so each of the 3 beats is comfortable to read
      const eased = 1 - Math.pow(1 - linear, 1.1);
      setProgress(Math.round(eased * 100));
      if (linear < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isTransitioningArea, isIntroMode]);

  useEffect(() => {
    if (!isTransitioningArea || !isIntroMode || !isIntroReady) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        dismissIntroLoading();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isTransitioningArea, isIntroMode, isIntroReady, dismissIntroLoading]);

  const autoBeat = progress < 34 ? 0 : progress < 68 ? 1 : 2;
  const activeBeatIdx = manualBeat ?? autoBeat;
  const activeBeat = beats[activeBeatIdx];

  if (!isIntroMode) {
    const tip = TRANSITION_TIPS[loadingTipIndex % TRANSITION_TIPS.length];
    return (
      <div
        aria-hidden={!isTransitioningArea}
        className={`fixed inset-0 z-[65] overflow-hidden bg-gradient-to-b from-[#FFF9F2] via-[#FFF0DE] to-[#FDE2C4] select-none transition-opacity ease-out ${
          isTransitioningArea
            ? 'opacity-100 pointer-events-auto duration-300'
            : 'opacity-0 pointer-events-none duration-500'
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 overflow-hidden"
          style={{
            backgroundImage:
              'radial-gradient(circle at 50% 45%, rgba(255,253,248,0.92) 0%, rgba(255,237,213,0.45) 45%, rgba(253,228,200,0) 75%)',
          }}
        />
        <div
          className={`relative w-full h-full px-6 flex flex-col items-center justify-center text-center transition-transform duration-500 ease-out ${
            isTransitioningArea ? 'scale-100' : 'scale-95'
          }`}
        >
          <div className="relative w-32 h-32 sm:w-36 sm:h-36 flex items-center justify-center">
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-full border-4 border-orange-200/60 border-t-[#F97316] border-b-[#FB923C] animate-spin"
            />
            <img
              src="/title-mascot-cutout.png"
              alt=""
              draggable={false}
              className="relative w-24 h-24 sm:w-28 sm:h-28 object-contain drop-shadow-[0_10px_18px_rgba(249,115,22,0.22)] animate-mascot-playful-bob pointer-events-none"
            />
          </div>

          <p className="mt-5 text-[11px] font-extrabold uppercase tracking-[0.22em] text-orange-600/80">
            {loadingSubtitle}
          </p>
          <h2 className="mt-1 text-xl sm:text-2xl font-black tracking-tight text-[#1C1626]">
            {transitionLabel}
          </h2>

          <div className="relative mt-4 w-56 sm:w-64 h-2 rounded-full bg-orange-200/60 overflow-hidden">
            <div
              key={loadingTipIndex}
              className="relative h-full rounded-full bg-gradient-to-r from-[#FB923C] to-[#F97316] animate-loading-bar overflow-hidden"
            >
              <span className="absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-white/55 to-transparent animate-shimmer-sweep" />
            </div>
          </div>

          <p className="mt-4 max-w-md text-xs sm:text-sm font-medium text-stone-600">{tip}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      aria-hidden={!isTransitioningArea}
      className={`fixed inset-0 z-[65] overflow-hidden bg-gradient-to-b from-[#FFF9F2] via-[#FFF0DE] to-[#FDE2C4] select-none transition-opacity ease-out ${
        isTransitioningArea
          ? 'opacity-100 pointer-events-auto duration-300'
          : 'opacity-0 pointer-events-none duration-500'
      }`}
    >
      {/* Sunlit Backdrop Radial & Drifting Sparkles / Winter Snow Motes */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 44%, rgba(255,253,249,0.95) 0%, rgba(255,237,213,0.48) 46%, rgba(253,226,196,0) 76%)',
        }}
      >
        <div className="absolute -top-20 -left-20 w-72 h-72 rounded-full bg-orange-200/35 blur-3xl animate-pulse" />
        <div className="absolute -bottom-16 -right-16 w-80 h-80 rounded-full bg-pink-200/35 blur-3xl animate-pulse" />

        {AMBIENT_SPARKS.map((sp, i) => (
          <span
            key={i}
            className={`absolute rounded-full animate-ambient-drift ${
              sp.kind === 'gold'
                ? 'bg-[#FBBF24]/70 shadow-[0_0_10px_rgba(251,191,36,0.55)]'
                : season === 'tet'
                  ? 'bg-[#FF9DBB]/80 shadow-[0_0_8px_rgba(255,157,187,0.6)]'
                  : 'bg-white/90 shadow-[0_0_8px_rgba(255,255,255,0.85)]'
            }`}
            style={{
              top: sp.top,
              left: sp.left,
              width: `${sp.size}px`,
              height: `${sp.size}px`,
              animationDelay: sp.delay,
            }}
          />
        ))}
      </div>

      {/* Centered Airy Animated Story Stage */}
      <div
        className={`relative w-full h-full px-5 py-8 flex flex-col items-center justify-center text-center transition-transform duration-500 ease-out ${
          isTransitioningArea ? 'scale-100' : 'scale-95'
        }`}
      >
        {/* Central Animated Visual Medallion */}
        <div className="relative w-52 h-52 sm:w-60 sm:h-60 flex items-center justify-center">
          {/* Warm Pulsing Aura */}
          <div
            aria-hidden="true"
            className="absolute inset-4 rounded-full bg-gradient-to-tr from-orange-200/65 via-amber-100/75 to-pink-200/55 blur-xl animate-pulse"
          />

          {/* Orbiting Gold Ring with 3 Floating Stars */}
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-2 border-dashed border-orange-300/70 animate-orbit-spin-slow"
          >
            <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-[#F97316] shadow-[0_0_10px_#F97316]" />
            <span className="absolute bottom-4 left-3 w-2.5 h-2.5 rounded-full bg-[#FBBF24] shadow-[0_0_8px_#FBBF24]" />
            <span className="absolute bottom-6 right-2 w-2 h-2 rounded-full bg-pink-400 shadow-[0_0_8px_#F472B6]" />
          </div>

          {/* Inner Glass Showcase Circle */}
          <div className="relative w-40 h-40 sm:w-48 sm:h-48 rounded-full bg-white/80 backdrop-blur-md border border-white shadow-[0_18px_40px_rgba(249,115,22,0.18)] flex items-center justify-center overflow-hidden">
            {activeBeatIdx === 0 && (
              <div
                key="beat-garden"
                className="relative flex flex-col items-center justify-center animate-scene-pop-in"
              >
                <span className="absolute -top-1 -left-4 text-lg animate-bounce">{GARDEN_BEAT[season].icons[0]}</span>
                <span className="absolute -top-2 -right-3 text-base animate-pulse">{GARDEN_BEAT[season].icons[1]}</span>
                <img
                  src="/title-mascot-cutout.png"
                  alt="Miyako Mascot"
                  draggable={false}
                  className="w-28 h-28 sm:w-32 sm:h-32 object-contain animate-mascot-playful-bob drop-shadow-[0_12px_16px_rgba(249,115,22,0.28)] pointer-events-none"
                />
              </div>
            )}

            {activeBeatIdx === 1 && (
              <div
                key="beat-blend"
                className="relative flex flex-col items-center justify-end h-32 w-28 animate-scene-pop-in"
              >
                {/* Falling Golden Scent Droplet */}
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-3 h-4 rounded-full bg-gradient-to-b from-amber-300 to-[#F97316] shadow-[0_0_10px_#FB923C] animate-scent-drip" />

                {/* Swaying Reed Sticks */}
                <div className="flex items-end justify-center gap-1.5 mb-[-2px] origin-bottom animate-reed-sway">
                  <div className="w-1 h-10 bg-amber-800 rounded-full -rotate-12 origin-bottom" />
                  <div className="w-1 h-12 bg-amber-900 rounded-full" />
                  <div className="w-1 h-10 bg-amber-800 rounded-full rotate-12 origin-bottom" />
                </div>

                {/* Brass Bottle Collar */}
                <div className="w-7 h-2.5 rounded-t-md bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 border border-amber-500/40 z-10" />

                {/* Layered Glass Perfume Diffuser */}
                <div className="relative w-16 h-16 rounded-2xl border-2 border-stone-300/90 bg-white/85 overflow-hidden shadow-inner flex flex-col-reverse">
                  <div className="h-1/3 w-full bg-[#C4B5FD]/90 transition-all duration-500" />
                  <div className="h-1/3 w-full bg-[#F9A8D4]/85 transition-all duration-500" />
                  <div className="h-1/3 w-full bg-[#FDBA74]/90 transition-all duration-500" />
                </div>
              </div>
            )}

            {activeBeatIdx === 2 && (
              <div
                key="beat-gift"
                className="relative flex items-center justify-center animate-scene-pop-in"
              >
                <Sparkles className="absolute -top-4 -left-5 w-5 h-5 text-amber-400 animate-pulse" />
                <Sparkles className="absolute -bottom-3 -right-5 w-5 h-5 text-pink-400 animate-bounce" />
                <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-[#FB923C] via-[#F97316] to-[#EA580C] shadow-[0_12px_24px_rgba(249,115,22,0.38)] flex items-center justify-center border-2 border-orange-200/80 animate-gift-wiggle">
                  <div className="absolute inset-x-0 h-3 bg-amber-200/80" />
                  <div className="absolute inset-y-0 w-3 bg-amber-200/80" />
                  <Gift className="relative w-11 h-11 text-white drop-shadow" />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Crisp, Minimal Headline & 1-Line Hint */}
        <h2
          key={`title-${activeBeat.id}`}
          className="mt-5 text-xl sm:text-2xl font-black tracking-tight text-[#1C1626] animate-scene-pop-in"
        >
          {activeBeat.title}
        </h2>
        <p
          key={`sub-${activeBeat.id}`}
          className="mt-1 max-w-sm text-xs sm:text-sm font-semibold text-stone-600 animate-scene-pop-in"
        >
          {activeBeat.subtitle}
        </p>

        {/* Compact 3-Step Visual Journey Pills (auto-highlights smoothly, clickable to peek) */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {beats.map((beat) => {
            const isActive = beat.id === activeBeatIdx;
            const isPast = beat.id < activeBeatIdx;
            return (
              <button
                key={beat.id}
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setManualBeat(beat.id);
                }}
                className={`rounded-full px-3 py-1 text-[11px] font-extrabold transition-all duration-300 ${
                  isActive
                    ? 'bg-[#1C1626] text-white scale-105 shadow-md'
                    : isPast
                      ? 'bg-orange-200/80 text-orange-900'
                      : 'bg-white/70 text-stone-500 hover:bg-white'
                }`}
              >
                {beat.pillLabel}
              </button>
            );
          })}
        </div>

        {/* Smooth Auto-Advancing Progress Bar with Sunlit Shimmer */}
        <div className="mt-5 w-full max-w-xs sm:max-w-sm">
          <div className="relative h-2.5 w-full rounded-full bg-white/80 border border-orange-200/70 overflow-hidden shadow-inner">
            <div
              className="relative h-full rounded-full bg-gradient-to-r from-[#FDBA74] via-[#FB923C] to-[#F97316] transition-[width] duration-75 ease-out overflow-hidden"
              style={{ width: `${Math.max(4, progress)}%` }}
            >
              <span className="absolute inset-y-0 w-20 bg-gradient-to-r from-transparent via-white/60 to-transparent animate-shimmer-sweep" />
            </div>
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] font-extrabold text-orange-700/80">
            <span>Đang mở thế giới Miyako...</span>
            <span>{progress}%</span>
          </div>
          <p
            className={`mt-2 text-[11px] font-semibold text-stone-500 transition-opacity duration-300 ${
              isIntroReady ? 'opacity-100' : 'opacity-0'
            }`}
          >
            Nhấn <kbd className="rounded bg-white/80 px-1.5 py-0.5 text-[10px] font-black text-stone-700 border border-orange-200">Space</kbd> để bỏ qua
          </p>
        </div>
      </div>
    </div>
  );
}
