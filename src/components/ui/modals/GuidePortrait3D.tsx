import { ContactShadows, useAnimations, useGLTF } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';

/**
 * Animated guide portrait in its own small canvas. Only the one-time world welcome uses it;
 * the in-game dialogues frame the real NPC with the main camera instead.
 */
const GUIDE_MODEL_URL = '/models/Mascot_Guide.glb';

function GuideModelStage({ isGreeting }: { isGreeting: boolean }) {
  const { scene, animations } = useGLTF(GUIDE_MODEL_URL);
  const groupRef = useRef<THREE.Group>(null);
  const clonedScene = useMemo(() => cloneSkeleton(scene), [scene]);
  const { actions } = useAnimations(animations, groupRef);

  useEffect(() => {
    clonedScene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = false;
    });
  }, [clonedScene]);

  useEffect(() => {
    const targetName = isGreeting ? 'Guide_Wave' : 'Guide_Explain';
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
        .setEffectiveTimeScale(1)
        .fadeIn(0.18)
        .play();
    }
  }, [actions, isGreeting]);

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.getElapsedTime();
    groupRef.current.rotation.y = Math.sin(t * 1.1) * 0.14;
  });

  return (
    <group ref={groupRef} position={[0, -0.78, 0]} scale={0.96}>
      <primitive object={clonedScene} />
    </group>
  );
}

export function GuidePortrait3D({ isGreeting }: { isGreeting: boolean }) {
  return (
    <div
      className="relative min-h-[240px] md:min-h-[360px] w-full flex items-center justify-center border-b md:border-b-0 md:border-r border-orange-200/80"
      style={{
        backgroundImage:
          'radial-gradient(circle at 50% 45%, #FFF8EE 0%, #FFE8CC 62%, #FBD6AC 100%)',
      }}
    >
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.05, 3.05], fov: 35, near: 0.1, far: 25 }}
        gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping }}
        className="w-full h-full"
      >
        <ambientLight intensity={0.95} color="#FFFBF5" />
        <hemisphereLight args={['#FFFDF9', '#FDE6C4', 0.85]} />
        <directionalLight
          position={[2.4, 4.2, 3.8]}
          intensity={1.5}
          color="#FFF5E0"
        />
        <pointLight position={[-2.2, 1.8, -1.4]} intensity={2.0} color="#FDBA74" distance={7} />

        <Suspense fallback={null}>
          <GuideModelStage isGreeting={isGreeting} />
        </Suspense>

        <ContactShadows
          position={[0, -0.785, 0]}
          opacity={0.34}
          scale={2.2}
          blur={2.2}
          far={2}
          resolution={256}
          frames={1}
          color="#7C2D12"
        />
      </Canvas>
    </div>
  );
}
