import { Html, RoundedBox, useAnimations, useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { SCENT_NOTE_MAP } from '../../data/scentNotes';
import { motionBridge } from '../../state/motionBridge';
import { useWorkshopStore } from '../../store/useWorkshopStore';
import { AvatarAppearance } from '../../types/participant';
import { GraphicsTier } from '../../utils/graphicsQuality';

const MASCOT_MODEL_URL = '/models/miyako-mascot.glb';
useGLTF.preload(MASCOT_MODEL_URL);

const ENV_INTENSITY_BY_TIER: Record<GraphicsTier, number> = {
  low: 0.65,
  medium: 1.0,
  high: 1.25,
};

function RiggedMascotGLB({
  isMoving,
  isSeated,
  resolvedTier,
}: {
  isMoving: boolean;
  isSeated: boolean;
  resolvedTier: GraphicsTier;
}) {
  const { scene, animations } = useGLTF(MASCOT_MODEL_URL);
  const modelRef = useRef<THREE.Group>(null);
  const clonedScene = useMemo(() => cloneSkeleton(scene), [scene]);
  const { actions } = useAnimations(animations, modelRef);

  useEffect(() => {
    const envIntensity = ENV_INTENSITY_BY_TIER[resolvedTier];
    clonedScene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;

      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        if (mat && 'envMapIntensity' in mat) {
          (mat as THREE.MeshStandardMaterial).envMapIntensity = envIntensity;
        }
      }
    });
  }, [clonedScene, resolvedTier]);

  useEffect(() => {
    const walkAction = actions['Walk'] ?? actions['Run'];
    const idleAction = actions['Idle'];
    const targetAction = isMoving && !isSeated ? (walkAction ?? idleAction) : (idleAction ?? walkAction);
    const prevAction = targetAction === walkAction ? idleAction : walkAction;

    if (prevAction) {
      prevAction.fadeOut(0.2);
    }
    if (targetAction) {
      targetAction.reset().setEffectiveTimeScale(isMoving && !isSeated ? 1.15 : 1).fadeIn(0.2).play();
    }

    return () => {
      targetAction?.fadeOut(0.15);
    };
  }, [actions, isMoving, isSeated]);

  return (
    <group ref={modelRef} scale={0.9}>
      <primitive object={clonedScene} />
    </group>
  );
}

interface Avatar3DProps {
  participantId: string;
  displayName: string;
  avatar: AvatarAppearance;
  initialPosition: [number, number, number];
  initialRotationY: number;
  heldNoteIds: string[];
  isLocalPlayer?: boolean;
  motionSource?: 'studio' | 'garden';
  onClick?: () => void;
}

const KEYCAP_BUTTON_CLASS =
  'pointer-events-auto flex items-center justify-center w-8 h-8 rounded-xl bg-[#1C1626]/95 text-orange-400 border-2 border-orange-400/90 shadow-[0_3px_0_#C2410C,0_0_14px_rgba(251,146,60,0.55)] font-black text-sm hover:brightness-110 active:translate-y-0.5 transition';

