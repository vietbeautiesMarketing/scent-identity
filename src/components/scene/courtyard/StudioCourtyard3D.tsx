import { Html } from '@react-three/drei';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { soundEngine } from '../../../audio/soundEngine';
import {
  COURTYARD_RUN_SPEED,
  COURTYARD_WALK_SPEED,
  detectNearbyGardenSeat,
  GARDEN_SEATS,
  getSupportHeight,
  isGardenSeatOccupiedByBot,
  isNearCourtyardDoor,
  isNearLocTree,
  motionBridge,
  resetPlayerJump,
  resolveCourtyardCollision,
  setCourtyardWalkTarget,
  stepPlayerJump,
  triggerPlayerJump,
} from '../../../state/motionBridge';
import {
  CourtyardMascotId,
  useWorkshopStore,
} from '../../../store/useWorkshopStore';
import { findNearbyStoryTarget } from '../../../data/story/interactSpots';
import { isInteractTargetActive } from '../../../engine/storyEngine';
import { triggerStoryInteract } from './storyInteract';
import {
  COURTYARD_TARGET_POPULATION,
} from '../../../utils/hybridBots';
import { Avatar3D } from '../characters/Avatar3D';
import { ParticipantsLayer } from '../characters/ParticipantsLayer';
import { StoryWorldMarkers3D } from '../StoryWorldMarkers3D';
import { getSeason, getTetStage, isFireworksNight } from '../../../engine/season';
import { getDailyKey, getDailyNow } from '../../../engine/dailyOrder';
import { canClaimLixi } from '../../../engine/tetEvent';
import { useDayKey } from '../../../hooks/useSeason';
import { StaticInstancer } from '../StaticInstancer';
import { CourtyardTetDecor3D, LocTreeInteract3D } from './CourtyardTetDecor3D';
import { Fireworks3D } from './Fireworks3D';
import { BotCat3D } from '../characters/BotCat3D';
import { CourtyardDeliveryTruck3D } from './CourtyardDeliveryTruck3D';
import { CourtyardKoiPond3D } from './CourtyardKoiPond3D';
import { CourtyardNightAmbience3D } from './CourtyardNightAmbience3D';
import { CourtyardChristmasDecor3D } from './CourtyardChristmasDecor3D';
import { CourtyardSidewalk3D } from './CourtyardSidewalk3D';
import { GardenEnvironment3D } from './GardenEnvironment3D';
import { MomoShibaDog3D } from './MomoShibaDog3D';
import { OrangeCat3D } from './OrangeCat3D';

const EMPTY_HELD_NOTES: string[] = [];

