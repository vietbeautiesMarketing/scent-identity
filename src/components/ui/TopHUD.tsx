import {
  Check,
  ChevronDown,
  ChevronUp,
  Monitor,
  Music2,
  Settings,
  Trophy,
  UserCheck,
  Volume2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import { WORKSHOP_CHALLENGES } from '../../data/challenges';
import { WHEEL_SUBFAMILY_MAP } from '../../data/wheelConfig';
import { useWorkshopStore } from '../../store/useWorkshopStore';
import { AvatarAccessory } from '../../types/participant';
import { GRAPHICS_PRESETS, GraphicsMode } from '../../utils/graphicsQuality';

const OUTFIT_COLORS = ['#F97316', '#F9A8D4', '#86EFAC', '#A78BFA', '#7DD3FC'];
const ACCESSORIES: { id: AvatarAccessory; label: string }[] = [
  { id: 'headphones', label: '🎧 Tai nghe' },
  { id: 'beret', label: '🎨 Mũ nồi' },
  { id: 'sprout', label: '🌱 Mầm cây' },
  { id: 'star_clips', label: '⭐ Kẹp sao' },
];

export function TopHUD() {
  const sceneArea = useWorkshopStore((s) => s.sceneArea);
  const gameMode = useWorkshopStore((s) => s.gameMode);
  const setGameMode = useWorkshopStore((s) => s.setGameMode);
  const activeChallengeId = useWorkshopStore((s) => s.activeChallengeId);
  const setActiveChallengeId = useWorkshopStore((s) => s.setActiveChallengeId);

  const isMusicEnabled = useWorkshopStore((s) => s.isMusicEnabled);
  const isSfxEnabled = useWorkshopStore((s) => s.isSfxEnabled);
  const musicVolume = useWorkshopStore((s) => s.musicVolume);
  const toggleMusic = useWorkshopStore((s) => s.toggleMusic);
  const toggleSfx = useWorkshopStore((s) => s.toggleSfx);
  const setMusicVolume = useWorkshopStore((s) => s.setMusicVolume);

  const graphicsMode = useWorkshopStore((s) => s.graphicsMode);
  const resolvedGraphicsTier = useWorkshopStore((s) => s.resolvedGraphicsTier);
  const graphicsReasonVi = useWorkshopStore((s) => s.graphicsReasonVi);
  const liveFps = useWorkshopStore((s) => s.liveFps);
  const setGraphicsMode = useWorkshopStore((s) => s.setGraphicsMode);

  const playerName = useWorkshopStore((s) => s.playerName);
  const playerOutfitHex = useWorkshopStore((s) => s.playerOutfitHex);
  const playerAccessory = useWorkshopStore((s) => s.playerAccessory);
  const setPlayerProfile = useWorkshopStore((s) => s.setPlayerProfile);

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'graphics' | 'audio'>('graphics');
  const [isChallengeCollapsed, setIsChallengeCollapsed] = useState(false);

  const activePreset = GRAPHICS_PRESETS[resolvedGraphicsTier];
  const activeChallenge =
    WORKSHOP_CHALLENGES.find((c) => c.id === activeChallengeId) ?? WORKSHOP_CHALLENGES[0];

  return (
    <div className="pointer-events-none fixed top-0 left-0 right-0 z-30 flex flex-col gap-2.5 px-3 pt-2.5 sm:px-4 sm:pt-3">
      <div className="flex items-center justify-between gap-2">
        {/* Left: Interior Mode Toggle OR Courtyard Location Pill */}
        <div className="pointer-events-auto flex items-center gap-2">
          {sceneArea === 'interior' ? (
            <div className="neo-pill flex items-center rounded-full p-0.5">
              <button
                type="button"
                onClick={() => setGameMode('free')}
                className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition whitespace-nowrap ${
                  gameMode === 'free'
                    ? 'bg-studio-ink text-white shadow-sm'
                    : 'text-studio-muted hover:text-studio-ink'
                }`}
              >
                ✨ Pha Tự Do
              </button>
              <button
                type="button"
                onClick={() => setGameMode('challenge')}
                className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition whitespace-nowrap ${
                  gameMode === 'challenge'
                    ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm'
                    : 'text-studio-muted hover:text-studio-ink'
                }`}
              >
                <Trophy className="w-3 h-3" />
                Scent Marketing
              </button>
            </div>
          ) : (
            <div className="miyako-banner rounded-full px-3.5 py-1 flex items-center gap-2">
              <span className="miyako-title text-[10.5px]">MIYAKO HOME GARDEN</span>
              <span className="text-white/40 text-[10px]">•</span>
              <span className="miyako-subtitle text-[9px]">KHÔNG GIAN TRẢI NGHIỆM</span>
            </div>
          )}
        </div>

        {/* Right: Avatar Customize + Single Gear Settings Button */}
        <div className="pointer-events-auto relative flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              setIsSettingsOpen(false);
              setIsProfileOpen((v) => !v);
            }}
            className="neo-pill flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-bold text-studio-ink hover:bg-white"
          >
            <span
              className="w-2.5 h-2.5 rounded-full border border-white shadow-sm"
              style={{ backgroundColor: playerOutfitHex }}
            />
            <UserCheck className="w-3.5 h-3.5 text-pink-500" />
            <span className="hidden sm:inline max-w-[84px] truncate">{playerName}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.unlockAndStart();
              soundEngine.playUiClick();
              setIsProfileOpen(false);
              setIsSettingsOpen((v) => !v);
            }}
            title="Cài đặt đồ họa & âm thanh"
            aria-label="Cài đặt đồ họa và âm thanh"
            className={`group neo-pill flex items-center justify-center w-9 h-9 rounded-full hover:bg-white ${
              isSettingsOpen ? 'bg-white ring-2 ring-pink-300' : ''
            }`}
          >
            <Settings className="w-4 h-4 text-studio-ink transition-transform duration-300 group-hover:rotate-45" />
          </button>

          {/* Unified Gear Settings Popover (Ultra-compact, hover-only descriptions) */}
          {isSettingsOpen && (
            <div className="glass-card absolute right-0 top-11 w-60 sm:w-64 rounded-3xl p-3.5 z-50 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-extrabold text-studio-ink flex items-center gap-1.5">
                  <Settings className="w-3.5 h-3.5 text-pink-500" />
                  Cài Đặt
                </p>
                <div className="flex items-center gap-1.5">
                  <span className="rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[10px] font-extrabold">
                    {liveFps} FPS
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsSettingsOpen(false)}
                    aria-label="Đóng cài đặt"
                    className="w-6 h-6 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-studio-muted hover:text-studio-ink transition"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Segmented Tabs */}
              <div className="grid grid-cols-2 gap-1 rounded-2xl bg-stone-100/90 p-1">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setSettingsTab('graphics');
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-[11px] font-extrabold transition ${
                    settingsTab === 'graphics'
                      ? 'bg-white text-studio-ink shadow-sm'
                      : 'text-studio-muted hover:text-studio-ink'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5 text-violet-500" />
                  Đồ Họa
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setSettingsTab('audio');
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-[11px] font-extrabold transition ${
                    settingsTab === 'audio'
                      ? 'bg-white text-studio-ink shadow-sm'
                      : 'text-studio-muted hover:text-studio-ink'
                  }`}
                >
                  <Music2 className="w-3.5 h-3.5 text-pink-500" />
                  Âm Thanh
                </button>
              </div>

              {settingsTab === 'graphics' ? (
                <div className="space-y-1.5">
                  {(
                    [
                      {
                        mode: 'auto' as GraphicsMode,
                        title: '🤖 Tự động',
                        badge: activePreset.shortLabelVi,
                        desc: graphicsReasonVi,
                      },
                      {
                        mode: 'low' as GraphicsMode,
                        title: '🪶 Thấp',
                        badge: null,
                        desc: GRAPHICS_PRESETS.low.descVi,
                      },
                      {
                        mode: 'medium' as GraphicsMode,
                        title: '⚖️ Trung Bình',
                        badge: null,
                        desc: GRAPHICS_PRESETS.medium.descVi,
                      },
                      {
                        mode: 'high' as GraphicsMode,
                        title: '💎 Cao',
                        badge: null,
                        desc: GRAPHICS_PRESETS.high.descVi,
                      },
                    ] as const
                  ).map((opt) => {
                    const selected = graphicsMode === opt.mode;
                    return (
                      <button
                        key={opt.mode}
                        type="button"
                        onClick={() => setGraphicsMode(opt.mode)}
                        className={`group relative w-full flex items-center justify-between rounded-2xl px-3 py-2 border transition ${
                          selected
                            ? 'bg-violet-50 border-violet-400 shadow-sm'
                            : 'bg-white/85 border-stone-200/80 hover:border-violet-200'
                        }`}
                      >
                        <span className="text-xs font-extrabold text-studio-ink">
                          {opt.title}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {opt.badge && (
                            <span className="rounded-full bg-violet-100 text-violet-700 px-2 py-0.5 text-[10px] font-bold">
                              {opt.badge}
                            </span>
                          )}
                          {selected && <Check className="w-3.5 h-3.5 text-violet-600" />}
                        </div>

                        {/* Hover-only description tooltip to the left */}
                        <span className="pointer-events-none absolute right-full mr-2.5 top-1/2 -translate-y-1/2 w-48 rounded-2xl bg-studio-ink/95 text-white px-3 py-1.5 text-[10.5px] font-medium leading-snug text-left shadow-lg opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0 transition-all duration-150">
                          {opt.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="group relative flex items-center justify-between rounded-2xl bg-white/90 px-3 py-2 border border-stone-200/80">
                    <span className="text-xs font-extrabold text-studio-ink">Nhạc Jazz</span>
                    <button
                      type="button"
                      onClick={toggleMusic}
                      className={`rounded-full px-3 py-1 text-[11px] font-extrabold transition ${
                        isMusicEnabled
                          ? 'bg-pink-500 text-white'
                          : 'bg-stone-200 text-studio-muted'
                      }`}
                    >
                      {isMusicEnabled ? 'Bật' : 'Tắt'}
                    </button>
                    <span className="pointer-events-none absolute right-full mr-2.5 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-2xl bg-studio-ink/95 text-white px-3 py-1.5 text-[10.5px] font-medium shadow-lg opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150">
                      Nhạc nền café Jazz 76 BPM (Rhodes & Bass)
                    </span>
                  </div>

                  <div className="space-y-1 px-1">
                    <div className="flex items-center justify-between text-[11px] font-bold text-studio-muted">
                      <span className="flex items-center gap-1">
                        <Volume2 className="w-3 h-3" /> Âm lượng
                      </span>
                      <span>{Math.round(musicVolume * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={musicVolume}
                      onChange={(e) => setMusicVolume(parseFloat(e.target.value))}
                      aria-label="Âm lượng nhạc nền Jazz"
                      className="w-full accent-pink-500 cursor-pointer"
                    />
                  </div>

                  <div className="group relative flex items-center justify-between rounded-2xl bg-white/90 px-3 py-2 border border-stone-200/80">
                    <span className="text-xs font-extrabold text-studio-ink">Hiệu ứng (SFX)</span>
                    <button
                      type="button"
                      onClick={toggleSfx}
                      className={`rounded-full px-3 py-1 text-[11px] font-extrabold transition ${
                        isSfxEnabled
                          ? 'bg-studio-ink text-white'
                          : 'bg-stone-200 text-studio-muted'
                      }`}
                    >
                      {isSfxEnabled ? 'Bật' : 'Tắt'}
                    </button>
                    <span className="pointer-events-none absolute right-full mr-2.5 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-2xl bg-studio-ink/95 text-white px-3 py-1.5 text-[10.5px] font-medium shadow-lg opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150">
                      Tiếng lọ thủy tinh, nhỏ giọt & bước chân
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {isProfileOpen && (
            <div className="glass-card absolute right-0 top-11 w-64 rounded-3xl p-4 z-50">
              <p className="text-xs font-extrabold text-studio-ink mb-2">
                Tùy chỉnh nhân vật Workshop
              </p>
              <input
                type="text"
                maxLength={18}
                value={playerName}
                onChange={(e) =>
                  setPlayerProfile(e.target.value, playerOutfitHex, playerAccessory)
                }
                placeholder="Tên của bạn..."
                className="w-full rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-bold text-studio-ink focus:outline-none focus:ring-2 focus:ring-pink-300 mb-3"
              />
              <p className="text-[11px] font-bold text-studio-muted mb-1.5">Màu áo studio</p>
              <div className="flex gap-2 mb-3">
                {OUTFIT_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setPlayerProfile(playerName, hex, playerAccessory)}
                    className={`w-6 h-6 rounded-full border-2 transition ${
                      playerOutfitHex === hex ? 'border-studio-ink scale-110' : 'border-white'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
              <p className="text-[11px] font-bold text-studio-muted mb-1.5">Phụ kiện</p>
              <div className="grid grid-cols-2 gap-1.5">
                {ACCESSORIES.map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => setPlayerProfile(playerName, playerOutfitHex, acc.id)}
                    className={`rounded-xl px-2 py-1 text-[11px] font-bold border transition ${
                      playerAccessory === acc.id
                        ? 'bg-pink-50 border-pink-400 text-pink-700'
                        : 'bg-white border-stone-200 text-studio-ink'
                    }`}
                  >
                    {acc.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Top-Left Quest / Theme Challenge Card (Studio interior only) */}
      {sceneArea === 'interior' && gameMode === 'challenge' && (
        <section
          aria-label="Nhiệm vụ thử thách"
          className="pointer-events-auto self-start w-[280px] sm:w-[310px] glass-card rounded-3xl p-3.5 space-y-2.5"
        >
          <div className="miyako-banner rounded-2xl px-3 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-base shrink-0">{activeChallenge.emoji}</span>
              <div className="min-w-0">
                <p className="miyako-title text-[10.5px] truncate">
                  GIẢI PHÁP SCENT MARKETING
                </p>
                <p className="miyako-subtitle text-[8.5px]">
                  CHUYÊN NGHIỆP - ĐẲNG CẤP
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsChallengeCollapsed((v) => !v)}
              aria-label={isChallengeCollapsed ? 'Mở rộng nhiệm vụ' : 'Thu gọn nhiệm vụ'}
              className="w-6 h-6 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white/80 hover:text-white transition shrink-0"
            >
              {isChallengeCollapsed ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronUp className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          <select
            aria-label="Chọn chủ đề thử thách"
            value={activeChallengeId}
            onChange={(e) => setActiveChallengeId(e.target.value)}
            className="w-full rounded-xl border border-stone-200 bg-white/95 px-2.5 py-1.5 text-xs font-extrabold text-studio-ink focus:outline-none focus:ring-2 focus:ring-violet-300"
          >
            {WORKSHOP_CHALLENGES.map((ch) => (
              <option key={ch.id} value={ch.id}>
                {ch.emoji} {ch.titleVi}
              </option>
            ))}
          </select>

          {!isChallengeCollapsed && (
            <>
              <p className="text-[11.5px] font-medium text-studio-ink/90 leading-relaxed">
                {activeChallenge.promptVi}
              </p>

              <div className="flex flex-wrap gap-1 pt-0.5">
                <span className="rounded-full bg-pink-100 text-pink-800 px-2 py-0.5 text-[10px] font-extrabold">
                  🥢 Gợi ý {activeChallenge.idealReedCount} que
                </span>
                {activeChallenge.bonusSubfamilies.map((subId) => {
                  const sub = WHEEL_SUBFAMILY_MAP[subId];
                  if (!sub) return null;
                  return (
                    <span
                      key={subId}
                      className="rounded-full px-2 py-0.5 text-[10px] font-bold text-studio-ink border border-white/80"
                      style={{ backgroundColor: sub.pastelHex }}
                    >
                      {sub.labelVi}
                    </span>
                  );
                })}
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}