function LocalPlayerKeyPrompts({
  sceneArea,
}: {
  sceneArea: 'courtyard' | 'interior';
}) {
  const seatedGardenSeatId = useWorkshopStore((s) => s.seatedGardenSeatId);
  const isNearStudioDoor = useWorkshopStore((s) => s.isNearStudioDoor);
  const nearbyGardenSeatId = useWorkshopStore((s) => s.nearbyGardenSeatId);
  const enterStudioInterior = useWorkshopStore((s) => s.enterStudioInterior);
  const sitOnGardenSeat = useWorkshopStore((s) => s.sitOnGardenSeat);
  const standUpFromGardenSeat = useWorkshopStore((s) => s.standUpFromGardenSeat);

  const seatedStoolId = useWorkshopStore((s) => s.seatedStoolId);
  const nearbyZone = useWorkshopStore((s) => s.nearbyZone);
  const isNearExitDoor = useWorkshopStore((s) => s.isNearExitDoor);
  const nearbyStoolId = useWorkshopStore((s) => s.nearbyStoolId);
  const nearbyBotId = useWorkshopStore((s) => s.nearbyBotId);
  const isNearGuide = useWorkshopStore((s) => s.isNearGuide);
  const isGuideDialogueOpen = useWorkshopStore((s) => s.isGuideDialogueOpen);
  const goToZone = useWorkshopStore((s) => s.goToZone);
  const sitOnStool = useWorkshopStore((s) => s.sitOnStool);
  const standUpFromStool = useWorkshopStore((s) => s.standUpFromStool);
  const exitStudioToCourtyard = useWorkshopStore((s) => s.exitStudioToCourtyard);
  const openBotInspect = useWorkshopStore((s) => s.openBotInspect);
  const setGuideDialogueOpen = useWorkshopStore((s) => s.setGuideDialogueOpen);

  if (sceneArea === 'interior' && isGuideDialogueOpen) return null;

  let handleKeyE: (() => void) | null = null;
  if (sceneArea === 'courtyard') {
    if (seatedGardenSeatId) handleKeyE = standUpFromGardenSeat;
    else if (isNearStudioDoor) handleKeyE = enterStudioInterior;
    else if (nearbyGardenSeatId) handleKeyE = () => sitOnGardenSeat(nearbyGardenSeatId);
  } else {
    if (seatedStoolId) handleKeyE = standUpFromStool;
    else if (nearbyZone) handleKeyE = () => goToZone(nearbyZone);
    else if (nearbyStoolId) handleKeyE = () => sitOnStool(nearbyStoolId);
    else if (isNearExitDoor) handleKeyE = exitStudioToCourtyard;
  }

  let handleKeyF: (() => void) | null = null;
  if (sceneArea === 'interior') {
    if (isNearGuide) handleKeyF = () => setGuideDialogueOpen(true);
    else if (nearbyBotId) handleKeyF = () => openBotInspect(nearbyBotId);
  }

  if (!handleKeyE && !handleKeyF) return null;

  return (
    <Html position={[0, 1.05, 0]} center distanceFactor={11} zIndexRange={[12, 0]}>
      <div className="pointer-events-none select-none translate-x-10 flex items-center gap-1.5 animate-float-slow">
        {handleKeyE && (
          <button
            type="button"
            aria-label="Phím E"
            onClick={(e) => {
              e.stopPropagation();
              handleKeyE?.();
            }}
            className={KEYCAP_BUTTON_CLASS}
          >
            E
          </button>
        )}
        {handleKeyF && (
          <button
            type="button"
            aria-label="Phím F"
            onClick={(e) => {
              e.stopPropagation();
              handleKeyF();
            }}
            className={KEYCAP_BUTTON_CLASS}
          >
            F
          </button>
        )}
      </div>
    </Html>
  );
}

