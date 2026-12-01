import { Html, RoundedBox } from '@react-three/drei';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { soundEngine } from '../../audio/soundEngine';
import {
  detectNearbyGardenSeat,
  GARDEN_SEATS,
  isGardenSeatOccupiedByBot,
  isNearCourtyardDoor,
  motionBridge,
  resolveCourtyardCollision,
  setCourtyardWalkTarget,
} from '../../state/motionBridge';
import { useWorkshopStore } from '../../store/useWorkshopStore';
import { Avatar3D } from './Avatar3D';

function GardenLampPost({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.08, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.18, 0.16, 12]} />
        <meshStandardMaterial color="#4B5563" roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.05, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.055, 1.9, 10]} />
        <meshStandardMaterial color="#374151" roughness={0.55} />
      </mesh>
      <mesh position={[0, 2.08, 0]}>
        <sphereGeometry args={[0.16, 14, 12]} />
        <meshBasicMaterial color="#FEF3C7" />
      </mesh>
      <mesh position={[0, 2.26, 0]} castShadow>
        <coneGeometry args={[0.2, 0.14, 12]} />
        <meshStandardMaterial color="#374151" roughness={0.6} />
      </mesh>
    </group>
  );
}

function GardenPlanterCluster({
  position,
  flowerColor,
  potColor,
}: {
  position: [number, number, number];
  flowerColor: string;
  potColor: string;
}) {
  return (
    <group position={position}>
      <RoundedBox args={[2.6, 0.34, 5.6]} radius={0.08} position={[0, 0.17, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={potColor} roughness={0.85} />
      </RoundedBox>
      <RoundedBox args={[2.38, 0.14, 5.38]} radius={0.04} position={[0, 0.34, 0]} receiveShadow>
        <meshStandardMaterial color="#5C4033" roughness={0.95} />
      </RoundedBox>
      {[-2.0, -1.0, 0, 1.0, 2.0].map((oz, idx) => (
        <group key={oz} position={[(idx % 2 === 0 ? -0.32 : 0.32), 0.56, oz]}>
          <mesh castShadow>
            <sphereGeometry args={[0.42 + (idx % 2) * 0.06, 12, 10]} />
            <meshStandardMaterial color={idx % 2 === 0 ? '#6EE7B7' : '#86EFAC'} roughness={0.82} />
          </mesh>
          <mesh position={[0.12, 0.24, 0.1]}>
            <sphereGeometry args={[0.14, 10, 8]} />
            <meshStandardMaterial color={flowerColor} roughness={0.7} />
          </mesh>
          <mesh position={[-0.14, 0.18, -0.08]}>
            <sphereGeometry args={[0.11, 10, 8]} />
            <meshStandardMaterial color="#FFFDF9" roughness={0.7} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function GardenBench3D({
  position,
  facingRotY,
  cushionColor,
  seatIds,
}: {
  position: [number, number, number];
  facingRotY: number;
  cushionColor: string;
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
      {/* Oak Seat Plank */}
      <RoundedBox args={[1.46, 0.08, 0.48]} radius={0.02} position={[0, 0.42, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={hovered ? '#EED7BA' : '#DFC3A2'} roughness={0.72} />
      </RoundedBox>
      {/* Two Cozy Cushions */}
      {[-0.35, 0.35].map((cx) => (
        <RoundedBox key={cx} args={[0.56, 0.055, 0.4]} radius={0.025} position={[cx, 0.47, 0.01]} castShadow>
          <meshStandardMaterial color={cushionColor} roughness={0.86} />
        </RoundedBox>
      ))}
      {/* Backrest */}
      <RoundedBox args={[1.46, 0.34, 0.065]} radius={0.02} position={[0, 0.68, -0.2]} rotation={[-0.12, 0, 0]} castShadow>
        <meshStandardMaterial color="#D6B08C" roughness={0.74} />
      </RoundedBox>
      {/* Sturdy Legs */}
      {[-0.58, 0.58].map((lx) => (
        <RoundedBox key={lx} args={[0.08, 0.42, 0.42]} radius={0.015} position={[lx, 0.21, 0]} castShadow>
          <meshStandardMaterial color="#8B5E3C" roughness={0.8} />
        </RoundedBox>
      ))}
      {hovered && gamePhase === 'playing' && !isPlayerOnThisBench && (
        <Html position={[0, 1.02, 0]} center distanceFactor={11} zIndexRange={[10, 0]}>
          <div className="pointer-events-none whitespace-nowrap rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-extrabold text-studio-ink shadow-md border border-pink-200">
            🪑 Ngồi nghỉ ngoài vườn
          </div>
        </Html>
      )}
    </group>
  );
}

export function StudioCourtyard3D() {
  const gamePhase = useWorkshopStore((s) => s.gamePhase);
  const isTransitioningArea = useWorkshopStore((s) => s.isTransitioningArea);
  const playerName = useWorkshopStore((s) => s.playerName);
  const playerOutfitHex = useWorkshopStore((s) => s.playerOutfitHex);
  const playerAccessory = useWorkshopStore((s) => s.playerAccessory);
  const drops = useWorkshopStore((s) => s.drops);
  const gardenBots = useWorkshopStore((s) => s.gardenBots);
  const setNearStudioDoor = useWorkshopStore((s) => s.setNearStudioDoor);
  const setNearbyGardenSeatId = useWorkshopStore((s) => s.setNearbyGardenSeatId);
  const sitOnGardenSeat = useWorkshopStore((s) => s.sitOnGardenSeat);
  const standUpFromGardenSeat = useWorkshopStore((s) => s.standUpFromGardenSeat);
  const enterStudioInterior = useWorkshopStore((s) => s.enterStudioInterior);

  const keysPressed = useRef<Record<string, boolean>>({});
  const targetRingRef = useRef<THREE.Mesh>(null);
  const portalPulseRef = useRef<THREE.Mesh>(null);
  const lastNearDoorRef = useRef(false);
  const lastGardenSeatRef = useRef<string | null>(null);

  const clearMovementKeys = () => {
    keysPressed.current = {};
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
        standUpFromGardenSeat();
        return;
      }

      if (e.code === 'KeyE') {
        if (st.seatedGardenSeatId) {
          clearMovementKeys();
          standUpFromGardenSeat();
        } else if (st.isNearStudioDoor) {
          clearMovementKeys();
          enterStudioInterior();
        } else if (st.nearbyGardenSeatId) {
          clearMovementKeys();
          sitOnGardenSeat(st.nearbyGardenSeatId);
        }
        return;
      }

      if (MOVE_CODES.has(e.code)) {
        motionBridge.playerPath = [];
        motionBridge.pendingSeatStoolId = null;
        if (motionBridge.playerSeatedStoolId) {
          standUpFromGardenSeat();
        }
        keysPressed.current[e.code] = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code) {
        keysPressed.current[e.code] = false;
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
  }, [enterStudioInterior, sitOnGardenSeat, standUpFromGardenSeat]);

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta);
    const t = state.clock.getElapsedTime();
    const st = useWorkshopStore.getState();

    if (portalPulseRef.current) {
      const pulse = 1 + Math.sin(t * 4) * 0.1;
      portalPulseRef.current.scale.set(pulse, pulse, 1);
    }

    const blocked = st.gamePhase !== 'playing' || st.isTransitioningArea;
    const speed = 3.8;
    const k = keysPressed.current;
    let mx = 0;
    let mz = 0;
    if (!blocked) {
      if (k['KeyW'] || k['ArrowUp']) mz -= 1;
      if (k['KeyS'] || k['ArrowDown']) mz += 1;
      if (k['KeyA'] || k['ArrowLeft']) mx -= 1;
      if (k['KeyD'] || k['ArrowRight']) mx += 1;
    }

    if (mx !== 0 || mz !== 0) {
      const len = Math.hypot(mx, mz);
      mx /= len;
      mz /= len;
      const rawX = motionBridge.playerPos[0] + mx * speed * dt;
      const rawZ = motionBridge.playerPos[2] + mz * speed * dt;
      const [nx, nz] = resolveCourtyardCollision(rawX, rawZ);

      motionBridge.playerPos[0] = nx;
      motionBridge.playerPos[2] = nz;
      motionBridge.playerTarget[0] = nx;
      motionBridge.playerTarget[2] = nz;
      motionBridge.playerRotY = Math.atan2(mx, mz);
      motionBridge.playerMoving = true;
    } else if (!blocked && motionBridge.playerPath.length > 0) {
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
                toastMessage: `Đã ngồi thư giãn tại ${seat.label} 🌿`,
              });
            }
          }
        }
      } else {
        const step = Math.min(dist, speed * dt);
        const rawX = motionBridge.playerPos[0] + (dx / dist) * step;
        const rawZ = motionBridge.playerPos[2] + (dz / dist) * step;
        const [nx, nz] = resolveCourtyardCollision(rawX, rawZ);
        motionBridge.playerPos[0] = nx;
        motionBridge.playerPos[2] = nz;
        motionBridge.playerRotY = Math.atan2(dx, dz);
        motionBridge.playerMoving = true;
      }
    } else {
      motionBridge.playerMoving = false;
    }

    if (motionBridge.playerMoving && !blocked) {
      soundEngine.playFootstep();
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
          0.025,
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
  });

  const handleWalkClick = (e: ThreeEvent<MouseEvent>) => {
    if (gamePhase !== 'playing' || isTransitioningArea) return;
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
      {/* Lush Courtyard Garden Lawn */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.02, 7.2]}
        receiveShadow
        onClick={handleWalkClick}
      >
        <planeGeometry args={[14.5, 14.5]} />
        <meshStandardMaterial color="#D8F3DC" roughness={0.94} />
      </mesh>

      {/* Pale Cream Street Sidewalk outside Distant Outer Gate */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.005, 13.0]}
        receiveShadow
        onClick={handleWalkClick}
      >
        <planeGeometry args={[16.0, 3.6]} />
        <meshStandardMaterial color="#FAF3E8" roughness={0.88} />
      </mesh>

      {/* Warm Cobblestone Garden Promenade leading 10m from Outer Gate to Boutique Porch */}
      <RoundedBox
        args={[3.7, 0.04, 11.4]}
        radius={0.02}
        position={[0, -0.005, 6.7]}
        receiveShadow
        onClick={handleWalkClick}
      >
        <meshStandardMaterial color="#EFE5D6" roughness={0.86} />
      </RoundedBox>

      {/* Cream-Stone Stepping Stones along the Promenade */}
      {[12.1, 10.6, 9.2, 7.8, 6.4, 5.0, 3.6, 2.3].map((sz, idx) => (
        <mesh
          key={sz}
          position={[idx % 2 === 0 ? -0.18 : 0.18, 0.018, sz]}
          rotation={[-Math.PI / 2, 0, idx * 0.14]}
          receiveShadow
          onClick={handleWalkClick}
        >
          <circleGeometry args={[0.42, 18]} />
          <meshStandardMaterial color="#FFFDF8" roughness={0.84} />
        </mesh>
      ))}

      {/* Click-to-walk Target Ring */}
      <mesh
        ref={targetRingRef}
        visible={false}
        position={[0, 0.025, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[0.16, 0.25, 24]} />
        <meshBasicMaterial color="#EC4899" transparent opacity={0.65} />
      </mesh>

      {/* Glowing Doorway Threshold Prompt Ring */}
      <mesh
        ref={portalPulseRef}
        position={[0, 0.028, 1.48]}
        rotation={[-Math.PI / 2, 0, 0]}
        onClick={handleDoorClick}
      >
        <ringGeometry args={[0.46, 0.62, 28]} />
        <meshBasicMaterial color="#F472B6" transparent opacity={0.75} />
      </mesh>

      {/* ==================== OPEN LOW FENCE & FENCE-MOUNTED SIGNBOARD (z = 11.4) ==================== */}
      <group position={[0, 0, 11.4]}>
        {/* Flanking Cream Fence Dwarf Walls & Boxwood Hedges (Unobstructed Open View) */}
        {[
          { x: -4.2, w: 4.5 },
          { x: 4.2, w: 4.5 },
        ].map((wall, idx) => (
          <group key={idx} position={[wall.x, 0, 0]}>
            <RoundedBox args={[wall.w, 0.56, 0.28]} radius={0.03} position={[0, 0.28, 0]} castShadow receiveShadow>
              <meshStandardMaterial color="#FFFDF8" roughness={0.84} />
            </RoundedBox>
            <RoundedBox args={[wall.w + 0.1, 0.08, 0.36]} radius={0.02} position={[0, 0.58, 0]} castShadow>
              <meshStandardMaterial color="#DFC3A2" roughness={0.72} />
            </RoundedBox>
            <RoundedBox args={[wall.w - 0.14, 0.34, 0.3]} radius={0.1} position={[0, 0.78, 0]} castShadow>
              <meshStandardMaterial color="#6EE7B7" roughness={0.84} />
            </RoundedBox>
          </group>
        ))}

        {/* Short Corner Fence Bollards + Warm Mini Globes flanking Open Entry (No Tall Overhead Arch!) */}
        {[-1.95, 1.95].map((px) => (
          <group key={px} position={[px, 0, 0]}>
            <RoundedBox args={[0.42, 0.24, 0.42]} radius={0.03} position={[0, 0.12, 0]} castShadow receiveShadow>
              <meshStandardMaterial color="#E6D8C5" roughness={0.85} />
            </RoundedBox>
            <RoundedBox args={[0.32, 0.62, 0.32]} radius={0.03} position={[0, 0.52, 0]} castShadow receiveShadow>
              <meshStandardMaterial color="#FFFBF4" roughness={0.8} />
            </RoundedBox>
            <RoundedBox args={[0.38, 0.09, 0.38]} radius={0.02} position={[0, 0.86, 0]} castShadow>
              <meshStandardMaterial color="#D6B08C" roughness={0.7} />
            </RoundedBox>
            <mesh position={[0, 1.0, 0]}>
              <sphereGeometry args={[0.11, 12, 10]} />
              <meshBasicMaterial color="#FEF08A" />
            </mesh>
          </group>
        ))}

        {/* Fence-Mounted Wooden & Pastel Signboard on Left Low Fence */}
        <group position={[-3.35, 0.62, 0.24]}>
          {[-0.62, 0.62].map((px) => (
            <RoundedBox key={px} args={[0.07, 0.55, 0.07]} radius={0.015} position={[px, 0.22, 0]} castShadow>
              <meshStandardMaterial color="#D6B08C" roughness={0.72} />
            </RoundedBox>
          ))}
          <RoundedBox args={[1.65, 0.42, 0.08]} radius={0.04} position={[0, 0.34, 0.02]} castShadow>
            <meshStandardMaterial color="#FBCFE8" roughness={0.68} />
          </RoundedBox>
          <RoundedBox args={[1.48, 0.28, 0.09]} radius={0.03} position={[0, 0.34, 0.03]}>
            <meshStandardMaterial color="#FFFDF8" roughness={0.82} />
          </RoundedBox>
          {gamePhase === 'playing' && (
            <Html position={[0, 0.35, 0.1]} center distanceFactor={14} zIndexRange={[2, 0]}>
              <div className="miyako-banner pointer-events-none whitespace-nowrap rounded-2xl px-3 py-1 text-center">
                <p className="miyako-title text-[10px]">MIYAKO HOME GARDEN</p>
                <p className="miyako-subtitle text-[8px]">KHÔNG GIAN TRẢI NGHIỆM</p>
              </div>
            </Html>
          )}
        </group>

        {/* Cute Wooden A-Frame Welcome Menu Board inside Right Fence Corner */}
        <group position={[2.45, 0, -1.65]} rotation={[0, -0.45, 0]}>
          <RoundedBox args={[0.52, 0.78, 0.045]} radius={0.015} position={[0, 0.39, 0.09]} rotation={[-0.14, 0, 0]} castShadow>
            <meshStandardMaterial color="#D6B08C" roughness={0.74} />
          </RoundedBox>
          <RoundedBox args={[0.52, 0.78, 0.045]} radius={0.015} position={[0, 0.39, -0.09]} rotation={[0.14, 0, 0]} castShadow>
            <meshStandardMaterial color="#D6B08C" roughness={0.74} />
          </RoundedBox>
          <mesh position={[0, 0.42, 0.115]} rotation={[-0.14, 0, 0]}>
            <planeGeometry args={[0.4, 0.52]} />
            <meshStandardMaterial color="#FFF7ED" roughness={0.9} />
          </mesh>
        </group>
      </group>

      {/* ==================== GARDEN WALKWAY PLANTERS, LAMPS & SITTABLE BENCHES ==================== */}
      <GardenPlanterCluster position={[-3.65, 0, 6.2]} flowerColor="#F9A8D4" potColor="#F3D5DE" />
      <GardenPlanterCluster position={[3.65, 0, 6.2]} flowerColor="#DDD6FE" potColor="#E6CCB2" />

      <GardenLampPost position={[-2.3, 0, 8.6]} />
      <GardenLampPost position={[2.3, 0, 8.6]} />
      <GardenLampPost position={[-2.3, 0, 3.6]} />
      <GardenLampPost position={[2.3, 0, 3.6]} />

      {/* Two Sittable Cozy Garden Benches (4 seats shared between player & Garden Bots!) */}
      <GardenBench3D
        position={[-2.05, 0, 6.2]}
        facingRotY={Math.PI / 2}
        cushionColor="#FBCFE8"
        seatIds={['garden_bench_l1', 'garden_bench_l2']}
      />
      <GardenBench3D
        position={[2.05, 0, 6.2]}
        facingRotY={-Math.PI / 2}
        cushionColor="#DDD6FE"
        seatIds={['garden_bench_r1', 'garden_bench_r2']}
      />

      {/* ==================== STUDIO BOUTIQUE EXTERIOR FACADE (z = -1.8..0.8) ==================== */}
      <group position={[0, 0, -1.5]}>
        {/* Main Two-Story Cream Stucco Boutique Building */}
        <RoundedBox args={[11.6, 5.4, 4.6]} radius={0.08} position={[0, 2.7, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#FFF7EC" roughness={0.86} />
        </RoundedBox>
        {/* Warm Oak Base Wainscot Band */}
        <RoundedBox args={[11.72, 1.05, 4.72]} radius={0.04} position={[0, 0.52, 0]} receiveShadow>
          <meshStandardMaterial color="#E6CCA9" roughness={0.78} />
        </RoundedBox>
        {/* Parapet Cornice & Soft Blush Roof Cap */}
        <RoundedBox args={[12.0, 0.24, 4.95]} radius={0.04} position={[0, 5.42, 0]} castShadow>
          <meshStandardMaterial color="#DFC3A2" roughness={0.72} />
        </RoundedBox>
        <RoundedBox args={[11.4, 0.28, 4.4]} radius={0.06} position={[0, 5.64, 0]}>
          <meshStandardMaterial color="#FBCFE8" roughness={0.75} />
        </RoundedBox>

        {/* Striped Pastel Rose & Cream Scalloped Café Awning above Storefront */}
        <group position={[0, 3.05, 2.78]}>
          <RoundedBox args={[10.4, 0.28, 1.2]} radius={0.06} position={[0, 0, 0]} rotation={[0.28, 0, 0]} castShadow>
            <meshStandardMaterial color="#F9A8D4" roughness={0.72} />
          </RoundedBox>
          {[-4.2, -2.5, -0.8, 0.9, 2.6, 4.3].map((sx) => (
            <RoundedBox key={sx} args={[0.72, 0.3, 1.22]} radius={0.04} position={[sx, 0.01, 0]} rotation={[0.28, 0, 0]}>
              <meshStandardMaterial color="#FFFDF8" roughness={0.75} />
            </RoundedBox>
          ))}
        </group>

        {/* Left & Right Glowing Boutique Display Windows */}
        {[-3.45, 3.45].map((wx) => (
          <group key={wx} position={[wx, 1.68, 2.31]}>
            <RoundedBox args={[2.55, 2.05, 0.1]} radius={0.04} position={[0, 0, 0]} castShadow>
              <meshStandardMaterial color="#D6B08C" roughness={0.7} />
            </RoundedBox>
            <mesh position={[0, 0, 0.06]}>
              <planeGeometry args={[2.25, 1.75]} />
              <meshBasicMaterial color="#FEF3C7" />
            </mesh>
            {/* Display Reed Diffuser Silhouettes inside Window */}
            {[-0.55, 0, 0.55].map((bx, idx) => (
              <mesh key={bx} position={[bx, -0.45, 0.09]}>
                <cylinderGeometry args={[0.12, 0.14, 0.32 + idx * 0.04, 12]} />
                <meshStandardMaterial color={idx === 1 ? '#F472B6' : '#A7F3D0'} roughness={0.4} />
              </mesh>
            ))}
          </group>
        ))}

        {/* Second-Story French Windows */}
        {[-3.45, 0, 3.45].map((wx) => (
          <group key={wx} position={[wx, 4.25, 2.31]}>
            <RoundedBox args={[1.6, 1.35, 0.08]} radius={0.03}>
              <meshStandardMaterial color="#D6B08C" roughness={0.72} />
            </RoundedBox>
            <mesh position={[0, 0, 0.05]}>
              <planeGeometry args={[1.32, 1.08]} />
              <meshBasicMaterial color="#FFFBEB" />
            </mesh>
          </group>
        ))}

        {/* Center Glowing Boutique Double Door (click triggers walk into interior!) */}
        <group position={[0, 0, 2.31]} onClick={handleDoorClick}>
          <RoundedBox args={[2.35, 2.55, 0.14]} radius={0.04} position={[0, 1.28, 0]} castShadow>
            <meshStandardMaterial color="#C69C72" roughness={0.68} />
          </RoundedBox>
          <mesh position={[0, 1.24, 0.08]}>
            <planeGeometry args={[1.88, 2.24]} />
            <meshBasicMaterial color="#FEF08A" />
          </mesh>
          {/* Brass Door Pull Bars */}
          {[-0.14, 0.14].map((hx) => (
            <mesh key={hx} position={[hx, 1.12, 0.12]}>
              <cylinderGeometry args={[0.025, 0.025, 0.52, 8]} />
              <meshStandardMaterial color="#FBBF24" metalness={0.7} roughness={0.3} />
            </mesh>
          ))}
          {/* Porch Step & Pink Welcome Doormat */}
          <RoundedBox args={[2.75, 0.12, 0.92]} radius={0.03} position={[0, 0.06, 0.54]} receiveShadow>
            <meshStandardMaterial color="#EFE6D8" roughness={0.88} />
          </RoundedBox>
          <RoundedBox args={[1.55, 0.025, 0.68]} radius={0.01} position={[0, 0.125, 0.56]} receiveShadow>
            <meshStandardMaterial color="#F9A8D4" roughness={0.95} />
          </RoundedBox>
        </group>

        {gamePhase === 'playing' && (
          <Html position={[0, 3.65, 2.65]} center distanceFactor={15} zIndexRange={[2, 0]}>
            <div className="miyako-banner pointer-events-none whitespace-nowrap rounded-2xl px-4 py-1.5 text-center">
              <p className="miyako-title text-xs">MIYAKO HOME STUDIO</p>
              <p className="miyako-subtitle text-[9px] mt-0.5">
                ĐẾN GẦN BẤM E MỞ CỬA • CHUYÊN NGHIỆP - ĐẲNG CẤP
              </p>
            </div>
          </Html>
        )}
      </group>

      {/* Local Player Avatar exploring the Exterior Courtyard */}
      <Avatar3D
        participantId="local_player"
        displayName={playerName}
        avatar={{
          skinHex: '#FDE4CF',
          outfitHex: playerOutfitHex,
          hairHex: '#2C253E',
          accessory: playerAccessory,
          badgeEmoji: '✨',
        }}
        initialPosition={motionBridge.playerPos}
        initialRotationY={motionBridge.playerRotY}
        heldNoteIds={drops.map((d) => d.noteId)}
        isLocalPlayer={true}
        motionSource="garden"
      />

      {/* 3 Autonomous Garden Bots strolling & sharing benches */}
      {gardenBots.map((bot) => (
        <Avatar3D
          key={bot.id}
          participantId={bot.id}
          displayName={bot.displayName}
          avatar={bot.avatar}
          initialPosition={bot.position}
          initialRotationY={bot.rotationY}
          heldNoteIds={[]}
          motionSource="garden"
        />
      ))}
    </group>
  );
}
