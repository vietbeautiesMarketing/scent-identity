import {
  Compass,
  FlaskConical,
  Sparkles,
  Store,
  Trophy,
  UserCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useState } from 'react';
import { WORKSHOP_CHALLENGES } from '../../data/challenges';
import { StationZone, useWorkshopStore } from '../../store/useWorkshopStore';
import { AvatarAccessory } from '../../types/participant';

const OUTFIT_COLORS = ['#F9A8D4', '#86EFAC', '#A78BFA', '#FDBA74', '#7DD3FC'];
const ACCESSORIES: { id: AvatarAccessory; label: string }[] = [
  { id: 'headphones', label: '🎧 Tai nghe' },
  { id: 'beret', label: '🎨 Mũ nồi' },
  { id: 'sprout', label: '🌱 Mầm cây' },
  { id: 'star_clips', label: '⭐ Kẹp sao' },
];

export function TopHUD() {
  const activeZone = useWorkshopStore((s) => s.activeZone);
  const goToZone = useWorkshopStore((s) => s.goToZone);
  const gameMode = useWorkshopStore((s) => s.gameMode);
  const setGameMode = useWorkshopStore((s) => s.setGameMode);
  const activeChallengeId = useWorkshopStore((s) => s.activeChallengeId);
  const setActiveChallengeId = useWorkshopStore((s) => s.setActiveChallengeId);
  const isMuted = useWorkshopStore((s) => s.isMuted);
  const toggleMute = useWorkshopStore((s) => s.toggleMute);
  const bots = useWorkshopStore((s) => s.bots);

  const playerName = useWorkshopStore((s) => s.playerName);
  const playerOutfitHex = useWorkshopStore((s) => s.playerOutfitHex);
  const playerAccessory = useWorkshopStore((s) => s.playerAccessory);
  const setPlayerProfile = useWorkshopStore((s) => s.setPlayerProfile);

  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const activeChallenge =
    WORKSHOP_CHALLENGES.find((c) => c.id === activeChallengeId) ?? WORKSHOP_CHALLENGES[0];

  const zoneButtons: { id: StationZone; label: string; icon: JSX.Element }[] = [
    { id: 'roam', label: 'Toàn Phòng', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'shelf', label: 'Kệ Tinh Dầu', icon: <Store className="w-3.5 h-3.5" /> },
    { id: 'bench', label: 'Bàn Pha Chế', icon: <FlaskConical className="w-3.5 h-3.5" /> },
    { id: 'showcase', label: 'Trưng Bày', icon: <Sparkles className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="pointer-events-none fixed top-0 left-0 right-0 z-30 flex flex-col gap-2 p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Brand + Mode Switcher */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <div className="neo-pill flex items-center gap-2 rounded-full px-3.5 py-1.5">
            <span className="text-base">🫧</span>
            <div>
              <p className="text-xs font-extrabold tracking-tight text-studio-ink leading-none">
                Scent Identity
              </p>
              <p className="text-[10px] font-semibold text-studio-muted">
                Reed Diffuser Studio • {bots.length + 1} người trong phòng
              </p>
            </div>
          </div>

          <div className="neo-pill flex items-center rounded-full p-1">
            <button
              type="button"
              onClick={() => setGameMode('free')}
              className={`rounded-full px-3 py-1 text-xs font-bold transition ${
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
              className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold transition ${
                gameMode === 'challenge'
                  ? 'bg-gradient-to-r from-pink-500 to-violet-500 text-white shadow-sm'
                  : 'text-studio-muted hover:text-studio-ink'
              }`}
            >
              <Trophy className="w-3 h-3" />
              Thử Thách Chủ Đề
            </button>
          </div>
        </div>

        {/* Station Camera Quick-Jump Pills */}
        <div className="pointer-events-auto neo-pill flex items-center gap-1 rounded-full p-1">
          {zoneButtons.map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => goToZone(btn.id)}
              className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold transition ${
                activeZone === btn.id
                  ? 'bg-pink-500 text-white shadow-sm'
                  : 'text-studio-ink hover:bg-stone-100'
              }`}
            >
              {btn.icon}
              <span className="hidden md:inline">{btn.label}</span>
            </button>
          ))}
        </div>

        {/* Avatar Customize + Audio */}
        <div className="pointer-events-auto relative flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsProfileOpen((v) => !v)}
            className="neo-pill flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-studio-ink hover:bg-white"
          >
            <span
              className="w-3 h-3 rounded-full border border-white shadow-sm"
              style={{ backgroundColor: playerOutfitHex }}
            />
            <UserCheck className="w-3.5 h-3.5 text-pink-500" />
            <span className="max-w-[90px] truncate">{playerName}</span>
          </button>

          <button
            type="button"
            onClick={toggleMute}
            aria-label="Bật hoặc tắt âm thanh"
            className="neo-pill flex items-center justify-center w-9 h-9 rounded-full text-studio-ink hover:bg-white"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-stone-400" /> : <Volume2 className="w-4 h-4 text-pink-500" />}
          </button>

          {isProfileOpen && (
            <div className="glass-card absolute right-0 top-12 w-64 rounded-3xl p-4 z-50">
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

      {/* Active Theme Challenge Banner */}
      {gameMode === 'challenge' && (
        <div className="pointer-events-auto self-center glass-card rounded-2xl px-4 py-2.5 max-w-2xl w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <span className="text-xl">{activeChallenge.emoji}</span>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-extrabold text-studio-ink">
                  Đề bài: {activeChallenge.titleVi}
                </span>
                <span className="rounded-full bg-pink-100 text-pink-700 px-2 py-0.5 text-[10px] font-bold">
                  Gợi ý {activeChallenge.idealReedCount} que khuếch tán
                </span>
              </div>
              <p className="text-[11px] text-studio-muted leading-snug mt-0.5">
                {activeChallenge.promptVi}
              </p>
            </div>
          </div>

          <select
            aria-label="Chọn chủ đề thử thách"
            value={activeChallengeId}
            onChange={(e) => setActiveChallengeId(e.target.value)}
            className="shrink-0 rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-bold text-studio-ink focus:outline-none focus:ring-2 focus:ring-violet-300"
          >
            {WORKSHOP_CHALLENGES.map((ch) => (
              <option key={ch.id} value={ch.id}>
                {ch.emoji} {ch.titleVi}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
