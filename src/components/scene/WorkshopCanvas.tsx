import {
  ContactShadows,
  Environment,
  Lightformer,
  Sparkles,
} from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import { Suspense, useRef } from 'react';
import * as THREE from 'three';
import { useWorkshopStore } from '../../store/useWorkshopStore';
import { GRAPHICS_PRESETS } from '../../utils/graphicsQuality';
import { CameraRig } from './CameraRig';
import { DriftingClouds } from './CityBackdrop3D';
import { StudioCourtyard3D } from './StudioCourtyard3D';
import { WorkshopRoom } from './WorkshopRoom';

function PerformanceGuard() {
  const framesRef = useRef(0);
  const elapsedRef = useRef(0);
  const lowFpsStreakRef = useRef(0);

  useFrame((_, delta) => {
    framesRef.current += 1;
    elapsedRef.current += delta;

    if (elapsedRef.current >= 1.0) {
      const fps = Math.min(120, Math.round(framesRef.current / elapsedRef.current));
      framesRef.current = 0;
      elapsedRef.current = 0;

      const state = useWorkshopStore.getState();
      if (Math.abs(state.liveFps - fps) >= 2) {
        state.setLiveFps(fps);
      }

      if (state.graphicsMode === 'auto' && state.resolvedGraphicsTier !== 'low') {
        if (fps < 28) {
          lowFpsStreakRef.current += 1;
          if (lowFpsStreakRef.current >= 3) {
            lowFpsStreakRef.current = 0;
            state.autoDowngradeGraphicsTier();
          }
        } else {
          lowFpsStreakRef.current = 0;
        }
      } else {
        lowFpsStreakRef.current = 0;
      }
    }
  });

  return null;
}

