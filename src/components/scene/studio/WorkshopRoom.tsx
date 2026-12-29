import { Html, RoundedBox } from '@react-three/drei';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { soundEngine } from '../../../audio/soundEngine';
import {
  detectNearbyBot,
  detectNearbyStool,
  detectNearbyZone,
  getSupportHeight,
  isNearGiftCorner,
  isNearInteriorExit,
  isNearStudioGuide,
  motionBridge,
  NearbyStationZone,
  resetPlayerJump,
  resolveObstacleCollision,
  setPlayerWalkTarget,
  stepPlayerJump,
  STUDIO_RUN_SPEED,
  STUDIO_STOOLS,
  STUDIO_WALK_SPEED,
  triggerPlayerJump,
} from '../../../state/motionBridge';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import {
  INTERIOR_TARGET_POPULATION,
} from '../../../utils/hybridBots';
import {
  getOakFloorTexture,
  getRunnerRugTexture,
  getTuftedRugTexture,
  getWainscotWallTexture,
} from '../../../utils/studioTextures';
import { Avatar3D } from '../characters/Avatar3D';
import { FragranceShelf3D } from './FragranceShelf3D';
import { ShowcaseTable3D } from './ShowcaseTable3D';
import { StudioDecor3D } from './StudioDecor3D';
import { StudioGiftCorner3D } from './StudioGiftCorner3D';
import { StudioGuide3D } from './StudioGuide3D';
import { StudioTutorialGlow3D } from './StudioTutorialGlow3D';
import { Workbenches3D } from './Workbenches3D';
import { ParticipantsLayer } from '../characters/ParticipantsLayer';
import { StoryWorldMarkers3D } from '../StoryWorldMarkers3D';
import { useDayKey } from '../../../hooks/useSeason';
import { StaticInstancer } from '../StaticInstancer';

