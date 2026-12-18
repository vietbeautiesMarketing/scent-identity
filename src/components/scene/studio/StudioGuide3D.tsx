import { Html, useAnimations, useGLTF } from '@react-three/drei';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import { memo, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { soundEngine } from '../../../audio/soundEngine';
import {
  findWalkPath,
  motionBridge,
  resolveObstacleCollision,
} from '../../../state/motionBridge';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { selectTalkingNpc } from '../../../store/storySlice';
import { GraphicsTier } from '../../../utils/graphicsQuality';
import { getSoftShadowTexture } from '../../../utils/studioTextures';
import { enablePaddedFrustumCulling } from '../../../utils/skinnedCulling';

const GUIDE_MODEL_URL = '/models/Mascot_Guide.glb';
useGLTF.preload(GUIDE_MODEL_URL);

const NOOP_RAYCAST: THREE.Object3D['raycast'] = () => null;

const ENV_INTENSITY_BY_TIER: Record<GraphicsTier, number> = {
  ultra_low: 0.5,
  low: 0.65,
  medium: 1.0,
  high: 1.22,
  ultra: 1.38,
};

type GuideState = 'walk' | 'wave' | 'explain' | 'idle';

interface CareSpot {
  x: number;
  z: number;
  facingRotY: number;
  messages: string[];
}

const CARE_PATROL_SPOTS: CareSpot[] = [
  {
    x: 1.8,
    z: 3.6,
    facingRotY: 0,
    messages: [
      'Chào bạn đến Miyako Studio!',
      'Cần gợi ý mùi hương cứ hỏi mình nha.',
    ],
  },
  {
    x: -2.2,
    z: -3.0,
    facingRotY: Math.PI,
    messages: [
      'Kệ này có nhóm Cam Chanh và Hoa Nhẹ.',
      'Lại gần kệ bấm E để chọn tinh dầu nhé.',
    ],
  },
  {
    x: 2.4,
    z: -3.0,
    facingRotY: Math.PI,
    messages: [
      'Kệ bên phải là nhóm Gỗ Ấm và Hổ Phách.',
      'Gỗ Ấm giúp phòng rộng lưu hương bền lâu.',
    ],
  },
  {
    x: -2.1,
    z: -0.7,
    facingRotY: Math.PI / 2,
    messages: [
      'Bấm E ở bàn này để pha và test hương.',
      'Bạn chọn 3, 5 hoặc 7 que tùy diện tích nhé.',
    ],
  },
  {
    x: 4.5,
    z: 1.5,
    facingRotY: Math.PI / 2,
    messages: [
      'Bàn trưng bày có nhiều công thức hay lắm.',
      'Bấm E để ngửi thử các mẫu pha nhé.',
    ],
  },
];

const GREET_MESSAGES = [
  'Bạn đang tìm nốt hương nào thế?',
  'Cần mình gợi ý công thức không?',
  'Chúc bạn pha được bình thật ưng ý!',
  'Có thắc mắc cứ bấm vào mình nha.',
];

function GuideModelGLB({
  guideState,
  resolvedTier,
}: {
  guideState: GuideState;
  resolvedTier: GraphicsTier;
}) {
  const { scene, animations } = useGLTF(GUIDE_MODEL_URL);
  const modelRef = useRef<THREE.Group>(null);
  const clonedScene = useMemo(() => cloneSkeleton(scene), [scene]);
  const { actions } = useAnimations(animations, modelRef);

  useEffect(() => {
    const envIntensity = ENV_INTENSITY_BY_TIER[resolvedTier];
    clonedScene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      enablePaddedFrustumCulling(mesh);
      mesh.raycast = NOOP_RAYCAST;

      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        if (mat && 'envMapIntensity' in mat) {
          (mat as THREE.MeshStandardMaterial).envMapIntensity = envIntensity;
        }
      }
    });
  }, [clonedScene, resolvedTier]);

  useEffect(() => {
    const clipByState: Record<GuideState, string> = {
      walk: 'Guide_Walk',
      wave: 'Guide_Wave',
      explain: 'Guide_Explain',
      idle: 'Guide_Idle',
    };

    const targetName = clipByState[guideState];
    const targetAction =
      actions[targetName] ?? actions['Guide_Idle'] ?? Object.values(actions)[0];

    for (const [name, action] of Object.entries(actions)) {
      if (action && name !== targetName && action.isRunning()) {
        action.fadeOut(0.18);
      }
    }

    if (targetAction) {
      targetAction.enabled = true;
      targetAction
        .reset()
        .setLoop(THREE.LoopRepeat, Infinity)
        .setEffectiveWeight(1)
        .setEffectiveTimeScale(guideState === 'walk' ? 1.15 : 1)
        .fadeIn(0.18)
        .play();
    }
  }, [actions, guideState]);

  return (
    <group ref={modelRef} scale={0.9}>
      <primitive object={clonedScene} />
    </group>
  );
}

