import {
  Armchair,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  DoorOpen,
  FlaskConical,
  MessageCircle,
  RotateCcw,
  Sparkles,
  Store,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { PointerEvent as ReactPointerEvent, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import {
  adjustCameraYaw,
  adjustCameraZoom,
  motionBridge,
  resetCameraControl,
  resetTouchInput,
  triggerPlayerJump,
} from '../../state/motionBridge';
import { CourtyardMascotId, useWorkshopStore } from '../../store/useWorkshopStore';

const STICK_MAX_RADIUS = 40;

const COURTYARD_MASCOT_NAMES: Record<CourtyardMascotId, string> = {
  chi_nha: 'Chị Nhã',
  hoang: 'Hoàng',
  momo: 'Mo Mo',
  chi_nhi: 'Chị Nhi',
  bot: 'Bột',
};

export function useMobileTouchMode(): boolean {
  const [enabled, setEnabled] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      (typeof window.matchMedia === 'function' &&
        window.matchMedia('(pointer: coarse)').matches) ||
      window.innerWidth <= 900
    );
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hasMatchMedia = typeof window.matchMedia === 'function';
    const mq = hasMatchMedia ? window.matchMedia('(pointer: coarse)') : null;
    const sync = () => {
      setEnabled(Boolean(mq?.matches) || window.innerWidth <= 900);
    };
    sync();
    window.addEventListener('resize', sync);
    mq?.addEventListener('change', sync);
    return () => {
      window.removeEventListener('resize', sync);
      mq?.removeEventListener('change', sync);
    };
  }, []);

  return enabled;
}