export function WorkshopRoom() {
  const gamePhase = useWorkshopStore((s) => s.gamePhase);
  const resolvedTier = useWorkshopStore((s) => s.resolvedGraphicsTier);
  const dayKey = useDayKey();
  const playerName = useWorkshopStore((s) => s.playerName);
  const playerOutfitHex = useWorkshopStore((s) => s.playerOutfitHex);
  const playerAccessory = useWorkshopStore((s) => s.playerAccessory);
  const drops = useWorkshopStore((s) => s.drops);
  const openShowcaseInspect = useWorkshopStore((s) => s.openShowcaseInspect);
  const openBotInspect = useWorkshopStore((s) => s.openBotInspect);
  const activeZone = useWorkshopStore((s) => s.activeZone);
  const goToZone = useWorkshopStore((s) => s.goToZone);
  const sitOnStool = useWorkshopStore((s) => s.sitOnStool);
  const standUpFromStool = useWorkshopStore((s) => s.standUpFromStool);
  const setNearbyZone = useWorkshopStore((s) => s.setNearbyZone);
  const setNearbyStoolId = useWorkshopStore((s) => s.setNearbyStoolId);
  const setNearbyBotId = useWorkshopStore((s) => s.setNearbyBotId);
  const setNearExitDoor = useWorkshopStore((s) => s.setNearExitDoor);
  const setNearGuide = useWorkshopStore((s) => s.setNearGuide);
  const setGuideDialogueOpen = useWorkshopStore((s) => s.setGuideDialogueOpen);
  const setNearGiftCorner = useWorkshopStore((s) => s.setNearGiftCorner);
  const setGiftCardOpen = useWorkshopStore((s) => s.setGiftCardOpen);
  const exitStudioToCourtyard = useWorkshopStore((s) => s.exitStudioToCourtyard);
  const isNearExitDoor = useWorkshopStore((s) => s.isNearExitDoor);
  const closeIdentityModal = useWorkshopStore((s) => s.closeIdentityModal);

  const floorTex = useMemo(() => getOakFloorTexture(), []);
  const wallTex = useMemo(() => getWainscotWallTexture(), []);
  const centerRugTex = useMemo(() => getTuftedRugTexture('center'), []);
  const shelfRugTex = useMemo(() => getTuftedRugTexture('shelf'), []);
  const showcaseRugTex = useMemo(() => getTuftedRugTexture('showcase'), []);
  const runnerRugTex = useMemo(() => getRunnerRugTexture(), []);
  const localAvatar = useMemo(
    () => ({
      skinHex: '#FDE4CF',
      outfitHex: playerOutfitHex,
      hairHex: '#2C253E',
      accessory: playerAccessory,
      badgeEmoji: '✨',
    }),
    [playerOutfitHex, playerAccessory]
  );
  const localHeldNoteIds = useMemo(() => drops.map((d) => d.noteId), [drops]);

  const keysPressed = useRef<Record<string, boolean>>({});
  const shiftHeldRef = useRef(false);
  const moveVelRef = useRef({ x: 0, z: 0 });
  const stuckTimerRef = useRef(0);
  const targetRingRef = useRef<THREE.Mesh>(null);
  const lastNearbyRef = useRef<NearbyStationZone>(null);
  const lastStoolRef = useRef<string | null>(null);
  const lastBotRef = useRef<string | null>(null);
  const lastExitDoorRef = useRef(false);
  const lastNearGuideRef = useRef(false);
  const lastNearGiftRef = useRef(false);

  const isIdentityModalOpen = useWorkshopStore((s) => s.isIdentityModalOpen);
  const isVoucherPopupOpen = useWorkshopStore((s) => s.isVoucherPopupOpen);
  const closeVoucherPopup = useWorkshopStore((s) => s.closeVoucherPopup);
  const inspectedDiffuserId = useWorkshopStore((s) => s.inspectedDiffuserId);
  const inspectedBotId = useWorkshopStore((s) => s.inspectedBotId);
  const isGuideDialogueOpen = useWorkshopStore((s) => s.isGuideDialogueOpen);
  const isStoryOverlayOpen = useWorkshopStore(
    (s) => s.activeStoryDialogue !== null || s.chapterTitleCard !== null || s.isStoryJournalOpen
  );
  const isGiftCardOpen = useWorkshopStore((s) => s.isGiftCardOpen);
  const isOnboardingOpen = useWorkshopStore((s) => s.isOnboardingOpen);
  const isZodiacRevealOpen = useWorkshopStore((s) => s.isZodiacRevealOpen);
  const closeOnboarding = useWorkshopStore((s) => s.closeOnboarding);
  const setZodiacRevealOpen = useWorkshopStore((s) => s.setZodiacRevealOpen);

  const clearMovementKeys = () => {
    keysPressed.current = {};
    shiftHeldRef.current = false;
    motionBridge.playerRunning = false;
  };

  useEffect(() => {
    if (
      gamePhase !== 'playing' ||
      activeZone === 'bench' ||
      activeZone === 'shelf' ||
      isIdentityModalOpen ||
      isVoucherPopupOpen ||
      inspectedDiffuserId ||
      inspectedBotId ||
      isGuideDialogueOpen ||
      isStoryOverlayOpen ||
      isGiftCardOpen ||
      isOnboardingOpen ||
      isZodiacRevealOpen
    ) {
      clearMovementKeys();
    }
  }, [
    gamePhase,
    activeZone,
    isIdentityModalOpen,
    isVoucherPopupOpen,
    inspectedDiffuserId,
    inspectedBotId,
    isGuideDialogueOpen,
    isStoryOverlayOpen,
    isGiftCardOpen,
    isOnboardingOpen,
    isZodiacRevealOpen,
  ]);

  useEffect(() => {
    const MOVE_CODES = new Set([
      'KeyW',
      'KeyA',
      'KeyS',
      'KeyD',
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
    ]);

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        clearMovementKeys();
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) {
        clearMovementKeys();
        return;
      }

      const code = e.code;
      const key = e.key.toLowerCase();

      if (code === 'Escape' || key === 'escape') {
        clearMovementKeys();
        motionBridge.playerPath = [];
        motionBridge.pendingSeatStoolId = null;
        closeIdentityModal();
        closeVoucherPopup(false);
        openShowcaseInspect(null);
        openBotInspect(null);
        setGuideDialogueOpen(false);
        setGiftCardOpen(false);
        if (useWorkshopStore.getState().isOnboardingOpen) closeOnboarding(true);
        setZodiacRevealOpen(false);
        standUpFromStool();
        if (useWorkshopStore.getState().activeZone !== 'roam') {
          goToZone('roam');
        }
        return;
      }

      const st = useWorkshopStore.getState();
      if (
        st.gamePhase !== 'playing' ||
        st.activeZone === 'bench' ||
        st.activeZone === 'shelf' ||
        st.isIdentityModalOpen ||
        st.isVoucherPopupOpen ||
        st.inspectedDiffuserId ||
        st.inspectedBotId ||
        st.isGuideDialogueOpen ||
        st.activeStoryDialogue ||
        st.chapterTitleCard ||
        st.isStoryJournalOpen ||
        st.giftNpc ||
        st.isCheckinOpen ||
        st.isTetLocOpen ||
        st.friendChallengePhase === 'offer' ||
        st.friendChallengePhase === 'result' ||
        st.isGiftCardOpen ||
        st.isOnboardingOpen ||
        st.isZodiacRevealOpen
      ) {
        clearMovementKeys();
        return;
      }

      if (code === 'Space') {
        e.preventDefault();
        shiftHeldRef.current = e.shiftKey;
        if (document.activeElement instanceof HTMLButtonElement) {
          document.activeElement.blur();
        }
        if (e.repeat) return;
        if (motionBridge.playerSeatedStoolId || st.seatedStoolId) {
          standUpFromStool();
        }
        if (st.activeZone === 'showcase') {
          goToZone('roam');
        }
        if (triggerPlayerJump()) {
          soundEngine.playJump();
        }
        return;
      }

      if (code === 'KeyF') {
        if (st.activeZone === 'roam') {
          if (st.isNearGuide) {
            setGuideDialogueOpen(true);
            soundEngine.playChatPop();
          } else if (st.nearbyBotId) {
            openBotInspect(st.nearbyBotId);
          }
        }
        return;
      }

      if (code === 'KeyE') {
        if (st.activeZone === 'roam') {
          if (st.seatedStoolId) {
            standUpFromStool();
          } else if (st.nearbyZone) {
            goToZone(st.nearbyZone);
          } else if (st.nearbyStoolId) {
            sitOnStool(st.nearbyStoolId);
          } else if (st.isNearGiftCorner) {
            setGiftCardOpen(true);
          } else if (st.isNearExitDoor) {
            exitStudioToCourtyard();
          }
        }
        return;
      }

      if (code === 'ShiftLeft' || code === 'ShiftRight' || e.key === 'Shift') {
        shiftHeldRef.current = true;
        return;
      }

      if (MOVE_CODES.has(code)) {
        e.preventDefault();
        shiftHeldRef.current = e.shiftKey;
        motionBridge.playerPath = [];
        motionBridge.pendingSeatStoolId = null;
        stuckTimerRef.current = 0;
        if (motionBridge.playerSeatedStoolId) {
          standUpFromStool();
        }
        if (st.activeZone === 'showcase') {
          goToZone('roam');
        }
        keysPressed.current[code] = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === 'ShiftLeft' || code === 'ShiftRight' || e.key === 'Shift') {
        shiftHeldRef.current = false;
        return;
      }
      shiftHeldRef.current = e.shiftKey;
      if (MOVE_CODES.has(code)) {
        keysPressed.current[code] = false;
      }
    };

    const onBlur = () => clearMovementKeys();
    const onVisibilityChange = () => {
      if (document.hidden) clearMovementKeys();
    };
    const onFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) {
        clearMovementKeys();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focusin', onFocusIn);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [
    closeIdentityModal,
    closeOnboarding,
    closeVoucherPopup,
    exitStudioToCourtyard,
    goToZone,
    openBotInspect,
    openShowcaseInspect,
    setGuideDialogueOpen,
    setZodiacRevealOpen,
    sitOnStool,
    standUpFromStool,
  ]);

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta);
    const st = useWorkshopStore.getState();
    const movementBlocked =
      st.gamePhase !== 'playing' ||
      st.activeZone === 'bench' ||
      st.activeZone === 'shelf' ||
      st.isIdentityModalOpen ||
      st.isVoucherPopupOpen ||
      Boolean(st.inspectedDiffuserId) ||
      Boolean(st.inspectedBotId) ||
      st.isGuideDialogueOpen ||
      Boolean(st.activeStoryDialogue) ||
      Boolean(st.chapterTitleCard) ||
      st.isStoryJournalOpen ||
      st.isOnboardingOpen ||
      st.isZodiacRevealOpen;

    const k = keysPressed.current;
    const ti = motionBridge.touchInput;
    const joyMag = !movementBlocked ? Math.hypot(ti.moveX, ti.moveZ) : 0;
    const joyActive = joyMag > 0.08;
    const shiftHeld = !movementBlocked && shiftHeldRef.current;
    const running = !movementBlocked && (shiftHeld || ti.sprint || joyMag > 0.85);
    let speed = running ? STUDIO_RUN_SPEED : STUDIO_WALK_SPEED;
    let mx = 0;
    let mz = 0;
    if (!movementBlocked) {
      if (k['KeyW'] || k['ArrowUp']) mz -= 1;
      if (k['KeyS'] || k['ArrowDown']) mz += 1;
      if (k['KeyA'] || k['ArrowLeft']) mx -= 1;
      if (k['KeyD'] || k['ArrowRight']) mx += 1;
      if (joyActive && mx === 0 && mz === 0) {
        mx = ti.moveX;
        mz = ti.moveZ;
        if (!running) {
          speed *= Math.min(1, joyMag / 0.85);
        }
        motionBridge.playerPath = [];
        motionBridge.pendingSeatStoolId = null;
        stuckTimerRef.current = 0;
        if (motionBridge.playerSeatedStoolId) {
          st.standUpFromStool();
        }
        if (st.activeZone === 'showcase') {
          st.goToZone('roam');
        }
      }
    }

    if (mx !== 0 || mz !== 0) {
      stuckTimerRef.current = 0;
      const len = Math.hypot(mx, mz);
      mx /= len;
      mz /= len;
      const camYaw = motionBridge.cameraControl.yawOffset;
      if (Math.abs(camYaw) > 0.01) {
        const cosY = Math.cos(camYaw);
        const sinY = Math.sin(camYaw);
        const rMx = mx * cosY + mz * sinY;
        const rMz = -mx * sinY + mz * cosY;
        mx = rMx;
        mz = rMz;
      }
      const accelAlpha = 1 - Math.exp(-18 * dt);
      moveVelRef.current.x = THREE.MathUtils.lerp(moveVelRef.current.x, mx * speed, accelAlpha);
      moveVelRef.current.z = THREE.MathUtils.lerp(moveVelRef.current.z, mz * speed, accelAlpha);
      const rawX = motionBridge.playerPos[0] + moveVelRef.current.x * dt;
      const rawZ = motionBridge.playerPos[2] + moveVelRef.current.z * dt;
      const [nx, nz] = resolveObstacleCollision(rawX, rawZ, motionBridge.playerJumpY);

      motionBridge.playerPos[0] = nx;
      motionBridge.playerPos[2] = nz;
      motionBridge.playerTarget[0] = nx;
      motionBridge.playerTarget[2] = nz;
      motionBridge.playerRotY = Math.atan2(mx, mz);
      motionBridge.playerMoving = true;
    } else if (motionBridge.playerPath.length > 0) {
      moveVelRef.current.x = 0;
      moveVelRef.current.z = 0;
      const nextWp = motionBridge.playerPath[0];
      const dx = nextWp[0] - motionBridge.playerPos[0];
      const dz = nextWp[1] - motionBridge.playerPos[2];
      const dist = Math.hypot(dx, dz);

      if (dist <= 0.14) {
        stuckTimerRef.current = 0;
        motionBridge.playerPath.shift();
        if (motionBridge.playerPath.length === 0) {
          motionBridge.playerMoving = false;
          // Auto-sit if player clicked a distant stool
          if (motionBridge.pendingSeatStoolId) {
            const stool = STUDIO_STOOLS.find(
              (s) => s.id === motionBridge.pendingSeatStoolId
            );
            motionBridge.pendingSeatStoolId = null;
            if (stool) {
              motionBridge.playerPos[0] = stool.position[0];
              motionBridge.playerPos[2] = stool.position[2];
              motionBridge.playerRotY = stool.facingRotY;
              motionBridge.playerSeatedStoolId = stool.id;
              useWorkshopStore.setState({
                seatedStoolId: stool.id,
              });
            }
          }
        }
      } else {
        const prevX = motionBridge.playerPos[0];
        const prevZ = motionBridge.playerPos[2];
        const step = Math.min(dist, speed * dt);
        const rawX = prevX + (dx / dist) * step;
        const rawZ = prevZ + (dz / dist) * step;
        const [nx, nz] = resolveObstacleCollision(rawX, rawZ, motionBridge.playerJumpY);
        const moved = Math.hypot(nx - prevX, nz - prevZ);

        motionBridge.playerPos[0] = nx;
        motionBridge.playerPos[2] = nz;
        motionBridge.playerRotY = Math.atan2(dx, dz);
        motionBridge.playerMoving = true;

        // Guard against stuck auto-walk against an edge/obstacle
        if (moved < 0.002) {
          stuckTimerRef.current += dt;
          if (stuckTimerRef.current > 0.25) {
            motionBridge.playerPath = [];
            motionBridge.pendingSeatStoolId = null;
            motionBridge.playerTarget[0] = nx;
            motionBridge.playerTarget[2] = nz;
            motionBridge.playerMoving = false;
            stuckTimerRef.current = 0;
          }
        } else {
          stuckTimerRef.current = 0;
        }
      }
    } else {
      stuckTimerRef.current = 0;
      if (movementBlocked) {
        moveVelRef.current.x = 0;
        moveVelRef.current.z = 0;
        motionBridge.playerMoving = false;
      } else {
        const decelAlpha = 1 - Math.exp(-22 * dt);
        moveVelRef.current.x = THREE.MathUtils.lerp(moveVelRef.current.x, 0, decelAlpha);
        moveVelRef.current.z = THREE.MathUtils.lerp(moveVelRef.current.z, 0, decelAlpha);
        const velMag = Math.hypot(moveVelRef.current.x, moveVelRef.current.z);
        if (velMag < 0.04) {
          moveVelRef.current.x = 0;
          moveVelRef.current.z = 0;
          motionBridge.playerMoving = false;
        } else {
          const rawX = motionBridge.playerPos[0] + moveVelRef.current.x * dt;
          const rawZ = motionBridge.playerPos[2] + moveVelRef.current.z * dt;
          const [nx, nz] = resolveObstacleCollision(rawX, rawZ, motionBridge.playerJumpY);
          motionBridge.playerPos[0] = nx;
          motionBridge.playerPos[2] = nz;
          motionBridge.playerTarget[0] = nx;
          motionBridge.playerTarget[2] = nz;
          motionBridge.playerMoving = velMag >= 0.08;
        }
      }
    }

    motionBridge.playerRunning = motionBridge.playerMoving && running;

    if (motionBridge.playerMoving && !motionBridge.playerJumping && activeZone === 'roam') {
      soundEngine.playFootstep(motionBridge.playerRunning, 'studio');
    }

    if (movementBlocked) {
      resetPlayerJump();
    } else {
      const supportY = getSupportHeight(
        motionBridge.playerPos[0],
        motionBridge.playerPos[2],
        motionBridge.playerJumpY,
        'interior'
      );
      const { landed, autoJumped } = stepPlayerJump(dt, supportY);
      if (landed) {
        soundEngine.playLand();
      }
      if (autoJumped) {
        soundEngine.playJump();
      }
      if (!motionBridge.playerSeatedStoolId) {
        const [safeX, safeZ] = resolveObstacleCollision(
          motionBridge.playerPos[0],
          motionBridge.playerPos[2],
          motionBridge.playerJumpY
        );
        motionBridge.playerPos[0] = safeX;
        motionBridge.playerPos[2] = safeZ;
      }
    }

    if (targetRingRef.current) {
      const distToTarget = Math.hypot(
        motionBridge.playerTarget[0] - motionBridge.playerPos[0],
        motionBridge.playerTarget[2] - motionBridge.playerPos[2]
      );
      const showRing =
        st.gamePhase === 'playing' &&
        activeZone === 'roam' &&
        !motionBridge.playerSeatedStoolId &&
        distToTarget > 0.18;
      targetRingRef.current.visible = showRing;
      if (showRing) {
        targetRingRef.current.position.set(
          motionBridge.playerTarget[0],
          0.02,
          motionBridge.playerTarget[2]
        );
        const pulse = 1 + Math.sin(state.clock.getElapsedTime() * 6) * 0.12;
        targetRingRef.current.scale.set(pulse, pulse, 1);
      }
    }

    // Proximity checks (only trigger Zustand updates when IDs change)
    if (st.gamePhase === 'playing' && activeZone === 'roam') {
      const px = motionBridge.playerPos[0];
      const pz = motionBridge.playerPos[2];

      const detectedZone = detectNearbyZone(px, pz);
      if (detectedZone !== lastNearbyRef.current) {
        lastNearbyRef.current = detectedZone;
        setNearbyZone(detectedZone);
      }

      const detectedStool = detectNearbyStool(px, pz)?.id ?? null;
      if (detectedStool !== lastStoolRef.current) {
        lastStoolRef.current = detectedStool;
        setNearbyStoolId(detectedStool);
      }

      const detectedBot = detectNearbyBot(px, pz);
      if (detectedBot !== lastBotRef.current) {
        lastBotRef.current = detectedBot;
        setNearbyBotId(detectedBot);
      }

      const detectedExit = isNearInteriorExit(px, pz);
      if (detectedExit !== lastExitDoorRef.current) {
        lastExitDoorRef.current = detectedExit;
        setNearExitDoor(detectedExit);
      }

      const detectedGuide = isNearStudioGuide(px, pz);
      if (detectedGuide !== lastNearGuideRef.current) {
        lastNearGuideRef.current = detectedGuide;
        setNearGuide(detectedGuide);
      }

      const detectedGiftCorner = isNearGiftCorner(px, pz);
      if (detectedGiftCorner !== lastNearGiftRef.current) {
        lastNearGiftRef.current = detectedGiftCorner;
        setNearGiftCorner(detectedGiftCorner);
      }
    } else {
      if (lastNearbyRef.current !== null) {
        lastNearbyRef.current = null;
        setNearbyZone(null);
      }
      if (lastStoolRef.current !== null) {
        lastStoolRef.current = null;
        setNearbyStoolId(null);
      }
      if (lastBotRef.current !== null) {
        lastBotRef.current = null;
        setNearbyBotId(null);
      }
      if (lastExitDoorRef.current) {
        lastExitDoorRef.current = false;
        setNearExitDoor(false);
      }
      if (lastNearGuideRef.current) {
        lastNearGuideRef.current = false;
        setNearGuide(false);
      }
      if (lastNearGiftRef.current) {
        lastNearGiftRef.current = false;
        setNearGiftCorner(false);
      }
    }
  });

  const handleFloorClick = (e: ThreeEvent<MouseEvent>) => {
    if (gamePhase !== 'playing' || activeZone !== 'roam') return;
    if (performance.now() - motionBridge.cameraControl.lastCameraSwipeAt < 250) {
      return;
    }
    if (Object.values(keysPressed.current).some(Boolean)) {
      return;
    }
    e.stopPropagation();
    clearMovementKeys();
    standUpFromStool();
    setPlayerWalkTarget(e.point.x, e.point.z);
  };

  return (
    <group>
      {/* Standalone Studio Interior Architectural Plinth */}
      <RoundedBox args={[20.8, 0.26, 14.3]} radius={0.05} position={[0, -0.14, 1.0]} receiveShadow>
        <meshStandardMaterial color="#E9DFD1" roughness={0.88} />
      </RoundedBox>

      {/* Honey-Oak Wood Plank Studio Floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 1.0]}
        receiveShadow
        onClick={handleFloorClick}
      >
        <planeGeometry args={[20.2, 13.8]} />
        <meshStandardMaterial map={floorTex ?? undefined} color="#FFF8EE" roughness={0.78} />
      </mesh>

      {/* Tufted Pastel Rugs grounding each studio zone (spaced cleanly without overlap) */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.006, -0.75]}
        receiveShadow
        onClick={handleFloorClick}
      >
        <circleGeometry args={[1.8, 48]} />
        <meshStandardMaterial map={centerRugTex ?? undefined} roughness={0.95} />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.005, 3.25]}
        receiveShadow
        onClick={handleFloorClick}
      >
        <planeGeometry args={[2.15, 2.9]} />
        <meshStandardMaterial map={runnerRugTex ?? undefined} roughness={0.94} />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.005, -3.75]}
        receiveShadow
        onClick={handleFloorClick}
      >
        <planeGeometry args={[11.8, 1.35]} />
        <meshStandardMaterial map={shelfRugTex ?? undefined} roughness={0.95} />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[6.35, 0.005, 0.45]}
        receiveShadow
        onClick={handleFloorClick}
      >
        <planeGeometry args={[2.75, 3.55]} />
        <meshStandardMaterial map={showcaseRugTex ?? undefined} roughness={0.95} />
      </mesh>

      {/* Click-to-walk Target Ring */}
      <mesh
        ref={targetRingRef}
        visible={false}
        position={[0, 0.02, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[0.16, 0.25, 24]} />
        <meshBasicMaterial color="#F97316" transparent opacity={0.6} />
      </mesh>

      {/* 3-Wall Studio Enclosure + Warm Oak Crown-Molding Beams */}
      <RoundedBox args={[20.3, 4.8, 0.28]} radius={0.04} position={[0, 2.4, -5.8]} receiveShadow>
        <meshStandardMaterial map={wallTex ?? undefined} color="#FFFFFF" roughness={0.9} />
      </RoundedBox>
      <RoundedBox args={[20.3, 0.22, 0.36]} radius={0.03} position={[0, 4.78, -5.68]} castShadow>
        <meshStandardMaterial color="#DFC3A2" roughness={0.72} />
      </RoundedBox>

      <RoundedBox args={[0.28, 4.8, 13.8]} radius={0.04} position={[-10.0, 2.4, 1.0]} receiveShadow>
        <meshStandardMaterial map={wallTex ?? undefined} color="#FFFFFF" roughness={0.9} />
      </RoundedBox>
      <RoundedBox args={[0.36, 0.22, 13.8]} radius={0.03} position={[-9.88, 4.78, 1.0]} castShadow>
        <meshStandardMaterial color="#DFC3A2" roughness={0.72} />
      </RoundedBox>

      <RoundedBox args={[0.28, 4.8, 13.8]} radius={0.04} position={[10.0, 2.4, 1.0]} receiveShadow>
        <meshStandardMaterial map={wallTex ?? undefined} color="#FFFFFF" roughness={0.9} />
      </RoundedBox>
      <RoundedBox args={[0.36, 0.22, 13.8]} radius={0.03} position={[9.88, 4.78, 1.0]} castShadow>
        <meshStandardMaterial color="#DFC3A2" roughness={0.72} />
      </RoundedBox>

      {/* Interior Front Exit Doormat & Oak Threshold */}
      <group
        position={[0, 0.015, 5.55]}
        onClick={(e) => {
          if (gamePhase !== 'playing' || activeZone !== 'roam') return;
          e.stopPropagation();
          clearMovementKeys();
          standUpFromStool();
          if (useWorkshopStore.getState().isNearExitDoor) {
            exitStudioToCourtyard();
          } else {
            setPlayerWalkTarget(0, 5.05);
          }
        }}
      >
        <RoundedBox args={[2.05, 0.03, 0.22]} radius={0.01} position={[0, 0, 0.26]} receiveShadow>
          <meshStandardMaterial color="#D6B08C" roughness={0.72} />
        </RoundedBox>
        <RoundedBox args={[1.65, 0.025, 0.72]} radius={0.015} position={[0, 0.002, -0.14]} receiveShadow>
          <meshStandardMaterial color={isNearExitDoor ? '#F472B6' : '#F9A8D4'} roughness={0.94} />
        </RoundedBox>
        <RoundedBox args={[1.42, 0.028, 0.54]} radius={0.01} position={[0, 0.004, -0.14]} receiveShadow>
          <meshStandardMaterial color="#FFF7ED" roughness={0.95} />
        </RoundedBox>
        {[-0.95, 0.95].map((bx, bi) => (
          <mesh key={bi} position={[bx, 0.02, 0.26]} receiveShadow>
            <boxGeometry args={[0.12, 0.015, 0.23]} />
            <meshStandardMaterial color="#E5B95C" roughness={0.32} metalness={0.72} />
          </mesh>
        ))}
        {isNearExitDoor && (
          <mesh position={[0, 0.02, -0.14]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.58, 0.72, 28]} />
            <meshBasicMaterial color="#F97316" transparent opacity={0.75} />
          </mesh>
        )}
        {gamePhase === 'playing' && activeZone === 'roam' && isNearExitDoor && (
          <Html position={[0, 0.36, 0.36]} center zIndexRange={[2, 0]}>
            <div className="pointer-events-none whitespace-nowrap rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-extrabold text-studio-ink shadow-sm border border-pink-200">
              Lối ra sân vườn
            </div>
          </Html>
        )}
      </group>

      {/* Static decor is auto-batched into InstancedMeshes (same picture, far fewer draw calls). */}
      <StaticInstancer rebuildKey={`${resolvedTier}:${dayKey}`}>
        {/* Rich Cozy Atelier Decor */}
        <StudioDecor3D />

        {/* Bottom-Right Jumpable & Interactive Gift Box Cluster */}
        <StudioGiftCorner3D />

        {/* 4-Bay Arched Fragrance Shelf */}
        <FragranceShelf3D />
      </StaticInstancer>

      {/* Crafting Workbenches */}
      <Workbenches3D />

      {/* Community Showcase Table */}
      <ShowcaseTable3D />

      {/* Local Player Avatar */}
      <Avatar3D
        participantId="local_player"
        displayName={playerName}
        avatar={localAvatar}
        initialPosition={motionBridge.playerPos}
        initialRotationY={motionBridge.playerRotY}
        heldNoteIds={localHeldNoteIds}
        isLocalPlayer={true}
      />

      {/* Autonomous Studio Guide Mascot patrolling & helping visitors */}
      <StudioGuide3D />

      {/* First-Time Interactive Glowing Tutorial Beacon & Trail */}
      <StudioTutorialGlow3D />

      {/* Hybrid Autonomous Gen Z Bots (hidden progressively as real players join)
          + Remote Online Players in Interior */}
      <StoryWorldMarkers3D area="interior" />
      <ParticipantsLayer
        area="interior"
        botsKey="bots"
        targetPopulation={INTERIOR_TARGET_POPULATION}
        motionSource="studio"
        showHeldNotes
        onSelectBot={openBotInspect}
      />
    </group>
  );
}