function GardenSeatHotspot({
  position,
  facingRotY,
  seatIds,
}: {
  position: [number, number, number];
  facingRotY: number;
  seatIds: [string, string];
}) {
  const [hovered, setHovered] = useState(false);
  const sitOnGardenSeat = useWorkshopStore((s) => s.sitOnGardenSeat);
  const gamePhase = useWorkshopStore((s) => s.gamePhase);
  const seatedGardenSeatId = useWorkshopStore((s) => s.seatedGardenSeatId);
  const isPlayerOnThisBench = seatIds.includes(seatedGardenSeatId ?? '');

  const handleBenchClick = (e: ThreeEvent<MouseEvent>) => {
    if (gamePhase !== 'playing') return;
    e.stopPropagation();
    const clickZ = e.point.z;
    const candidates = seatIds
      .map((id) => GARDEN_SEATS.find((s) => s.id === id))
      .filter((s): s is NonNullable<typeof s> => Boolean(s))
      .sort((a, b) => Math.abs(a.position[2] - clickZ) - Math.abs(b.position[2] - clickZ));
    const free = candidates.find((s) => !isGardenSeatOccupiedByBot(s.id)) ?? candidates[0];
    if (free) {
      sitOnGardenSeat(free.id);
    }
  };

  return (
    <group
      position={position}
      rotation={[0, facingRotY, 0]}
      onPointerOver={(e) => {
        if (gamePhase !== 'playing') return;
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
      onClick={handleBenchClick}
    >
      {/* Invisible interaction volume over the GLB garden bench */}
      <mesh position={[0, 0.42, 0]}>
        <boxGeometry args={[1.52, 0.84, 0.72]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
      {hovered && gamePhase === 'playing' && !isPlayerOnThisBench && (
        <Html position={[0, 1.02, 0]} center zIndexRange={[10, 0]}>
          <div className="pointer-events-none whitespace-nowrap rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-extrabold text-studio-ink shadow-md border border-pink-200">
            🪑 Ngồi nghỉ ngoài vườn
          </div>
        </Html>
      )}
    </group>
  );
}

function DoorwayEntranceBeacon({
  onClick,
}: {
  onClick: (e: ThreeEvent<MouseEvent>) => void;
}) {
  const gamePhase = useWorkshopStore((s) => s.gamePhase);
  const isNearStudioDoor = useWorkshopStore((s) => s.isNearStudioDoor);
  const isStudioDoorOpening = useWorkshopStore((s) => s.isStudioDoorOpening);
  const arrowRef = useRef<THREE.Group>(null);
  const doorLightRef = useRef<THREE.PointLight>(null);
  const doorGlowMatRef = useRef<THREE.MeshBasicMaterial>(null);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    if (arrowRef.current) {
      arrowRef.current.position.y = 0.42 + Math.sin(t * 3.4) * 0.08;
      arrowRef.current.rotation.y = t * 1.4;
    }
    const targetLight = isStudioDoorOpening ? 14 : 0.9;
    const targetGlowOpacity = isStudioDoorOpening ? 0.92 : 0;
    if (doorLightRef.current) {
      doorLightRef.current.intensity = THREE.MathUtils.lerp(
        doorLightRef.current.intensity,
        targetLight,
        Math.min(1, delta * 8)
      );
    }
    if (doorGlowMatRef.current) {
      doorGlowMatRef.current.opacity = THREE.MathUtils.lerp(
        doorGlowMatRef.current.opacity,
        targetGlowOpacity,
        Math.min(1, delta * 8)
      );
    }
  });

  return (
    <group position={[0, 0.085, 1.54]}>
      {/* Warm doorstep illumination (ramps to dazzling burst when opening Studio door) */}
      <pointLight
        ref={doorLightRef}
        position={[0, 0.75, -0.45]}
        color={isStudioDoorOpening ? '#FFFBEB' : '#FDBA74'}
        intensity={0.9}
        distance={isStudioDoorOpening ? 9 : 2.6}
      />

      {/* Glowing doorway light sheet pouring out on door open */}
      <mesh position={[0, 1.25, -0.55]}>
        <planeGeometry args={[1.85, 2.35]} />
        <meshBasicMaterial
          ref={doorGlowMatRef}
          color="#FFFBEB"
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Ground-level bobbing 3D glowing downward pointer arrow */}
      <group
        ref={arrowRef}
        position={[0, 0.42, 0]}
        onClick={onClick}
        onPointerOver={(e) => {
          if (gamePhase !== 'playing') return;
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <mesh rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.18, 0.34, 4]} />
          <meshStandardMaterial
            color="#FDBA74"
            emissive="#FB923C"
            emissiveIntensity={1.15}
            roughness={0.22}
          />
        </mesh>
        <mesh position={[0, 0.25, 0]}>
          <octahedronGeometry args={[0.09, 0]} />
          <meshStandardMaterial
            color="#FFF7ED"
            emissive="#FB923C"
            emissiveIntensity={1.15}
            roughness={0.18}
          />
        </mesh>
      </group>

      {/* Compact glowing hint pill only when player stands near the entrance */}
      {gamePhase === 'playing' && isNearStudioDoor && (
        <Html position={[0, 0.96, 0]} center zIndexRange={[10, 0]}>
          <div className="pointer-events-none whitespace-nowrap rounded-full bg-orange-500/95 px-3 py-1 text-[11px] font-extrabold text-white shadow-[0_0_14px_rgba(251,146,60,0.65)] border border-orange-200/80">
            Vào Studio
          </div>
        </Html>
      )}
    </group>
  );
}