export const StudioGuide3D = memo(function StudioGuide3D() {
  const gamePhase = useWorkshopStore((s) => s.gamePhase);
  const activeZone = useWorkshopStore((s) => s.activeZone);
  const resolvedTier = useWorkshopStore((s) => s.resolvedGraphicsTier);
  // True for the guide's chit-chat and for story beats with the guide.
  const isGuideDialogueOpen = useWorkshopStore((s) => selectTalkingNpc(s) === 'guide');
  const setGuideDialogueOpen = useWorkshopStore((s) => s.setGuideDialogueOpen);

  const softShadowTex = useMemo(() => getSoftShadowTexture(), []);
  const groupRef = useRef<THREE.Group>(null);
  const posRef = useRef<[number, number, number]>([1.8, 0, 3.6]);
  const rotRef = useRef(0);
  const stateRef = useRef<GuideState>('wave');
  const timerRef = useRef(2.4);
  const spotIdxRef = useRef(0);
  const waypointsRef = useRef<[number, number][]>([]);
  const playerGreetCooldownRef = useRef(6);
  const greetSeqRef = useRef(0);

  const [guideState, setGuideState] = useState<GuideState>('wave');
  const [bubbleText, setBubbleText] = useState<string>(CARE_PATROL_SPOTS[0].messages[0]);

  const setFsmState = (next: GuideState) => {
    if (stateRef.current !== next) {
      stateRef.current = next;
      setGuideState(next);
    }
  };

  const greetPlayer = (fromClick: boolean) => {
    const px = motionBridge.playerPos[0];
    const pz = motionBridge.playerPos[2];
    const [gx, , gz] = posRef.current;
    rotRef.current = Math.atan2(px - gx, pz - gz);
    waypointsRef.current = [];
    playerGreetCooldownRef.current = 11;

    const msg = GREET_MESSAGES[greetSeqRef.current % GREET_MESSAGES.length];
    greetSeqRef.current += 1;
    setBubbleText(msg);

    setFsmState('wave');
    timerRef.current = 2.0;

    if (fromClick) {
      soundEngine.playChatPop();
    }
  };

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const dt = Math.min(0.05, delta);

    if (isGuideDialogueOpen) {
      const px = motionBridge.playerPos[0];
      const pz = motionBridge.playerPos[2];
      const [gx, , gz] = posRef.current;
      rotRef.current = Math.atan2(px - gx, pz - gz);
      setFsmState('explain');
      timerRef.current = 2.0;

      motionBridge.guidePos[0] = posRef.current[0];
      motionBridge.guidePos[1] = posRef.current[1];
      motionBridge.guidePos[2] = posRef.current[2];
      groupRef.current.position.set(posRef.current[0], 0, posRef.current[2]);
      let diff = rotRef.current - groupRef.current.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      groupRef.current.rotation.y += diff * Math.min(1, dt * 10);
      return;
    }

    if (playerGreetCooldownRef.current > 0) {
      playerGreetCooldownRef.current -= dt;
    }

    const [gx, , gz] = posRef.current;
    const distToPlayer = Math.hypot(
      motionBridge.playerPos[0] - gx,
      motionBridge.playerPos[2] - gz
    );

    // Proactively pause & greet the player when walking nearby
    if (
      gamePhase === 'playing' &&
      activeZone === 'roam' &&
      playerGreetCooldownRef.current <= 0 &&
      distToPlayer <= 2.35 &&
      (stateRef.current === 'walk' || stateRef.current === 'idle')
    ) {
      greetPlayer(false);
    }

    if (stateRef.current === 'walk') {
      const wps = waypointsRef.current;
      if (wps.length > 0) {
        const nextWp = wps[0];
        const dx = nextWp[0] - posRef.current[0];
        const dz = nextWp[1] - posRef.current[2];
        const dist = Math.hypot(dx, dz);

        if (dist <= 0.14) {
          wps.shift();
        } else {
          const speed = 1.45;
          const step = Math.min(dist, speed * dt);
          const nx = posRef.current[0] + (dx / dist) * step;
          const nz = posRef.current[2] + (dz / dist) * step;
          const [safeX, safeZ] = resolveObstacleCollision(nx, nz);
          posRef.current[0] = safeX;
          posRef.current[2] = safeZ;
          rotRef.current = Math.atan2(dx, dz);
        }
      } else {
        const spot = CARE_PATROL_SPOTS[spotIdxRef.current];
        rotRef.current = spot.facingRotY;
        const spotMsg = spot.messages[greetSeqRef.current % spot.messages.length];
        greetSeqRef.current += 1;
        setBubbleText(spotMsg);
        setFsmState('wave');
        timerRef.current = 2.1;
      }
    } else {
      timerRef.current -= dt;
      if (timerRef.current <= 0) {
        if (stateRef.current === 'wave') {
          setFsmState('explain');
          timerRef.current = 4.2;
        } else if (stateRef.current === 'explain') {
          setFsmState('idle');
          timerRef.current = 1.8;
        } else {
          spotIdxRef.current = (spotIdxRef.current + 1) % CARE_PATROL_SPOTS.length;
          const nextSpot = CARE_PATROL_SPOTS[spotIdxRef.current];
          waypointsRef.current = findWalkPath(
            posRef.current[0],
            posRef.current[2],
            nextSpot.x,
            nextSpot.z
          );
          setFsmState('walk');
        }
      }
    }

    motionBridge.guidePos[0] = posRef.current[0];
    motionBridge.guidePos[1] = posRef.current[1];
    motionBridge.guidePos[2] = posRef.current[2];
    groupRef.current.position.set(posRef.current[0], 0, posRef.current[2]);
    let diff = rotRef.current - groupRef.current.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    groupRef.current.rotation.y += diff * Math.min(1, dt * 10);
  });

  const handleGuideClick = (e: ThreeEvent<MouseEvent>) => {
    if (gamePhase !== 'playing' || activeZone !== 'roam') return;
    e.stopPropagation();
    greetPlayer(true);
    setGuideDialogueOpen(true);
  };

  const showBubble =
    gamePhase === 'playing' &&
    activeZone === 'roam' &&
    !isGuideDialogueOpen &&
    (guideState === 'wave' || guideState === 'explain');

  return (
    <group ref={groupRef} position={[1.8, 0, 3.6]}>
      {/* Lightweight Low-Poly Cylinder Hitbox Instead of Raycasting 105k Skinned Tris */}
      <mesh
        position={[0, 0.78, 0]}
        onClick={handleGuideClick}
        onPointerOver={(e) => {
          if (gamePhase !== 'playing' || activeZone !== 'roam') return;
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <cylinderGeometry args={[0.44, 0.44, 1.56, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>

      {/* Lightweight Soft Blob Ground Shadow */}
      {softShadowTex && (
        <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={NOOP_RAYCAST}>
          <planeGeometry args={[1.05, 1.05]} />
          <meshBasicMaterial map={softShadowTex} transparent opacity={0.88} depthWrite={false} />
        </mesh>
      )}

      {/* Subtle Miyako-Orange Ground Ring */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={NOOP_RAYCAST}>
        <ringGeometry args={[0.36, 0.43, 32]} />
        <meshBasicMaterial color="#F97316" transparent opacity={0.55} depthWrite={false} />
      </mesh>

      <Suspense fallback={null}>
        <GuideModelGLB guideState={guideState} resolvedTier={resolvedTier} />
      </Suspense>

      {/* Horizontal Guidance Speech Pill (shown only when greeting/explaining; nameplate hidden) */}
      {showBubble && (
        <Html position={[0, 1.82, 0]} center zIndexRange={[10, 0]}>
          <div className="pointer-events-none select-none whitespace-nowrap rounded-full bg-white/95 border border-orange-200/90 px-3 py-1 text-[10.5px] font-bold text-[#1E1726] shadow-md">
            {bubbleText}
          </div>
        </Html>
      )}
    </group>
  );
});
