import { Html, RoundedBox, useAnimations, useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { memo, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { SCENT_NOTE_MAP } from '../../../data/scentNotes';
import { motionBridge } from '../../../state/motionBridge';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { STORY_INTERACT_SPOTS } from '../../../data/story/interactSpots';
import { triggerStoryInteract } from '../courtyard/storyInteract';
import { AvatarAppearance, ParticipantActivity } from '../../../types/participant';
import { GraphicsTier } from '../../../utils/graphicsQuality';
import { getSoftShadowTexture } from '../../../utils/studioTextures';
import { useMobileTouchMode } from '../../ui/hud/MobileTouchControls';
import { enablePaddedFrustumCulling } from '../../../utils/skinnedCulling';

const MASCOT_MODEL_URL = '/models/miyako-mascot.glb';
useGLTF.preload(MASCOT_MODEL_URL);

const NOOP_RAYCAST: THREE.Object3D['raycast'] = () => null;

const ENV_INTENSITY_BY_TIER: Record<GraphicsTier, number> = {
  ultra_low: 0.5,
  low: 0.65,
  medium: 1.0,
  high: 1.22,
  ultra: 1.38,
};

export interface SeatedLegRig {
  legL: THREE.Object3D | null;
  legR: THREE.Object3D | null;
  footL: THREE.Object3D | null;
  footR: THREE.Object3D | null;
  restLegL: THREE.Quaternion;
  restLegR: THREE.Quaternion;
  restFootL: THREE.Quaternion;
  restFootR: THREE.Quaternion;
}

export interface SeatedLegScratch {
  axisX: THREE.Vector3;
  axisZ: THREE.Vector3;
  qPitch: THREE.Quaternion;
  qSplay: THREE.Quaternion;
  qDelta: THREE.Quaternion;
  qTarget: THREE.Quaternion;
  qFoot: THREE.Quaternion;
}

/** Captures the skeleton's leg and foot bones plus rest-pose quaternions for seated blending. */
export function createSeatedLegRig(root: THREE.Object3D): SeatedLegRig {
  const legL = root.getObjectByName('Leg_L') ?? null;
  const legR = root.getObjectByName('Leg_R') ?? null;
  const footL = root.getObjectByName('Foot_L') ?? null;
  const footR = root.getObjectByName('Foot_R') ?? null;
  return {
    legL,
    legR,
    footL,
    footR,
    restLegL: legL ? legL.quaternion.clone() : new THREE.Quaternion(),
    restLegR: legR ? legR.quaternion.clone() : new THREE.Quaternion(),
    restFootL: footL ? footL.quaternion.clone() : new THREE.Quaternion(),
    restFootR: footR ? footR.quaternion.clone() : new THREE.Quaternion(),
  };
}

/** Allocates reusable math temporaries for procedural seated leg posing inside useFrame. */
export function createSeatedLegScratch(): SeatedLegScratch {
  return {
    axisX: new THREE.Vector3(1, 0, 0),
    axisZ: new THREE.Vector3(0, 0, 1),
    qPitch: new THREE.Quaternion(),
    qSplay: new THREE.Quaternion(),
    qDelta: new THREE.Quaternion(),
    qTarget: new THREE.Quaternion(),
    qFoot: new THREE.Quaternion(),
  };
}

/** Bends legs forward/upward with relaxed ankles and gentle swing while seated on a chair. */
export function applySeatedLegPose(
  rig: SeatedLegRig,
  scratch: SeatedLegScratch,
  blend: number,
  elapsedTime: number,
  isEggChair: boolean
): void {
  if (blend <= 0.002) return;
  const { legL, legR, footL, footR, restLegL, restLegR, restFootL, restFootR } = rig;
  const { axisX, axisZ, qPitch, qSplay, qDelta, qTarget, qFoot } = scratch;

  const basePitch = isEggChair ? -1.38 : -1.28;
  const dangleAmp = isEggChair ? 0.08 : 0.03;
  const dangleFreq = isEggChair ? 1.9 : 1.35;
  const pitchL = basePitch + Math.sin(elapsedTime * dangleFreq) * dangleAmp;
  const pitchR = basePitch + Math.sin(elapsedTime * dangleFreq + 1.1) * dangleAmp;

  if (legL) {
    qPitch.setFromAxisAngle(axisX, pitchL);
    qSplay.setFromAxisAngle(axisZ, 0.14);
    qDelta.copy(qSplay).multiply(qPitch);
    qTarget.copy(qDelta).multiply(restLegL);
    legL.quaternion.slerp(qTarget, blend);
  }
  if (legR) {
    qPitch.setFromAxisAngle(axisX, pitchR);
    qSplay.setFromAxisAngle(axisZ, -0.14);
    qDelta.copy(qSplay).multiply(qPitch);
    qTarget.copy(qDelta).multiply(restLegR);
    legR.quaternion.slerp(qTarget, blend);
  }
  if (footL || footR) {
    qFoot.setFromAxisAngle(axisX, 0.30);
    if (footL) {
      qTarget.copy(restFootL).multiply(qFoot);
      footL.quaternion.slerp(qTarget, blend);
    }
    if (footR) {
      qTarget.copy(restFootR).multiply(qFoot);
      footR.quaternion.slerp(qTarget, blend);
    }
  }
}

function RiggedMascotGLB({
  isMoving,
  isRunning,
  isSeated,
  isJumping,
  jumpCount,
  isLocalPlayer,
  resolvedTier,
}: {
  isMoving: boolean;
  isRunning: boolean;
  isSeated: boolean;
  isJumping: boolean;
  jumpCount: number;
  isLocalPlayer: boolean;
  resolvedTier: GraphicsTier;
}) {
  const { scene, animations } = useGLTF(MASCOT_MODEL_URL);
  const modelRef = useRef<THREE.Group>(null);
  const clonedScene = useMemo(() => cloneSkeleton(scene), [scene]);
  const sanitizedAnimations = useMemo(
    () =>
      animations.map((clip) => {
        if (clip.name !== 'Jump' && clip.name !== 'Run') return clip;
        const cloned = clip.clone();
        // Remove baked Hips horizontal lunge & old Jump twist-only arm tracks
        cloned.tracks = cloned.tracks.filter((track) => {
          const isHipsPos =
            track.name === 'Hips.position' || track.name.endsWith('.Hips.position');
          if (isHipsPos) return false;
          if (clip.name === 'Jump') {
            const isArmQuat =
              track.name === 'UpperArm_L.quaternion' ||
              track.name.endsWith('.UpperArm_L.quaternion') ||
              track.name === 'UpperArm_R.quaternion' ||
              track.name.endsWith('.UpperArm_R.quaternion');
            if (isArmQuat) return false;
          }
          return true;
        });
        return cloned;
      }),
    [animations]
  );

  const armRig = useMemo(() => {
    const upperL = clonedScene.getObjectByName('UpperArm_L') ?? null;
    const upperR = clonedScene.getObjectByName('UpperArm_R') ?? null;
    const foreL = clonedScene.getObjectByName('ForeArm_L') ?? null;
    const foreR = clonedScene.getObjectByName('ForeArm_R') ?? null;
    return {
      upperL,
      upperR,
      foreL,
      foreR,
      restUpperL: upperL ? upperL.quaternion.clone() : new THREE.Quaternion(),
      restUpperR: upperR ? upperR.quaternion.clone() : new THREE.Quaternion(),
      restForeL: foreL ? foreL.quaternion.clone() : new THREE.Quaternion(),
      restForeR: foreR ? foreR.quaternion.clone() : new THREE.Quaternion(),
    };
  }, [clonedScene]);

  const legRig = useMemo(() => createSeatedLegRig(clonedScene), [clonedScene]);
  const legScratchRef = useRef<SeatedLegScratch>(createSeatedLegScratch());
  const sitLegBlendRef = useRef(0);

  const { actions } = useAnimations(sanitizedAnimations, modelRef);

  const animWeightsRef = useRef({ Idle: 1, Walk: 0, Run: 0, Jump: 0 });
  const lastPlayedJumpCountRef = useRef(0);

  const armBlendRef = useRef(0);
  const runElbowBlendRef = useRef(0);
  const smoothedPitchLRef = useRef(0);
  const smoothedPitchRRef = useRef(0);
  const smoothedRaiseLRef = useRef(0);
  const smoothedRaiseRRef = useRef(0);
  const smoothedElbowRef = useRef(0);
  const scratchRef = useRef({
    axisX: new THREE.Vector3(1, 0, 0),
    axisZ: new THREE.Vector3(0, 0, 1),
    qPitch: new THREE.Quaternion(),
    qRaise: new THREE.Quaternion(),
    qDelta: new THREE.Quaternion(),
    qTarget: new THREE.Quaternion(),
    qElbow: new THREE.Quaternion(),
  });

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
    const idleAction = actions['Idle'];
    const walkAction = actions['Walk'];
    const runAction = actions['Run'];
    const jumpAction = actions['Jump'];

    for (const [name, action] of [
      ['Idle', idleAction],
      ['Walk', walkAction],
      ['Run', runAction],
    ] as const) {
      if (!action) continue;
      action.stopFading();
      action.setLoop(THREE.LoopRepeat, Infinity);
      action.enabled = true;
      action.paused = false;
      action.setEffectiveWeight(name === 'Idle' ? 1 : 0);
      action.play();
    }

    if (jumpAction) {
      jumpAction.stopFading();
      jumpAction.setLoop(THREE.LoopOnce, 1);
      jumpAction.clampWhenFinished = true;
      jumpAction.enabled = true;
      jumpAction.paused = false;
      jumpAction.setEffectiveWeight(0);
    }

    animWeightsRef.current = { Idle: 1, Walk: 0, Run: 0, Jump: 0 };
  }, [actions]);

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta);
    const seatedNow = isLocalPlayer ? Boolean(motionBridge.playerSeatedStoolId) : isSeated;
    const jumpingNow = isLocalPlayer ? motionBridge.playerJumping : isJumping;
    const movingNow = isLocalPlayer ? motionBridge.playerMoving : isMoving;
    const runningNow = isLocalPlayer ? motionBridge.playerRunning : isRunning;
    const jumpCountNow = isLocalPlayer ? motionBridge.playerJumpCount : jumpCount;

    const idleAction = actions['Idle'];
    const walkAction = actions['Walk'];
    const runAction = actions['Run'];
    const jumpAction = actions['Jump'];

    let desiredClip: 'Idle' | 'Walk' | 'Run' | 'Jump' = 'Idle';
    if (jumpingNow && !seatedNow && jumpAction) {
      desiredClip = 'Jump';
      if (jumpCountNow !== lastPlayedJumpCountRef.current) {
        lastPlayedJumpCountRef.current = jumpCountNow;
        jumpAction.stopFading();
        jumpAction.reset();
        jumpAction.setLoop(THREE.LoopOnce, 1);
        jumpAction.clampWhenFinished = true;
        jumpAction.enabled = true;
        jumpAction.paused = false;
        jumpAction.setEffectiveTimeScale(1.75);
        jumpAction.play();
      }
    } else if (movingNow && !seatedNow) {
      if (runningNow && runAction) {
        desiredClip = 'Run';
      } else if (walkAction) {
        desiredClip = 'Walk';
      } else if (runAction) {
        desiredClip = 'Run';
      }
    }

    const blendRate = Math.min(1, dt * (desiredClip === 'Jump' ? 16 : 12));
    const weights = animWeightsRef.current;
    const clipEntries: Array<
      ['Idle' | 'Walk' | 'Run' | 'Jump', THREE.AnimationAction | null | undefined, number, boolean]
    > = [
      ['Idle', idleAction, 1, true],
      ['Walk', walkAction, 1.15, true],
      ['Run', runAction, 1.22, true],
      ['Jump', jumpAction, 1.75, false],
    ];

    for (const [key, action, timeScale, isLoop] of clipEntries) {
      const targetW = key === desiredClip ? 1 : 0;
      weights[key] = THREE.MathUtils.lerp(weights[key], targetW, blendRate);
      if (weights[key] < 0.001) weights[key] = 0;
      if (weights[key] > 0.999) weights[key] = 1;
      if (!action) continue;

      action.stopFading();
      action.enabled = true;
      action.paused = false;
      action.setEffectiveTimeScale(timeScale);
      action.setEffectiveWeight(weights[key]);
      if (isLoop && weights[key] > 0.001 && !action.isRunning()) {
        action.play();
      }
    }

    sitLegBlendRef.current = THREE.MathUtils.lerp(
      sitLegBlendRef.current,
      seatedNow ? 1 : 0,
      Math.min(1, dt * 10)
    );
    const isEggChair =
      isLocalPlayer && motionBridge.playerSeatedStoolId === 'garden_egg_chair';
    applySeatedLegPose(
      legRig,
      legScratchRef.current,
      sitLegBlendRef.current,
      state.clock.elapsedTime,
      isEggChair
    );

    if (!isLocalPlayer) return;
    const { upperL, upperR, foreL, foreR, restUpperL, restUpperR, restForeL, restForeR } = armRig;
    if (!upperL || !upperR) return;

    const jumping = motionBridge.playerJumping;
    const velY = motionBridge.playerJumpVelY;
    const landingTimer = motionBridge.playerJumpLandingTimer;
    const moving = motionBridge.playerMoving;
    const currentJumpCount = motionBridge.playerJumpCount;
    const seated = Boolean(motionBridge.playerSeatedStoolId);

    const sprintingOnGround =
      !seated && !jumping && landingTimer <= 0 && motionBridge.playerRunning && moving;
    runElbowBlendRef.current = THREE.MathUtils.lerp(
      runElbowBlendRef.current,
      sprintingOnGround ? 1 : 0,
      Math.min(1, dt * (sprintingOnGround ? 12 : 10))
    );

    const active = !seated && (jumping || landingTimer > 0);
    const blendAlpha = Math.min(1, dt * (active ? 16 : 10));
    armBlendRef.current = THREE.MathUtils.lerp(armBlendRef.current, active ? 1 : 0, blendAlpha);

    const { axisX, axisZ, qPitch, qRaise, qDelta, qTarget, qElbow } = scratchRef.current;

    if (runElbowBlendRef.current > 0.002 && armBlendRef.current < 0.95 && foreL && foreR) {
      const sprintWeight = runElbowBlendRef.current * (1 - armBlendRef.current);
      qElbow.setFromAxisAngle(axisX, -0.66);
      qTarget.copy(restForeL).multiply(qElbow);
      foreL.quaternion.slerp(qTarget, sprintWeight);
      qTarget.copy(restForeR).multiply(qElbow);
      foreR.quaternion.slerp(qTarget, sprintWeight);
    }

    if (armBlendRef.current < 0.002) {
      armBlendRef.current = 0;
      return;
    }

    let targetPitchL = 0;
    let targetPitchR = 0;
    let targetRaiseL = 0;
    let targetRaiseR = 0;
    let targetElbow = 0;

    if (jumping && velY > 0.4) {
      // Takeoff & Rising: energetic forward-upward arm swing + subtle running-leap asymmetry
      const u = THREE.MathUtils.clamp(velY / 6.3, 0, 1);
      const basePitch = THREE.MathUtils.lerp(-0.42, -0.92, u);
      const baseRaise = THREE.MathUtils.lerp(1.52, 1.18, u);
      const strideBias = moving ? (currentJumpCount % 2 === 0 ? 1 : -1) * 0.24 * u : 0;
      targetPitchL = basePitch + strideBias;
      targetPitchR = basePitch - strideBias;
      targetRaiseL = baseRaise;
      targetRaiseR = baseRaise;
      targetElbow = -0.48;
    } else if (jumping) {
      // Apex & Falling: arms spread wide with gentle air-balance flutter
      const flutter = Math.sin(state.clock.getElapsedTime() * 14) * 0.07;
      targetPitchL = -0.24;
      targetPitchR = -0.24;
      targetRaiseL = 1.42 + flutter;
      targetRaiseR = 1.42 - flutter;
      targetElbow = -0.34;
    } else {
      // Landing follow-through: arms swing down and back to absorb impact
      targetPitchL = 0.42;
      targetPitchR = 0.42;
      targetRaiseL = 0.24;
      targetRaiseR = 0.24;
      targetElbow = -0.16;
    }

    const poseAlpha = Math.min(1, dt * 15);
    smoothedPitchLRef.current = THREE.MathUtils.lerp(smoothedPitchLRef.current, targetPitchL, poseAlpha);
    smoothedPitchRRef.current = THREE.MathUtils.lerp(smoothedPitchRRef.current, targetPitchR, poseAlpha);
    smoothedRaiseLRef.current = THREE.MathUtils.lerp(smoothedRaiseLRef.current, targetRaiseL, poseAlpha);
    smoothedRaiseRRef.current = THREE.MathUtils.lerp(smoothedRaiseRRef.current, targetRaiseR, poseAlpha);
    smoothedElbowRef.current = THREE.MathUtils.lerp(smoothedElbowRef.current, targetElbow, poseAlpha);

    qPitch.setFromAxisAngle(axisX, smoothedPitchLRef.current);
    qRaise.setFromAxisAngle(axisZ, smoothedRaiseLRef.current);
    qDelta.copy(qRaise).multiply(qPitch);
    qTarget.copy(qDelta).multiply(restUpperL);
    upperL.quaternion.slerp(qTarget, armBlendRef.current);

    qPitch.setFromAxisAngle(axisX, smoothedPitchRRef.current);
    qRaise.setFromAxisAngle(axisZ, -smoothedRaiseRRef.current);
    qDelta.copy(qRaise).multiply(qPitch);
    qTarget.copy(qDelta).multiply(restUpperR);
    upperR.quaternion.slerp(qTarget, armBlendRef.current);

    if (foreL && foreR) {
      qElbow.setFromAxisAngle(axisX, smoothedElbowRef.current);
      qTarget.copy(restForeL).multiply(qElbow);
      foreL.quaternion.slerp(qTarget, armBlendRef.current);
      qTarget.copy(restForeR).multiply(qElbow);
      foreR.quaternion.slerp(qTarget, armBlendRef.current);
    }
  });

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
  isRemotePlayer?: boolean;
  activity?: ParticipantActivity;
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
  const isTouchMode = useMobileTouchMode();
  const seatedGardenSeatId = useWorkshopStore((s) => s.seatedGardenSeatId);
  const isNearStudioDoor = useWorkshopStore((s) => s.isNearStudioDoor);
  const nearbyGardenSeatId = useWorkshopStore((s) => s.nearbyGardenSeatId);
  const nearbyCourtyardMascotId = useWorkshopStore((s) => s.nearbyCourtyardMascotId);
  const activeCourtyardMascotDialogue = useWorkshopStore(
    (s) => s.activeCourtyardMascotDialogue
  );
  const enterStudioInterior = useWorkshopStore((s) => s.enterStudioInterior);
  const sitOnGardenSeat = useWorkshopStore((s) => s.sitOnGardenSeat);
  const standUpFromGardenSeat = useWorkshopStore((s) => s.standUpFromGardenSeat);
  const openCourtyardMascotDialogue = useWorkshopStore((s) => s.openCourtyardMascotDialogue);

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
  const isStoryOverlayOpen = useWorkshopStore(
    (s) => s.activeStoryDialogue !== null || s.chapterTitleCard !== null || s.isStoryJournalOpen
  );
  const nearbyStoryTarget = useWorkshopStore((s) => s.nearbyStoryTarget);

  if (isTouchMode) return null;
  if (isStoryOverlayOpen) return null;
  if (sceneArea === 'interior' && isGuideDialogueOpen) return null;
  if (sceneArea === 'courtyard' && activeCourtyardMascotDialogue) return null;

  let handleKeyE: (() => void) | null = null;
  let keyELabel: string | null = null;
  if (sceneArea === 'courtyard') {
    if (nearbyStoryTarget && !seatedGardenSeatId) {
      const target = nearbyStoryTarget;
      handleKeyE = () => triggerStoryInteract(target);
      keyELabel = STORY_INTERACT_SPOTS[target].labelVi;
    } else if (seatedGardenSeatId) handleKeyE = standUpFromGardenSeat;
    else if (isNearStudioDoor) handleKeyE = enterStudioInterior;
    else if (nearbyGardenSeatId) handleKeyE = () => sitOnGardenSeat(nearbyGardenSeatId);
  } else {
    if (seatedStoolId) handleKeyE = standUpFromStool;
    else if (nearbyZone) handleKeyE = () => goToZone(nearbyZone);
    else if (nearbyStoolId) handleKeyE = () => sitOnStool(nearbyStoolId);
    else if (isNearExitDoor) handleKeyE = exitStudioToCourtyard;
  }

  let handleKeyF: (() => void) | null = null;
  if (sceneArea === 'courtyard') {
    if (nearbyCourtyardMascotId) {
      handleKeyF = () => openCourtyardMascotDialogue(nearbyCourtyardMascotId);
    }
  } else {
    if (isNearGuide) handleKeyF = () => setGuideDialogueOpen(true);
    else if (nearbyBotId) handleKeyF = () => openBotInspect(nearbyBotId);
  }

  if (!handleKeyE && !handleKeyF) return null;

  return (
    <Html position={[0, 1.05, 0]} center zIndexRange={[12, 0]}>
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
        {handleKeyE && keyELabel && (
          <span className="whitespace-nowrap rounded-full bg-[#1C1626]/85 px-2.5 py-1 text-[11px] font-extrabold text-white shadow">
            {keyELabel}
          </span>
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

export const Avatar3D = memo(function Avatar3D({
  participantId,
  displayName,
  avatar,
  initialPosition,
  initialRotationY,
  heldNoteIds,
  isLocalPlayer = false,
  isRemotePlayer = false,
  activity,
  motionSource = 'studio',
  onClick,
}: Avatar3DProps) {
  const activeZone = useWorkshopStore((s) => s.activeZone);
  const gamePhase = useWorkshopStore((s) => s.gamePhase);
  const sceneArea = useWorkshopStore((s) => s.sceneArea);
  const resolvedTier = useWorkshopStore((s) => s.resolvedGraphicsTier);
  const seatedStoolId = useWorkshopStore((s) => s.seatedStoolId);
  const seatedGardenSeatId = useWorkshopStore((s) => s.seatedGardenSeatId);

  const softShadowTex = useMemo(() => getSoftShadowTexture(), []);
  const groupRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const squashRef = useRef<THREE.Group>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  const shadowMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const smoothPos = useRef(new THREE.Vector3(...initialPosition));
  const targetPosRef = useRef(new THREE.Vector3(...initialPosition));
  const targetSquashRef = useRef(new THREE.Vector3(1, 1, 1));
  const smoothRot = useRef(initialRotationY);
  const lastMovingRef = useRef(false);
  const lastRunningRef = useRef(false);
  const lastSeatedRef = useRef(false);
  const lastJumpingRef = useRef(false);
  const lastJumpCountRef = useRef(0);
  const dustRefs = useRef<(THREE.Mesh | null)[]>([null, null, null]);
  const dustMatRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([null, null, null]);
  const dustPoolRef = useRef(
    Array.from({ length: 3 }, () => ({ age: 1, maxAge: 0.34, x: 0, y: 0, z: 0 }))
  );
  const dustSpawnTimerRef = useRef(0);
  const dustNextIdxRef = useRef(0);

  const [isMovingState, setIsMovingState] = useState(false);
  const [isRunningState, setIsRunningState] = useState(false);
  const [isSeatedState, setIsSeatedState] = useState(false);
  const [isJumpingState, setIsJumpingState] = useState(false);
  const [jumpCountState, setJumpCountState] = useState(0);

  useLayoutEffect(() => {
    if (groupRef.current) {
      groupRef.current.position.copy(smoothPos.current);
      groupRef.current.rotation.y = smoothRot.current;
    }
  }, []);

  useFrame((state, delta) => {
    if (!groupRef.current || !bodyRef.current) return;
    const dt = Math.min(0.05, delta);

    let livePos = initialPosition;
    let liveTarget = initialPosition;
    let liveRot = initialRotationY;
    let botSeated = false;
    let botMotion: (typeof motionBridge.bots)[string] | undefined;

    if (isLocalPlayer) {
      livePos = motionBridge.playerPos;
      liveTarget = motionBridge.playerTarget;
      liveRot = motionBridge.playerRotY;
    } else {
      botMotion =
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

    const prevSmoothX = smoothPos.current.x;
    const prevSmoothZ = smoothPos.current.z;
    const isRemote = !isLocalPlayer && Boolean(botMotion?.isRemote);

    if (isRemote && botMotion) {
      const leadSec =
        botMotion.isMoving && botMotion.lastUpdateAt
          ? Math.min(0.08, Math.max(0, (Date.now() - botMotion.lastUpdateAt) / 1000))
          : 0;
      const tx = livePos[0] + (botMotion.velocity?.[0] ?? 0) * leadSec;
      const tz = livePos[2] + (botMotion.velocity?.[2] ?? 0) * leadSec;
      targetPosRef.current.set(tx, livePos[1], tz);
      const distSq = smoothPos.current.distanceToSquared(targetPosRef.current);
      if (distSq > 12.25) {
        smoothPos.current.copy(targetPosRef.current);
      } else {
        const posAlpha = 1 - Math.exp(-12 * dt);
        smoothPos.current.lerp(targetPosRef.current, posAlpha);
      }
    } else if (isLocalPlayer) {
      targetPosRef.current.set(livePos[0], livePos[1], livePos[2]);
      smoothPos.current.lerp(targetPosRef.current, 1 - Math.exp(-24 * dt));
    } else {
      targetPosRef.current.set(livePos[0], livePos[1], livePos[2]);
      smoothPos.current.lerp(targetPosRef.current, Math.min(1, delta * 14));
    }

    groupRef.current.position.copy(smoothPos.current);
    const botStepDist = Math.hypot(
      smoothPos.current.x - prevSmoothX,
      smoothPos.current.z - prevSmoothZ
    );

    let diff = liveRot - smoothRot.current;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const rotAlpha = isLocalPlayer
      ? 1 - Math.exp(-18 * dt)
      : isRemote
        ? 1 - Math.exp(-14 * dt)
        : Math.min(1, delta * 12);
    smoothRot.current += diff * rotAlpha;
    groupRef.current.rotation.y = smoothRot.current;

    const isSeated = isLocalPlayer ? Boolean(motionBridge.playerSeatedStoolId) : botSeated;
    const jumpY = isLocalPlayer ? motionBridge.playerJumpY : (botMotion?.jumpY ?? 0);
    const groundY = isLocalPlayer ? motionBridge.playerGroundY : (botMotion?.groundY ?? 0);
    const airHeight = Math.max(0, jumpY - groundY);
    const isJumping = isLocalPlayer
      ? motionBridge.playerJumping
      : Boolean(botMotion?.isJumping);
    const jumpVelY = isLocalPlayer ? motionBridge.playerJumpVelY : 0;
    const landingTimer = isLocalPlayer ? motionBridge.playerJumpLandingTimer : 0;
    const jumpCount = isLocalPlayer
      ? motionBridge.playerJumpCount
      : (botMotion?.jumpCount ?? 0);

    const moving =
      !isSeated &&
      (isLocalPlayer
        ? motionBridge.playerMoving
        : isRemote
          ? Boolean(botMotion?.isMoving) || botStepDist > 0.004
          : Math.hypot(liveTarget[0] - livePos[0], liveTarget[2] - livePos[2]) > 0.12 ||
            botStepDist > 0.002);
    const isRunning =
      !isSeated &&
      !isJumping &&
      moving &&
      (isLocalPlayer ? motionBridge.playerRunning : Boolean(botMotion?.isRunning));

    if (!isLocalPlayer) {
      if (moving !== lastMovingRef.current) {
        lastMovingRef.current = moving;
        setIsMovingState(moving);
      }
      if (isRunning !== lastRunningRef.current) {
        lastRunningRef.current = isRunning;
        setIsRunningState(isRunning);
      }
      if (isSeated !== lastSeatedRef.current) {
        lastSeatedRef.current = isSeated;
        setIsSeatedState(isSeated);
      }
      if (isJumping !== lastJumpingRef.current) {
        lastJumpingRef.current = isJumping;
        setIsJumpingState(isJumping);
      }
      if (jumpCount !== lastJumpCountRef.current) {
        lastJumpCountRef.current = jumpCount;
        setJumpCountState(jumpCount);
      }
    }

    if (isLocalPlayer && isJumping) {
      bodyRef.current.position.y = jumpY;
    } else {
      const targetBodyY = isSeated
        ? isLocalPlayer && motionBridge.playerSeatedStoolId === 'garden_egg_chair'
          ? 0.24 + motionBridge.eggChairBobY
          : 0.24
        : jumpY;
      bodyRef.current.position.y = THREE.MathUtils.lerp(
        bodyRef.current.position.y,
        targetBodyY,
        isRemote ? 1 - Math.exp(-22 * dt) : Math.min(1, delta * 18)
      );
    }

    if (squashRef.current) {
      if (isJumping && jumpVelY > 0.6) {
        targetSquashRef.current.set(0.94, 1.09, 0.94);
      } else if (!isJumping && landingTimer > 0) {
        targetSquashRef.current.set(1.09, 0.89, 1.09);
      } else {
        targetSquashRef.current.set(1, 1, 1);
      }
      squashRef.current.scale.lerp(targetSquashRef.current, Math.min(1, delta * 18));

      const targetLeanX = isRunning ? 0.16 : 0;
      squashRef.current.rotation.x = THREE.MathUtils.lerp(
        squashRef.current.rotation.x,
        targetLeanX,
        Math.min(1, dt * 12)
      );
      const targetBounceY = isRunning
        ? Math.abs(Math.sin(state.clock.getElapsedTime() * 14.5)) * 0.065
        : 0;
      squashRef.current.position.y = THREE.MathUtils.lerp(
        squashRef.current.position.y,
        targetBounceY,
        Math.min(1, dt * 18)
      );
    }

    if (isLocalPlayer) {
      if (isRunning) {
        dustSpawnTimerRef.current += dt;
        if (dustSpawnTimerRef.current >= 0.11) {
          dustSpawnTimerRef.current = 0;
          const slot = dustPoolRef.current[dustNextIdxRef.current];
          dustNextIdxRef.current = (dustNextIdxRef.current + 1) % 3;
          slot.age = 0;
          slot.x = smoothPos.current.x - Math.sin(smoothRot.current) * 0.24;
          slot.y = groundY + 0.08;
          slot.z = smoothPos.current.z - Math.cos(smoothRot.current) * 0.24;
        }
      } else {
        dustSpawnTimerRef.current = 0.09;
      }

      for (let i = 0; i < 3; i++) {
        const p = dustPoolRef.current[i];
        const mesh = dustRefs.current[i];
        const mat = dustMatRefs.current[i];
        if (!mesh || !mat) continue;
        if (p.age >= p.maxAge) {
          mesh.visible = false;
          continue;
        }
        p.age += dt;
        const progress = Math.min(1, p.age / p.maxAge);
        mesh.visible = true;
        mesh.position.set(p.x, p.y + progress * 0.14, p.z);
        mesh.scale.setScalar(0.45 + progress * 0.7);
        mat.opacity = (1 - progress) * 0.55;
      }
    }

    if (shadowRef.current && shadowMatRef.current) {
      shadowRef.current.position.y = groundY + 0.015;
      const s = Math.max(0.62, 1 - airHeight * 0.34);
      shadowRef.current.scale.set(s, s, 1);
      const baseOpacity = isLocalPlayer && Boolean(motionBridge.playerSeatedStoolId) ? 0.45 : 0.88;
      shadowMatRef.current.opacity = baseOpacity * Math.max(0.45, 1 - airHeight * 0.45);
    }

    if (ringRef.current) {
      ringRef.current.position.y = groundY + 0.02;
    }
  });

  const hideGroundHalo =
    isLocalPlayer && Boolean(seatedStoolId || seatedGardenSeatId);
  const ringColor = isLocalPlayer ? '#F97316' : avatar.outfitHex;

  return (
    <>
      {isLocalPlayer &&
        [0, 1, 2].map((i) => (
          <mesh
            key={`sprint-dust-${i}`}
            visible={false}
            ref={(el) => {
              dustRefs.current[i] = el;
            }}
            raycast={NOOP_RAYCAST}
          >
            <sphereGeometry args={[0.11, 8, 6]} />
            <meshBasicMaterial
              ref={(el) => {
                dustMatRefs.current[i] = el;
              }}
              color="#FFF7ED"
              transparent
              opacity={0}
              depthWrite={false}
            />
          </mesh>
        ))}
      <group ref={groupRef}>
      {/* Lightweight Low-Poly Hitbox Only for Interactive Avatars */}
      {onClick && (
        <mesh
          position={[0, 0.78, 0]}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
          }}
          onClick={(e) => {
            e.stopPropagation();
            onClick();
          }}
        >
          <cylinderGeometry args={[0.44, 0.44, 1.56, 8]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      )}

      {/* Lightweight Soft Blob Ground Shadow */}
      {softShadowTex && (
        <mesh
          ref={shadowRef}
          position={[0, 0.015, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={NOOP_RAYCAST}
        >
          <planeGeometry args={[1.05, 1.05]} />
          <meshBasicMaterial
            ref={shadowMatRef}
            map={softShadowTex}
            transparent
            opacity={hideGroundHalo ? 0.45 : 0.88}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Subtle Ground Identity Ring */}
      {!hideGroundHalo && (
        <mesh ref={ringRef} position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={NOOP_RAYCAST}>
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
        <group ref={squashRef}>
          <Suspense fallback={null}>
            <RiggedMascotGLB
              isMoving={isMovingState}
              isRunning={isRunningState}
              isSeated={isSeatedState}
              isJumping={isJumpingState}
              jumpCount={jumpCountState}
              isLocalPlayer={isLocalPlayer}
              resolvedTier={resolvedTier}
            />
          </Suspense>
        </group>

        {/* Side Wooden Tasting Tray with Selected Oils (Studio Only).
            No castShadow: the carrier's body casts none either, and a moving caster
            forces the whole shadow map to redraw every frame (see ShadowMapScheduler). */}
        {heldNoteIds.length > 0 && (
          <group position={[0.56, 0.56, 0.16]}>
            <RoundedBox args={[0.32, 0.03, 0.18]} radius={0.01}>
              <meshStandardMaterial color="#DEB887" roughness={0.72} />
            </RoundedBox>
            {heldNoteIds.slice(0, 3).map((noteId, idx) => {
              const note = SCENT_NOTE_MAP[noteId];
              if (!note) return null;
              const offsetX = (idx - (Math.min(heldNoteIds.length, 3) - 1) / 2) * 0.082;
              return (
                <group key={noteId} position={[offsetX, 0.052, 0]}>
                  <mesh>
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

        {/* Overhead Nameplate + Remote Action Badge */}
        {gamePhase === 'playing' && (sceneArea === 'courtyard' || activeZone === 'roam') && (
          <Html position={[0, 1.68, 0]} center zIndexRange={[10, 0]}>
            <div className="pointer-events-none select-none flex flex-col items-center gap-0.5">
              {isRemotePlayer &&
                (() => {
                  const actionLabel =
                    activity === 'crafting_diffuser'
                      ? '🧪 Đang pha chế'
                      : activity === 'browsing_shelf'
                        ? '🌿 Đang chọn hương'
                        : activity === 'admiring_showcase'
                          ? '✨ Xem kệ hương'
                          : isJumpingState
                            ? '🦘 Đang nhảy'
                            : isSeatedState
                              ? '🪑 Đang ngồi'
                              : isRunningState
                                ? '💨 Đang chạy'
                                : null;
                  if (!actionLabel) return null;
                  return (
                    <span className="whitespace-nowrap rounded-full bg-[#1C1626]/85 px-2 py-0.5 text-[9px] font-bold text-amber-200 shadow-sm backdrop-blur-sm">
                      {actionLabel}
                    </span>
                  );
                })()}
              <span
                className={`whitespace-nowrap text-[11px] font-extrabold ${
                  sceneArea === 'courtyard'
                    ? 'text-white drop-shadow-[0_1px_4px_rgba(15,12,28,0.95)]'
                    : 'text-black'
                }`}
              >
                {displayName}
              </span>
            </div>
          </Html>
        )}
      </group>

      {/* Floating Keycap Prompt (E / F) Beside the Local Player */}
      {isLocalPlayer &&
        gamePhase === 'playing' &&
        (sceneArea === 'courtyard' || activeZone === 'roam') && (
          <LocalPlayerKeyPrompts sceneArea={sceneArea} />
        )}
    </group>
    </>
  );
});
