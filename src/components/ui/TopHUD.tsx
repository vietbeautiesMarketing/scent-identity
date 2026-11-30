import {
  ChevronDown,
  ChevronUp,
  Music2,
  Trophy,
  UserCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import { WORKSHOP_CHALLENGES } from '../../data/challenges';
import { WHEEL_SUBFAMILY_MAP } from '../../data/wheelConfig';
import { useWorkshopStore } from '../../store/useWorkshopStore';
import { AvatarAccessory } from '../../types/participant';

const OUTFIT_COLORS = ['#F9A8D4', '#86EFAC', '#A78BFA', '#FDBA74', '#7DD3FC'];
const ACCESSORIES: { id: AvatarAccessory; label: string }[] = [
  { id: 'headphones', label: '🎧 Tai nghe' },
  { id: 'beret', label: '🎨 Mũ nồi' },
  { id: 'sprout', label: '🌱 Mầm cây' },
  { id: 'star_clips', label: '⭐ Kẹp sao' },
];

export function TopHUD() {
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

  const playerName = useWorkshopStore((s) => s.playerName);
  const playerOutfitHex = useWorkshopStore((s) => s.playerOutfitHex);
  const playerAccessory = useWorkshopStore((s) => s.playerAccessory);
  const setPlayerProfile = useWorkshopStore((s) => s.setPlayerProfile);

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isAudioOpen, setIsAudioOpen] = useState(false);
  const [isChallengeCollapsed, setIsChallengeCollapsed] = useState(false);

  const activeChallenge =
    WORKSHOP_CHALLENGES.find((c) => c.id === activeChallengeId) ?? WORKSHOP_CHALLENGES[0];

  return (
    <div className="pointer-events-none fixed top-0 left-0 right-0 z-30 flex flex-col gap-2.5 px-3 pt-2.5 sm:px-4 sm:pt-3">
      <div className="flex items-center justify-between gap-2">
        {/* Left: Compact Brand + Mode Toggle */}
        <div className="pointer-events-auto flex items-center gap-2">
          <div className="neo-pill flex items-center gap-2 rounded-full px-3 py-1.5">
            <span className="text-sm">🫧</span>
            <span className="text-xs font-extrabold tracking-tight text-studio-ink whitespace-nowrap">
              Scent Identity
            </span>
          </div>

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
                  ? 'bg-gradient-to-r from-pink-500 to-violet-500 text-white shadow-sm'
                  : 'text-studio-muted hover:text-studio-ink'
              }`}
            >
              <Trophy className="w-3 h-3" />
              Thử Thách
            </button>
          </div>
        </div>

        {/* Right: Avatar Customize + Jazz & SFX Audio Mixer */}
        <div className="pointer-events-auto relative flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              setIsAudioOpen(false);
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
              setIsAudioOpen((v) => !v);
            }}
            aria-label="Mở bảng nhạc nền Jazz và âm thanh"
            className="neo-pill relative flex items-center gap-1.5 rounded-full px-2.5 h-8 text-[11px] font-bold text-studio-ink hover:bg-white"
          >
            {isMusicEnabled || isSfxEnabled ? (
              <Music2 className="w-3.5 h-3.5 text-pink-500" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-stone-400" />
            )}
            <span className="hidden md:inline">Jazz</span>
            {isMusicEnabled && (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            )}
          </button>

          {isAudioOpen && (
            <div className="glass-card absolute right-0 top-11 w-64 rounded-3xl p-4 z-50 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-extrabold text-studio-ink flex items-center gap-1.5">
                  <Music2 className="w-3.5 h-3.5 text-pink-500" />
                  Âm Thanh Studio
                </p>
                <span className="text-[10px] font-bold text-studio-muted">76 BPM Jazz</span>
              </div>

              <div className="flex items-center justify-between rounded-2xl bg-white/90 px-3 py-2 border border-stone-200/80">
                <div>
                  <p className="text-xs font-extrabold text-studio-ink">Nhạc nền Jazz</p>
                  <p className="text-[10px] text-studio-muted">Rhodes & Walking Bass</p>
                </div>
                <button
                  type="button"
                  onClick={toggleMusic}
                  className={`rounded-full px-3 py-1 text-[11px] font-extrabold transition ${
                    isMusicEnabled
                      ? 'bg-pink-500 text-white'
                      : 'bg-stone-200 text-studio-muted'
                  }`}
                >
                  {isMusicEnabled ? 'Đang bật' : 'Tắt'}
                </button>
              </div>

              <div className="space-y-1 px-1">
                <div className="flex items-center justify-between text-[11px] font-bold text-studio-muted">
                  <span className="flex items-center gap-1">
                    <Volume2 className="w-3 h-3" /> Âm lượng Jazz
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

              <div className="flex items-center justify-between rounded-2xl bg-white/90 px-3 py-2 border border-stone-200/80">
                <div>
                  <p className="text-xs font-extrabold text-studio-ink">Hiệu ứng (SFX)</p>
                  <p className="text-[10px] text-studio-muted">Lọ thủy tinh, giọt, bước chân</p>
                </div>
                <button
                  type="button"
                  onClick={toggleSfx}
                  className={`rounded-full px-3 py-1 text-[11px] font-extrabold transition ${
                    isSfxEnabled
                      ? 'bg-studio-ink text-white'
                      : 'bg-stone-200 text-studio-muted'
                  }`}
                >
                  {isSfxEnabled ? 'Đang bật' : 'Tắt'}
                </button>
              </div>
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

      {/* Top-Left Quest / Theme Challenge Card */}
      {gameMode === 'challenge' && (
        <section
          aria-label="Nhiệm vụ thử thách"
          className="pointer-events-auto self-start w-[280px] sm:w-[310px] glass-card rounded-3xl p-3.5 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="text-base">{activeChallenge.emoji}</span>
              <span className="rounded-full bg-gradient-to-r from-pink-500 to-violet-500 text-white px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide">
                NHIỆM VỤ THỬ THÁCH
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsChallengeCollapsed((v) => !v)}
              aria-label={isChallengeCollapsed ? 'Mở rộng nhiệm vụ' : 'Thu gọn nhiệm vụ'}
              className="w-6 h-6 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-studio-muted hover:text-studio-ink transition"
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
