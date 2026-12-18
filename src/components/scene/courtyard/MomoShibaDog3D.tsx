import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { soundEngine } from '../../../audio/soundEngine';
import { motionBridge } from '../../../state/motionBridge';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { selectTalkingNpc } from '../../../store/storySlice';

const NOOP_RAYCAST: THREE.Object3D['raycast'] = () => null;

const MOMO_NAP_SPOT: [number, number] = [0.88, 2.22];

// Collision-free patrol loop across the garden promenade & lawns (strictly outside Koi pond & flower beds)
const MOMO_PATROL_WAYPOINTS: [number, number][] = [
  [0.85, 3.2],
  [0.95, 6.7],
  [0.82, 9.85],
  [-0.82, 9.85],
  [-0.95, 6.7],
  [-0.85, 3.2],
  [1.1, 2.75],
];

function getDucklingPillowTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Soft butter-cream fabric base matching the flower pillow photo
  ctx.fillStyle = '#FFF6CC';
  ctx.fillRect(0, 0, size, size);

  const drawDuckling = (
    cx: number,
    cy: number,
    scale: number,
    hasGlasses: boolean,
    hasCap: boolean
  ) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // Orange duck feet
    ctx.fillStyle = '#F97316';
    ctx.fillRect(-10, 18, 6, 8);
    ctx.fillRect(4, 18, 6, 8);

    // Plump yellow chick/duck body
    ctx.beginPath();
    ctx.arc(0, 4, 20, 0, Math.PI * 2);
    ctx.fillStyle = '#FACC15';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#1E222A';
    ctx.stroke();

    // Wing line
    ctx.beginPath();
    ctx.arc(-8, 6, 8, 0.2, 2.4);
    ctx.stroke();

    // Eyes or cool black sunglasses
    if (hasGlasses) {
      ctx.fillStyle = '#111827';
      ctx.fillRect(-13, -8, 12, 7);
      ctx.fillRect(2, -8, 12, 7);
      ctx.fillRect(-2, -6, 5, 2);
    } else {
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(-6, -4, 2.3, 0, Math.PI * 2);
      ctx.arc(7, -4, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Optional blue cap on top
    if (hasCap) {
      ctx.beginPath();
      ctx.arc(0, -13, 12, Math.PI, 0);
      ctx.fillStyle = '#2563EB';
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(6, -15, 11, 4);
    }

    // Cute orange beak
    ctx.beginPath();
    ctx.ellipse(1, 2, 5.5, 3, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#FB923C';
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  };

  drawDuckling(58, 64, 0.92, false, false);
  drawDuckling(184, 58, 0.95, true, false);
  drawDuckling(124, 134, 0.88, false, true);
  drawDuckling(62, 198, 0.9, false, false);
  drawDuckling(194, 196, 0.92, false, true);

  // Tiny playful stars & confetti dots
  const stars = [
    [22, 24, '#FB923C'],
    [128, 34, '#60A5FA'],
    [232, 122, '#F472B6'],
    [32, 132, '#FBBF24'],
    [130, 224, '#60A5FA'],
  ] as const;
  for (const [sx, sy, col] of stars) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(sx, sy, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

const FLOWER_PETAL_COUNT = 7;

function DucklingFlowerSleepPillow({ visible }: { visible: boolean }) {
  const pillowTex = useMemo(() => getDucklingPillowTexture(), []);

  useEffect(() => {
    return () => {
      pillowTex?.dispose();
    };
  }, [pillowTex]);

  if (!visible) return null;

  return (
    <group position={[0, 0.315, 0.185]} rotation={[-0.42, 0, 0]}>
      {/* Soft inner cream neck ring wrapping snugly around Mo Mo's neck */}
      <mesh raycast={NOOP_RAYCAST}>
        <torusGeometry args={[0.118, 0.026, 10, 24]} />
        <meshStandardMaterial color="#FFF8DC" roughness={0.85} />
      </mesh>

      {/* 7 plump cream/duckling flower petals arranged radially around Mo Mo's neck */}
      {Array.from({ length: FLOWER_PETAL_COUNT }).map((_, idx) => {
        const angle = (idx / FLOWER_PETAL_COUNT) * Math.PI * 2 + Math.PI / 2;
        const r = 0.172;
        const px = Math.cos(angle) * r;
        const py = Math.sin(angle) * r;
        return (
          <group
            key={`petal_${idx}`}
            position={[px, py, 0]}
            rotation={[0, 0, angle]}
          >
            {/* Stuffed flower petal cushion */}
            <mesh scale={[1.12, 0.96, 0.52]} castShadow receiveShadow raycast={NOOP_RAYCAST}>
              <sphereGeometry args={[0.082, 14, 12]} />
              <meshStandardMaterial
                map={pillowTex ?? undefined}
                color="#FFF8DC"
                roughness={0.82}
              />
            </mesh>
            {/* Dark fabric seam piping outline flat around the petal */}
            <mesh
              position={[0, 0, 0]}
              rotation={[0, 0, 0]}
              scale={[1.12, 0.96, 0.52]}
              raycast={NOOP_RAYCAST}
            >
              <torusGeometry args={[0.081, 0.0045, 6, 18]} />
              <meshStandardMaterial color="#1E222A" roughness={0.75} />
            </mesh>
          </group>
        );
      })}

      {/* Top snap-button strap tab matching reference pillow */}
      <group position={[0, 0.142, 0.026]}>
        <mesh raycast={NOOP_RAYCAST}>
          <boxGeometry args={[0.042, 0.095, 0.025]} />
          <meshStandardMaterial map={pillowTex ?? undefined} color="#FFF8DC" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.022, 0.015]} rotation={[Math.PI / 2, 0, 0]} raycast={NOOP_RAYCAST}>
          <cylinderGeometry args={[0.01, 0.01, 0.008, 10]} />
          <meshStandardMaterial color="#1E222A" roughness={0.5} />
        </mesh>
        <mesh position={[0, -0.016, 0.015]} rotation={[Math.PI / 2, 0, 0]} raycast={NOOP_RAYCAST}>
          <cylinderGeometry args={[0.01, 0.01, 0.008, 10]} />
          <meshStandardMaterial color="#1E222A" roughness={0.5} />
        </mesh>
      </group>
    </group>
  );
}

export function MomoShibaModel({
  isSleeping = false,
  isWalking = false,
  scale = 1,
}: {
  isSleeping?: boolean;
  isWalking?: boolean;
  scale?: number;
}) {
  const bodyRootRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const tailRef = useRef<THREE.Group>(null);
  const legFLRef = useRef<THREE.Group>(null);
  const legFRRef = useRef<THREE.Group>(null);
  const legBLRef = useRef<THREE.Group>(null);
  const legBRRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;

    if (bodyRootRef.current) {
      const breath = isSleeping ? Math.sin(t * 2.1) * 0.008 : 0;
      const targetY = isSleeping ? -0.105 + breath : isWalking ? Math.abs(Math.sin(t * 9.0)) * 0.018 : 0;
      bodyRootRef.current.position.y = THREE.MathUtils.lerp(
        bodyRootRef.current.position.y,
        targetY,
        0.16
      );
    }

    if (headRef.current) {
      if (isSleeping) {
        headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, 0.24, 0.12);
        headRef.current.rotation.y = THREE.MathUtils.lerp(
          headRef.current.rotation.y,
          Math.sin(t * 0.8) * 0.05,
          0.1
        );
      } else {
        headRef.current.rotation.x = THREE.MathUtils.lerp(
          headRef.current.rotation.x,
          Math.sin(t * 2.4) * 0.04,
          0.12
        );
        headRef.current.rotation.y = THREE.MathUtils.lerp(
          headRef.current.rotation.y,
          isWalking ? Math.sin(t * 2.2) * 0.1 : Math.sin(t * 1.4) * 0.22,
          0.1
        );
      }
    }

    if (tailRef.current) {
      const wagSpeed = isSleeping ? 1.8 : isWalking ? 9.5 : 5.5;
      const wagAmp = isSleeping ? 0.06 : 0.28;
      tailRef.current.rotation.z = Math.sin(t * wagSpeed) * wagAmp;
    }

    const stride = isWalking && !isSleeping ? Math.sin(t * 9.0) * 0.45 : 0;
    const sleepFrontPitch = isSleeping ? -1.32 : 0;
    const sleepBackPitch = isSleeping ? -1.15 : 0;

    if (legFLRef.current) {
      legFLRef.current.rotation.x = THREE.MathUtils.lerp(
        legFLRef.current.rotation.x,
        isSleeping ? sleepFrontPitch : stride,
        0.18
      );
    }
    if (legFRRef.current) {
      legFRRef.current.rotation.x = THREE.MathUtils.lerp(
        legFRRef.current.rotation.x,
        isSleeping ? sleepFrontPitch : -stride,
        0.18
      );
    }
    if (legBLRef.current) {
      legBLRef.current.rotation.x = THREE.MathUtils.lerp(
        legBLRef.current.rotation.x,
        isSleeping ? sleepBackPitch : -stride,
        0.18
      );
    }
    if (legBRRef.current) {
      legBRRef.current.rotation.x = THREE.MathUtils.lerp(
        legBRRef.current.rotation.x,
        isSleeping ? sleepBackPitch : stride,
        0.18
      );
    }
  });

  return (
    <group scale={scale}>
      <group ref={bodyRootRef}>
        {/* Plush Golden-Orange Shiba Torso */}
        <mesh position={[0, 0.25, 0]} scale={[0.92, 0.88, 1.56]} castShadow receiveShadow raycast={NOOP_RAYCAST}>
          <sphereGeometry args={[0.165, 18, 14]} />
          <meshStandardMaterial color="#D68038" roughness={0.82} />
        </mesh>

        {/* Cream Shiba Fluffy Chest Ruff & Underbelly */}
        <mesh position={[0, 0.23, 0.14]} scale={[0.84, 0.84, 0.92]} castShadow raycast={NOOP_RAYCAST}>
          <sphereGeometry args={[0.145, 16, 12]} />
          <meshStandardMaterial color="#F7ECDA" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.165, 0]} scale={[0.76, 0.48, 1.32]} raycast={NOOP_RAYCAST}>
          <sphereGeometry args={[0.14, 14, 10]} />
          <meshStandardMaterial color="#F7ECDA" roughness={0.88} />
        </mesh>

        {/* Signature Crimson-Red Shiba Collar */}
        <mesh position={[0, 0.305, 0.175]} rotation={[0.62, 0, 0]} raycast={NOOP_RAYCAST}>
          <torusGeometry args={[0.125, 0.015, 8, 22]} />
          <meshStandardMaterial color="#B91C1C" roughness={0.45} metalness={0.12} />
        </mesh>

        {/* 7-Petal Duckling Flower Sleep Pillow worn while napping */}
        <DucklingFlowerSleepPillow visible={isSleeping} />

        {/* Shiba Inu Head Assembly */}
        <group ref={headRef} position={[0, 0.405, 0.25]}>
          {/* Main golden cranium */}
          <mesh scale={[1.05, 0.96, 1.02]} castShadow raycast={NOOP_RAYCAST}>
            <sphereGeometry args={[0.135, 18, 14]} />
            <meshStandardMaterial color="#D68038" roughness={0.8} />
          </mesh>
          {/* Fluffy cream cheeks (Urajiro markings) */}
          <mesh position={[-0.072, -0.025, 0.042]} scale={[0.82, 0.72, 0.78]} raycast={NOOP_RAYCAST}>
            <sphereGeometry args={[0.072, 12, 10]} />
            <meshStandardMaterial color="#F7ECDA" roughness={0.86} />
          </mesh>
          <mesh position={[0.072, -0.025, 0.042]} scale={[0.82, 0.72, 0.78]} raycast={NOOP_RAYCAST}>
            <sphereGeometry args={[0.072, 12, 10]} />
            <meshStandardMaterial color="#F7ECDA" roughness={0.86} />
          </mesh>
          {/* Tapered Cream Shiba Snout / Muzzle */}
          <mesh position={[0, -0.024, 0.128]} scale={[0.88, 0.72, 1.2]} raycast={NOOP_RAYCAST}>
            <sphereGeometry args={[0.056, 14, 10]} />
            <meshStandardMaterial color="#FAF2E4" roughness={0.86} />
          </mesh>
          {/* Glossy Black Button Nose */}
          <mesh position={[0, -0.008, 0.194]} scale={[1.1, 0.85, 0.85]} raycast={NOOP_RAYCAST}>
            <sphereGeometry args={[0.02, 10, 10]} />
            <meshStandardMaterial color="#18181B" roughness={0.16} />
          </mesh>

          {/* Expressive Eyes: Open almond eyes awake vs closed sleepy curved lines */}
          {isSleeping ? (
            <>
              <mesh position={[-0.052, 0.03, 0.129]} rotation={[0, -0.34, Math.PI]} raycast={NOOP_RAYCAST}>
                <torusGeometry args={[0.02, 0.0048, 8, 16, Math.PI]} />
                <meshStandardMaterial color="#1F1918" roughness={0.45} />
              </mesh>
              <mesh position={[0.052, 0.03, 0.129]} rotation={[0, 0.34, Math.PI]} raycast={NOOP_RAYCAST}>
                <torusGeometry args={[0.02, 0.0048, 8, 16, Math.PI]} />
                <meshStandardMaterial color="#1F1918" roughness={0.45} />
              </mesh>
            </>
          ) : (
            <>
              <mesh position={[-0.052, 0.028, 0.115]} raycast={NOOP_RAYCAST}>
                <sphereGeometry args={[0.015, 10, 10]} />
                <meshStandardMaterial color="#111827" roughness={0.12} />
              </mesh>
              <mesh position={[0.052, 0.028, 0.115]} raycast={NOOP_RAYCAST}>
                <sphereGeometry args={[0.015, 10, 10]} />
                <meshStandardMaterial color="#111827" roughness={0.12} />
              </mesh>
            </>
          )}
          {/* Soft cream Shiba eyebrow pips (visible both awake & sleeping) */}
          <mesh position={[-0.048, 0.056, 0.122]} raycast={NOOP_RAYCAST}>
            <sphereGeometry args={[0.014, 8, 8]} />
            <meshStandardMaterial color="#F7ECDA" roughness={0.88} />
          </mesh>
          <mesh position={[0.048, 0.056, 0.122]} raycast={NOOP_RAYCAST}>
            <sphereGeometry args={[0.014, 8, 8]} />
            <meshStandardMaterial color="#F7ECDA" roughness={0.88} />
          </mesh>

          {/* Pointed Triangular Shiba Ears */}
          {[-0.082, 0.082].map((ex, idx) => {
            const sign = idx === 0 ? -1 : 1;
            return (
              <group
                key={`ear_${idx}`}
                position={[ex, 0.12, -0.01]}
                rotation={[0.24, sign * 0.22, -sign * 0.26]}
              >
                <mesh castShadow raycast={NOOP_RAYCAST}>
                  <coneGeometry args={[0.048, 0.115, 10]} />
                  <meshStandardMaterial color="#D68038" roughness={0.8} />
                </mesh>
                <mesh position={[0, -0.006, 0.016]} scale={[0.62, 0.72, 0.6]} raycast={NOOP_RAYCAST}>
                  <coneGeometry args={[0.04, 0.09, 8]} />
                  <meshStandardMaterial color="#F7ECDA" roughness={0.86} />
                </mesh>
              </group>
            );
          })}
        </group>

        {/* Fluffy Curled Shiba Tail over Rump */}
        <group ref={tailRef} position={[0, 0.31, -0.22]}>
          <mesh position={[0, 0.06, -0.03]} rotation={[0.45, Math.PI / 2, 0]} castShadow raycast={NOOP_RAYCAST}>
            <torusGeometry args={[0.072, 0.042, 10, 18, Math.PI * 1.45]} />
            <meshStandardMaterial color="#D68038" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.115, 0.022]} raycast={NOOP_RAYCAST}>
            <sphereGeometry args={[0.046, 10, 10]} />
            <meshStandardMaterial color="#F7ECDA" roughness={0.86} />
          </mesh>
        </group>

        {/* 4 Legs & Cream Shiba Paws */}
        <group ref={legFLRef} position={[0.088, 0.18, 0.16]}>
          <mesh position={[0, -0.07, 0]} castShadow raycast={NOOP_RAYCAST}>
            <cylinderGeometry args={[0.036, 0.03, 0.15, 10]} />
            <meshStandardMaterial color="#DE8D45" roughness={0.82} />
          </mesh>
          <mesh position={[0, -0.15, 0.018]} scale={[1, 0.65, 1.35]} raycast={NOOP_RAYCAST}>
            <sphereGeometry args={[0.034, 10, 8]} />
            <meshStandardMaterial color="#F7ECDA" roughness={0.85} />
          </mesh>
        </group>
        <group ref={legFRRef} position={[-0.088, 0.18, 0.16]}>
          <mesh position={[0, -0.07, 0]} castShadow raycast={NOOP_RAYCAST}>
            <cylinderGeometry args={[0.036, 0.03, 0.15, 10]} />
            <meshStandardMaterial color="#DE8D45" roughness={0.82} />
          </mesh>
          <mesh position={[0, -0.15, 0.018]} scale={[1, 0.65, 1.35]} raycast={NOOP_RAYCAST}>
            <sphereGeometry args={[0.034, 10, 8]} />
            <meshStandardMaterial color="#F7ECDA" roughness={0.85} />
          </mesh>
        </group>
        <group ref={legBLRef} position={[0.095, 0.18, -0.15]}>
          <mesh position={[0, -0.07, 0]} castShadow raycast={NOOP_RAYCAST}>
            <cylinderGeometry args={[0.042, 0.032, 0.15, 10]} />
            <meshStandardMaterial color="#D68038" roughness={0.82} />
          </mesh>
          <mesh position={[0, -0.15, 0.018]} scale={[1, 0.65, 1.35]} raycast={NOOP_RAYCAST}>
            <sphereGeometry args={[0.034, 10, 8]} />
            <meshStandardMaterial color="#F7ECDA" roughness={0.85} />
          </mesh>
        </group>
        <group ref={legBRRef} position={[-0.095, 0.18, -0.15]}>
          <mesh position={[0, -0.07, 0]} castShadow raycast={NOOP_RAYCAST}>
            <cylinderGeometry args={[0.042, 0.032, 0.15, 10]} />
            <meshStandardMaterial color="#D68038" roughness={0.82} />
          </mesh>
          <mesh position={[0, -0.15, 0.018]} scale={[1, 0.65, 1.35]} raycast={NOOP_RAYCAST}>
            <sphereGeometry args={[0.034, 10, 8]} />
            <meshStandardMaterial color="#F7ECDA" roughness={0.85} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