export function WorkshopCanvas() {
  const resolvedTier = useWorkshopStore((s) => s.resolvedGraphicsTier);
  const sceneArea = useWorkshopStore((s) => s.sceneArea);
  const cfg = GRAPHICS_PRESETS[resolvedTier];
  const isCourtyard = sceneArea === 'courtyard';

  return (
    <div className="fixed inset-0 w-full h-full">
      <Canvas
        shadows={cfg.shadows}
        dpr={cfg.dpr}
        camera={{ position: [0, 5.4, 19.0], fov: 40, near: 0.1, far: 105 }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: resolvedTier === 'high' ? 1.08 : 1.04,
        }}
      >
        <color attach="background" args={['#FAF2E8']} />
        <fog attach="fog" args={isCourtyard ? ['#FAF2E8', 28, 68] : ['#FAF2E8', 26, 56]} />

        {/* Warm Sunlit Cozy Studio Lighting (brighter fill on Low when shadows are off) */}
        <ambientLight intensity={cfg.shadows ? 0.72 : 0.96} color="#FFF7ED" />
        <hemisphereLight args={['#FFFDF9', '#F5D0FE', cfg.shadows ? 0.65 : 0.78]} />
        <directionalLight
          key={`${cfg.shadowMapSize}_${sceneArea}`}
          position={isCourtyard ? [-8, 13, 14] : [-6, 11, 7]}
          intensity={cfg.shadows ? 1.32 : 1.05}
          color="#FFF3D6"
          castShadow={cfg.shadows}
          shadow-mapSize-width={cfg.shadowMapSize}
          shadow-mapSize-height={cfg.shadowMapSize}
          shadow-camera-near={1}
          shadow-camera-far={isCourtyard ? 34 : 32}
          shadow-camera-left={isCourtyard ? -14 : -13}
          shadow-camera-right={isCourtyard ? 14 : 13}
          shadow-camera-top={isCourtyard ? 16 : 12}
          shadow-camera-bottom={isCourtyard ? -14 : -12}
          shadow-bias={isCourtyard ? -0.0006 : -0.0004}
          shadow-normalBias={isCourtyard ? 0.03 : 0.012}
        />
        {!isCourtyard && (
          <>
            <pointLight position={[0, 3.6, -3.5]} intensity={0.85} color="#FCE7F3" distance={13} />
            <pointLight position={[6.35, 3.0, 0.45]} intensity={0.75} color="#FEF3C7" distance={10} />
          </>
        )}

        {/* Offline Procedural Studio IBL Reflections for Medium & High tiers */}
        {cfg.envResolution > 0 && (
          <Environment resolution={cfg.envResolution} frames={1}>
            {/* Golden French Window Softbox on Left */}
            <Lightformer
              form="rect"
              intensity={2.4}
              color="#FFFBEB"
              position={[-8, 3, -0.5]}
              rotation={[0, Math.PI / 2, 0]}
              scale={[6, 4, 1]}
            />
            {/* Overhead Cream-Blush Studio Ceiling Bounce */}
            <Lightformer
              form="ring"
              intensity={1.5}
              color="#FFFDF9"
              position={[0, 8, 0]}
              rotation={[Math.PI / 2, 0, 0]}
              scale={10}
            />
            {/* Soft Lavender Fill Strip */}
            <Lightformer
              form="rect"
              intensity={1.1}
              color="#EDE9FE"
              position={[6, 4, 5]}
              rotation={[0, -Math.PI / 3, 0]}
              scale={[6, 3, 1]}
            />
            {resolvedTier === 'high' && (
              <>
                {/* Crisp Specular Rim for Crystal Glass & Gold Collars */}
                <Lightformer
                  form="rect"
                  intensity={2.2}
                  color="#FCE7F3"
                  position={[2, 3.5, 6]}
                  rotation={[0, Math.PI, 0]}
                  scale={[5, 2, 1]}
                />
                <Lightformer
                  form="rect"
                  intensity={1.8}
                  color="#FEF3C7"
                  position={[0, 3.5, -5]}
                  scale={[10, 1.8, 1]}
                />
              </>
            )}
          </Environment>
        )}

        <Suspense fallback={null}>
          <PerformanceGuard />
          <CameraRig />

          {/* Space 1: Exterior Courtyard & Distant Gate <-> Space 2: Pure Studio Interior */}
          {isCourtyard ? (
            <>
              {cfg.enableFullCityProps && <DriftingClouds />}
              <StudioCourtyard3D />
              {cfg.enableSparkles && (
                <Sparkles
                  count={Math.max(12, Math.floor(cfg.sparkleCount * 0.75))}
                  scale={[10, 2.8, 10]}
                  position={[0, 1.6, 6.5]}
                  size={resolvedTier === 'high' ? 2.1 : 1.6}
                  speed={0.22}
                  opacity={0.42}
                  color="#FDE68A"
                />
              )}
            </>
          ) : (
            <>
              <WorkshopRoom />

              {/* Golden Sunbeam Motes in Medium & High modes */}
              {cfg.enableSparkles && (
                <Sparkles
                  count={cfg.sparkleCount}
                  scale={[11, 3.2, 6]}
                  position={[-1.5, 1.8, 0]}
                  size={resolvedTier === 'high' ? 2.4 : 1.8}
                  speed={0.28}
                  opacity={0.48}
                  color="#FDE68A"
                />
              )}

              {/* Grounded Contact Shadows (Static baked on Medium, Live on High) */}
              {cfg.contactShadowsMode === 'static' && (
                <ContactShadows
                  position={[0, 0.012, 0]}
                  opacity={0.22}
                  scale={17}
                  blur={2.2}
                  far={4}
                  resolution={256}
                  frames={1}
                  color="#3B2F4A"
                />
              )}
              {cfg.contactShadowsMode === 'live' && (
                <ContactShadows
                  position={[0, 0.012, 0]}
                  opacity={0.28}
                  scale={17}
                  blur={2.0}
                  far={4}
                  resolution={512}
                  color="#3B2F4A"
                />
              )}
            </>
          )}
        </Suspense>
      </Canvas>
    </div>
  );
}
