import { Check, Monitor, Music2, Settings, Sparkles, Volume2, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import { useWorkshopStore } from '../../store/useWorkshopStore';
import { GRAPHICS_PRESETS, GraphicsMode } from '../../utils/graphicsQuality';

const GRAPHICS_MODES: { mode: GraphicsMode; label: string }[] = [
  { mode: 'auto', label: 'Tự động' },
  { mode: 'low', label: 'Thấp' },
  { mode: 'medium', label: 'Trung Bình' },
  { mode: 'high', label: 'Cao' },
];

const IGNORED_KEYS = new Set([
  'Shift',
  'Control',
  'Alt',
  'Meta',
  'CapsLock',
  'Tab',
]);

export function StartScreenOverlay() {
  const gamePhase = useWorkshopStore((s) => s.gamePhase);
  const startGame = useWorkshopStore((s) => s.startGame);

  const graphicsMode = useWorkshopStore((s) => s.graphicsMode);
  const resolvedGraphicsTier = useWorkshopStore((s) => s.resolvedGraphicsTier);
  const setGraphicsMode = useWorkshopStore((s) => s.setGraphicsMode);
  const isMusicEnabled = useWorkshopStore((s) => s.isMusicEnabled);
  const isSfxEnabled = useWorkshopStore((s) => s.isSfxEnabled);
  const toggleMusic = useWorkshopStore((s) => s.toggleMusic);
  const toggleSfx = useWorkshopStore((s) => s.toggleSfx);

  const [isOptionsOpen, setIsOptionsOpen] = useState(false);

  const handleStart = useCallback(() => {
    setIsOptionsOpen(false);
    startGame();
  }, [startGame]);

  useEffect(() => {
    if (gamePhase !== 'title') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (IGNORED_KEYS.has(e.key)) return;
      if (isOptionsOpen) {
        if (e.code === 'Escape') {
          e.preventDefault();
          setIsOptionsOpen(false);
        }
        return;
      }
      e.preventDefault();
      handleStart();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gamePhase, isOptionsOpen, handleStart]);

  if (gamePhase !== 'title') return null;

  return (
    <div
      onClick={() => {
        if (isOptionsOpen) {
          setIsOptionsOpen(false);
        } else {
          handleStart();
        }
      }}
      className="fixed inset-0 z-50 overflow-hidden bg-[#18A5B8] select-none pointer-events-auto cursor-pointer"
    >
      {/* Unified Bright 2D Cartoon Cuphead-Style Key Art */}
      <img
        src="/title-cuphead-art.png"
        alt="Miyako Home Title Screen"
        draggable={false}
        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
      />

      {/* Light Framing Scrim keeping illustration bright & sunny while sharpening text legibility */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none bg-gradient-to-b from-cyan-950/20 via-transparent to-cyan-950/35"
      />

      {/* Upper-Center Bold Display Title in Open Bright Sky (Miyako Orange + White Hierarchy) */}
      <header className="relative z-10 flex flex-col items-center pt-[6vh] sm:pt-[8vh] px-3 text-center pointer-events-none">
        <h1 className="flex flex-wrap items-center justify-center gap-x-4 sm:gap-x-6 font-black uppercase tracking-tight leading-[0.86]">
          {['MIYAKO', 'HOME'].map((word) => (
            <span
              key={word}
              className="relative inline-block text-[13.5vw] sm:text-[10vw] md:text-[8.8vw] lg:text-[116px]"
            >
              <span
                aria-hidden="true"
                className="absolute inset-0 text-[#0B3945] translate-y-[5px] sm:translate-y-[7px]"
                style={{ WebkitTextStroke: '10px #0B3945' }}
              >
                {word}
              </span>
              <span
                aria-hidden="true"
                className="absolute inset-0 text-[#18121E]"
                style={{ WebkitTextStroke: '6px #18121E' }}
              >
                {word}
              </span>
              <span className="relative bg-gradient-to-b from-[#FEF08A] via-[#FB923C] to-[#F97316] bg-clip-text text-transparent">
                {word}
              </span>
            </span>
          ))}
        </h1>

        <p
          className="mt-2 sm:mt-2.5 rounded-full bg-[#1C1626]/75 backdrop-blur-sm border border-white/25 px-4 py-1 text-[10px] sm:text-xs font-extrabold uppercase tracking-[0.26em] text-white"
          style={{ textShadow: '0 2px 6px rgba(0, 0, 0, 0.7)' }}
        >
          ĐỘC BẢN - CHUYÊN SÂU • SCENT MARKETING STUDIO
        </p>
      </header>

      {/* Bottom-Center Classic Press Any Button Prompt */}
      <div className="fixed bottom-[7vh] sm:bottom-[8vh] left-1/2 -translate-x-1/2 z-30 flex flex-col items-center pointer-events-auto">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleStart();
          }}
          className="group flex flex-col items-center transition hover:scale-105 active:scale-95"
        >
          <span className="relative inline-block text-2xl sm:text-4xl font-black tracking-wide animate-pulse">
            <span
              aria-hidden="true"
              className="absolute inset-0 text-[#18121E]"
              style={{
                WebkitTextStroke: '7px #18121E',
                filter: 'drop-shadow(0 4px 10px rgba(0, 0, 0, 0.55))',
              }}
            >
              Nhấn Phím Bất Kỳ
            </span>
            <span className="relative bg-gradient-to-b from-[#FEF08A] via-[#FB923C] to-[#F97316] bg-clip-text text-transparent">
              Nhấn Phím Bất Kỳ
            </span>
          </span>

          <span className="mt-1 rounded-full bg-[#18121E]/75 border border-white/25 px-3 py-0.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.18em] text-white shadow">
            Click hoặc bấm phím bất kỳ để vào Studio
          </span>
        </button>
      </div>

      {/* Bottom-Left Settings Button & Compact Quick Popover */}
      <div
        className="fixed bottom-4 sm:bottom-5 left-4 sm:left-6 z-40"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => {
            soundEngine.unlockAndStart();
            soundEngine.playUiClick();
            setIsOptionsOpen((v) => !v);
          }}
          className="group flex items-center gap-2 rounded-full bg-[#18121E]/85 hover:bg-[#18121E] border border-orange-400/45 px-3.5 py-2 text-white font-black text-xs tracking-wider uppercase shadow-lg transition"
        >
          <Settings className="w-4 h-4 text-[#FB923C] transition-transform duration-300 group-hover:rotate-45" />
          <span>CÀI ĐẶT</span>
        </button>

        {isOptionsOpen && (
          <div className="absolute bottom-12 left-0 w-64 rounded-3xl bg-[#1C1626]/95 backdrop-blur-xl border border-orange-400/35 p-4 shadow-2xl text-white space-y-3.5 cursor-default">
            <div className="flex items-center justify-between">
              <span className="miyako-title text-[11px] flex items-center gap-1.5">
                <Settings className="w-3.5 h-3.5" />
                Cài Đặt Nhanh
              </span>
              <button
                type="button"
                onClick={() => setIsOptionsOpen(false)}
                aria-label="Đóng cài đặt"
                className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-white/85">
                <span className="flex items-center gap-1.5">
                  <Monitor className="w-3.5 h-3.5 text-[#FB923C]" />
                  Đồ họa
                </span>
                <span className="text-[10px] text-emerald-300">
                  {GRAPHICS_PRESETS[resolvedGraphicsTier].shortLabelVi}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {GRAPHICS_MODES.map((item) => {
                  const active = graphicsMode === item.mode;
                  return (
                    <button
                      key={item.mode}
                      type="button"
                      onClick={() => setGraphicsMode(item.mode)}
                      className={`flex items-center justify-between rounded-xl px-2.5 py-1.5 text-[11px] font-bold border transition ${
                        active
                          ? 'bg-orange-500/30 border-orange-400 text-white'
                          : 'bg-white/5 border-white/10 text-white/75 hover:bg-white/10'
                      }`}
                    >
                      <span>{item.label}</span>
                      {active && <Check className="w-3 h-3 text-[#FB923C]" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5 pt-1 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlockAndStart();
                  toggleMusic();
                }}
                className="w-full flex items-center justify-between rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 px-2.5 py-1.5 text-[11px] font-bold transition"
              >
                <span className="flex items-center gap-1.5">
                  <Music2 className="w-3.5 h-3.5 text-[#FB923C]" />
                  Nhạc nền Jazz
                </span>
                <span className={isMusicEnabled ? 'text-emerald-300' : 'text-white/40'}>
                  {isMusicEnabled ? 'BẬT' : 'TẮT'}
                </span>
              </button>
              <button
                type="button"
                onClick={toggleSfx}
                className="w-full flex items-center justify-between rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 px-2.5 py-1.5 text-[11px] font-bold transition"
              >
                <span className="flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5 text-orange-300" />
                  Hiệu ứng âm thanh
                </span>
                <span className={isSfxEnabled ? 'text-emerald-300' : 'text-white/40'}>
                  {isSfxEnabled ? 'BẬT' : 'TẮT'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom-Right Miyako Home Watermark */}
      <div
        className="fixed bottom-4 sm:bottom-5 right-4 sm:right-6 z-30 pointer-events-none text-right"
        style={{ textShadow: '0 2px 6px rgba(10, 20, 28, 0.8)' }}
      >
        <p className="flex items-center justify-end gap-1 text-xs sm:text-sm font-black tracking-wide text-[#FB923C]">
          <Sparkles className="w-3.5 h-3.5 text-[#FB923C]" />
          MIYAKO HOME
        </p>
        <p className="text-[9px] uppercase tracking-[0.18em] text-white/95 font-bold">
          CHUYÊN NGHIỆP - ĐẲNG CẤP
        </p>
      </div>
    </div>
  );
}
