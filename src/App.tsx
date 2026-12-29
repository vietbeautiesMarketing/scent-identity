import { X } from 'lucide-react';
import { useEffect } from 'react';
import { soundEngine } from './audio/soundEngine';
import { WorkshopCanvas } from './components/scene/WorkshopCanvas';
import { BottomTrayBar } from './components/ui/hud/BottomTrayBar';
import { BotLiveInspectModal } from './components/ui/modals/BotLiveInspectModal';
import { CraftingBenchPanel } from './components/ui/workshop/CraftingBenchPanel';
import { CourtyardMascotDialogueModal } from './components/ui/modals/CourtyardMascotDialogueModal';
import { GiftGreetingModal } from './components/ui/modals/GiftGreetingModal';
import { GuideDialogueModal } from './components/ui/modals/GuideDialogueModal';
import { LoadingScreenOverlay } from './components/ui/screens/LoadingScreenOverlay';
import { MobileTouchControls } from './components/ui/hud/MobileTouchControls';
import { RightStationRail } from './components/ui/hud/RightStationRail';
import { ScentIdentityModal } from './components/ui/modals/ScentIdentityModal';
import { ShelfBrowserDrawer } from './components/ui/workshop/ShelfBrowserDrawer';
import { ShowcaseInspectModal } from './components/ui/modals/ShowcaseInspectModal';
import { StartScreenOverlay } from './components/ui/screens/StartScreenOverlay';
import { StudioEntryReadyModal } from './components/ui/modals/StudioEntryReadyModal';
import { StudioStoryWhisper } from './components/ui/hud/StudioStoryWhisper';
import { StudioTutorialBanner } from './components/ui/hud/StudioTutorialBanner';
import { TopHUD } from './components/ui/hud/TopHUD';
import { useWorkshopStore } from './store/useWorkshopStore';
import { getActiveStudioTutorialStep } from './utils/studioTutorial';
import { VisitorOnboardingModal } from './components/ui/modals/VisitorOnboardingModal';
import { VoucherRewardModal } from './components/ui/modals/VoucherRewardModal';
import { WorldWelcomeModal } from './components/ui/modals/WorldWelcomeModal';
import { WorkshopChatPanel } from './components/ui/hud/WorkshopChatPanel';
import { ChapterTitleCard } from './components/ui/story/ChapterTitleCard';
import { StoryDialogueOverlay } from './components/ui/story/StoryDialogueOverlay';
import { StoryDirector } from './components/ui/story/StoryDirector';
import { DailyReminder } from './components/ui/daily/DailyReminder';
import { CheckinModal } from './components/ui/checkin/CheckinModal';
import { FriendChallengeModal } from './components/ui/challenge/FriendChallengeModal';
import { TetLocModal } from './components/ui/event/TetLocModal';
import { GiftPickerModal } from './components/ui/friends/GiftPickerModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AccountPanel } from './components/ui/account/AccountPanel';
import { AccountSync } from './components/ui/account/AccountSync';
import { StoryJournalPanel } from './components/ui/story/StoryJournal';
import { StoryNotices } from './components/ui/story/StoryNotices';

