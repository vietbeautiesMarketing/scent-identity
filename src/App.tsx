import { X } from 'lucide-react';
import { useEffect } from 'react';
import { soundEngine } from './audio/soundEngine';
import { WorkshopCanvas } from './components/scene/WorkshopCanvas';
import { BottomTrayBar } from './components/ui/BottomTrayBar';
import { BotLiveInspectModal } from './components/ui/BotLiveInspectModal';
import { CraftingBenchPanel } from './components/ui/CraftingBenchPanel';
import { GuideDialogueModal } from './components/ui/GuideDialogueModal';
import { LoadingScreenOverlay } from './components/ui/LoadingScreenOverlay';
import { RightStationRail } from './components/ui/RightStationRail';
import { ScentIdentityModal } from './components/ui/ScentIdentityModal';
import { ShelfBrowserDrawer } from './components/ui/ShelfBrowserDrawer';
import { ShowcaseInspectModal } from './components/ui/ShowcaseInspectModal';
import { StartScreenOverlay } from './components/ui/StartScreenOverlay';
import { StudioStoryWhisper } from './components/ui/StudioStoryWhisper';
import { TopHUD } from './components/ui/TopHUD';
import { VisitorOnboardingModal } from './components/ui/VisitorOnboardingModal';
import { WorkshopChatPanel } from './components/ui/WorkshopChatPanel';
import { useWorkshopStore } from './store/useWorkshopStore';

function ShowcaseSidebar() {
  const activeZone = useWorkshopStore((s) => s.activeZone);
  const goToZone = useWorkshopStore((s) => s.goToZone);
  const showcaseItems = useWorkshopStore((s) => s.showcaseItems);
  const openShowcaseInspect = useWorkshopStore((s) => s.openShowcaseInspect);

  if (activeZone !== 'showcase') return null;

  return (
    <aside className="pointer-events-auto fixed top-[72px] bottom-4 right-[68px] sm:right-[74px] z-20 w-[325px] sm:w-[360px] max-w-[calc(100vw-84px)] glass-card rounded-3xl p-4 flex flex-col gap-3 overflow-hidden">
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
        {showcaseItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => openShowcaseInspect(item.id)}
            className="w-full text-left rounded-2xl bg-white/90 hover:bg-pink-50/70 border border-stone-200/80 p-3 transition flex items-center gap-3"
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

function ToastBanner() {
  const toastMessage = useWorkshopStore((s) => s.toastMessage);
  const clearToast = useWorkshopStore((s) => s.clearToast);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(clearToast, 3000);
    return () => clearTimeout(t);
  }, [toastMessage, clearToast]);

  if (!toastMessage) return null;

  return (
    <div className="pointer-events-none fixed top-[68px] left-1/2 -translate-x-1/2 z-40 max-w-[92vw]">
      <div className="miyako-banner flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold">
        <span className="miyako-title text-[10px] shrink-0">MIYAKO HOME</span>
        <span className="text-white/40">|</span>
        <span className="text-white font-semibold">{toastMessage}</span>
      </div>
    </div>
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
    <main className="relative w-screen h-screen overflow-hidden bg-studio-cream select-none">
      <WorkshopCanvas />
      <StartScreenOverlay />

      {gamePhase === 'playing' && (
        <>
          <TopHUD />
          <ToastBanner />
        </>
      )}

      {gamePhase === 'playing' && sceneArea === 'courtyard' && (
        <WorkshopChatPanel channel="garden" />
      )}

      {gamePhase === 'playing' && sceneArea === 'interior' && (
        <>
          <RightStationRail />
          <WorkshopChatPanel channel="studio" />
          <ShelfBrowserDrawer />
          <CraftingBenchPanel />
          <ShowcaseSidebar />
          <BottomTrayBar />
          <ScentIdentityModal />
          <ShowcaseInspectModal />
          <BotLiveInspectModal />
          <GuideDialogueModal />
          <VisitorOnboardingModal />
          <StudioStoryWhisper />
        </>
      )}

      {/* Dedicated Miyako Home Loading Screen for Area Transitions */}
      <LoadingScreenOverlay />
    </main>
  );
}

export default App;
