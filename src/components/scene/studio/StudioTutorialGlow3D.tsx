import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { memo, useRef } from 'react';
import * as THREE from 'three';
import { motionBridge } from '../../../state/motionBridge';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { getActiveStudioTutorialStep } from '../../../utils/studioTutorial';

const NOOP_RAYCAST: THREE.Object3D['raycast'] = () => null;

interface StationTargetConfig {
  center: [number, number, number];
  beaconHeight: number;
  ringType: 'rect' | 'circle';
  rectWidth?: number;
  rectDepth?: number;
  circleInner?: number;
  circleOuter?: number;
  beamCenter: [number, number, number];
  beamRadius: number;
}

const STATION_TARGETS: Record<'shelf' | 'bench' | 'showcase', StationTargetConfig> = {
  shelf: {
    center: [0, 0, -3.65],
    beaconHeight: 2.85,
    ringType: 'rect',
    rectWidth: 11.4,
    rectDepth: 1.55,
    beamCenter: [0, 1.55, -4.45],
    beamRadius: 1.35,
  },
  bench: {
    center: [0, 0, -0.85],
    beaconHeight: 2.25,
    ringType: 'circle',
    circleInner: 1.32,
    circleOuter: 1.56,
    beamCenter: [0, 1.35, -0.85],
    beamRadius: 1.05,
  },
  showcase: {
    center: [6.35, 0, 0.45],
    beaconHeight: 2.35,
    ringType: 'circle',
    circleInner: 1.55,
    circleOuter: 1.82,
    beamCenter: [6.35, 1.35, 0.45],
    beamRadius: 1.1,
  },
};

const TRAIL_COUNT = 5;