function ShowcaseSidebar() {
  const activeZone = useWorkshopStore((s) => s.activeZone);
  const goToZone = useWorkshopStore((s) => s.goToZone);
  const showcaseItems = useWorkshopStore((s) => s.showcaseItems);
  const openShowcaseInspect = useWorkshopStore((s) => s.openShowcaseInspect);
  const hasCompletedStudioTutorial = useWorkshopStore((s) => s.hasCompletedStudioTutorial);
  const gamePhase = useWorkshopStore((s) => s.gamePhase);
  const sceneArea = useWorkshopStore((s) => s.sceneArea);
  const isTransitioningArea = useWorkshopStore((s) => s.isTransitioningArea);
  const isOnboardingOpen = useWorkshopStore((s) => s.isOnboardingOpen);
  const isIdentityModalOpen = useWorkshopStore((s) => s.isIdentityModalOpen);
  const isVoucherPopupOpen = useWorkshopStore((s) => s.isVoucherPopupOpen);
  const isZodiacRevealOpen = useWorkshopStore((s) => s.isZodiacRevealOpen);
  const drops = useWorkshopStore((s) => s.drops);
  const completedMissionIds = useWorkshopStore((s) => s.completedMissionIds);

  if (activeZone !== 'showcase') return null;

  const activeTutorialStep = getActiveStudioTutorialStep({
    hasCompletedStudioTutorial,
    gamePhase,
    sceneArea,
    isTransitioningArea,
    isOnboardingOpen,
    isIdentityModalOpen,
    isVoucherPopupOpen,
    isZodiacRevealOpen,
    dropsCount: drops.length,
    totalDrops: drops.reduce((sum, d) => sum + d.drops, 0),
    completedMissionIds,
  });
  const highlightFirstShowcase = activeTutorialStep?.id === 'explore_showcase';

  return (
    <aside className="pointer-events-auto fixed inset-x-3 bottom-3 top-auto max-h-[60dvh] w-auto sm:inset-x-auto sm:top-[72px] sm:bottom-4 sm:right-[74px] sm:w-[360px] sm:max-h-none z-20 sm:max-w-[calc(100vw-84px)] glass-card rounded-3xl p-4 flex flex-col gap-3 overflow-hidden">
      <div className="miyako-banner rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2">
        <div>
          <h2 className="miyako-title text-xs sm:text-[13px]">
            BỘ SƯU TẬP MIYAKO ({showcaseItems.length})
          </h2>
          <p className="miyako-subtitle text-[9px] mt-0.5">
            CHUYÊN NGHIỆP - ĐẲNG CẤP • ẤN PHẨM TRƯNG BÀY
          </p>
        </div>
        <button
          type="button"
          onClick={() => goToZone('roam')}
          aria-label="Đóng Bàn Trưng Bày"
          className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center text-white/80 hover:bg-white/25 hover:text-white transition"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto pr-1 space-y-2">
        {showcaseItems.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            onClick={() => openShowcaseInspect(item.id)}
            className={`w-full text-left rounded-2xl bg-white/90 hover:bg-pink-50/70 border p-3 transition flex items-center gap-3 ${
              highlightFirstShowcase && idx === 0
                ? 'tutorial-glow-ring border-orange-400'
                : 'border-stone-200/80'
            }`}
          >
            <div
              className="w-10 h-10 rounded-2xl shrink-0 flex items-center justify-center text-lg shadow-inner border border-white"
              style={{ backgroundColor: item.evaluation.blendedColorHex }}
            >
              {item.evaluation.archetype.badgeEmoji}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-extrabold text-studio-ink truncate">
                {item.design.customName}
              </p>
              <p className="text-[10.5px] font-semibold text-studio-muted truncate">
                {item.creatorName} • {item.design.reedCount} que
              </p>
            </div>
            <div className="text-right shrink-0">
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-extrabold text-rose-600">
                ❤️ {item.likes}
              </span>
            </div>
          </button>
        ))}
      </div>
    </aside>
  );
}

export function App() {
  const initPresence = useWorkshopStore((s) => s.initPresence);
  const gamePhase = useWorkshopStore((s) => s.gamePhase);
  const sceneArea = useWorkshopStore((s) => s.sceneArea);

  useEffect(() => {
    const cleanup = initPresence();
    return cleanup;
  }, [initPresence]);

  useEffect(() => {
    const unlock = () => {
      if (useWorkshopStore.getState().gamePhase === 'playing') {
        soundEngine.unlockAndStart();
        window.removeEventListener('pointerdown', unlock);
        window.removeEventListener('keydown', unlock);
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  return (
    <main className="relative w-screen h-[100dvh] overflow-hidden bg-studio-cream select-none">
      <ErrorBoundary scope="scene">
        <WorkshopCanvas />
      </ErrorBoundary>
      <StartScreenOverlay />

      {gamePhase === 'playing' && <TopHUD />}
      {gamePhase === 'playing' && <MobileTouchControls />}
      {gamePhase === 'playing' && <WorldWelcomeModal />}
      {gamePhase === 'playing' && <StudioEntryReadyModal />}

      {gamePhase === 'playing' && sceneArea === 'courtyard' && (
        <>
          <WorkshopChatPanel channel="garden" />
          <CourtyardMascotDialogueModal />
        </>
      )}

      {gamePhase === 'playing' && sceneArea === 'interior' && (
        <>
          <StudioTutorialBanner />
          <RightStationRail />
          <WorkshopChatPanel channel="studio" />
          <ShelfBrowserDrawer />
          <CraftingBenchPanel />
          <ShowcaseSidebar />
          <BottomTrayBar />
          <VoucherRewardModal />
          <ScentIdentityModal />
          <ShowcaseInspectModal />
          <BotLiveInspectModal />
          <GuideDialogueModal />
          <GiftGreetingModal />
          <VisitorOnboardingModal />
          <StudioStoryWhisper />
        </>
      )}

      {gamePhase === 'playing' && (
        <>
          <StoryDirector />
          <DailyReminder />
          <StoryDialogueOverlay />
          <ChapterTitleCard />
          <StoryNotices />
          <StoryJournalPanel />
          <CheckinModal />
          <GiftPickerModal />
          <TetLocModal />
          <FriendChallengeModal />
        </>
      )}

      {/* Optional Google sign-in (hidden when no client ID is configured) */}
      <AccountSync />
      <AccountPanel />

      {/* Dedicated Miyako Home Loading Screen for Area Transitions */}
      <LoadingScreenOverlay />
    </main>
  );
}

export default App;
