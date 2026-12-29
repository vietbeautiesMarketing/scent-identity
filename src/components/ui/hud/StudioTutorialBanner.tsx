import { ArrowRight, Sparkles, X } from 'lucide-react';
import { soundEngine } from '../../../audio/soundEngine';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { getActiveStudioTutorialStep } from '../../../utils/studioTutorial';

/** The tutorial step on show right now, or null when the banner is hidden. */
export function useVisibleTutorialStep() {
  const activeZone = useWorkshopStore((s) => s.activeZone);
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

  const totalDrops = drops.reduce((sum, d) => sum + d.drops, 0);
  const activeStep = getActiveStudioTutorialStep({
    hasCompletedStudioTutorial,
    gamePhase,
    sceneArea,
    isTransitioningArea,
    isOnboardingOpen,
    isIdentityModalOpen,
    isVoucherPopupOpen,
    isZodiacRevealOpen,
    dropsCount: drops.length,
    totalDrops,
    completedMissionIds,
  });

  return activeZone === 'roam' || activeZone === 'showcase' ? activeStep : null;
}

export function StudioTutorialBanner() {
  const activeStep = useVisibleTutorialStep();
  const activeZone = useWorkshopStore((s) => s.activeZone);
  const goToZone = useWorkshopStore((s) => s.goToZone);
  const dismissStudioTutorial = useWorkshopStore((s) => s.dismissStudioTutorial);

  if (!activeStep) return null;

  const hintText =
    activeZone === 'showcase' && activeStep.id === 'explore_showcase'
      ? activeStep.panelHintVi
      : activeStep.roamHintVi;

  // On wide screens the top bar's buttons reach past the middle and the shelf labels sit right
  // below it, so the banner goes to the bottom, right of the open chat (which ends at 326px).
  // It sits above the tray, which grows past the middle once it holds notes; with the showcase
  // open there is no tray but a list on the right.
  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-auto fixed top-[114px] left-1/2 -translate-x-1/2 z-30 w-[min(460px,calc(100vw-24px))] lg:top-auto lg:left-[338px] lg:translate-x-0 ${
        activeZone === 'showcase'
          ? 'lg:bottom-4 lg:w-[min(460px,calc(100vw-784px))]'
          : 'lg:bottom-[88px] xl:left-1/2 xl:-translate-x-1/2'
      }`}
    >
      <div className="tutorial-glow-ring rounded-2xl bg-[#1C1626]/95 border border-orange-400/70 px-3 py-2 text-white shadow-xl flex items-center gap-2.5">
        <div
          className={`w-8 h-8 rounded-xl bg-gradient-to-br from-[#FB923C] to-[#F97316] flex items-center justify-center shrink-0 shadow-sm animate-pulse ${
            activeZone === 'showcase' ? 'lg:hidden xl:flex' : ''
          }`}
        >
          <Sparkles className="w-4 h-4 text-white" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-black uppercase tracking-wider text-[#FDBA74]">
              Hướng dẫn {activeStep.stepNumber}/{activeStep.totalSteps}
            </span>
            <div className="flex items-center gap-1" aria-hidden="true">
              {[1, 2, 3, 4].map((num) => (
                <span
                  key={num}
                  className={`h-1.5 rounded-full transition-all ${
                    num === activeStep.stepNumber
                      ? 'w-4 bg-[#FB923C]'
                      : num < activeStep.stepNumber
                        ? 'w-1.5 bg-emerald-400'
                        : 'w-1.5 bg-white/25'
                  }`}
                />
              ))}
            </div>
          </div>
          <p className="text-xs font-extrabold text-white truncate">
            {activeStep.titleVi}
          </p>
          <p className="text-[10.5px] text-white/80 leading-snug line-clamp-2">
            {hintText}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {activeZone !== activeStep.targetZone && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                goToZone(activeStep.targetZone);
              }}
              className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#FB923C] to-[#F97316] px-2.5 py-1.5 text-[11px] font-black text-white shadow hover:brightness-105 transition whitespace-nowrap"
            >
              <span>Đến ngay</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          )}
          <button
            type="button"
            onClick={dismissStudioTutorial}
            title="Bỏ qua hướng dẫn"
            aria-label="Bỏ qua hướng dẫn"
            className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/75 hover:text-white transition"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
