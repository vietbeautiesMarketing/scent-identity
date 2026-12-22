import {
  ContactShadows,
  Environment,
  Lightformer,
  Sparkles,
} from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import { Suspense, useRef, useState } from 'react';
import * as THREE from 'three';
import { ReloadCard } from '../ErrorBoundary';
import { useWorkshopStore } from '../../store/useWorkshopStore';
import {
  compareGraphicsTier,
  getMaxAutoGraphicsTier,
  GRAPHICS_PRESETS,
} from '../../utils/graphicsQuality';
import { CameraRig } from './CameraRig';
import { DriftingClouds } from './courtyard/CityBackdrop3D';
import { StudioCourtyard3D } from './courtyard/StudioCourtyard3D';
import { WorkshopRoom } from './studio/WorkshopRoom';
import { RendererStatsProbe } from './RendererStatsProbe';
import { ShadowMapScheduler } from './ShadowMapScheduler';

function PerformanceGuard() {
  const framesRef = useRef(0);
  const elapsedRef = useRef(0);
  const lowFpsStreakRef = useRef(0);
  const highFpsStreakRef = useRef(0);
  const cooldownRef = useRef(2.5);
  const prevAreaRef = useRef(useWorkshopStore.getState().sceneArea);

  useFrame((_, delta) => {
    const state = useWorkshopStore.getState();
    if (
      state.gamePhase !== 'playing' ||
      state.isTransitioningArea ||
      state.sceneArea !== prevAreaRef.current
    ) {
      prevAreaRef.current = state.sceneArea;
      framesRef.current = 0;
      elapsedRef.current = 0;
      lowFpsStreakRef.current = 0;
      highFpsStreakRef.current = 0;
      cooldownRef.current = 2.5;
      return;
    }

    if (cooldownRef.current > 0) {
      cooldownRef.current -= delta;
      return;
    }

    framesRef.current += 1;
    elapsedRef.current += delta;

    if (elapsedRef.current >= 1.0) {
      const fps = Math.min(120, Math.round(framesRef.current / elapsedRef.current));
      framesRef.current = 0;
      elapsedRef.current = 0;

      if (Math.abs(state.liveFps - fps) >= 2) {
        state.setLiveFps(fps);
      }

      if (state.graphicsMode === 'auto') {
        if (fps < 32 && state.resolvedGraphicsTier !== 'ultra_low') {
          highFpsStreakRef.current = 0;
          lowFpsStreakRef.current += 1;
          if (lowFpsStreakRef.current >= 3) {
            lowFpsStreakRef.current = 0;
            cooldownRef.current = 4.0;
            state.autoDowngradeGraphicsTier();
          }
        } else if (
          fps >= 55 &&
          compareGraphicsTier(
            state.resolvedGraphicsTier,
            getMaxAutoGraphicsTier(state.isMobileDevice)
          ) < 0
        ) {
          lowFpsStreakRef.current = 0;
          highFpsStreakRef.current += 1;
          if (highFpsStreakRef.current >= 8) {
            highFpsStreakRef.current = 0;
            cooldownRef.current = 5.0;
            state.autoUpgradeGraphicsTier();
          }
        } else {
          lowFpsStreakRef.current = 0;
          highFpsStreakRef.current = 0;
        }
      } else {
        lowFpsStreakRef.current = 0;
        highFpsStreakRef.current = 0;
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
  const isHighTier = resolvedTier === 'high' || resolvedTier === 'ultra';
  const [contextLost, setContextLost] = useState(false);

  return (
    <div className="fixed inset-0 w-full h-full">
      {contextLost && <ReloadCard reason="Trình duyệt đã tắt khung cảnh 3D." />}
      <Canvas
        shadows={cfg.shadows}
        dpr={cfg.dpr}
        camera={{ position: [0, 5.4, 19.0], fov: 40, near: 0.1, far: 105 }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: cfg.toneMappingExposure,
        }}
        onCreated={({ gl }) => {
          // Phones drop the GPU context under memory pressure. preventDefault lets the browser
          // give it back; only ask for a reload if it doesn't.
          let timer: ReturnType<typeof setTimeout> | null = null;
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            timer = setTimeout(() => {
              if (gl.domElement.isConnected) setContextLost(true);
            }, 4000);
          });
          gl.domElement.addEventListener('webglcontextrestored', () => {
            if (timer) clearTimeout(timer);
            setContextLost(false);
          });
        }}
      >
        <color attach="background" args={[isCourtyard ? '#171C36' : '#FAF2E8']} />
        <fog attach="fog" args={isCourtyard ? ['#1A203D', 24, 62] : ['#FAF2E8', 26, 56]} />

        {/* Cozy Twilight Moonlight in Courtyard vs Sunlit Warm Boutique Studio Lighting */}
        <ambientLight
          intensity={
            isCourtyard
              ? cfg.shadows
                ? 0.36
                : 0.5
              : cfg.shadows
                ? isHighTier
                  ? 0.44
                  : 0.52
                : 0.8
          }
          color={isCourtyard ? '#A5B8FF' : '#FFEED6'}
        />
        <hemisphereLight
          args={
            isCourtyard
              ? ['#3F5291', '#2B1F2E', cfg.shadows ? 0.46 : 0.6]
              : ['#FFF9EE', '#E4C3A3', cfg.shadows ? (isHighTier ? 0.46 : 0.54) : 0.68]
          }
        />
        <directionalLight
          key={`${cfg.shadowMapSize}_${sceneArea}`}
          position={isCourtyard ? [-10, 15, 11] : [-6, 11, 7]}
          intensity={
            isCourtyard
              ? cfg.shadows
                ? 0.62
                : 0.5
              : cfg.shadows
                ? isHighTier
                  ? 1.18
                  : 1.36
                : 1.12
          }
          color={isCourtyard ? '#C7DCFF' : '#FFE8BE'}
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
        {!isCourtyard && cfg.studioPointLightCount === 3 && (
          <>
            <pointLight position={[0, 3.6, -3.5]} intensity={0.78} color="#FFE0AD" distance={14} decay={2} />
            <pointLight position={[0, 3.1, -0.6]} intensity={0.56} color="#FFE6BE" distance={10} decay={2} />
            <pointLight position={[6.35, 3.0, 0.45]} intensity={0.62} color="#FDE8C4" distance={10} decay={2} />
          </>
        )}
        {!isCourtyard && cfg.studioPointLightCount === 5 && (
          <>
            <pointLight position={[0, 3.6, -3.5]} intensity={0.58} color="#FFE0AD" distance={14} decay={2} />
            <pointLight position={[0, 3.1, -0.6]} intensity={0.44} color="#FFE6BE" distance={10} decay={2} />
            <pointLight position={[6.35, 3.0, 0.45]} intensity={0.48} color="#FDE8C4" distance={10} decay={2} />
            <pointLight position={[-6.2, 3.0, -1.6]} intensity={0.38} color="#FFE6BE" distance={11} decay={2} />
            <pointLight position={[0, 2.8, 4.4]} intensity={0.34} color="#FFE0AD" distance={10} decay={2} />
          </>
        )}
        {!isCourtyard && cfg.studioPointLightCount >= 6 && (
          <>
            <pointLight position={[-3.6, 3.55, -3.6]} intensity={0.46} color="#FFE0AD" distance={11} decay={2} />
            <pointLight position={[3.6, 3.55, -3.6]} intensity={0.46} color="#FFE0AD" distance={11} decay={2} />
            <pointLight position={[0, 3.1, -0.6]} intensity={0.44} color="#FFE6BE" distance={10} decay={2} />
            <pointLight position={[6.4, 3.0, 0.45]} intensity={0.48} color="#FDE8C4" distance={10} decay={2} />
            <pointLight position={[-6.4, 3.0, -1.2]} intensity={0.38} color="#FFE6BE" distance={11} decay={2} />
            <pointLight position={[0, 2.75, 4.6]} intensity={0.34} color="#FFE0AD" distance={10} decay={2} />
          </>
        )}

        {/* Offline Procedural Studio IBL Reflections for Medium, High & Ultra tiers */}
        {cfg.envResolution > 0 && (
          <Environment
            key={`env_${cfg.envResolution}_${sceneArea}`}
            resolution={cfg.envResolution}
            frames={1}
          >
            {isCourtyard ? (
              <>
                <Lightformer
                  form="ring"
                  intensity={0.95}
                  color="#3F518F"
                  position={[0, 9, 0]}
                  rotation={[Math.PI / 2, 0, 0]}
                  scale={12}
                />
                <Lightformer
                  form="rect"
                  intensity={1.9}
                  color="#FDBA74"
                  position={[0, 3.2, 2.5]}
                  scale={[7, 3, 1]}
                />
                <Lightformer
                  form="rect"
                  intensity={0.9}
                  color="#93C5FD"
                  position={[-7, 6, 8]}
                  rotation={[0, Math.PI / 3, 0]}
                  scale={[6, 4, 1]}
                />
              </>
            ) : (
              <>
                {/* Golden French Window Softbox on Left */}
                <Lightformer
                  form="rect"
                  intensity={1.7}
                  color="#FFFBEB"
                  position={[-8, 3, -0.5]}
                  rotation={[0, Math.PI / 2, 0]}
                  scale={[6, 4, 1]}
                />
                {/* Overhead Cream-Blush Studio Ceiling Bounce */}
                <Lightformer
                  form="ring"
                  intensity={1.15}
                  color="#FFFDF9"
                  position={[0, 8, 0]}
                  rotation={[Math.PI / 2, 0, 0]}
                  scale={10}
                />
                {/* Soft Lavender Fill Strip */}
                <Lightformer
                  form="rect"
                  intensity={0.9}
                  color="#EDE9FE"
                  position={[6, 4, 5]}
                  rotation={[0, -Math.PI / 3, 0]}
                  scale={[6, 3, 1]}
                />
                {(resolvedTier === 'high' || resolvedTier === 'ultra') && (
                  <>
                    {/* Gentle Specular Rim for Crystal Glass & Gold Collars */}
                    <Lightformer
                      form="rect"
                      intensity={1.05}
                      color="#FCE7F3"
                      position={[2, 3.5, 6]}
                      rotation={[0, Math.PI, 0]}
                      scale={[5, 2, 1]}
                    />
                    <Lightformer
                      form="rect"
                      intensity={0.85}
                      color="#FEF3C7"
                      position={[0, 3.5, -5]}
                      scale={[10, 1.8, 1]}
                    />
                  </>
                )}
                {resolvedTier === 'ultra' && (
                  <Lightformer
                    form="rect"
                    intensity={0.8}
                    color="#FFEDD5"
                    position={[0, 6.5, 2]}
                    rotation={[Math.PI / 2, 0, 0]}
                    scale={[8, 4, 1]}
                  />
                )}
              </>
            )}
          </Environment>
        )}

        <Suspense fallback={null}>
          <PerformanceGuard />
          <ShadowMapScheduler enabled={cfg.shadows} />
          {import.meta.env.DEV && <RendererStatsProbe />}
          <CameraRig />

          {/* Space 1: Exterior Courtyard & Distant Gate <-> Space 2: Pure Studio Interior */}
          {isCourtyard ? (
            <>
              {cfg.enableFullCityProps && <DriftingClouds nightMode />}
              <StudioCourtyard3D />
              {cfg.enableSparkles && (
                <Sparkles
                  count={Math.max(12, Math.floor(cfg.sparkleCount * 0.75))}
                  scale={[10, 2.8, 10]}
                  position={[0, 1.6, 6.5]}
                  size={resolvedTier === 'ultra' ? 2.4 : resolvedTier === 'high' ? 2.1 : 1.6}
                  speed={0.22}
                  opacity={0.55}
                  color="#FDBA74"
                />
              )}
            </>
          ) : (
            <>
              <WorkshopRoom />

              {/* Golden Sunbeam Motes in Medium, High & Ultra modes */}
              {cfg.enableSparkles && (
                <Sparkles
                  count={cfg.sparkleCount}
                  scale={[11, 3.2, 6]}
                  position={[-1.5, 1.8, 0]}
                  size={resolvedTier === 'ultra' ? 2.6 : resolvedTier === 'high' ? 2.3 : 1.7}
                  speed={0.28}
                  opacity={0.48}
                  color="#FDE68A"
                />
              )}

              {/* Grounded Contact Shadows (Static baked once for crisp FPS) */}
              {cfg.contactShadowsResolution > 0 && (
                <ContactShadows
                  key={`cs_${cfg.contactShadowsResolution}`}
                  position={[0, 0.012, 0]}
                  opacity={cfg.contactShadowsOpacity}
                  scale={17}
                  blur={resolvedTier === 'ultra' ? 1.85 : 2.1}
                  far={4}
                  resolution={cfg.contactShadowsResolution}
                  frames={1}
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