export function StudioCourtyard3D() {
  const resolvedTier = useWorkshopStore((s) => s.resolvedGraphicsTier);
  const dayKey = useDayKey();
  const season = getSeason(dayKey);
  const gamePhase = useWorkshopStore((s) => s.gamePhase);
  const isTransitioningArea = useWorkshopStore((s) => s.isTransitioningArea);
  const playerName = useWorkshopStore((s) => s.playerName);
  const playerOutfitHex = useWorkshopStore((s) => s.playerOutfitHex);
  const playerAccessory = useWorkshopStore((s) => s.playerAccessory);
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
  const setNearStudioDoor = useWorkshopStore((s) => s.setNearStudioDoor);
  const setNearbyGardenSeatId = useWorkshopStore((s) => s.setNearbyGardenSeatId);
  const setNearbyCourtyardMascotId = useWorkshopStore((s) => s.setNearbyCourtyardMascotId);
  const openCourtyardMascotDialogue = useWorkshopStore((s) => s.openCourtyardMascotDialogue);
  const closeWorldWelcome = useWorkshopStore((s) => s.closeWorldWelcome);
  const cancelStudioEntryPrompt = useWorkshopStore((s) => s.cancelStudioEntryPrompt);
  const sitOnGardenSeat = useWorkshopStore((s) => s.sitOnGardenSeat);
  const standUpFromGardenSeat = useWorkshopStore((s) => s.standUpFromGardenSeat);
  const enterStudioInterior = useWorkshopStore((s) => s.enterStudioInterior);

  const keysPressed = useRef<Record<string, boolean>>({});
  const shiftHeldRef = useRef(false);
  const moveVelRef = useRef({ x: 0, z: 0 });
  const targetRingRef = useRef<THREE.Mesh>(null);
  const lastNearDoorRef = useRef(false);
  const lastGardenSeatRef = useRef<string | null>(null);
  const lastCourtyardMascotRef = useRef<CourtyardMascotId | null>(null);
  const prevTruckPosRef = useRef({
    x: motionBridge.deliveryTruck.x,
    z: motionBridge.deliveryTruck.z,
  });

  useEffect(() => {
    return () => {
      soundEngine.stopCourtyardAmbience();
    };
  }, []);

  const clearMovementKeys = () => {
    keysPressed.current = {};
    shiftHeldRef.current = false;
    motionBridge.playerRunning = false;
  };

  useEffect(() => {
    if (gamePhase !== 'playing' || isTransitioningArea) {
      clearMovementKeys();
    }
  }, [gamePhase, isTransitioningArea]);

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

      const st = useWorkshopStore.getState();
      if (st.gamePhase !== 'playing' || st.sceneArea !== 'courtyard' || st.isTransitioningArea) {
        clearMovementKeys();
        return;
      }

      if (e.code === 'Escape') {
        clearMovementKeys();
        motionBridge.playerPath = [];
        motionBridge.pendingSeatStoolId = null;
        openCourtyardMascotDialogue(null);
        if (st.isWorldWelcomeOpen) {
          closeWorldWelcome();
        }
        if (st.isStudioEntryPromptOpen) {
          cancelStudioEntryPrompt();
        }
        standUpFromGardenSeat();
        return;
      }

      if (
        st.activeCourtyardMascotDialogue ||
        st.activeStoryDialogue ||
        st.chapterTitleCard ||
        st.isStoryJournalOpen ||
        st.giftNpc ||
        st.isCheckinOpen ||
        st.isTetLocOpen ||
        st.friendChallengePhase === 'offer' ||
        st.friendChallengePhase === 'result' ||
        st.isWorldWelcomeOpen ||
        st.isStudioEntryPromptOpen ||
        st.isStudioDoorOpening
      ) {
        clearMovementKeys();
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        shiftHeldRef.current = e.shiftKey;
        if (document.activeElement instanceof HTMLButtonElement) {
          document.activeElement.blur();
        }
        if (e.repeat) return;
        if (motionBridge.playerSeatedStoolId || st.seatedGardenSeatId) {
          standUpFromGardenSeat();
        }
        if (triggerPlayerJump()) {
          soundEngine.playJump();
        }
        return;
      }

      if (e.code === 'KeyF') {
        if (st.nearbyCourtyardMascotId) {
          clearMovementKeys();
          openCourtyardMascotDialogue(st.nearbyCourtyardMascotId);
        }
        return;
      }

      if (e.code === 'KeyE') {
        if (st.nearbyStoryTarget && !st.seatedGardenSeatId) {
          clearMovementKeys();
          triggerStoryInteract(st.nearbyStoryTarget);
        } else if (st.seatedGardenSeatId) {
          clearMovementKeys();
          standUpFromGardenSeat();
        } else if (st.isNearLocTree && canClaimLixi(st.tetProgress, getDailyKey(getDailyNow()), 'tree')) {
          clearMovementKeys();
          st.openTetLoc();
        } else if (st.isNearStudioDoor) {
          clearMovementKeys();
          enterStudioInterior();
        } else if (st.nearbyGardenSeatId) {
          clearMovementKeys();
          sitOnGardenSeat(st.nearbyGardenSeatId);
        } else if (st.isNearLocTree) {
          clearMovementKeys();
          st.openTetLoc();
        }
        return;
      }

      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.key === 'Shift') {
        shiftHeldRef.current = true;
        return;
      }

      if (MOVE_CODES.has(e.code)) {
        e.preventDefault();
        shiftHeldRef.current = e.shiftKey;
        motionBridge.playerPath = [];
        motionBridge.pendingSeatStoolId = null;
        if (motionBridge.playerSeatedStoolId) {
          standUpFromGardenSeat();
        }
        keysPressed.current[e.code] = true;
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
    cancelStudioEntryPrompt,
    closeWorldWelcome,
    enterStudioInterior,
    openCourtyardMascotDialogue,
    sitOnGardenSeat,
    standUpFromGardenSeat,
  ]);

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta);
    const t = state.clock.getElapsedTime();
    const st = useWorkshopStore.getState();

    const blocked =
      st.gamePhase !== 'playing' ||
      st.isTransitioningArea ||
      st.isWorldWelcomeOpen ||
      st.isStudioEntryPromptOpen ||
      st.isStudioDoorOpening ||
      Boolean(st.activeCourtyardMascotDialogue) ||
      Boolean(st.activeStoryDialogue) ||
      Boolean(st.chapterTitleCard) ||
      st.isTetLocOpen ||
      st.isStoryJournalOpen;
    const k = keysPressed.current;
    const ti = motionBridge.touchInput;
    const joyMag = !blocked ? Math.hypot(ti.moveX, ti.moveZ) : 0;
    const joyActive = joyMag > 0.08;
    const shiftHeld = !blocked && shiftHeldRef.current;
    const running = !blocked && (shiftHeld || ti.sprint || joyMag > 0.85);
    let speed = running ? COURTYARD_RUN_SPEED : COURTYARD_WALK_SPEED;
    let mx = 0;
    let mz = 0;
    if (!blocked) {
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
        if (motionBridge.playerSeatedStoolId || st.seatedGardenSeatId) {
          st.standUpFromGardenSeat();
        }
      }
    }

    if (mx !== 0 || mz !== 0) {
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
      const [nx, nz] = resolveCourtyardCollision(rawX, rawZ, motionBridge.playerJumpY);

      motionBridge.playerPos[0] = nx;
      motionBridge.playerPos[2] = nz;
      motionBridge.playerTarget[0] = nx;
      motionBridge.playerTarget[2] = nz;
      motionBridge.playerRotY = Math.atan2(mx, mz);
      motionBridge.playerMoving = true;
    } else if (!blocked && motionBridge.playerPath.length > 0) {
      moveVelRef.current.x = 0;
      moveVelRef.current.z = 0;
      const nextWp = motionBridge.playerPath[0];
      const dx = nextWp[0] - motionBridge.playerPos[0];
      const dz = nextWp[1] - motionBridge.playerPos[2];
      const dist = Math.hypot(dx, dz);

      if (dist <= 0.14) {
        motionBridge.playerPath.shift();
        if (motionBridge.playerPath.length === 0) {
          motionBridge.playerMoving = false;
          if (motionBridge.pendingSeatStoolId) {
            const seat = GARDEN_SEATS.find(
              (s) => s.id === motionBridge.pendingSeatStoolId
            );
            motionBridge.pendingSeatStoolId = null;
            if (seat && !isGardenSeatOccupiedByBot(seat.id)) {
              motionBridge.playerPos[0] = seat.position[0];
              motionBridge.playerPos[2] = seat.position[2];
              motionBridge.playerRotY = seat.facingRotY;
              motionBridge.playerSeatedStoolId = seat.id;
              useWorkshopStore.setState({
                seatedGardenSeatId: seat.id,
              });
            }
          }
        }
      } else {
        const step = Math.min(dist, speed * dt);
        const rawX = motionBridge.playerPos[0] + (dx / dist) * step;
        const rawZ = motionBridge.playerPos[2] + (dz / dist) * step;
        const [nx, nz] = resolveCourtyardCollision(rawX, rawZ, motionBridge.playerJumpY);
        motionBridge.playerPos[0] = nx;
        motionBridge.playerPos[2] = nz;
        motionBridge.playerRotY = Math.atan2(dx, dz);
        motionBridge.playerMoving = true;
      }
    } else {
      if (blocked) {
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
          const [nx, nz] = resolveCourtyardCollision(rawX, rawZ, motionBridge.playerJumpY);
          motionBridge.playerPos[0] = nx;
          motionBridge.playerPos[2] = nz;
          motionBridge.playerTarget[0] = nx;
          motionBridge.playerTarget[2] = nz;
          motionBridge.playerMoving = velMag >= 0.08;
        }
      }
    }

    motionBridge.playerRunning = motionBridge.playerMoving && running;

    if (motionBridge.playerMoving && !motionBridge.playerJumping && !blocked) {
      soundEngine.playFootstep(motionBridge.playerRunning, 'courtyard');
    }

    // Live environmental courtyard ambience: wind, Koi pond water & moving pickup truck
    const truckDx = motionBridge.deliveryTruck.x - prevTruckPosRef.current.x;
    const truckDz = motionBridge.deliveryTruck.z - prevTruckPosRef.current.z;
    prevTruckPosRef.current.x = motionBridge.deliveryTruck.x;
    prevTruckPosRef.current.z = motionBridge.deliveryTruck.z;
    if (st.gamePhase === 'playing' && !st.isTransitioningArea) {
      const distToTruck = Math.hypot(
        motionBridge.playerPos[0] - motionBridge.deliveryTruck.x,
        motionBridge.playerPos[2] - motionBridge.deliveryTruck.z
      );
      const truckProximity = Math.max(0, 1 - distToTruck / 11);
      const truckDisp = Math.hypot(truckDx, truckDz);
      const truckSpeed =
        dt > 0 && truckDisp > 0.012 ? Math.min(1, truckDisp / (dt * 4.2)) : 0;
      soundEngine.updateCourtyardAmbience({
        truckSpeed,
        truckProximity,
      });
    } else {
      soundEngine.stopCourtyardAmbience();
    }

    if (blocked) {
      resetPlayerJump();
    } else {
      const supportY = getSupportHeight(
        motionBridge.playerPos[0],
        motionBridge.playerPos[2],
        motionBridge.playerJumpY,
        'courtyard'
      );
      const { landed, autoJumped } = stepPlayerJump(dt, supportY);
      if (landed) {
        soundEngine.playLand();
      }
      if (autoJumped) {
        soundEngine.playJump();
      }
      if (!motionBridge.playerSeatedStoolId) {
        const [safeX, safeZ] = resolveCourtyardCollision(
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
        !blocked && !motionBridge.playerSeatedStoolId && distToTarget > 0.18;
      targetRingRef.current.visible = showRing;
      if (showRing) {
        targetRingRef.current.position.set(
          motionBridge.playerTarget[0],
          0.08,
          motionBridge.playerTarget[2]
        );
        const pulse = 1 + Math.sin(t * 6) * 0.12;
        targetRingRef.current.scale.set(pulse, pulse, 1);
      }
    }

    // Show [E] open-door prompt & [E] sit-on-bench prompt when standing nearby
    const nearDoor =
      !blocked &&
      isNearCourtyardDoor(motionBridge.playerPos[0], motionBridge.playerPos[2]);
    if (nearDoor !== lastNearDoorRef.current) {
      lastNearDoorRef.current = nearDoor;
      setNearStudioDoor(nearDoor);
    }

    const detectedSeat = !blocked
      ? detectNearbyGardenSeat(motionBridge.playerPos[0], motionBridge.playerPos[2])?.id ?? null
      : null;
    if (detectedSeat !== lastGardenSeatRef.current) {
      lastGardenSeatRef.current = detectedSeat;
      setNearbyGardenSeatId(detectedSeat);
    }

    const nearLocTree =
      season === 'tet' && !blocked && isNearLocTree(motionBridge.playerPos[0], motionBridge.playerPos[2]);
    if (nearLocTree !== st.isNearLocTree) st.setNearLocTree(nearLocTree);

    let detectedMascot: CourtyardMascotId | null = null;
    if (!blocked) {
      let bestDist = 2.25;
      const entries: Array<[CourtyardMascotId, { active: boolean; x: number; z: number }]> = [
        ['chi_nha', motionBridge.courtyardMascots.chi_nha],
        ['hoang', motionBridge.courtyardMascots.hoang],
        ['momo', motionBridge.courtyardMascots.momo],
        ['chi_nhi', motionBridge.courtyardMascots.chi_nhi],
        ['bot', motionBridge.courtyardMascots.bot],
      ];
      for (const [id, m] of entries) {
        if (!m.active) continue;
        const d = Math.hypot(motionBridge.playerPos[0] - m.x, motionBridge.playerPos[2] - m.z);
        if (d < bestDist) {
          bestDist = d;
          detectedMascot = id;
        }
      }
    }
    if (detectedMascot !== lastCourtyardMascotRef.current) {
      lastCourtyardMascotRef.current = detectedMascot;
      setNearbyCourtyardMascotId(detectedMascot);
    }

    const storyProgress = st.storyProgress;
    const detectedStoryTarget = !blocked
      ? findNearbyStoryTarget(motionBridge.playerPos[0], motionBridge.playerPos[2], (target) =>
          isInteractTargetActive(storyProgress, target)
        )
      : null;
    if (detectedStoryTarget !== st.nearbyStoryTarget) {
      st.setNearbyStoryTarget(detectedStoryTarget);
    }
  });

  const handleWalkClick = (e: ThreeEvent<MouseEvent>) => {
    if (gamePhase !== 'playing' || isTransitioningArea) return;
    if (performance.now() - motionBridge.cameraControl.lastCameraSwipeAt < 250) {
      return;
    }
    if (Object.values(keysPressed.current).some(Boolean)) {
      return;
    }
    e.stopPropagation();
    clearMovementKeys();
    standUpFromGardenSeat();
    setCourtyardWalkTarget(e.point.x, e.point.z);
  };

  const handleDoorClick = (e: ThreeEvent<MouseEvent>) => {
    if (gamePhase !== 'playing' || isTransitioningArea) return;
    e.stopPropagation();
    clearMovementKeys();
    standUpFromGardenSeat();
    if (useWorkshopStore.getState().isNearStudioDoor) {
      enterStudioInterior();
    } else {
      setCourtyardWalkTarget(0, 1.85);
    }
  };

  return (
    <group>
      {/* Blender-authored Miyako garden: boutique facade, promenade, planters, lamps & city */}
      <GardenEnvironment3D />

      {/* Static decor is auto-batched into InstancedMeshes (same picture, far fewer draw calls). */}
      <StaticInstancer rebuildKey={`${resolvedTier}:${dayKey}`}>
        {/* Left-side Japanese Koi pond, animated Koi fish & feeding Miyako mascot */}
        <CourtyardKoiPond3D />

        {/* Exterior front sidewalk, curbstone, crosswalk & avenue outside the garden gate */}
        <CourtyardSidewalk3D />

        {/* Evening atmosphere: moon, stars, warm lamp glow halos, ground pools, festoon lights & fireflies */}
        <CourtyardNightAmbience3D />

        {/* Seasonal decorations, by date (engine/season.ts) */}
        {season === 'christmas' && <CourtyardChristmasDecor3D />}
        {season === 'tet' && <CourtyardTetDecor3D stage={getTetStage(dayKey)} />}
      </StaticInstancer>
      {season === 'tet' && <LocTreeInteract3D dayKey={dayKey} />}
      {resolvedTier !== 'ultra_low' && isFireworksNight(dayKey) && <Fireworks3D />}

      {/* Red Miyako pickup truck & Hoang loading orange bags for left-side delivery */}
      <CourtyardDeliveryTruck3D />

      {/* Periodic orange tabby cat strolling through the garden & sidewalk */}
      <OrangeCat3D />

      {/* Shiba Inu dog Mo Mo patrolling the garden & napping at the Studio entrance */}
      <MomoShibaDog3D />

      {/* Chị Nhi's creamy-white & ginger cat Bột cuddling on her lap & strolling the garden */}
      <BotCat3D />

      {/* Invisible walk surface over the imported terrain for click-to-walk */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.03, 7.0]}
        onClick={handleWalkClick}
      >
        <planeGeometry args={[34, 34]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>

      {/* Click-to-walk Target Ring */}
      <mesh
        ref={targetRingRef}
        visible={false}
        position={[0, 0.08, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[0.16, 0.25, 24]} />
        <meshBasicMaterial color="#F97316" transparent opacity={0.65} />
      </mesh>

      {/* Glowing Doorway Entrance Beacon & Floating Pointer */}
      <DoorwayEntranceBeacon onClick={handleDoorClick} />

      {/* Invisible click target over the imported boutique door */}
      <mesh
        position={[0, 1.35, 0.56]}
        onClick={handleDoorClick}
        onPointerOver={(e) => {
          if (gamePhase !== 'playing') return;
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <boxGeometry args={[2.7, 2.9, 0.55]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>

      {/* Two sittable garden benches baked into the environment (4 shared seats) */}
      <GardenSeatHotspot
        position={[-1.75, 0, 5.69]}
        facingRotY={Math.PI / 2}
        seatIds={['garden_bench_l1', 'garden_bench_l2']}
      />
      <GardenSeatHotspot
        position={[1.75, 0, 5.69]}
        facingRotY={-Math.PI / 2}
        seatIds={['garden_bench_r1', 'garden_bench_r2']}
      />

      {/* Local Player Avatar exploring the Exterior Courtyard */}
      <Avatar3D
        participantId="local_player"
        displayName={playerName}
        avatar={localAvatar}
        initialPosition={motionBridge.playerPos}
        initialRotationY={motionBridge.playerRotY}
        heldNoteIds={EMPTY_HELD_NOTES}
        isLocalPlayer={true}
        motionSource="garden"
      />

      {/* Hybrid Autonomous Garden Bots (hidden progressively as real players join)
          + Remote Online Players in Courtyard */}
      <StoryWorldMarkers3D area="courtyard" />
      <ParticipantsLayer
        area="courtyard"
        botsKey="gardenBots"
        targetPopulation={COURTYARD_TARGET_POPULATION}
        motionSource="garden"
        showHeldNotes={false}
      />
    </group>
  );
}