type MomoPhase = 'walking' | 'pause' | 'walking_to_nap' | 'sleeping';

export const MomoShibaDog3D = memo(function MomoShibaDog3D() {
  const gamePhase = useWorkshopStore((s) => s.gamePhase);
  const sceneArea = useWorkshopStore((s) => s.sceneArea);

  const rootRef = useRef<THREE.Group>(null);
  const [isSleeping, setIsSleeping] = useState(false);
  const [isWalking, setIsWalking] = useState(true);

  const navRef = useRef({
    x: 0.85,
    z: 5.2,
    rotY: 0.1,
    phase: 'walking' as MomoPhase,
    phaseElapsed: 0,
    roamElapsed: 0,
    waypointIdx: 1,
  });

  useEffect(() => {
    if (gamePhase === 'playing' && sceneArea === 'courtyard') {
      navRef.current = {
        x: 0.85,
        z: 5.2,
        rotY: 0.1,
        phase: 'walking',
        phaseElapsed: 0,
        roamElapsed: 0,
        waypointIdx: 1,
      };
      setIsSleeping(false);
      setIsWalking(true);
    }
  }, [gamePhase, sceneArea]);

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);
    const n = navRef.current;

    // Pause cleanly while player is chatting with Mo Mo
    if (selectTalkingNpc(useWorkshopStore.getState()) === 'momo') {
      if (isWalking) setIsWalking(false);
      motionBridge.courtyardMascots.momo.active = true;
      motionBridge.courtyardMascots.momo.x = n.x;
      motionBridge.courtyardMascots.momo.z = n.z;
      return;
    }

    n.phaseElapsed += dt;

    if (n.phase === 'walking') {
      n.roamElapsed += dt;
      const wp = MOMO_PATROL_WAYPOINTS[n.waypointIdx];
      const dx = wp[0] - n.x;
      const dz = wp[1] - n.z;
      const dist = Math.hypot(dx, dz);
      const speed = 1.15;

      if (dist <= 0.12) {
        n.x = wp[0];
        n.z = wp[1];
        n.waypointIdx = (n.waypointIdx + 1) % MOMO_PATROL_WAYPOINTS.length;

        if (n.roamElapsed >= 15.0) {
          n.phase = 'walking_to_nap';
          n.phaseElapsed = 0;
        } else {
          n.phase = 'pause';
          n.phaseElapsed = 0;
          setIsWalking(false);
        }
      } else {
        n.x += (dx / dist) * Math.min(dist, speed * dt);
        n.z += (dz / dist) * Math.min(dist, speed * dt);
        const desiredYaw = Math.atan2(dx, dz);
        let diff = desiredYaw - n.rotY;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        n.rotY += diff * Math.min(1, dt * 7);
        if (!isWalking) setIsWalking(true);
      }
    } else if (n.phase === 'pause') {
      if (n.phaseElapsed >= 1.6) {
        n.phase = 'walking';
        n.phaseElapsed = 0;
        setIsWalking(true);
      }
    } else if (n.phase === 'walking_to_nap') {
      const dx = MOMO_NAP_SPOT[0] - n.x;
      const dz = MOMO_NAP_SPOT[1] - n.z;
      const dist = Math.hypot(dx, dz);
      const speed = 1.1;

      if (dist <= 0.1) {
        n.x = MOMO_NAP_SPOT[0];
        n.z = MOMO_NAP_SPOT[1];
        n.phase = 'sleeping';
        n.phaseElapsed = 0;
        setIsWalking(false);
        setIsSleeping(true);
      } else {
        n.x += (dx / dist) * Math.min(dist, speed * dt);
        n.z += (dz / dist) * Math.min(dist, speed * dt);
        const desiredYaw = Math.atan2(dx, dz);
        let diff = desiredYaw - n.rotY;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        n.rotY += diff * Math.min(1, dt * 7);
        if (!isWalking) setIsWalking(true);
      }
    } else if (n.phase === 'sleeping') {
      // Face gracefully toward the garden while napping in front of the Studio entrance
      const desiredYaw = 0.25;
      let diff = desiredYaw - n.rotY;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      n.rotY += diff * Math.min(1, dt * 5);

      if (n.phaseElapsed >= 15.0) {
        n.phase = 'walking';
        n.phaseElapsed = 0;
        n.roamElapsed = 0;
        setIsSleeping(false);
        setIsWalking(true);
      }
    }

    if (rootRef.current) {
      rootRef.current.position.set(n.x, 0.04, n.z);
      rootRef.current.rotation.y = n.rotY;
    }

    motionBridge.courtyardMascots.momo.active = true;
    motionBridge.courtyardMascots.momo.x = n.x;
    motionBridge.courtyardMascots.momo.z = n.z;
  });

  return (
    <group
      ref={rootRef}
      position={[0.85, 0.04, 5.2]}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
      onClick={(e) => {
        e.stopPropagation();
        soundEngine.playDogBark();
      }}
    >
      <MomoShibaModel isSleeping={isSleeping} isWalking={isWalking} scale={1.15} />

      <Html position={[0, isSleeping ? 0.84 : 0.94, 0]} center zIndexRange={[2, 0]}>
        <div className="pointer-events-none whitespace-nowrap rounded-full bg-[#1C1626]/85 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-200 border border-amber-300/35 shadow-sm">
          {isSleeping ? 'Mo Mo 💤' : 'Mo Mo'}
        </div>
      </Html>
    </group>
  );
});
