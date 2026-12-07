import { Html, RoundedBox } from '@react-three/drei';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { soundEngine } from '../../../audio/soundEngine';
import { motionBridge } from '../../../state/motionBridge';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { getSoftShadowTexture } from '../../../utils/studioTextures';

interface CatRoute {
  y: number;
  z: number;
  minX: number;
  maxX: number;
  pauseX: number;
  speed: number;
}

const CAT_ROUTES: CatRoute[] = [
  // 1) Strolling across the center garden stone promenade
  { y: 0.055, z: 7.35, minX: -5.4, maxX: 5.4, pauseX: 0.25, speed: 1.45 },
  // 2) Strolling across the front sidewalk & welcome apron outside the gate
  { y: 0.055, z: 13.05, minX: -9.5, maxX: 9.5, pauseX: 0.0, speed: 1.65 },
  // 3) Padding softly along the warm boutique porch
  { y: 0.055, z: 2.65, minX: -4.2, maxX: 4.2, pauseX: -0.2, speed: 1.35 },
];

type CatState = 'hidden' | 'walking_in' | 'pausing' | 'walking_out';

export const OrangeCat3D = memo(function OrangeCat3D() {
  const gamePhase = useWorkshopStore((s) => s.gamePhase);
  const shadowTex = useMemo(() => getSoftShadowTexture(), []);

  const rootRef = useRef<THREE.Group>(null);
  const bodyBounceRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const tailBaseRef = useRef<THREE.Group>(null);
  const tailTipRef = useRef<THREE.Group>(null);
  const legFLRef = useRef<THREE.Group>(null);
  const legFRRef = useRef<THREE.Group>(null);
  const legBLRef = useRef<THREE.Group>(null);
  const legBRRef = useRef<THREE.Group>(null);

  const [meowVisible, setMeowVisible] = useState(false);
  const meowTimerRef = useRef(0);
  const hopVelRef = useRef(0);
  const hopYRef = useRef(0);

  const fsmRef = useRef<{
    state: CatState;
    routeIdx: number;
    direction: 1 | -1;
    x: number;
    timer: number;
    pauseDuration: number;
  }>({
    state: 'hidden',
    routeIdx: 0,
    direction: 1,
    x: -5.4,
    timer: 3.0,
    pauseDuration: 2.5,
  });

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta);
    const t = state.clock.getElapsedTime();
    const fsm = fsmRef.current;

    if (meowTimerRef.current > 0) {
      meowTimerRef.current -= dt;
      if (meowTimerRef.current <= 0) {
        meowTimerRef.current = 0;
        setMeowVisible(false);
      }
    }

    if (hopYRef.current > 0 || hopVelRef.current > 0) {
      hopVelRef.current -= 14 * dt;
      hopYRef.current += hopVelRef.current * dt;
      if (hopYRef.current <= 0) {
        hopYRef.current = 0;
        hopVelRef.current = 0;
      }
    }

    const route = CAT_ROUTES[fsm.routeIdx];
    const startX = fsm.direction === 1 ? route.minX : route.maxX;
    const endX = fsm.direction === 1 ? route.maxX : route.minX;

    let isWalking = false;

    if (fsm.state === 'hidden') {
      fsm.timer -= dt;
      if (fsm.timer <= 0) {
        fsm.routeIdx = (fsm.routeIdx + 1) % CAT_ROUTES.length;
        fsm.direction = Math.random() > 0.45 ? 1 : -1;
        const nextRoute = CAT_ROUTES[fsm.routeIdx];
        fsm.x = fsm.direction === 1 ? nextRoute.minX : nextRoute.maxX;
        fsm.state = 'walking_in';
        fsm.pauseDuration = 2.1 + Math.random() * 1.4;
      }
    } else if (fsm.state === 'walking_in') {
      isWalking = true;
      fsm.x += fsm.direction * route.speed * dt;
      const reachedPause =
        fsm.direction === 1 ? fsm.x >= route.pauseX : fsm.x <= route.pauseX;
      if (reachedPause) {
        fsm.x = route.pauseX;
        fsm.state = 'pausing';
        fsm.timer = fsm.pauseDuration;
      }
    } else if (fsm.state === 'pausing') {
      fsm.timer -= dt;
      if (fsm.timer <= 0) {
        fsm.state = 'walking_out';
      }
    } else if (fsm.state === 'walking_out') {
      isWalking = true;
      fsm.x += fsm.direction * route.speed * dt;
      const reachedEnd = fsm.direction === 1 ? fsm.x >= endX : fsm.x <= endX;
      if (reachedEnd) {
        fsm.x = startX;
        fsm.state = 'hidden';
        fsm.timer = 9 + Math.random() * 6;
      }
    }

    if (!rootRef.current) return;

    if (fsm.state === 'hidden') {
      rootRef.current.visible = false;
      return;
    }

    rootRef.current.visible = true;
    rootRef.current.position.set(fsm.x, route.y, route.z);
    // Cat torso faces +Z in local space; +X is +PI/2, -X is -PI/2
    rootRef.current.rotation.y = fsm.direction === 1 ? Math.PI / 2 : -Math.PI / 2;

    if (bodyBounceRef.current) {
      const strideBob = isWalking ? Math.abs(Math.sin(t * 11.5)) * 0.022 : 0;
      bodyBounceRef.current.position.y = strideBob + hopYRef.current;
    }

    // 4-leg trot stride when walking, neat seated/standing stance when pausing
    const stride = isWalking ? Math.sin(t * 11.5) * 0.56 : 0;
    if (legFLRef.current) legFLRef.current.rotation.x = stride;
    if (legBRRef.current) legBRRef.current.rotation.x = stride;
    if (legFRRef.current) legFRRef.current.rotation.x = -stride;
    if (legBLRef.current) legBLRef.current.rotation.x = -stride;

    // Expressive continuous tail swish
    if (tailBaseRef.current) {
      tailBaseRef.current.rotation.z = Math.sin(t * (isWalking ? 5.2 : 3.4)) * 0.34;
      tailBaseRef.current.rotation.x = -0.78 + Math.sin(t * 2.5) * 0.08;
    }
    if (tailTipRef.current) {
      tailTipRef.current.rotation.z = Math.sin(t * 5.2 - 0.8) * 0.36;
    }

    // Curious head glance toward player during brief pause
    if (headRef.current) {
      let targetYaw = Math.sin(t * 1.8) * 0.14;
      let targetPitch = Math.sin(t * 2.4) * 0.06;

      if (!isWalking) {
        const dx = motionBridge.playerPos[0] - fsm.x;
        const dz = motionBridge.playerPos[2] - route.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 4.5) {
          const worldAngle = Math.atan2(dx, dz);
          let relYaw = worldAngle - rootRef.current.rotation.y;
          while (relYaw > Math.PI) relYaw -= Math.PI * 2;
          while (relYaw < -Math.PI) relYaw += Math.PI * 2;
          targetYaw = THREE.MathUtils.clamp(relYaw, -0.75, 0.75);
          targetPitch = -0.14;
        } else {
          targetYaw = Math.sin(t * 2.3) * 0.35;
        }
      }

      headRef.current.rotation.y = THREE.MathUtils.lerp(
        headRef.current.rotation.y,
        targetYaw,
        Math.min(1, dt * 8)
      );
      headRef.current.rotation.x = THREE.MathUtils.lerp(
        headRef.current.rotation.x,
        targetPitch,
        Math.min(1, dt * 8)
      );
    }
  });

  const handlePetCat = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    soundEngine.playCatMeow();
    hopVelRef.current = 2.6;
    hopYRef.current = Math.max(hopYRef.current, 0.01);
    meowTimerRef.current = 2.2;
    setMeowVisible(true);
  };

  return (
    <group
      ref={rootRef}
      visible={false}
      scale={1.08}
      onClick={handlePetCat}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Ground Blob Shadow */}
      {shadowTex && (
        <mesh position={[0, 0.014, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.58, 0.68]} />
          <meshBasicMaterial
            map={shadowTex}
            transparent
            opacity={0.72}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Articulated Cat Body */}
      <group ref={bodyBounceRef}>
        {/* Torso */}
        <RoundedBox
          args={[0.2, 0.17, 0.38]}
          radius={0.075}
          position={[0, 0.2, -0.02]}
          castShadow
        >
          <meshStandardMaterial color="#F97316" roughness={0.68} />
        </RoundedBox>

        {/* Cream Underbelly & Chest Patch */}
        <mesh position={[0, 0.15, 0.02]} castShadow>
          <boxGeometry args={[0.14, 0.07, 0.28]} />
          <meshStandardMaterial color="#FFF7ED" roughness={0.78} />
        </mesh>
        <mesh position={[0, 0.2, 0.155]}>
          <sphereGeometry args={[0.078, 10, 8]} />
          <meshStandardMaterial color="#FFF7ED" roughness={0.75} />
        </mesh>

        {/* Ginger Tabby Back Stripes */}
        {[-0.1, -0.01, 0.08].map((sz, i) => (
          <mesh key={`stripe-${i}`} position={[0, 0.275, sz]}>
            <boxGeometry args={[0.165, 0.024, 0.036]} />
            <meshStandardMaterial color="#C2410C" roughness={0.72} />
          </mesh>
        ))}

        {/* Red Collar + Shiny Gold Bell */}
        <mesh position={[0, 0.26, 0.145]} rotation={[Math.PI / 2 - 0.32, 0, 0]}>
          <torusGeometry args={[0.076, 0.014, 8, 16]} />
          <meshStandardMaterial color="#EF4444" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.215, 0.215]}>
          <sphereGeometry args={[0.024, 10, 8]} />
          <meshStandardMaterial color="#FBBF24" roughness={0.25} metalness={0.65} />
        </mesh>

        {/* Head */}
        <group ref={headRef} position={[0, 0.32, 0.18]}>
          {/* Main Round Ginger Head */}
          <mesh castShadow>
            <sphereGeometry args={[0.118, 14, 12]} />
            <meshStandardMaterial color="#FB923C" roughness={0.65} />
          </mesh>

          {/* Cream Muzzle */}
          <mesh position={[-0.026, -0.026, 0.095]}>
            <sphereGeometry args={[0.034, 10, 8]} />
            <meshStandardMaterial color="#FFF7ED" roughness={0.7} />
          </mesh>
          <mesh position={[0.026, -0.026, 0.095]}>
            <sphereGeometry args={[0.034, 10, 8]} />
            <meshStandardMaterial color="#FFF7ED" roughness={0.7} />
          </mesh>

          {/* Cute Pink Nose */}
          <mesh position={[0, -0.008, 0.123]}>
            <sphereGeometry args={[0.016, 8, 8]} />
            <meshStandardMaterial color="#F472B6" roughness={0.4} />
          </mesh>

          {/* Glossy Eyes + White Catchlights */}
          {[-0.044, 0.044].map((ex, i) => (
            <group key={`eye-${i}`} position={[ex, 0.022, 0.098]}>
              <mesh>
                <sphereGeometry args={[0.018, 8, 8]} />
                <meshStandardMaterial color="#1E1726" roughness={0.18} />
              </mesh>
              <mesh position={[0.005, 0.006, 0.013]}>
                <sphereGeometry args={[0.006, 6, 6]} />
                <meshBasicMaterial color="#FFFFFF" />
              </mesh>
            </group>
          ))}

          {/* Pointed Ears + Pastel Pink Inner Triangles */}
          {[-0.068, 0.068].map((ex, i) => (
            <group
              key={`ear-${i}`}
              position={[ex, 0.105, -0.005]}
              rotation={[0.08, 0, ex < 0 ? 0.24 : -0.24]}
            >
              <mesh castShadow>
                <coneGeometry args={[0.044, 0.09, 4]} />
                <meshStandardMaterial color="#F97316" roughness={0.65} />
              </mesh>
              <mesh position={[0, -0.008, 0.014]} scale={[0.62, 0.68, 0.6]}>
                <coneGeometry args={[0.036, 0.072, 4]} />
                <meshStandardMaterial color="#FBCFE8" roughness={0.7} />
              </mesh>
            </group>
          ))}

          {/* Forehead Tabby Stripes */}
          {[-0.024, 0, 0.024].map((fx, i) => (
            <mesh key={`fstripe-${i}`} position={[fx, 0.082, 0.065]}>
              <boxGeometry args={[0.012, 0.035, 0.02]} />
              <meshStandardMaterial color="#C2410C" roughness={0.7} />
            </mesh>
          ))}

          {/* Meow Speech Bubble */}
          {gamePhase === 'playing' && meowVisible && (
            <Html position={[0, 0.24, 0]} center zIndexRange={[12, 0]}>
              <div className="pointer-events-none whitespace-nowrap rounded-full bg-[#FFFDF9] border border-orange-300 px-2.5 py-0.5 text-[11px] font-extrabold text-[#1C1626] shadow-md">
                Meow~ 🐾
              </div>
            </Html>
          )}
        </group>

        {/* 4 Articulated Legs with Cream Sock Paws */}
        {[
          { ref: legFLRef, pos: [-0.062, 0.13, 0.11] as [number, number, number] },
          { ref: legFRRef, pos: [0.062, 0.13, 0.11] as [number, number, number] },
          { ref: legBLRef, pos: [-0.062, 0.13, -0.14] as [number, number, number] },
          { ref: legBRRef, pos: [0.062, 0.13, -0.14] as [number, number, number] },
        ].map((leg, i) => (
          <group key={`leg-${i}`} ref={leg.ref} position={leg.pos}>
            <mesh position={[0, -0.05, 0]} castShadow>
              <cylinderGeometry args={[0.027, 0.024, 0.11, 8]} />
              <meshStandardMaterial color="#F97316" roughness={0.68} />
            </mesh>
            <mesh position={[0, -0.105, 0.008]} castShadow>
              <sphereGeometry args={[0.026, 8, 8]} />
              <meshStandardMaterial color="#FFF7ED" roughness={0.72} />
            </mesh>
          </group>
        ))}

        {/* Curved 2-Segment Swishing Tail */}
        <group ref={tailBaseRef} position={[0, 0.25, -0.19]}>
          <mesh position={[0, 0.085, 0]} castShadow>
            <cylinderGeometry args={[0.022, 0.028, 0.17, 8]} />
            <meshStandardMaterial color="#F97316" roughness={0.68} />
          </mesh>
          <group ref={tailTipRef} position={[0, 0.165, 0]} rotation={[0.45, 0, 0]}>
            <mesh position={[0, 0.075, 0]} castShadow>
              <cylinderGeometry args={[0.017, 0.022, 0.15, 8]} />
              <meshStandardMaterial color="#FB923C" roughness={0.68} />
            </mesh>
            <mesh position={[0, 0.148, 0]}>
              <sphereGeometry args={[0.018, 8, 8]} />
              <meshStandardMaterial color="#FFF7ED" roughness={0.72} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
});