export const StudioTutorialGlow3D = memo(function StudioTutorialGlow3D() {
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

  const ringGroupRef = useRef<THREE.Group>(null);
  const rippleRef = useRef<THREE.Mesh>(null);
  const beamMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const pointerGroupRef = useRef<THREE.Group>(null);
  const trailDotsRef = useRef<(THREE.Mesh | null)[]>([]);

  const targetCfg = activeStep ? STATION_TARGETS[activeStep.targetZone] : null;

  useFrame(({ clock }) => {
    if (!activeStep || !targetCfg || activeZone !== 'roam') return;

    const t = clock.elapsedTime;
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.4);

    if (ringGroupRef.current) {
      const s = 1 + pulse * 0.035;
      ringGroupRef.current.scale.set(s, s, 1);
    }

    if (rippleRef.current) {
      const ripplePhase = (t * 0.85) % 1;
      const rs = 1 + ripplePhase * 0.34;
      rippleRef.current.scale.set(rs, rs, 1);
      const mat = rippleRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - ripplePhase) * 0.48;
    }

    if (beamMatRef.current) {
      beamMatRef.current.opacity = 0.12 + pulse * 0.12;
    }

    if (pointerGroupRef.current) {
      pointerGroupRef.current.position.y =
        targetCfg.beaconHeight + Math.sin(t * 3.1) * 0.14;
      pointerGroupRef.current.rotation.y = t * 1.6;
    }

    const px = motionBridge.playerPos[0];
    const pz = motionBridge.playerPos[2];
    const tx = targetCfg.center[0];
    const tz = targetCfg.center[2];
    const distToTarget = Math.hypot(tx - px, tz - pz);

    for (let i = 0; i < TRAIL_COUNT; i += 1) {
      const dot = trailDotsRef.current[i];
      if (!dot) continue;
      if (distToTarget <= 2.1) {
        dot.visible = false;
        continue;
      }
      dot.visible = true;
      const frac = (i + 1) / (TRAIL_COUNT + 1);
      dot.position.set(
        px + (tx - px) * frac,
        0.06,
        pz + (tz - pz) * frac
      );
      const wave = 0.5 + 0.5 * Math.sin(t * 5.2 - i * 0.85);
      const scale = 0.72 + wave * 0.58;
      dot.scale.setScalar(scale);
      const mat = dot.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.35 + wave * 0.58;
    }
  });

  if (!activeStep || !targetCfg || activeZone !== 'roam') {
    return null;
  }

  const labelByZone: Record<'shelf' | 'bench' | 'showcase', string> = {
    shelf: `Bước ${activeStep.stepNumber}/${activeStep.totalSteps} • Kệ Tinh Dầu`,
    bench: `Bước ${activeStep.stepNumber}/${activeStep.totalSteps} • Bàn Pha Chế`,
    showcase: `Bước ${activeStep.stepNumber}/${activeStep.totalSteps} • Bàn Trưng Bày`,
  };

  return (
    <group>
      {/* 1. Pulsing Ground Glow Ring / Frame */}
      <group
        ref={ringGroupRef}
        position={[targetCfg.center[0], 0.024, targetCfg.center[2]]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        {targetCfg.ringType === 'circle' ? (
          <mesh raycast={NOOP_RAYCAST}>
            <ringGeometry
              args={[targetCfg.circleInner ?? 1.32, targetCfg.circleOuter ?? 1.56, 48]}
            />
            <meshBasicMaterial
              color="#FB923C"
              transparent
              opacity={0.78}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        ) : (
          <group>
            {/* 4-strip glowing frame around the Fragrance Shelf rug */}
            <mesh
              position={[0, (targetCfg.rectDepth ?? 1.55) / 2, 0]}
              raycast={NOOP_RAYCAST}
            >
              <planeGeometry args={[targetCfg.rectWidth ?? 11.4, 0.14]} />
              <meshBasicMaterial
                color="#FB923C"
                transparent
                opacity={0.78}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
            <mesh
              position={[0, -(targetCfg.rectDepth ?? 1.55) / 2, 0]}
              raycast={NOOP_RAYCAST}
            >
              <planeGeometry args={[targetCfg.rectWidth ?? 11.4, 0.14]} />
              <meshBasicMaterial
                color="#FB923C"
                transparent
                opacity={0.78}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
            <mesh
              position={[-(targetCfg.rectWidth ?? 11.4) / 2, 0, 0]}
              raycast={NOOP_RAYCAST}
            >
              <planeGeometry args={[0.14, targetCfg.rectDepth ?? 1.55]} />
              <meshBasicMaterial
                color="#FB923C"
                transparent
                opacity={0.78}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
            <mesh
              position={[(targetCfg.rectWidth ?? 11.4) / 2, 0, 0]}
              raycast={NOOP_RAYCAST}
            >
              <planeGeometry args={[0.14, targetCfg.rectDepth ?? 1.55]} />
              <meshBasicMaterial
                color="#FB923C"
                transparent
                opacity={0.78}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
          </group>
        )}
      </group>

      {/* Secondary Expanding Ripple Ring (circle stations) */}
      {targetCfg.ringType === 'circle' && (
        <mesh
          ref={rippleRef}
          position={[targetCfg.center[0], 0.021, targetCfg.center[2]]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={NOOP_RAYCAST}
        >
          <ringGeometry
            args={[
              (targetCfg.circleOuter ?? 1.56) * 0.96,
              (targetCfg.circleOuter ?? 1.56) * 1.12,
              48,
            ]}
          />
          <meshBasicMaterial
            color="#FDBA74"
            transparent
            opacity={0.45}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* 2. Soft Translucent Volumetric Light Column */}
      <mesh position={targetCfg.beamCenter} raycast={NOOP_RAYCAST}>
        <cylinderGeometry
          args={[targetCfg.beamRadius * 0.68, targetCfg.beamRadius, 2.9, 28, 1, true]}
        />
        <meshBasicMaterial
          ref={beamMatRef}
          color="#FDBA74"
          transparent
          opacity={0.18}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* 3. Bobbing & Spinning 3D Golden Diamond Pointer */}
      <group
        ref={pointerGroupRef}
        position={[targetCfg.beamCenter[0], targetCfg.beaconHeight, targetCfg.beamCenter[2]]}
      >
        <mesh position={[0, 0.2, 0]} raycast={NOOP_RAYCAST}>
          <octahedronGeometry args={[0.18, 0]} />
          <meshStandardMaterial
            color="#FEF08A"
            emissive="#FB923C"
            emissiveIntensity={1.65}
            roughness={0.2}
          />
        </mesh>
        <mesh position={[0, -0.06, 0]} rotation={[Math.PI, 0, 0]} raycast={NOOP_RAYCAST}>
          <coneGeometry args={[0.11, 0.22, 12]} />
          <meshStandardMaterial
            color="#FDBA74"
            emissive="#F97316"
            emissiveIntensity={1.45}
            roughness={0.25}
          />
        </mesh>
      </group>

      {/* 4. Clickable Floating Beacon Pill */}
      <Html
        position={[
          targetCfg.beamCenter[0],
          targetCfg.beaconHeight + 0.65,
          targetCfg.beamCenter[2],
        ]}
        center
        zIndexRange={[15, 0]}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            goToZone(activeStep.targetZone);
          }}
          className="tutorial-glow-ring pointer-events-auto whitespace-nowrap rounded-full bg-gradient-to-r from-[#FB923C] to-[#F97316] px-3 py-1 text-[11px] font-black text-white shadow-lg border border-amber-200 hover:scale-105 transition"
        >
          ✨ {labelByZone[activeStep.targetZone]}
        </button>
      </Html>

      {/* 5. Animated Floor Trail Dots from Player toward Target */}
      {Array.from({ length: TRAIL_COUNT }).map((_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            trailDotsRef.current[i] = el;
          }}
          visible={false}
          raycast={NOOP_RAYCAST}
        >
          <sphereGeometry args={[0.085, 10, 8]} />
          <meshBasicMaterial
            color="#FB923C"
            transparent
            opacity={0.75}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
});
