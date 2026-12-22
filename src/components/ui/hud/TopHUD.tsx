import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Monitor,
  Music2,
  Plus,
  Settings,
  Sparkles,
  Trophy,
  UserCheck,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { soundEngine } from '../../../audio/soundEngine';
import { getChallengeById, WORKSHOP_CHALLENGES } from '../../../data/challenges';
import { STUDIO_MISSIONS } from '../../../data/missions';
import { WHEEL_SUBFAMILY_MAP } from '../../../data/wheelConfig';
import { ZODIAC_PRODUCT_MAP } from '../../../data/zodiacCollection';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { selectDailyUnlocked } from '../../../store/dailySlice';
import { describeTwistVi, getTodayDailyChallenge } from '../../../engine/dailyOrder';
import { DailyOrderCard } from '../daily/DailyOrderCard';
import { GRAPHICS_PRESETS, GraphicsMode } from '../../../utils/graphicsQuality';
import {
  buildRoomInviteUrl,
  generatePrivateRoomId,
  normalizeRoomId,
} from '../../../utils/roomLink';
import { GlobalLeaderboardModal } from '../modals/GlobalLeaderboardModal';
import { selectCanClaimCheckin } from '../../../store/checkinSlice';
import { isAccountFeatureEnabled } from '../../../services/account/AccountClient';
import { useMobileTouchMode } from './MobileTouchControls';
import { StoryQuestChip, StoryQuestIconButton } from '../story/StoryJournal';

function FpsBadge() {
  const liveFps = useWorkshopStore((s) => s.liveFps);
  return (
    <span className="rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[10px] font-extrabold">
      {liveFps} FPS
    </span>
  );
}