export function MobileTouchControls() {
  const isTouchMode = useMobileTouchMode();

  const gamePhase = useWorkshopStore((s) => s.gamePhase);
  const sceneArea = useWorkshopStore((s) => s.sceneArea);
  const isTransitioningArea = useWorkshopStore((s) => s.isTransitioningArea);
  const activeZone = useWorkshopStore((s) => s.activeZone);

  // Blocking overlays / drawers
  const activeCourtyardMascotDialogue = useWorkshopStore((s) => s.activeCourtyardMascotDialogue);
  const isGuideDialogueOpen = useWorkshopStore((s) => s.isGuideDialogueOpen);
  const isIdentityModalOpen = useWorkshopStore((s) => s.isIdentityModalOpen);
  const inspectedDiffuserId = useWorkshopStore((s) => s.inspectedDiffuserId);
  const inspectedBotId = useWorkshopStore((s) => s.inspectedBotId);
  const isOnboardingOpen = useWorkshopStore((s) => s.isOnboardingOpen);
  const isZodiacRevealOpen = useWorkshopStore((s) => s.isZodiacRevealOpen);
  const isChatOpen = useWorkshopStore((s) => s.isChatOpen);
  const isGardenChatOpen = useWorkshopStore((s) => s.isGardenChatOpen);

  // Courtyard contextual prompts & actions
  const isNearStudioDoor = useWorkshopStore((s) => s.isNearStudioDoor);
  const seatedGardenSeatId = useWorkshopStore((s) => s.seatedGardenSeatId);
  const nearbyGardenSeatId = useWorkshopStore((s) => s.nearbyGardenSeatId);
  const nearbyCourtyardMascotId = useWorkshopStore((s) => s.nearbyCourtyardMascotId);
  const enterStudioInterior = useWorkshopStore((s) => s.enterStudioInterior);
  const sitOnGardenSeat = useWorkshopStore((s) => s.sitOnGardenSeat);
  const standUpFromGardenSeat = useWorkshopStore((s) => s.standUpFromGardenSeat);
  const openCourtyardMascotDialogue = useWorkshopStore((s) => s.openCourtyardMascotDialogue);

  // Interior contextual prompts & actions
  const isNearExitDoor = useWorkshopStore((s) => s.isNearExitDoor);
  const seatedStoolId = useWorkshopStore((s) => s.seatedStoolId);
  const nearbyStoolId = useWorkshopStore((s) => s.nearbyStoolId);
  const nearbyZone = useWorkshopStore((s) => s.nearbyZone);
  const isNearGuide = useWorkshopStore((s) => s.isNearGuide);
  const nearbyBotId = useWorkshopStore((s) => s.nearbyBotId);
  const exitStudioToCourtyard = useWorkshopStore((s) => s.exitStudioToCourtyard);
  const sitOnStool = useWorkshopStore((s) => s.sitOnStool);
  const standUpFromStool = useWorkshopStore((s) => s.standUpFromStool);
  const goToZone = useWorkshopStore((s) => s.goToZone);
  const setGuideDialogueOpen = useWorkshopStore((s) => s.setGuideDialogueOpen);
  const openBotInspect = useWorkshopStore((s) => s.openBotInspect);

  const [thumb, setThumb] = useState({ x: 0, y: 0, outerRim: false });
  const [sprintLocked, setSprintLocked] = useState(false);
  const activePointerIdRef = useRef<number | null>(null);

  const areaBlocked =
    sceneArea === 'courtyard'
      ? Boolean(activeCourtyardMascotDialogue) || isGardenChatOpen
      : activeZone !== 'roam' ||
        isChatOpen ||
        isGuideDialogueOpen ||
        isIdentityModalOpen ||
        Boolean(inspectedDiffuserId) ||
        Boolean(inspectedBotId) ||
        isOnboardingOpen ||
        isZodiacRevealOpen;

  const visible =
    isTouchMode &&
    gamePhase === 'playing' &&
    !isTransitioningArea &&
    !areaBlocked;

  useEffect(() => {
    if (!visible) {
      activePointerIdRef.current = null;
      resetTouchInput();
      setSprintLocked(false);
      setThumb({ x: 0, y: 0, outerRim: false });
    }
    return () => {
      resetTouchInput();
    };
  }, [visible]);

  if (!visible) return null;

  const updateStickFromEvent = (e: ReactPointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > STICK_MAX_RADIUS) {
      dx = (dx / dist) * STICK_MAX_RADIUS;
      dy = (dy / dist) * STICK_MAX_RADIUS;
    }
    const nx = dx / STICK_MAX_RADIUS;
    const nz = dy / STICK_MAX_RADIUS;
    const mag = Math.hypot(nx, nz);

    motionBridge.touchInput.moveX = nx;
    motionBridge.touchInput.moveZ = nz;
    setThumb({ x: dx, y: dy, outerRim: mag > 0.85 });
  };

  const releaseStick = (pointerId: number) => {
    if (activePointerIdRef.current !== pointerId) return;
    activePointerIdRef.current = null;
    motionBridge.touchInput.moveX = 0;
    motionBridge.touchInput.moveZ = 0;
    setThumb({ x: 0, y: 0, outerRim: false });
  };

  const handleStickDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== null) return;
    e.stopPropagation();
    soundEngine.unlockAndStart();
    activePointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic environments without pointer capture support
    }
    updateStickFromEvent(e);
  };

  const handleStickMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateStickFromEvent(e);
  };

  const handleStickUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    releaseStick(e.pointerId);
  };

  const handleJump = () => {
    soundEngine.unlockAndStart();
    if (sceneArea === 'courtyard') {
      if (motionBridge.playerSeatedStoolId || seatedGardenSeatId) {
        standUpFromGardenSeat();
      }
    } else {
      if (motionBridge.playerSeatedStoolId || seatedStoolId) {
        standUpFromStool();
      }
      if (activeZone === 'showcase') {
        goToZone('roam');
      }
    }
    if (triggerPlayerJump()) {
      soundEngine.playJump();
    }
  };

  const toggleSprint = () => {
    soundEngine.unlockAndStart();
    soundEngine.playUiClick();
    setSprintLocked((prev) => {
      const next = !prev;
      motionBridge.touchInput.sprint = next;
      return next;
    });
  };

  // Resolve primary contextual action (E equivalent)
  let primaryAction: {
    label: string;
    icon: JSX.Element;
    onPress: () => void;
  } | null = null;

  if (sceneArea === 'courtyard') {
    if (seatedGardenSeatId) {
      primaryAction = {
        label: 'Đứng Dậy',
        icon: <Armchair className="w-4 h-4 shrink-0" />,
        onPress: () => {
          soundEngine.playUiClick();
          standUpFromGardenSeat();
        },
      };
    } else if (isNearStudioDoor) {
      primaryAction = {
        label: 'Vào Studio',
        icon: <DoorOpen className="w-4 h-4 shrink-0" />,
        onPress: () => {
          soundEngine.playUiClick();
          enterStudioInterior();
        },
      };
    } else if (nearbyGardenSeatId) {
      primaryAction = {
        label:
          nearbyGardenSeatId === 'garden_egg_chair'
            ? 'Ngồi Ghế Xích Đu'
            : 'Ngồi Nghỉ',
        icon: <Armchair className="w-4 h-4 shrink-0" />,
        onPress: () => {
          soundEngine.playUiClick();
          sitOnGardenSeat(nearbyGardenSeatId);
        },
      };
    }
  } else {
    if (seatedStoolId) {
      primaryAction = {
        label: 'Đứng Dậy',
        icon: <Armchair className="w-4 h-4 shrink-0" />,
        onPress: () => {
          soundEngine.playUiClick();
          standUpFromStool();
        },
      };
    } else if (nearbyZone === 'shelf') {
      primaryAction = {
        label: 'Kệ Tinh Dầu',
        icon: <Store className="w-4 h-4 shrink-0" />,
        onPress: () => {
          soundEngine.playUiClick();
          goToZone('shelf');
        },
      };
    } else if (nearbyZone === 'bench') {
      primaryAction = {
        label: 'Bàn Pha Chế',
        icon: <FlaskConical className="w-4 h-4 shrink-0" />,
        onPress: () => {
          soundEngine.playUiClick();
          goToZone('bench');
        },
      };
    } else if (nearbyZone === 'showcase') {
      primaryAction = {
        label: 'Bàn Trưng Bày',
        icon: <Sparkles className="w-4 h-4 shrink-0" />,
        onPress: () => {
          soundEngine.playUiClick();
          goToZone('showcase');
        },
      };
    } else if (nearbyStoolId) {
      primaryAction = {
        label: 'Ngồi Ghế',
        icon: <Armchair className="w-4 h-4 shrink-0" />,
        onPress: () => {
          soundEngine.playUiClick();
          sitOnStool(nearbyStoolId);
        },
      };
    } else if (isNearExitDoor) {
      primaryAction = {
        label: 'Ra Sân Vườn',
        icon: <DoorOpen className="w-4 h-4 shrink-0" />,
        onPress: () => {
          soundEngine.playUiClick();
          exitStudioToCourtyard();
        },
      };
    }
  }

  // Resolve talk / inspect contextual action (F equivalent)
  let talkAction: {
    label: string;
    onPress: () => void;
  } | null = null;

  if (sceneArea === 'courtyard') {
    if (nearbyCourtyardMascotId) {
      talkAction = {
        label: `Nói Chuyện • ${COURTYARD_MASCOT_NAMES[nearbyCourtyardMascotId]}`,
        onPress: () => {
          soundEngine.playUiClick();
          openCourtyardMascotDialogue(nearbyCourtyardMascotId);
        },
      };
    }
  } else {
    if (isNearGuide) {
      talkAction = {
        label: 'Hỏi Chuyên Gia',
        onPress: () => {
          soundEngine.playUiClick();
          setGuideDialogueOpen(true);
        },
      };
    } else if (nearbyBotId) {
      talkAction = {
        label: 'Xem Bạn Pha',
        onPress: () => {
          soundEngine.playUiClick();
          openBotInspect(nearbyBotId);
        },
      };
    }
  }

  return (
    <>
      {/* Top-Right Compact Camera Controls: Zoom In/Out & Pan Left/Reset/Right */}
      <div className="pointer-events-auto fixed right-3 top-[58px] safe-top z-30 flex items-center gap-1 rounded-full bg-[#1C1626]/70 backdrop-blur-md border border-white/30 px-1.5 py-1 shadow-lg">
        <button
          type="button"
          onClick={() => {
            soundEngine.playUiClick();
            adjustCameraZoom(-0.16);
          }}
          aria-label="Phóng to góc nhìn"
          title="Phóng to"
          className="w-8 h-8 rounded-full flex items-center justify-center text-white/95 hover:bg-white/15 active:scale-90 transition"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            soundEngine.playUiClick();
            adjustCameraZoom(0.16);
          }}
          aria-label="Thu nhỏ góc nhìn"
          title="Thu nhỏ"
          className="w-8 h-8 rounded-full flex items-center justify-center text-white/95 hover:bg-white/15 active:scale-90 transition"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <span className="w-px h-4 bg-white/25 mx-0.5" aria-hidden="true" />
        <button
          type="button"
          onClick={() => {
            soundEngine.playUiClick();
            adjustCameraYaw(0.42);
          }}
          aria-label="Xoay góc nhìn sang trái"
          title="Nhìn sang trái"
          className="w-8 h-8 rounded-full flex items-center justify-center text-white/95 hover:bg-white/15 active:scale-90 transition"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            soundEngine.playUiClick();
            resetCameraControl();
          }}
          aria-label="Đưa góc nhìn về chính giữa"
          title="Góc nhìn mặc định"
          className="w-8 h-8 rounded-full flex items-center justify-center text-[#FDBA74] hover:bg-white/15 active:scale-90 transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            soundEngine.playUiClick();
            adjustCameraYaw(-0.42);
          }}
          aria-label="Xoay góc nhìn sang phải"
          title="Nhìn sang phải"
          className="w-8 h-8 rounded-full flex items-center justify-center text-white/95 hover:bg-white/15 active:scale-90 transition"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Bottom-Left: Multi-touch Analog Thumbstick */}
      <div className="pointer-events-auto fixed left-4 bottom-4 safe-bottom z-30">
        <div
          role="slider"
          aria-label="Cần điều khiển di chuyển nhân vật"
          aria-valuetext="Analog Joystick"
          onPointerDown={handleStickDown}
          onPointerMove={handleStickMove}
          onPointerUp={handleStickUp}
          onPointerCancel={handleStickUp}
          onLostPointerCapture={handleStickUp}
          className={`touch-none relative w-[116px] h-[116px] rounded-full bg-[#1C1626]/45 backdrop-blur-md border-2 flex items-center justify-center shadow-xl transition-colors ${
            thumb.outerRim || sprintLocked
              ? 'border-[#FB923C] ring-4 ring-orange-400/30'
              : 'border-white/45'
          }`}
        >
          {/* Subtle directional guide dots */}
          <span className="pointer-events-none absolute top-2 text-[9px] font-black text-white/55">▲</span>
          <span className="pointer-events-none absolute bottom-2 text-[9px] font-black text-white/55">▼</span>
          <span className="pointer-events-none absolute left-2.5 text-[9px] font-black text-white/55">◀</span>
          <span className="pointer-events-none absolute right-2.5 text-[9px] font-black text-white/55">▶</span>

          {/* Inner reference ring */}
          <div className="pointer-events-none w-[64px] h-[64px] rounded-full border border-white/20" />

          {/* Movable Thumbstick Nub */}
          <div
            style={{
              transform: `translate3d(${thumb.x}px, ${thumb.y}px, 0)`,
            }}
            className={`pointer-events-none absolute w-12 h-12 rounded-full border-2 border-white shadow-[0_4px_14px_rgba(249,115,22,0.55)] flex items-center justify-center transition-colors ${
              thumb.outerRim
                ? 'bg-gradient-to-br from-[#FDBA74] to-[#EA580C]'
                : 'bg-gradient-to-br from-[#FB923C] to-[#F97316]'
            }`}
          >
            <div className="w-3.5 h-3.5 rounded-full bg-white/85" />
          </div>
        </div>
      </div>

      {/* Bottom-Right: Contextual Vietnamese Action Pills + Sprint + Jump */}
      <div className="pointer-events-none fixed right-4 bottom-4 safe-bottom z-30 flex flex-col items-end gap-2">
        {(primaryAction || talkAction) && (
          <div className="pointer-events-auto flex flex-col items-end gap-2 mb-0.5">
            {talkAction && (
              <button
                type="button"
                onClick={talkAction.onPress}
                className="miyako-banner min-h-[44px] px-4 py-2 rounded-full flex items-center gap-2 text-xs font-extrabold text-amber-100 shadow-xl active:scale-95 transition"
              >
                <MessageCircle className="w-4 h-4 text-[#FB923C] shrink-0" />
                <span className="whitespace-nowrap">{talkAction.label}</span>
              </button>
            )}
            {primaryAction && (
              <button
                type="button"
                onClick={primaryAction.onPress}
                className="min-h-[44px] px-4 py-2 rounded-full bg-gradient-to-r from-[#FB923C] to-[#F97316] text-white border-2 border-white/80 shadow-[0_4px_16px_rgba(249,115,22,0.45)] flex items-center gap-2 text-xs font-black active:scale-95 transition"
              >
                {primaryAction.icon}
                <span className="whitespace-nowrap">{primaryAction.label}</span>
              </button>
            )}
          </div>
        )}

        <div className="pointer-events-auto flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleSprint}
            aria-label="Bật hoặc tắt chạy nhanh"
            aria-pressed={sprintLocked || thumb.outerRim}
            className={`touch-none w-12 h-12 rounded-full border-2 flex flex-col items-center justify-center shadow-lg active:scale-95 transition ${
              sprintLocked || thumb.outerRim
                ? 'bg-gradient-to-br from-[#FB923C] to-[#EA580C] border-white text-white ring-4 ring-orange-400/35'
                : 'bg-[#1C1626]/75 backdrop-blur-md border-white/45 text-white/90'
            }`}
          >
            <Zap className="w-4 h-4" />
            <span className="text-[8.5px] font-black leading-none mt-0.5">Chạy</span>
          </button>

          <button
            type="button"
            onClick={handleJump}
            aria-label="Nhảy"
            className="touch-none w-14 h-14 rounded-full bg-gradient-to-br from-[#FB923C] to-[#F97316] border-2 border-white text-white shadow-[0_6px_18px_rgba(249,115,22,0.5)] flex flex-col items-center justify-center active:scale-90 transition"
          >
            <ArrowUp className="w-5 h-5 stroke-[2.6]" />
            <span className="text-[9.5px] font-black leading-none">Nhảy</span>
          </button>
        </div>
      </div>
    </>
  );
}
