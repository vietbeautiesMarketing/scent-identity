import { Compass, FlaskConical, MapPin, Sparkles, Store, X } from 'lucide-react';
import { useState } from 'react';
import { soundEngine } from '../../../audio/soundEngine';
import { StationZone, useWorkshopStore } from '../../../store/useWorkshopStore';
import { getActiveStudioTutorialStep } from '../../../utils/studioTutorial';
import { useMobileTouchMode } from './MobileTouchControls';

const STATION_ITEMS: { id: StationZone; label: string; icon: JSX.Element }[] = [
  { id: 'roam', label: 'Toàn Phòng', icon: <Compass className="w-4 h-4" /> },
  { id: 'shelf', label: 'Kệ Tinh Dầu', icon: <Store className="w-4 h-4" /> },
  { id: 'bench', label: 'Bàn Pha Chế', icon: <FlaskConical className="w-4 h-4" /> },
  { id: 'showcase', label: 'Bàn Trưng Bày', icon: <Sparkles className="w-4 h-4" /> },
];

export function RightStationRail() {
  const activeZone = useWorkshopStore((s) => s.activeZone);
  const goToZone = useWorkshopStore((s) => s.goToZone);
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
  const isTouchMode = useMobileTouchMode();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
  const glowTargetZone =
    activeTutorialStep && activeZone !== activeTutorialStep.targetZone
      ? activeTutorialStep.targetZone
      : null;

  if (isTouchMode) {
    return (
      <div className="pointer-events-auto fixed left-4 top-[66px] safe-top z-30">
        <button
          type="button"
          onClick={() => {
            soundEngine.playUiClick();
            setMobileMenuOpen((v) => !v);
          }}
          aria-label="Mở menu khu vực Studio"
          aria-expanded={mobileMenuOpen}
          className={`w-10 h-10 rounded-full flex items-center justify-center border shadow-md transition ${
            mobileMenuOpen
              ? 'bg-[#1C1626] text-[#FB923C] border-orange-400/50'
              : 'neo-pill text-studio-ink'
          } ${glowTargetZone ? 'tutorial-glow-ring' : ''}`}
        >
          {mobileMenuOpen ? <X className="w-[18px] h-[18px]" /> : <MapPin className="w-[18px] h-[18px] text-[#F97316]" />}
        </button>

        {mobileMenuOpen && (
          <div className="mt-2 glass-card rounded-2xl p-1.5 flex flex-col gap-1 min-w-[158px] shadow-xl">
            {STATION_ITEMS.map((item) => {
              const isActive = activeZone === item.id;
              return (
                <button
                  key={`mob_${item.id}`}
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setMobileMenuOpen(false);
                    goToZone(item.id);
                  }}
                  className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-extrabold transition ${
                    isActive
                      ? 'bg-gradient-to-r from-[#FB923C] to-[#F97316] text-white shadow-sm'
                      : glowTargetZone === item.id
                        ? 'tutorial-glow-ring bg-orange-50 text-[#C2410C]'
                        : 'text-studio-ink hover:bg-orange-50'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <nav
      aria-label="Chọn khu vực trong phòng workshop"
      className="pointer-events-auto flex fixed right-4 top-1/2 -translate-y-1/2 z-30 neo-pill rounded-full p-1.5 flex-col items-center gap-1.5"
    >
      {STATION_ITEMS.map((item) => {
        const isActive = activeZone === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => goToZone(item.id)}
            aria-label={item.label}
            className={`group relative w-10 h-10 rounded-full flex items-center justify-center transition ${
              isActive
                ? 'bg-gradient-to-br from-[#FB923C] to-[#F97316] text-white shadow-sm'
                : glowTargetZone === item.id
                  ? 'tutorial-glow-ring bg-orange-50 text-[#F97316]'
                  : 'text-studio-ink hover:bg-orange-50'
            }`}
          >
            {item.icon}
            <span className="pointer-events-none absolute right-full mr-2.5 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-studio-ink/95 text-white px-3 py-1 text-[11px] font-bold shadow-md opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0 transition-all duration-150">
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