export function TopHUD() {
  const isTouchMode = useMobileTouchMode();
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
  const setGraphicsMode = useWorkshopStore((s) => s.setGraphicsMode);

  const playerName = useWorkshopStore((s) => s.playerName);
  const playerOutfitHex = useWorkshopStore((s) => s.playerOutfitHex);
  const playerAccessory = useWorkshopStore((s) => s.playerAccessory);
  const setPlayerProfile = useWorkshopStore((s) => s.setPlayerProfile);
  const recommendedZodiacId = useWorkshopStore((s) => s.recommendedZodiacId);
  const discoveryStage = useWorkshopStore((s) => s.discoveryStage);
  const openOnboarding = useWorkshopStore((s) => s.openOnboarding);
  const setZodiacRevealOpen = useWorkshopStore((s) => s.setZodiacRevealOpen);
  const goToZone = useWorkshopStore((s) => s.goToZone);

  const completedMissionIds = useWorkshopStore((s) => s.completedMissionIds);
  const isMissionPanelOpen = useWorkshopStore((s) => s.isMissionPanelOpen);
  const missionPanelTab = useWorkshopStore((s) => s.missionPanelTab);
  const toggleMissionPanel = useWorkshopStore((s) => s.toggleMissionPanel);
  const setMissionPanelTab = useWorkshopStore((s) => s.setMissionPanelTab);
  const triggerMissionAction = useWorkshopStore((s) => s.triggerMissionAction);

  const roomId = useWorkshopStore((s) => s.roomId);
  const multiplayerStatus = useWorkshopStore((s) => s.multiplayerStatus);
  const remotePlayers = useWorkshopStore((s) => s.remotePlayers);
  const switchRoom = useWorkshopStore((s) => s.switchRoom);

  const recommendedZodiac = recommendedZodiacId
    ? ZODIAC_PRODUCT_MAP[recommendedZodiacId]
    : null;

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isRoomOpen, setIsRoomOpen] = useState(false);
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);
  const openCheckin = useWorkshopStore((s) => s.openCheckin);
  const account = useWorkshopStore((s) => s.account);
  const setAccountPanelOpen = useWorkshopStore((s) => s.setAccountPanelOpen);
  const accountEnabled = isAccountFeatureEnabled();
  const canClaimCheckin = useWorkshopStore(selectCanClaimCheckin);
  const [roomInput, setRoomInput] = useState('');
  const [copiedRoomLink, setCopiedRoomLink] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'graphics' | 'audio'>('graphics');

  const onlinePlayerCount = 1 + remotePlayers.length;
  const statusLabelVi =
    multiplayerStatus === 'connected'
      ? 'Đang kết nối Online'
      : multiplayerStatus === 'connecting'
        ? 'Đang kết nối...'
        : multiplayerStatus === 'full'
          ? 'Phòng đã đầy (16/16)'
          : 'Chế độ Offline (Local)';
  const statusDotClass =
    multiplayerStatus === 'connected'
      ? 'bg-emerald-500'
      : multiplayerStatus === 'connecting'
        ? 'bg-amber-400 animate-pulse'
        : multiplayerStatus === 'full'
          ? 'bg-rose-500'
          : 'bg-stone-400';

  const handleCopyInviteLink = async (targetRoomId: string) => {
    const url = buildRoomInviteUrl(targetRoomId);
    try {
      await navigator.clipboard?.writeText(url);
      setCopiedRoomLink(true);
      window.setTimeout(() => setCopiedRoomLink(false), 1800);
    } catch {
      // Clipboard may be blocked in some in-app browsers
    }
  };

  const activePreset = GRAPHICS_PRESETS[resolvedGraphicsTier];
  const activeChallenge =
    getChallengeById(activeChallengeId) ?? WORKSHOP_CHALLENGES[0];
  const isDailyUnlocked = useWorkshopStore(selectDailyUnlocked);
  const todayDailyChallenge = getTodayDailyChallenge();

  const completedCount = completedMissionIds.length;
  const totalMissionCount = STUDIO_MISSIONS.length;
  const allMissionsDone = completedCount >= totalMissionCount;
  const currentActiveMission =
    STUDIO_MISSIONS.find((m) => !completedMissionIds.includes(m.id)) ?? null;
  const missionProgressPct = Math.round((completedCount / totalMissionCount) * 100);

  const handleOpenZodiacDiscovery = () => {
    soundEngine.playUiClick();
    if (recommendedZodiac) {
      setZodiacRevealOpen(true);
    } else if (discoveryStage === 'ask_style' || discoveryStage === 'ask_space') {
      useWorkshopStore.setState({ isWhisperDismissed: false });
    } else {
      openOnboarding();
    }
  };

  return (
    <div
      className={`pointer-events-none fixed top-0 left-0 right-0 z-40 flex items-start justify-between gap-2 px-4 ${
        isTouchMode ? 'pt-[max(0.875rem,env(safe-area-inset-top))]' : 'pt-3'
      }`}
    >
      {/* Left: Unified Collapsible Studio Mission Widget (Studio interior only) */}
      <div
        className={`pointer-events-auto relative flex flex-col items-start gap-2 ${
          isTouchMode ? 'flex-1 min-w-0' : 'flex-none'
        }`}
      >
        {sceneArea === 'interior' ? (
          <section
            aria-label="Bảng nhiệm vụ Studio"
            className={`relative ${isTouchMode ? 'w-full' : 'w-[318px]'}`}
          >
            {/* Unified Long Header Bar (Fixed width filling remaining row space, toggles dropdown cleanly) */}
            <button
              type="button"
              onClick={toggleMissionPanel}
              aria-expanded={isMissionPanelOpen}
              title={
                isMissionPanelOpen
                  ? 'Thu gọn bảng nhiệm vụ'
                  : 'Mở rộng bảng nhiệm vụ'
              }
              className="miyako-banner w-full text-left px-3.5 py-2 flex items-center justify-between gap-2 rounded-full shadow-lg min-h-[40px] transition hover:brightness-110"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-base shrink-0">
                  {allMissionsDone ? '🎉' : '🎯'}
                </span>
                <div className="min-w-0">
                  <p className="miyako-title text-[10.5px] truncate flex items-center gap-1.5">
                    <span>
                      {isTouchMode
                        ? `NHIỆM VỤ (${completedCount}/${totalMissionCount})`
                        : 'NHIỆM VỤ STUDIO MIYAKO'}
                    </span>
                    {gameMode === 'challenge' && (
                      <span
                        title="Đang nhận đơn đặt hàng không gian"
                        className="inline-block w-1.5 h-1.5 rounded-full bg-amber-300 shrink-0"
                      />
                    )}
                  </p>
                  {!isTouchMode && (
                    <p className="miyako-subtitle text-[8.5px] truncate">
                      {allMissionsDone
                        ? 'ĐÃ HOÀN THÀNH TOÀN BỘ LỘ TRÌNH'
                        : `${completedCount}/${totalMissionCount} BƯỚC • ${missionProgressPct}% HOÀN TẤT`}
                    </p>
                  )}
                </div>
              </div>
              <span className="w-6 h-6 rounded-full bg-white/15 flex items-center justify-center text-white/90 shrink-0">
                {isMissionPanelOpen ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </span>
            </button>

            {/* Expanded Mission Content */}
            {isMissionPanelOpen && (
              <div
                className={`absolute left-0 glass-card rounded-3xl p-2.5 space-y-2.5 shadow-xl z-50 ${
                  isTouchMode
                    ? 'top-12 w-[calc(100vw-32px)] max-w-[340px]'
                    : 'top-[54px] w-[318px]'
                }`}
              >
                {/* Smooth Progress Bar */}
                <div className="h-1.5 w-full rounded-full bg-stone-200/80 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      allMissionsDone
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                        : 'bg-gradient-to-r from-[#FB923C] to-[#F97316]'
                    }`}
                    style={{ width: `${missionProgressPct}%` }}
                  />
                </div>

                {/* Sub-tabs: Guided Storyline vs Space Orders */}
                <div className="grid grid-cols-2 gap-1 rounded-2xl bg-stone-100/90 p-1">
                  <button
                    type="button"
                    onClick={() => setMissionPanelTab('story')}
                    className={`flex items-center justify-center gap-1 rounded-xl px-2 py-1 text-[11px] font-extrabold transition ${
                      missionPanelTab === 'story'
                        ? 'bg-white text-studio-ink shadow-sm'
                        : 'text-studio-muted hover:text-studio-ink'
                    }`}
                  >
                    <Sparkles className="w-3 h-3 text-[#F97316]" />
                    <span>Lộ Trình ({completedCount}/{totalMissionCount})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMissionPanelTab('orders')}
                    className={`flex items-center justify-center gap-1 rounded-xl px-2 py-1 text-[11px] font-extrabold transition ${
                      missionPanelTab === 'orders'
                        ? 'bg-white text-studio-ink shadow-sm'
                        : 'text-studio-muted hover:text-studio-ink'
                    }`}
                  >
                    <Trophy className="w-3 h-3 text-[#F97316]" />
                    <span>Đơn Đặt Hàng</span>
                  </button>
                </div>

                {missionPanelTab === 'story' ? (
                  <div className="max-h-[280px] overflow-y-auto pr-0.5 space-y-1.5">
                    {allMissionsDone && (
                      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/90 px-3 py-2 text-[11px] font-semibold text-emerald-900 leading-snug">
                        ✨ Tuyệt vời! Bạn đã hoàn tất hành trình nghệ nhân Miyako. Bạn có thể tự do pha thêm mùi mới hoặc chuyển sang tab{' '}
                        <button
                          type="button"
                          onClick={() => setMissionPanelTab('orders')}
                          className="font-extrabold underline text-emerald-700 hover:text-emerald-900"
                        >
                          Đơn Đặt Hàng
                        </button>{' '}
                        để thử thách không gian!
                      </div>
                    )}

                    {STUDIO_MISSIONS.map((mission) => {
                      const isDone = completedMissionIds.includes(mission.id);
                      const isCurrent = currentActiveMission?.id === mission.id;

                      if (isCurrent) {
                        return (
                          <div
                            key={mission.id}
                            className="rounded-2xl border border-orange-300 bg-gradient-to-br from-orange-50 to-amber-50/80 p-2.5 space-y-1.5 shadow-sm"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2 min-w-0">
                                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-xl bg-white text-sm shadow-sm">
                                  {mission.emoji}
                                </span>
                                <div className="min-w-0">
                                  <p className="text-[10px] font-black uppercase tracking-wider text-[#C2410C]">
                                    Nhiệm vụ {mission.stepNumber}/{totalMissionCount} • Tiếp theo
                                  </p>
                                  <p className="text-xs font-extrabold text-studio-ink leading-snug">
                                    {mission.titleVi}
                                  </p>
                                </div>
                              </div>
                            </div>
                            <p className="text-[11px] font-medium text-studio-ink/85 leading-relaxed">
                              {mission.descVi}
                            </p>
                            <div className="flex items-center justify-between gap-2 pt-0.5">
                              <span className="text-[10px] font-bold text-[#C2410C] truncate">
                                🎁 {mission.rewardVi}
                              </span>
                              <button
                                type="button"
                                onClick={() => triggerMissionAction(mission.id)}
                                className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#FB923C] to-[#F97316] px-2.5 py-1 text-[10.5px] font-extrabold text-white shadow-sm hover:brightness-105 active:scale-95 transition shrink-0"
                              >
                                <span>{mission.actionLabelVi}</span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      }

                      if (isDone) {
                        return (
                          <div
                            key={mission.id}
                            className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200/75 bg-emerald-50/70 px-2.5 py-1.5"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              <span className="text-[11px] font-bold text-emerald-900/80 line-through truncate">
                                {mission.titleVi}
                              </span>
                            </div>
                            <span className="text-[10px] font-extrabold text-emerald-700 shrink-0">
                              Xong
                            </span>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={mission.id}
                          className="flex items-center justify-between gap-2 rounded-2xl border border-stone-200/75 bg-white/80 px-2.5 py-1.5"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-stone-100 text-[10px] font-black text-studio-muted">
                              {mission.stepNumber}
                            </span>
                            <span className="text-[11px] font-bold text-studio-ink/85 truncate">
                              {mission.emoji} {mission.titleVi}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => triggerMissionAction(mission.id)}
                            className="rounded-full bg-stone-100 hover:bg-orange-100 px-2 py-0.5 text-[10px] font-extrabold text-studio-muted hover:text-[#C2410C] transition shrink-0"
                          >
                            Đi
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-[min(460px,62dvh)] overflow-y-auto pr-0.5">
                    <DailyOrderCard />
                    <div className="grid grid-cols-2 gap-1 rounded-2xl bg-stone-100 p-1">
                      <button
                        type="button"
                        onClick={() => setGameMode('free')}
                        className={`rounded-xl px-2 py-1 text-[10.5px] font-bold transition ${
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
                        className={`rounded-xl px-2 py-1 text-[10.5px] font-bold transition ${
                          gameMode === 'challenge'
                            ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm'
                            : 'text-studio-muted hover:text-studio-ink'
                        }`}
                      >
                        🏆 Nhận Đơn
                      </button>
                    </div>

                    {gameMode === 'challenge' ? (
                      <div className="space-y-2">
                        <select
                          aria-label="Chọn đơn đặt hàng không gian"
                          value={activeChallengeId}
                          onChange={(e) => setActiveChallengeId(e.target.value)}
                          className="w-full rounded-xl border border-stone-200 bg-white/95 px-2.5 py-1.5 text-xs font-extrabold text-studio-ink focus:outline-none focus:ring-2 focus:ring-orange-300"
                        >
                          {isDailyUnlocked && (
                            <option value={todayDailyChallenge.id}>
                              📅 Hôm nay: {todayDailyChallenge.titleVi}
                            </option>
                          )}
                          {activeChallenge.id.startsWith('daily_') &&
                            activeChallenge.id !== todayDailyChallenge.id && (
                              <option value={activeChallenge.id}>
                                📅 {activeChallenge.titleVi} (đơn cũ)
                              </option>
                            )}
                          {WORKSHOP_CHALLENGES.map((ch) => (
                            <option key={ch.id} value={ch.id}>
                              {ch.emoji} {ch.titleVi}
                            </option>
                          ))}
                        </select>

                        {/* Today's order is already described in the card above. */}
                        {activeChallenge.id !== todayDailyChallenge.id && (
                          <p className="text-[11px] font-medium text-studio-ink/90 leading-relaxed">
                            {activeChallenge.promptVi}
                          </p>
                        )}
                        {activeChallenge.twist && activeChallenge.id !== todayDailyChallenge.id && (
                          <p className="rounded-xl bg-violet-50 px-2 py-1 text-[10.5px] font-extrabold text-violet-800">
                            ⚡ {describeTwistVi(activeChallenge.twist)}
                          </p>
                        )}

                        <div className="flex flex-wrap gap-1">
                          <span className="rounded-full bg-orange-100 text-[#C2410C] px-2 py-0.5 text-[10px] font-extrabold">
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

                        <button
                          type="button"
                          onClick={() => goToZone('bench')}
                          className="w-full inline-flex items-center justify-center gap-1 rounded-full bg-gradient-to-r from-[#FB923C] to-[#F97316] px-3 py-1.5 text-[11px] font-extrabold text-white shadow-sm hover:brightness-105 transition"
                        >
                          <span>Pha theo đơn tại Bàn Pha Chế</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-stone-200/80 bg-white/80 p-2.5 space-y-2">
                        <p className="text-[11px] font-semibold text-studio-ink/85 leading-relaxed">
                          Bạn đang ở chế độ <strong>Pha Tự Do</strong>. Hãy chuyển sang <strong>Nhận Đơn</strong> nếu muốn thử phối hương cho các không gian như Góc Đọc Sách, Spa hay Cà Phê để được chấm điểm hợp gu!
                        </p>
                        <button
                          type="button"
                          onClick={() => setGameMode('challenge')}
                          className="w-full rounded-full bg-orange-100 hover:bg-orange-200/80 px-3 py-1.5 text-[11px] font-extrabold text-[#C2410C] transition"
                        >
                          🏆 Bật Đơn Đặt Hàng Không Gian
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        ) : null}
        {isTouchMode ? <StoryQuestIconButton area={sceneArea} /> : <StoryQuestChip />}
      </div>

      {/* Right: Khám Phá 12 Cung (Studio) + Avatar Customize + Settings */}
      <div className={`pointer-events-auto relative flex items-center shrink-0 ${isTouchMode ? 'gap-2' : 'gap-1.5'}`}>
          {sceneArea === 'interior' && (
            <button
              type="button"
              onClick={handleOpenZodiacDiscovery}
              title="Khám phá dấu hương 12 cung hoàng đạo phù hợp với bạn"
              className={`relative neo-pill flex items-center gap-1 rounded-full text-[11px] font-extrabold text-studio-ink hover:bg-white whitespace-nowrap ${
                isTouchMode ? 'h-10 px-3' : 'px-2.5 py-1.5'
              }`}
            >
              {isTouchMode && (discoveryStage === 'ask_style' || discoveryStage === 'ask_space') && (
                <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#F97316]" />
                </span>
              )}
              <span>{recommendedZodiac ? recommendedZodiac.symbol : '✨'}</span>
              {!isTouchMode && (
                <span>
                  {recommendedZodiac ? recommendedZodiac.nameVi : 'Khám Phá 12 Cung'}
                </span>
              )}
            </button>
          )}
          {/* Daily check-in pill */}
          <button
            type="button"
            onClick={() => {
              setIsProfileOpen(false);
              setIsSettingsOpen(false);
              setIsRoomOpen(false);
              openCheckin();
            }}
            title={canClaimCheckin ? 'Điểm danh: hôm nay có quà chưa nhận' : 'Điểm danh hằng ngày'}
            aria-label={canClaimCheckin ? 'Điểm danh, có quà chưa nhận' : 'Điểm danh'}
            className={`relative neo-pill flex items-center gap-1 rounded-full text-[11px] font-extrabold text-studio-ink hover:bg-white whitespace-nowrap ${
              isTouchMode ? 'h-10 px-2.5' : 'px-2.5 py-1.5'
            }`}
          >
            <span className="text-[13px] leading-none" aria-hidden>🎁</span>
            {!isTouchMode && <span>Điểm danh</span>}
            {canClaimCheckin && (
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-red-500 border-2 border-white" />
            )}
          </button>

          {/* Global Leaderboard Pill */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              setIsProfileOpen(false);
              setIsSettingsOpen(false);
              setIsRoomOpen(false);
              setIsLeaderboardOpen(true);
            }}
            title="Bảng xếp hạng toàn server"
            className={`neo-pill flex items-center gap-1 rounded-full text-[11px] font-extrabold text-studio-ink hover:bg-white whitespace-nowrap ${
              isTouchMode ? 'h-10 px-2.5' : 'px-2.5 py-1.5'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            {!isTouchMode && <span>BXH</span>}
          </button>

          {/* Online Room Pill */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              setIsProfileOpen(false);
              setIsSettingsOpen(false);
              setIsRoomOpen((v) => !v);
            }}
            title={`Phòng chơi: ${roomId} (${statusLabelVi})`}
            className={`neo-pill flex items-center gap-1.5 rounded-full text-[11px] font-extrabold text-studio-ink hover:bg-white whitespace-nowrap ${
              isTouchMode ? 'h-10 px-2.5' : 'px-2.5 py-1.5'
            } ${isRoomOpen ? 'bg-white ring-2 ring-emerald-300' : ''}`}
          >
            <span className={`w-2 h-2 rounded-full shrink-0 ${statusDotClass}`} />
            <Users className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>{onlinePlayerCount}</span>
            {!isTouchMode && (
              <span className="max-w-[74px] truncate text-[10px] font-bold text-studio-muted">
                #{roomId}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              setIsSettingsOpen(false);
              setIsRoomOpen(false);
              setIsProfileOpen((v) => !v);
            }}
            className={`neo-pill flex items-center gap-1.5 rounded-full text-[11px] font-bold text-studio-ink hover:bg-white ${
              isTouchMode ? 'h-10 px-3' : 'px-2.5 py-1.5'
            }`}
          >
            <span
              className="w-2.5 h-2.5 rounded-full border border-white shadow-sm"
              style={{ backgroundColor: playerOutfitHex }}
            />
            <UserCheck className={`${isTouchMode ? 'w-4 h-4' : 'w-3.5 h-3.5'} text-[#F97316]`} />
            {!isTouchMode && (
              <span className="max-w-[84px] truncate">{playerName}</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.unlockAndStart();
              soundEngine.playUiClick();
              setIsProfileOpen(false);
              setIsRoomOpen(false);
              setIsSettingsOpen((v) => !v);
            }}
            title="Cài đặt đồ họa & âm thanh"
            aria-label="Cài đặt đồ họa và âm thanh"
            className={`group neo-pill flex items-center justify-center rounded-full hover:bg-white ${
              isTouchMode ? 'w-10 h-10' : 'w-9 h-9'
            } ${isSettingsOpen ? 'bg-white ring-2 ring-orange-300' : ''}`}
          >
            <Settings
              className={`${
                isTouchMode ? 'w-[18px] h-[18px]' : 'w-4 h-4'
              } text-studio-ink transition-transform duration-300 group-hover:rotate-45`}
            />
          </button>

          {/* Room / Online Multiplayer Popover */}
          {isRoomOpen && (
            <div
              className={`glass-card absolute right-0 top-12 rounded-3xl p-3.5 z-50 space-y-2.5 shadow-2xl ${
                isTouchMode ? 'w-[min(calc(100vw-32px),300px)]' : 'w-72'
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-extrabold text-studio-ink flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${statusDotClass}`} />
                  <span>{statusLabelVi}</span>
                </p>
                <button
                  type="button"
                  onClick={() => setIsRoomOpen(false)}
                  aria-label="Đóng bảng phòng chơi"
                  className="w-6 h-6 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-studio-muted hover:text-studio-ink transition"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="rounded-2xl bg-stone-100/90 p-2.5 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-studio-muted">Mã phòng:</span>
                  <span className="font-black text-studio-ink">#{roomId}</span>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-studio-muted">Người chơi thật:</span>
                  <span className="font-extrabold text-emerald-700">{onlinePlayerCount}/16</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiClick();
                      void handleCopyInviteLink(roomId);
                    }}
                    className="inline-flex items-center justify-center gap-1 rounded-full bg-white border border-stone-200 px-2.5 py-1.5 text-[11px] font-extrabold text-studio-ink hover:bg-orange-50 transition"
                  >
                    {copiedRoomLink ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span>Đã chép link</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3 text-[#F97316]" />
                        <span>Mời bạn</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiClick();
                      const newId = generatePrivateRoomId();
                      switchRoom(newId);
                      void handleCopyInviteLink(newId);
                    }}
                    className="inline-flex items-center justify-center gap-1 rounded-full bg-gradient-to-r from-[#FB923C] to-[#F97316] px-2.5 py-1.5 text-[11px] font-extrabold text-white shadow-sm hover:brightness-105 transition"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Phòng riêng</span>
                  </button>
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const next = normalizeRoomId(roomInput);
                  if (!roomInput.trim()) return;
                  soundEngine.playUiClick();
                  switchRoom(next);
                  setRoomInput('');
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  type="text"
                  value={roomInput}
                  onChange={(e) => setRoomInput(e.target.value)}
                  placeholder="Nhập mã phòng (vd: miyako-ab12)"
                  maxLength={24}
                  className="flex-1 min-w-0 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-studio-ink placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-300"
                />
                <button
                  type="submit"
                  className="rounded-full bg-studio-ink px-3 py-1.5 text-[11px] font-extrabold text-white hover:opacity-90 transition shrink-0"
                >
                  Vào
                </button>
              </form>
            </div>
          )}

          {/* Unified Gear Settings Popover (Ultra-compact, hover-only descriptions) */}
          {isSettingsOpen && (
            <div
              className={`glass-card absolute right-0 top-12 rounded-3xl p-3.5 z-50 space-y-2.5 shadow-2xl ${
                isTouchMode ? 'w-[min(calc(100vw-32px),292px)]' : 'w-64'
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-extrabold text-studio-ink flex items-center gap-1.5">
                  <Settings className="w-3.5 h-3.5 text-[#F97316]" />
                  Cài Đặt
                </p>
                <div className="flex items-center gap-1.5">
                  <FpsBadge />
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
                  <Monitor className="w-3.5 h-3.5 text-[#F97316]" />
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
                  <Music2 className="w-3.5 h-3.5 text-[#F97316]" />
                  Âm Thanh
                </button>
              </div>

              {settingsTab === 'graphics' ? (
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      {
                        mode: 'auto' as GraphicsMode,
                        title: 'Tự động',
                        badge: activePreset.shortLabelVi,
                        desc: `${graphicsReasonVi} (Tự động tối đa ${isTouchMode ? 'Thấp' : 'Trung Bình'} theo FPS)`,
                      },
                      {
                        mode: 'ultra_low' as GraphicsMode,
                        title: 'Cực Thấp',
                        badge: null,
                        desc: GRAPHICS_PRESETS.ultra_low.descVi,
                      },
                      {
                        mode: 'low' as GraphicsMode,
                        title: 'Thấp',
                        badge: null,
                        desc: GRAPHICS_PRESETS.low.descVi,
                      },
                      {
                        mode: 'medium' as GraphicsMode,
                        title: 'Trung Bình',
                        badge: null,
                        desc: GRAPHICS_PRESETS.medium.descVi,
                      },
                      {
                        mode: 'high' as GraphicsMode,
                        title: 'Cao',
                        badge: null,
                        desc: GRAPHICS_PRESETS.high.descVi,
                      },
                      {
                        mode: 'ultra' as GraphicsMode,
                        title: 'Cực Cao',
                        badge: null,
                        desc: GRAPHICS_PRESETS.ultra.descVi,
                      },
                    ] as const
                  ).map((opt) => {
                    const selected = graphicsMode === opt.mode;
                    return (
                      <button
                        key={opt.mode}
                        type="button"
                        onClick={() => setGraphicsMode(opt.mode)}
                        className={`group relative w-full flex items-center justify-between gap-1.5 rounded-2xl px-3 py-2 border transition ${
                          opt.mode === 'auto' ? 'col-span-2' : ''
                        } ${
                          selected
                            ? 'bg-orange-50 border-orange-400 shadow-sm'
                            : 'bg-white/85 border-stone-200/80 hover:border-orange-200'
                        }`}
                      >
                        <span className="text-[11px] font-extrabold text-studio-ink whitespace-nowrap">
                          {opt.title}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          {opt.badge && (
                            <span className="rounded-full bg-orange-100 text-[#C2410C] px-1.5 py-0.5 text-[9.5px] font-bold">
                              {opt.badge}
                            </span>
                          )}
                          {selected && <Check className="w-3 h-3 text-[#F97316]" />}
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
                          ? 'bg-[#F97316] text-white'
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
                      className="w-full accent-[#F97316] cursor-pointer"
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
            <div
              className={`glass-card absolute right-0 top-12 rounded-3xl p-4 z-50 shadow-2xl ${
                isTouchMode ? 'w-[min(calc(100vw-32px),270px)]' : 'w-64'
              }`}
            >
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
                className="w-full rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-bold text-studio-ink focus:outline-none focus:ring-2 focus:ring-orange-300"
              />
              {accountEnabled && (
                <button
                  type="button"
                  onClick={() => {
                    setIsProfileOpen(false);
                    setAccountPanelOpen(true);
                  }}
                  className={`mt-2 w-full rounded-xl px-3 py-2 text-left text-[11.5px] font-extrabold border transition ${
                    account
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                      : 'bg-[#1C1626] border-[#1C1626] text-white hover:bg-[#2A2236]'
                  }`}
                >
                  {account ? '☁️ Đã lưu lên đám mây · Tài khoản' : '☁️ Đăng nhập Google để lưu tiến trình'}
                </button>
              )}
            </div>
          )}
        </div>
        <GlobalLeaderboardModal
        isOpen={isLeaderboardOpen}
        onClose={() => setIsLeaderboardOpen(false)}
      />
    </div>
  );
}