export function Avatar3D({
  participantId,
  displayName,
  avatar,
  initialPosition,
  initialRotationY,
  heldNoteIds,
  isLocalPlayer = false,
  motionSource = 'studio',
  onClick,
}: Avatar3DProps) {
  const activeZone = useWorkshopStore((s) => s.activeZone);
  const gamePhase = useWorkshopStore((s) => s.gamePhase);
  const sceneArea = useWorkshopStore((s) => s.sceneArea);
  const resolvedTier = useWorkshopStore((s) => s.resolvedGraphicsTier);
  const seatedStoolId = useWorkshopStore((s) => s.seatedStoolId);
  const seatedGardenSeatId = useWorkshopStore((s) => s.seatedGardenSeatId);

  const groupRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const smoothPos = useRef(new THREE.Vector3(...initialPosition));
  const smoothRot = useRef(initialRotationY);
  const lastMovingRef = useRef(false);
  const lastSeatedRef = useRef(false);

  const [isMovingState, setIsMovingState] = useState(false);
  const [isSeatedState, setIsSeatedState] = useState(false);

  useLayoutEffect(() => {
    if (groupRef.current) {
      groupRef.current.position.copy(smoothPos.current);
      groupRef.current.rotation.y = smoothRot.current;
    }
  }, []);

  useFrame((_, delta) => {
    if (!groupRef.current || !bodyRef.current) return;

    let livePos = initialPosition;
    let liveTarget = initialPosition;
    let liveRot = initialRotationY;
    let botSeated = false;

    if (isLocalPlayer) {
      livePos = motionBridge.playerPos;
      liveTarget = motionBridge.playerTarget;
      liveRot = motionBridge.playerRotY;
    } else {
      const botMotion =
        motionSource === 'garden'
          ? motionBridge.gardenBots[participantId]
          : motionBridge.bots[participantId];
      if (botMotion) {
        livePos = botMotion.position;
        liveTarget = botMotion.targetPosition;
        liveRot = botMotion.rotationY;
        botSeated = Boolean(botMotion.seatedSeatId);
      }
    }

    smoothPos.current.lerp(new THREE.Vector3(...livePos), Math.min(1, delta * 14));
    groupRef.current.position.copy(smoothPos.current);

    let diff = liveRot - smoothRot.current;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    smoothRot.current += diff * Math.min(1, delta * 12);
    groupRef.current.rotation.y = smoothRot.current;

    const isSeated = isLocalPlayer ? Boolean(motionBridge.playerSeatedStoolId) : botSeated;
    const moving =
      !isSeated &&
      (isLocalPlayer
        ? motionBridge.playerMoving
        : Math.hypot(liveTarget[0] - livePos[0], liveTarget[2] - livePos[2]) > 0.12);

    if (moving !== lastMovingRef.current) {
      lastMovingRef.current = moving;
      setIsMovingState(moving);
    }
    if (isSeated !== lastSeatedRef.current) {
      lastSeatedRef.current = isSeated;
      setIsSeatedState(isSeated);
    }

    const targetBodyY = isSeated ? 0.24 : 0;
    bodyRef.current.position.y = THREE.MathUtils.lerp(
      bodyRef.current.position.y,
      targetBodyY,
      Math.min(1, delta * 14)
    );
  });

  const hideGroundHalo =
    isLocalPlayer && Boolean(seatedStoolId || seatedGardenSeatId);
  const ringColor = isLocalPlayer ? '#F97316' : avatar.outfitHex;

  return (
    <group
      ref={groupRef}
      onPointerOver={(e) => {
        if (onClick) {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }
      }}
      onPointerOut={() => {
        if (onClick) {
          document.body.style.cursor = 'auto';
        }
      }}
      onClick={(e) => {
        if (onClick) {
          e.stopPropagation();
          onClick();
        }
      }}
    >
      {/* Subtle Ground Identity Ring */}
      {!hideGroundHalo && (
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[isLocalPlayer ? 0.38 : 0.34, isLocalPlayer ? 0.46 : 0.39, 32]} />
          <meshBasicMaterial
            color={ringColor}
            transparent
            opacity={isLocalPlayer ? 0.72 : 0.45}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Full 3D Rigged & Animated Mascot */}
      <group ref={bodyRef}>
        <Suspense fallback={null}>
          <RiggedMascotGLB
            isMoving={isMovingState}
            isSeated={isSeatedState}
            resolvedTier={resolvedTier}
          />
        </Suspense>

        {/* Side Wooden Tasting Tray with Selected Oils (Studio Only) */}
        {heldNoteIds.length > 0 && (
          <group position={[0.56, 0.56, 0.16]}>
            <RoundedBox args={[0.32, 0.03, 0.18]} radius={0.01} castShadow>
              <meshStandardMaterial color="#DEB887" roughness={0.72} />
            </RoundedBox>
            {heldNoteIds.slice(0, 4).map((noteId, idx) => {
              const note = SCENT_NOTE_MAP[noteId];
              if (!note) return null;
              const offsetX = (idx - (Math.min(heldNoteIds.length, 4) - 1) / 2) * 0.068;
              return (
                <group key={noteId} position={[offsetX, 0.052, 0]}>
                  <mesh castShadow>
                    <cylinderGeometry args={[0.021, 0.021, 0.08, 10]} />
                    <meshStandardMaterial color={note.colorHex} roughness={0.3} />
                  </mesh>
                  <mesh position={[0, 0.048, 0]}>
                    <cylinderGeometry args={[0.011, 0.011, 0.022, 8]} />
                    <meshStandardMaterial color="#1E1B2E" roughness={0.5} />
                  </mesh>
                </group>
              );
            })}
          </group>
        )}
      </group>

      {/* Plain Black Overhead Nameplate */}
      {gamePhase === 'playing' && (sceneArea === 'courtyard' || activeZone === 'roam') && (
        <Html position={[0, 1.68, 0]} center distanceFactor={11} zIndexRange={[10, 0]}>
          <span className="pointer-events-none select-none whitespace-nowrap text-[11px] font-extrabold text-black">
            {displayName}
          </span>
        </Html>
      )}

      {/* Floating Keycap Prompt (E / F) Beside the Local Player */}
      {isLocalPlayer &&
        gamePhase === 'playing' &&
        (sceneArea === 'courtyard' || activeZone === 'roam') && (
          <LocalPlayerKeyPrompts sceneArea={sceneArea} />
        )}
    </group>
  );
}
