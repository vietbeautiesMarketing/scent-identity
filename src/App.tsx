import { Sparkles, X } from 'lucide-react';
import { useEffect } from 'react';
import { soundEngine } from './audio/soundEngine';
import { WorkshopCanvas } from './components/scene/WorkshopCanvas';
import { BottomTrayBar } from './components/ui/BottomTrayBar';
import { BotLiveInspectModal } from './components/ui/BotLiveInspectModal';
import { CraftingBenchPanel } from './components/ui/CraftingBenchPanel';
import { RightStationRail } from './components/ui/RightStationRail';
import { ScentIdentityModal } from './components/ui/ScentIdentityModal';
import { ShelfBrowserDrawer } from './components/ui/ShelfBrowserDrawer';
import { ShowcaseInspectModal } from './components/ui/ShowcaseInspectModal';
import { TopHUD } from './components/ui/TopHUD';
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
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-extrabold text-studio-ink">
            Bàn Trưng Bày Chung ({showcaseItems.length})
          </h2>
          <p className="text-[11px] text-studio-muted">
            Chạm vào bình tán hương của Bot hoặc của bạn để ngửi thử & thả tim
          </p>
        </div>
        <button
          type="button"
          onClick={() => goToZone('roam')}
          aria-label="Đóng Bàn Trưng Bày"
          className="w-7 h-7 rounded-full bg-stone-100 flex items-center justify-center text-studio-muted hover:text-studio-ink"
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
                {item.creatorEmoji} {item.creatorName} • {item.design.reedCount} que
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
    <div className="pointer-events-none fixed top-[68px] left-1/2 -translate-x-1/2 z-40">
      <div className="flex items-center gap-1.5 rounded-full bg-studio-ink/90 text-white px-4 py-1.5 text-xs font-bold shadow-lg backdrop-blur-md">
        <Sparkles className="w-3.5 h-3.5 text-pink-300" />
        <span>{toastMessage}</span>
      </div>
    </div>
  );
}

export function App() {
  const initPresence = useWorkshopStore((s) => s.initPresence);

  useEffect(() => {
    const cleanup = initPresence();
    return cleanup;
  }, [initPresence]);

  useEffect(() => {
    const unlock = () => {
      soundEngine.unlockAndStart();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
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
      <TopHUD />
      <ToastBanner />
      <RightStationRail />
      <WorkshopChatPanel />
      <ShelfBrowserDrawer />
      <CraftingBenchPanel />
      <ShowcaseSidebar />
      <BottomTrayBar />
      <ScentIdentityModal />
      <ShowcaseInspectModal />
      <BotLiveInspectModal />
    </main>
  );
}

export default App;
