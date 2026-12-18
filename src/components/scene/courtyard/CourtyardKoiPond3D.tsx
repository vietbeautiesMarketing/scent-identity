import { Html, useAnimations, useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { memo, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { motionBridge } from '../../../state/motionBridge';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { selectTalkingNpc } from '../../../store/storySlice';
import {
  applySeatedLegPose,
  createSeatedLegRig,
  createSeatedLegScratch,
  SeatedLegScratch,
} from '../characters/Avatar3D';
import { enablePaddedFrustumCulling } from '../../../utils/skinnedCulling';

const MASCOT_MODEL_URL = '/models/miyako-mascot.glb';
const GUIDE_MODEL_URL = '/models/Mascot_Guide.glb';
useGLTF.preload(MASCOT_MODEL_URL);
useGLTF.preload(GUIDE_MODEL_URL);

const NOOP_RAYCAST: THREE.Object3D['raycast'] = () => null;

const POND_CENTER_X = -3.55;
const POND_CENTER_Z = 6.65;
const POND_INNER_MIN_X = -4.64;
const POND_INNER_MAX_X = -2.46;
const POND_INNER_MIN_Z = 4.46;
const POND_INNER_MAX_Z = 8.84;
const POND_WATER_Y = 0.31;

const FEEDING_SPOT_X = -2.86;
const FEEDING_SPOT_Z = 7.62;
const MASCOT_FEED_POS: [number, number] = [-1.58, 7.62];
const STUDIO_DOOR_WAYPOINT: [number, number] = [0.0, 0.92];

const TO_STUDIO_PATH: [number, number][] = [
  [-0.68, 7.05],
  [0.0, 4.3],
  STUDIO_DOOR_WAYPOINT,
];

const TO_POND_PATH: [number, number][] = [
  [0.0, 4.3],
  [-0.68, 7.05],
  MASCOT_FEED_POS,
];

type MascotLoopPhase =
  | 'feeding'
  | 'eating_finish'
  | 'walking_to_studio'
  | 'inside_studio'
  | 'walking_to_pond';

interface KoiSpec {
  id: string;
  bodyColor: string;
  spotColor: string;
  accentColor: string;
  finColor: string;
  tanchoCrown?: boolean;
  scale: number;
  baseSpeed: number;
  laneX: number;
  ampX: number;
  ampZ: number;
  freqZ: number;
  phase: number;
}

const KOI_SPECS: KoiSpec[] = [
  {
    id: 'kohaku',
    bodyColor: '#FFFBF5',
    spotColor: '#F97316',
    accentColor: '#EA580C',
    finColor: '#FFF5EB',
    scale: 1.06,
    baseSpeed: 0.85,
    laneX: -3.25,
    ampX: 0.42,
    ampZ: 1.85,
    freqZ: 0.36,
    phase: 0.2,
  },
  {
    id: 'yamabuki',
    bodyColor: '#FACC15',
    spotColor: '#FDE047',
    accentColor: '#EAB308',
    finColor: '#FEF9C3',
    scale: 0.98,
    baseSpeed: 0.92,
    laneX: -3.92,
    ampX: 0.46,
    ampZ: 1.9,
    freqZ: 0.32,
    phase: 1.5,
  },
  {
    id: 'tancho',
    bodyColor: '#FFFFFF',
    spotColor: '#FFFFFF',
    accentColor: '#EF4444',
    finColor: '#F8FAFC',
    tanchoCrown: true,
    scale: 1.02,
    baseSpeed: 0.88,
    laneX: -3.56,
    ampX: 0.55,
    ampZ: 1.72,
    freqZ: 0.39,
    phase: 2.7,
  },
  {
    id: 'showa',
    bodyColor: '#FFF7ED',
    spotColor: '#EA580C',
    accentColor: '#1E293B',
    finColor: '#FED7AA',
    scale: 1.1,
    baseSpeed: 0.8,
    laneX: -4.18,
    ampX: 0.32,
    ampZ: 1.65,
    freqZ: 0.34,
    phase: 3.9,
  },
  {
    id: 'sanke',
    bodyColor: '#FFFDF9',
    spotColor: '#FB923C',
    accentColor: '#0F172A',
    finColor: '#FFEDD5',
    scale: 0.92,
    baseSpeed: 0.96,
    laneX: -2.92,
    ampX: 0.34,
    ampZ: 1.78,
    freqZ: 0.41,
    phase: 5.0,
  },
  {
    id: 'hi_utsuri',
    bodyColor: '#FB923C',
    spotColor: '#1E293B',
    accentColor: '#FDBA74',
    finColor: '#FFEDD5',
    scale: 0.95,
    baseSpeed: 0.9,
    laneX: -3.65,
    ampX: 0.48,
    ampZ: 1.55,
    freqZ: 0.38,
    phase: 6.1,
  },
];

interface FoodPelletState {
  active: boolean;
  landed: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
}

const MAX_PELLETS = 16;

interface RippleState {
  active: boolean;
  x: number;
  z: number;
  age: number;
  duration: number;
  maxScale: number;
}

const MAX_RIPPLES = 6;

interface PondSharedState {
  phase: MascotLoopPhase;
  phaseElapsed: number;
  throwTimer: number;
  armSwingTimer: number;
  pellets: FoodPelletState[];
  ripples: RippleState[];
}

function createInitialPondState(): PondSharedState {
  return {
    phase: 'feeding',
    phaseElapsed: 0,
    throwTimer: 0.45, // first toss happens quickly after entering courtyard
    armSwingTimer: 0,
    pellets: Array.from({ length: MAX_PELLETS }, () => ({
      active: false,
      landed: false,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
    })),
    ripples: Array.from({ length: MAX_RIPPLES }, () => ({
      active: false,
      x: FEEDING_SPOT_X,
      z: FEEDING_SPOT_Z,
      age: 0,
      duration: 1.4,
      maxScale: 1,
    })),
  };
}

function spawnRipple(state: PondSharedState, x: number, z: number, maxScale = 1.0) {
  const slot = state.ripples.find((r) => !r.active) ?? state.ripples[0];
  slot.active = true;
  slot.x = x;
  slot.z = z;
  slot.age = 0;
  slot.duration = 1.25;
  slot.maxScale = maxScale;
}

function spawnFoodPelletBatch(state: PondSharedState) {
  let spawned = 0;
  for (let i = 0; i < MAX_PELLETS && spawned < 3; i++) {
    const pellet = state.pellets[i];
    if (pellet.active) continue;

    const spreadAngle = (spawned - 1) * 0.28 + (Math.random() - 0.5) * 0.18;
    const distScale = 0.92 + Math.random() * 0.22;
    const targetX = FEEDING_SPOT_X + (Math.random() - 0.5) * 0.34;
    const targetZ = FEEDING_SPOT_Z + Math.sin(spreadAngle) * 0.34;
    const flightTime = 0.62;

    pellet.active = true;
    pellet.landed = false;
    pellet.x = MASCOT_FEED_POS[0] - 0.14;
    pellet.y = 0.72;
    pellet.z = MASCOT_FEED_POS[1] + 0.04;
    pellet.vx = ((targetX - pellet.x) / flightTime) * distScale;
    pellet.vz = (targetZ - pellet.z) / flightTime;
    pellet.vy = (POND_WATER_Y - pellet.y + 0.5 * 9.8 * flightTime * flightTime) / flightTime;
    pellet.life = 5.5;
    spawned += 1;
  }
}

/**
 * Pellet tosses requested by the player (story level 1, "feed the koi"). Drained by the
 * feeder's frame loop, so the scene reacts without React state.
 */
let pendingPlayerFeeds = 0;
export function requestPlayerKoiFeed() {
  pendingPlayerFeeds = Math.min(3, pendingPlayerFeeds + 1);
}

function spawnPlayerPelletBatch(state: PondSharedState, fromX: number, fromZ: number) {
  let spawned = 0;
  for (let i = 0; i < MAX_PELLETS && spawned < 5; i++) {
    const pellet = state.pellets[i];
    if (pellet.active) continue;
    const targetX = FEEDING_SPOT_X + (Math.random() - 0.5) * 0.6;
    const targetZ = FEEDING_SPOT_Z + (Math.random() - 0.5) * 0.6;
    const flightTime = 0.7;
    pellet.active = true;
    pellet.landed = false;
    pellet.x = fromX;
    pellet.y = 1.0;
    pellet.z = fromZ;
    pellet.vx = (targetX - fromX) / flightTime;
    pellet.vz = (targetZ - fromZ) / flightTime;
    pellet.vy = (POND_WATER_Y - pellet.y + 0.5 * 9.8 * flightTime * flightTime) / flightTime;
    pellet.life = 5.5;
    spawned += 1;
  }
}

const LILY_PADS: Array<{
  x: number;
  z: number;
  radius: number;
  rotY: number;
  hasLotus: boolean;
  lotusColor: string;
}> = [
  { x: -4.45, z: 4.82, radius: 0.22, rotY: 0.5, hasLotus: true, lotusColor: '#F9A8D4' },
  { x: -4.12, z: 5.08, radius: 0.17, rotY: 2.1, hasLotus: false, lotusColor: '#FFF1F2' },
  { x: -4.52, z: 8.32, radius: 0.24, rotY: -1.1, hasLotus: true, lotusColor: '#FFF7ED' },
  { x: -4.18, z: 8.62, radius: 0.18, rotY: 1.2, hasLotus: false, lotusColor: '#F9A8D4' },
  { x: -2.72, z: 4.78, radius: 0.2, rotY: -2.4, hasLotus: true, lotusColor: '#FBCFE8' },
  { x: -2.68, z: 6.22, radius: 0.16, rotY: 0.9, hasLotus: false, lotusColor: '#FFF7ED' },
];

const POND_BORDER_ROCKS: Array<{
  pos: [number, number, number];
  scale: [number, number, number];
  color: string;
}> = [
  { pos: [-4.72, 0.34, 4.9], scale: [0.22, 0.14, 0.18], color: '#8F8B86' },
  { pos: [-4.68, 0.32, 6.2], scale: [0.19, 0.12, 0.23], color: '#A39E96' },
  { pos: [-4.74, 0.33, 7.6], scale: [0.24, 0.15, 0.2], color: '#7E7A75' },
  { pos: [-4.58, 0.33, 8.85], scale: [0.21, 0.13, 0.18], color: '#99948E' },
  { pos: [-2.42, 0.32, 4.65], scale: [0.2, 0.13, 0.17], color: '#8C8782' },
  { pos: [-2.36, 0.33, 6.95], scale: [0.18, 0.12, 0.2], color: '#A6A098' },
  { pos: [-2.4, 0.32, 8.75], scale: [0.22, 0.14, 0.19], color: '#7D7974' },
  { pos: [-3.55, 0.13, 5.6], scale: [0.22, 0.08, 0.16], color: '#4B5B5E' },
  { pos: [-4.1, 0.13, 7.05], scale: [0.26, 0.09, 0.19], color: '#3F4F52' },
  { pos: [-3.1, 0.13, 8.1], scale: [0.2, 0.08, 0.17], color: '#516266' },
];

function JapaneseStoneLantern({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Hexagonal stone base */}
      <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.19, 0.23, 0.12, 6]} />
        <meshStandardMaterial color="#B9B2A8" roughness={0.9} />
      </mesh>
      {/* Stone post */}
      <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.08, 0.1, 0.26, 6]} />
        <meshStandardMaterial color="#C8C1B6" roughness={0.88} />
      </mesh>
      {/* Mid platform */}
      <mesh position={[0, 0.39, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.18, 0.14, 0.06, 6]} />
        <meshStandardMaterial color="#B9B2A8" roughness={0.9} />
      </mesh>
      {/* Warm glowing fire-box */}
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[0.16, 0.17, 0.16]} />
        <meshStandardMaterial
          color="#FFF3D1"
          emissive="#FFCF70"
          emissiveIntensity={2.1}
          roughness={0.25}
        />
      </mesh>
      {/* Pagoda cap */}
      <mesh position={[0, 0.64, 0]} castShadow>
        <coneGeometry args={[0.25, 0.14, 6]} />
        <meshStandardMaterial color="#A9A298" roughness={0.88} />
      </mesh>
      <mesh position={[0, 0.73, 0]}>
        <sphereGeometry args={[0.045, 10, 10]} />
        <meshStandardMaterial color="#C8C1B6" roughness={0.85} />
      </mesh>
      <pointLight
        position={[0, 0.52, 0.12]}
        color="#FFD584"
        intensity={0.75}
        distance={3.8}
        decay={2}
      />
    </group>
  );
}

function KoiFishActor({
  spec,
  pondStateRef,
  fishIndex,
}: {
  spec: KoiSpec;
  pondStateRef: React.MutableRefObject<PondSharedState>;
  fishIndex: number;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const tailRef = useRef<THREE.Group>(null);
  const finLRef = useRef<THREE.Mesh>(null);
  const finRRef = useRef<THREE.Mesh>(null);

  const swimRef = useRef({
    x: spec.laneX,
    z: POND_CENTER_Z + Math.sin(spec.phase) * 1.35,
    yaw: spec.phase % 2 > 1 ? 0 : Math.PI,
    headingTime: spec.phase,
    swimDir: fishIndex % 2 === 0 ? 1 : -1,
  });

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta);
    const t = state.clock.elapsedTime;
    const pond = pondStateRef.current;
    const s = swimRef.current;
    s.headingTime += dt;

    let targetX = s.x;
    let targetZ = s.z;
    let targetY = 0.21;
    let speed = spec.baseSpeed;
    let wagSpeed = 7.5;
    let wagAmp = 0.34;

    // Look for the nearest active pellet floating or sinking near the feeding spot
    let nearestPellet: FoodPelletState | null = null;
    let nearestDistSq = Infinity;
    for (let i = 0; i < pond.pellets.length; i++) {
      const p = pond.pellets[i];
      if (!p.active || !p.landed) continue;
      const dx = p.x - s.x;
      const dz = p.z - s.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < nearestDistSq) {
        nearestDistSq = dSq;
        nearestPellet = p;
      }
    }

    const isGatheringToEat =
      pond.phase === 'feeding' || pond.phase === 'eating_finish' || nearestPellet !== null;

    if (isGatheringToEat) {
      const orbitAngle = t * 1.15 + fishIndex * 1.05;
      const orbitR = 0.24 + (fishIndex % 3) * 0.11;
      if (nearestPellet) {
        targetX = nearestPellet.x + Math.cos(orbitAngle) * 0.14;
        targetZ = nearestPellet.z + Math.sin(orbitAngle) * 0.14;
        // Nibble pellet when right next to it
        if (nearestDistSq < 0.065) {
          nearestPellet.active = false;
          spawnRipple(pond, nearestPellet.x, nearestPellet.z, 0.85);
        }
      } else {
        targetX = FEEDING_SPOT_X + Math.cos(orbitAngle) * orbitR;
        targetZ = FEEDING_SPOT_Z + Math.sin(orbitAngle) * orbitR;
      }
      targetY = 0.245 + Math.sin(t * 5.2 + spec.phase) * 0.015;
      speed = spec.baseSpeed * 1.48;
      wagSpeed = 12.5;
      wagAmp = 0.48;
    } else {
      // Peaceful back-and-forth Koi cruising across the entire pond
      const zCycle = Math.sin(t * spec.freqZ + spec.phase);
      const xWeave =
        Math.sin(t * spec.freqZ * 1.85 + spec.phase * 1.4) * spec.ampX;
      targetX = THREE.MathUtils.clamp(
        spec.laneX + xWeave,
        POND_INNER_MIN_X + 0.15,
        POND_INNER_MAX_X - 0.15
      );
      targetZ = THREE.MathUtils.clamp(
        POND_CENTER_Z + zCycle * spec.ampZ,
        POND_INNER_MIN_Z + 0.18,
        POND_INNER_MAX_Z - 0.18
      );
      targetY = 0.205 + Math.sin(t * 2.3 + spec.phase) * 0.016;
      speed = spec.baseSpeed * 0.9;
      wagSpeed = 7.4;
      wagAmp = 0.34;
    }

    const dx = targetX - s.x;
    const dz = targetZ - s.z;
    const dist = Math.hypot(dx, dz);

    if (dist > 0.03) {
      const step = Math.min(dist, speed * dt);
      s.x += (dx / dist) * step;
      s.z += (dz / dist) * step;

      const desiredYaw = Math.atan2(dx, dz);
      let diff = desiredYaw - s.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      s.yaw += diff * Math.min(1, dt * (isGatheringToEat ? 7.5 : 4.2));
    }

    if (rootRef.current) {
      rootRef.current.position.set(s.x, targetY, s.z);
      rootRef.current.rotation.y = s.yaw;
      // Subtle feeding pitch-up near water surface
      rootRef.current.rotation.x = isGatheringToEat
        ? -0.14 + Math.sin(t * 7 + spec.phase) * 0.06
        : Math.sin(t * 2.5 + spec.phase) * 0.03;
    }

    if (tailRef.current) {
      tailRef.current.rotation.y = Math.sin(t * wagSpeed + spec.phase) * wagAmp;
    }
    if (finLRef.current && finRRef.current) {
      const flutter = Math.sin(t * wagSpeed * 0.65 + spec.phase) * 0.22;
      finLRef.current.rotation.z = 0.28 + flutter;
      finRRef.current.rotation.z = -0.28 - flutter;
    }
  });

  return (
    <group ref={rootRef} scale={spec.scale}>
      {/* Plump Koi head & front torso pointing +Z */}
      <mesh position={[0, 0, 0.05]} scale={[0.78, 0.68, 1.38]} raycast={NOOP_RAYCAST}>
        <sphereGeometry args={[0.072, 12, 12]} />
        <meshStandardMaterial color={spec.bodyColor} roughness={0.28} metalness={0.08} />
      </mesh>
      {/* Tapered rear torso */}
      <mesh position={[0, 0, -0.07]} scale={[0.56, 0.52, 1.25]} raycast={NOOP_RAYCAST}>
        <sphereGeometry args={[0.064, 10, 10]} />
        <meshStandardMaterial color={spec.bodyColor} roughness={0.28} metalness={0.08} />
      </mesh>

      {/* Koi back pattern spots */}
      {spec.tanchoCrown ? (
        <mesh position={[0, 0.044, 0.088]} scale={[1, 0.45, 1]} raycast={NOOP_RAYCAST}>
          <sphereGeometry args={[0.026, 10, 10]} />
          <meshStandardMaterial color={spec.accentColor} roughness={0.3} />
        </mesh>
      ) : (
        <>
          <mesh position={[0.012, 0.038, 0.05]} scale={[0.9, 0.45, 1.15]} raycast={NOOP_RAYCAST}>
            <sphereGeometry args={[0.038, 10, 10]} />
            <meshStandardMaterial color={spec.spotColor} roughness={0.3} />
          </mesh>
          <mesh position={[-0.01, 0.03, -0.045]} scale={[0.78, 0.4, 1.05]} raycast={NOOP_RAYCAST}>
            <sphereGeometry args={[0.032, 10, 10]} />
            <meshStandardMaterial color={spec.accentColor} roughness={0.32} />
          </mesh>
        </>
      )}

      {/* Dorsal ridge fin */}
      <mesh position={[0, 0.052, -0.01]} scale={[0.2, 0.65, 1.3]} raycast={NOOP_RAYCAST}>
        <boxGeometry args={[0.035, 0.045, 0.08]} />
        <meshStandardMaterial color={spec.finColor} roughness={0.35} transparent opacity={0.88} />
      </mesh>

      {/* Glossy dark eyes */}
      <mesh position={[-0.036, 0.018, 0.11]} raycast={NOOP_RAYCAST}>
        <sphereGeometry args={[0.011, 8, 8]} />
        <meshStandardMaterial color="#111827" roughness={0.15} />
      </mesh>
      <mesh position={[0.036, 0.018, 0.11]} raycast={NOOP_RAYCAST}>
        <sphereGeometry args={[0.011, 8, 8]} />
        <meshStandardMaterial color="#111827" roughness={0.15} />
      </mesh>

      {/* Pectoral fins */}
      <mesh
        ref={finLRef}
        position={[0.054, -0.014, 0.04]}
        rotation={[0.1, -0.45, 0.28]}
        scale={[1.1, 0.16, 0.62]}
        raycast={NOOP_RAYCAST}
      >
        <sphereGeometry args={[0.045, 8, 8]} />
        <meshStandardMaterial color={spec.finColor} roughness={0.35} transparent opacity={0.86} />
      </mesh>
      <mesh
        ref={finRRef}
        position={[-0.054, -0.014, 0.04]}
        rotation={[0.1, 0.45, -0.28]}
        scale={[1.1, 0.16, 0.62]}
        raycast={NOOP_RAYCAST}
      >
        <sphereGeometry args={[0.045, 8, 8]} />
        <meshStandardMaterial color={spec.finColor} roughness={0.35} transparent opacity={0.86} />
      </mesh>

      {/* Articulated wagging caudal tail fin */}
      <group ref={tailRef} position={[0, 0, -0.13]}>
        <mesh position={[0, 0.012, -0.065]} scale={[0.18, 0.95, 1.35]} raycast={NOOP_RAYCAST}>
          <coneGeometry args={[0.068, 0.11, 6]} />
          <meshStandardMaterial
            color={spec.finColor}
            roughness={0.34}
            transparent
            opacity={0.9}
          />
        </mesh>
      </group>
    </group>
  );
}

function KoiFeederMascot({
  pondStateRef,
}: {
  pondStateRef: React.MutableRefObject<PondSharedState>;
}) {
  const { scene, animations } = useGLTF(MASCOT_MODEL_URL);
  const clonedScene = useMemo(() => cloneSkeleton(scene), [scene]);
  const rootRef = useRef<THREE.Group>(null);
  const modelRef = useRef<THREE.Group>(null);
  const bowlRef = useRef<THREE.Group>(null);
  const labelRef = useRef<HTMLDivElement>(null);

  const [animMode, setAnimMode] = useState<'idle' | 'walk'>('idle');
  const [labelVisible, setLabelVisible] = useState(true);

  const navRef = useRef({
    x: MASCOT_FEED_POS[0],
    z: MASCOT_FEED_POS[1],
    rotY: -Math.PI / 2,
    waypointIdx: 0,
    opacity: 1,
  });

  const armRig = useMemo(() => {
    const upperR = clonedScene.getObjectByName('UpperArm_R') ?? null;
    const foreR = clonedScene.getObjectByName('ForeArm_R') ?? null;
    return {
      upperR,
      foreR,
      restUpperR: upperR ? upperR.quaternion.clone() : new THREE.Quaternion(),
      restForeR: foreR ? foreR.quaternion.clone() : new THREE.Quaternion(),
    };
  }, [clonedScene]);

  const scratchRef = useRef({
    axisX: new THREE.Vector3(1, 0, 0),
    qDelta: new THREE.Quaternion(),
    qTarget: new THREE.Quaternion(),
  });

  const { actions } = useAnimations(animations, modelRef);

  const fadeMaterials = useMemo(() => {
    const mats: THREE.Material[] = [];
    clonedScene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      enablePaddedFrustumCulling(mesh);
      mesh.raycast = NOOP_RAYCAST;

      if (Array.isArray(mesh.material)) {
        const clonedMats = mesh.material.map((m) => m.clone());
        mesh.material = clonedMats;
        mats.push(...clonedMats);
      } else if (mesh.material) {
        const clonedMat = mesh.material.clone();
        mesh.material = clonedMat;
        mats.push(clonedMat);
      }
    });
    return mats;
  }, [clonedScene]);

  useEffect(() => {
    return () => {
      for (const m of fadeMaterials) {
        m.dispose();
      }
    };
  }, [fadeMaterials]);

  useEffect(() => {
    const walkAction = actions['Walk'] ?? actions['Run'];
    const idleAction = actions['Idle'];
    const target = animMode === 'walk' ? (walkAction ?? idleAction) : (idleAction ?? walkAction);

    for (const act of [idleAction, walkAction]) {
      if (act && act !== target) {
        act.fadeOut(0.18);
      }
    }
    if (target) {
      target.setLoop(THREE.LoopRepeat, Infinity);
      target
        .reset()
        .setEffectiveTimeScale(animMode === 'walk' ? 1.12 : 1.0)
        .fadeIn(0.18)
        .play();
    }
    return () => {
      target?.fadeOut(0.16);
    };
  }, [actions, animMode]);

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);
    const pond = pondStateRef.current;
    const nav = navRef.current;

    if (pendingPlayerFeeds > 0) {
      pendingPlayerFeeds -= 1;
      spawnPlayerPelletBatch(pond, motionBridge.playerPos[0], motionBridge.playerPos[2]);
    }

    if (selectTalkingNpc(useWorkshopStore.getState()) === 'chi_nha') {
      if (animMode !== 'idle') setAnimMode('idle');
      return;
    }

    pond.phaseElapsed += dt;

    if (pond.phase === 'feeding') {
      nav.x = MASCOT_FEED_POS[0];
      nav.z = MASCOT_FEED_POS[1];
      nav.rotY = -Math.PI / 2;
      nav.opacity = 1;

      pond.throwTimer -= dt;
      if (pond.throwTimer <= 0) {
        pond.throwTimer = 1.95;
        pond.armSwingTimer = 0.55;
        spawnFoodPelletBatch(pond);
      }

      if (pond.phaseElapsed >= 12.5) {
        pond.phase = 'eating_finish';
        pond.phaseElapsed = 0;
      }
    } else if (pond.phase === 'eating_finish') {
      if (pond.phaseElapsed >= 1.8) {
        pond.phase = 'walking_to_studio';
        pond.phaseElapsed = 0;
        nav.waypointIdx = 0;
        setAnimMode('walk');
      }
    } else if (pond.phase === 'walking_to_studio') {
      const wp = TO_STUDIO_PATH[nav.waypointIdx];
      if (!wp) {
        pond.phase = 'inside_studio';
        pond.phaseElapsed = 0;
        nav.opacity = 0;
        setAnimMode('idle');
        setLabelVisible(false);
      } else {
        const dx = wp[0] - nav.x;
        const dz = wp[1] - nav.z;
        const dist = Math.hypot(dx, dz);
        const speed = 2.05;
        if (dist <= 0.1) {
          nav.x = wp[0];
          nav.z = wp[1];
          nav.waypointIdx += 1;
        } else {
          nav.x += (dx / dist) * Math.min(dist, speed * dt);
          nav.z += (dz / dist) * Math.min(dist, speed * dt);
          const desiredYaw = Math.atan2(dx, dz);
          let diff = desiredYaw - nav.rotY;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          nav.rotY += diff * Math.min(1, dt * 8);
        }
        // Smooth fade-out as she walks through the Studio doorway (full height, zero shrinking)
        nav.opacity =
          nav.z < 1.72 ? THREE.MathUtils.clamp((nav.z - 0.94) / 0.78, 0, 1) : 1;
      }
    } else if (pond.phase === 'inside_studio') {
      nav.opacity = 0;
      if (pond.phaseElapsed >= 22.0) {
        pond.phase = 'walking_to_pond';
        pond.phaseElapsed = 0;
        nav.x = STUDIO_DOOR_WAYPOINT[0];
        nav.z = STUDIO_DOOR_WAYPOINT[1];
        nav.rotY = 0;
        nav.opacity = 0;
        nav.waypointIdx = 0;
        setAnimMode('walk');
        setLabelVisible(true);
      }
    } else if (pond.phase === 'walking_to_pond') {
      const wp = TO_POND_PATH[nav.waypointIdx];
      if (!wp) {
        pond.phase = 'feeding';
        pond.phaseElapsed = 0;
        pond.throwTimer = 0.55;
        nav.rotY = -Math.PI / 2;
        nav.opacity = 1;
        setAnimMode('idle');
      } else {
        const dx = wp[0] - nav.x;
        const dz = wp[1] - nav.z;
        const dist = Math.hypot(dx, dz);
        const speed = 2.05;
        if (dist <= 0.1) {
          nav.x = wp[0];
          nav.z = wp[1];
          nav.waypointIdx += 1;
        } else {
          nav.x += (dx / dist) * Math.min(dist, speed * dt);
          nav.z += (dz / dist) * Math.min(dist, speed * dt);
          const desiredYaw = Math.atan2(dx, dz);
          let diff = desiredYaw - nav.rotY;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          nav.rotY += diff * Math.min(1, dt * 8);
        }
        nav.opacity =
          nav.z < 1.72 ? THREE.MathUtils.clamp((nav.z - 0.94) / 0.78, 0, 1) : 1;
      }
    }

    if (pond.armSwingTimer > 0) {
      pond.armSwingTimer = Math.max(0, pond.armSwingTimer - dt);
    }

    // Procedural tossing arm motion during feeding
    if (armRig.upperR && pond.phase === 'feeding' && pond.armSwingTimer > 0) {
      const progress = 1 - pond.armSwingTimer / 0.55;
      const swing = Math.sin(progress * Math.PI) * -0.95;
      const { axisX, qDelta, qTarget } = scratchRef.current;
      qDelta.setFromAxisAngle(axisX, swing);
      qTarget.copy(qDelta).multiply(armRig.restUpperR);
      armRig.upperR.quaternion.slerp(qTarget, 0.72);
    }

    const alpha = pond.phase === 'inside_studio' ? 0 : nav.opacity;
    const isTrans = alpha < 0.995;
    for (const mat of fadeMaterials) {
      if (mat.transparent !== isTrans) {
        mat.transparent = isTrans;
        mat.needsUpdate = true;
      }
      mat.opacity = alpha;
      mat.depthWrite = alpha > 0.65;
    }

    if (labelRef.current) {
      labelRef.current.style.opacity = alpha.toFixed(3);
    }

    if (rootRef.current) {
      rootRef.current.visible = alpha > 0.02;
      rootRef.current.position.set(nav.x, 0, nav.z);
      rootRef.current.rotation.y = nav.rotY;
    }

    motionBridge.courtyardMascots.chi_nha.active = alpha > 0.25;
    motionBridge.courtyardMascots.chi_nha.x = nav.x;
    motionBridge.courtyardMascots.chi_nha.z = nav.z;

    if (bowlRef.current) {
      bowlRef.current.visible = pond.phase === 'feeding' || pond.phase === 'eating_finish';
    }
  });

  return (
    <group ref={rootRef} position={[MASCOT_FEED_POS[0], 0, MASCOT_FEED_POS[1]]} rotation={[0, -Math.PI / 2, 0]}>
      <group ref={modelRef} scale={0.9}>
        <primitive object={clonedScene} />
      </group>

      {/* Cozy wooden Koi food bowl held by the mascot while feeding */}
      <group ref={bowlRef} position={[-0.16, 0.58, 0.24]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.09, 0.06, 0.065, 14]} />
          <meshStandardMaterial color="#B47B48" roughness={0.76} />
        </mesh>
        <mesh position={[0, 0.025, 0]}>
          <cylinderGeometry args={[0.072, 0.072, 0.015, 12]} />
          <meshStandardMaterial color="#F59E0B" roughness={0.85} />
        </mesh>
      </group>

      {labelVisible && (
        <Html position={[0, 1.56, 0]} center zIndexRange={[2, 0]}>
          <div
            ref={labelRef}
            className="pointer-events-none whitespace-nowrap rounded-full bg-[#1C1626]/85 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-200 border border-amber-300/35 shadow-sm"
          >
            Chị Nhã
          </div>
        </Html>
      )}
    </group>
  );
}

const CHI_NHI_SEAT_POS: [number, number] = [-5.88, 7.25];
const CHI_NHI_WAIT_POS: [number, number] = [-5.32, 7.42];
const CHI_NHI_SEAT_ROT_Y = 1.25;
const CHI_NHI_SEAT_Y = 0.24;

const CHI_NHI_TO_STUDIO_PATH: Array<[number, number]> = [
  CHI_NHI_WAIT_POS,
  [-5.32, 3.35],
  [-1.45, 3.25],
  [0.0, 2.35],
  STUDIO_DOOR_WAYPOINT,
];

const CHI_NHI_TO_CHAIR_PATH: Array<[number, number]> = [
  [0.0, 2.35],
  [-1.45, 3.25],
  [-5.32, 3.35],
  CHI_NHI_WAIT_POS,
];

type ChiNhiPhase = 'chilling' | 'walking_to_studio' | 'inside_studio' | 'walking_to_chair' | 'waiting_chair';

function ChiNhiChillMascot() {
  const { scene, animations } = useGLTF(GUIDE_MODEL_URL);
  const clonedScene = useMemo(() => cloneSkeleton(scene), [scene]);
  const rootRef = useRef<THREE.Group>(null);
  const modelRef = useRef<THREE.Group>(null);
  const labelRef = useRef<HTMLDivElement>(null);

  const [animMode, setAnimMode] = useState<'idle' | 'walk'>('idle');
  const [labelVisible, setLabelVisible] = useState(true);

  const stateRef = useRef<{
    phase: ChiNhiPhase;
    phaseElapsed: number;
    x: number;
    y: number;
    z: number;
    rotY: number;
    waypointIdx: number;
    opacity: number;
  }>({
    phase: 'chilling',
    phaseElapsed: 0,
    x: CHI_NHI_SEAT_POS[0],
    y: CHI_NHI_SEAT_Y,
    z: CHI_NHI_SEAT_POS[1],
    rotY: CHI_NHI_SEAT_ROT_Y,
    waypointIdx: 0,
    opacity: 1,
  });

  const legRig = useMemo(() => createSeatedLegRig(clonedScene), [clonedScene]);
  const legScratchRef = useRef<SeatedLegScratch>(createSeatedLegScratch());
  const sitLegBlendRef = useRef(1);

  const armRig = useMemo(() => {
    const upperR = clonedScene.getObjectByName('UpperArm_R') ?? null;
    const foreR = clonedScene.getObjectByName('ForeArm_R') ?? null;
    const upperL = clonedScene.getObjectByName('UpperArm_L') ?? null;
    const foreL = clonedScene.getObjectByName('ForeArm_L') ?? null;
    return {
      upperR,
      foreR,
      upperL,
      foreL,
      restUpperR: upperR ? upperR.quaternion.clone() : new THREE.Quaternion(),
      restForeR: foreR ? foreR.quaternion.clone() : new THREE.Quaternion(),
      restUpperL: upperL ? upperL.quaternion.clone() : new THREE.Quaternion(),
      restForeL: foreL ? foreL.quaternion.clone() : new THREE.Quaternion(),
    };
  }, [clonedScene]);

  const armScratchRef = useRef({
    axisX: new THREE.Vector3(1, 0, 0),
    axisY: new THREE.Vector3(0, 1, 0),
    axisZ: new THREE.Vector3(0, 0, 1),
    qPitch: new THREE.Quaternion(),
    qYaw: new THREE.Quaternion(),
    qRoll: new THREE.Quaternion(),
    qDelta: new THREE.Quaternion(),
    qTarget: new THREE.Quaternion(),
    qElbow: new THREE.Quaternion(),
  });
  const petBlendRef = useRef(0);

  const { actions } = useAnimations(animations, modelRef);

  const fadeMaterials = useMemo(() => {
    const mats: THREE.Material[] = [];
    clonedScene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      enablePaddedFrustumCulling(mesh);
      mesh.raycast = NOOP_RAYCAST;

      if (Array.isArray(mesh.material)) {
        const clonedMats = mesh.material.map((m) => m.clone());
        mesh.material = clonedMats;
        mats.push(...clonedMats);
      } else if (mesh.material) {
        const clonedMat = mesh.material.clone();
        mesh.material = clonedMat;
        mats.push(clonedMat);
      }
    });
    return mats;
  }, [clonedScene]);

  useEffect(() => {
    motionBridge.eggChairOccupiedByChiNhi = true;
    motionBridge.chiNhiState.sittingOnChair = true;
    motionBridge.courtyardMascots.chi_nhi = {
      active: true,
      x: CHI_NHI_SEAT_POS[0],
      z: CHI_NHI_SEAT_POS[1],
    };
    return () => {
      motionBridge.eggChairOccupiedByChiNhi = false;
      motionBridge.chiNhiState.sittingOnChair = false;
      motionBridge.courtyardMascots.chi_nhi.active = false;
      for (const m of fadeMaterials) {
        m.dispose();
      }
    };
  }, [fadeMaterials]);

  useEffect(() => {
    const walkAction = actions['Guide_Walk'] ?? actions['Walk'];
    const idleAction = actions['Guide_Idle'] ?? actions['Idle'];
    const target = animMode === 'walk' ? (walkAction ?? idleAction) : (idleAction ?? walkAction);

    for (const act of [idleAction, walkAction]) {
      if (act && act !== target) {
        act.fadeOut(0.18);
      }
    }
    if (target) {
      target.setLoop(THREE.LoopRepeat, Infinity);
      target
        .reset()
        .setEffectiveTimeScale(animMode === 'walk' ? 0.95 : 1.0)
        .fadeIn(0.18)
        .play();
    }
    return () => {
      target?.fadeOut(0.16);
    };
  }, [actions, animMode]);

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta);
    const nav = stateRef.current;
    const storeState = useWorkshopStore.getState();

    const applyChillPoseBlends = () => {
      const t = state.clock.elapsedTime;
      const isSitting = nav.phase === 'chilling';
      motionBridge.chiNhiState.sittingOnChair = isSitting;

      sitLegBlendRef.current = THREE.MathUtils.lerp(
        sitLegBlendRef.current,
        isSitting ? 1 : 0,
        Math.min(1, dt * 9)
      );
      applySeatedLegPose(
        legRig,
        legScratchRef.current,
        sitLegBlendRef.current,
        t,
        true
      );

      const shouldPet = isSitting && motionBridge.chiNhiState.botOnLap;
      petBlendRef.current = THREE.MathUtils.lerp(
        petBlendRef.current,
        shouldPet ? 1 : 0,
        Math.min(1, dt * 6)
      );
      const petBlend = petBlendRef.current;
      if (petBlend > 0.002) {
        const stroke = Math.sin(t * 2.4);
        const {
          axisX,
          axisY,
          axisZ,
          qPitch,
          qYaw,
          qRoll,
          qDelta,
          qTarget,
          qElbow,
        } = armScratchRef.current;

        if (armRig.upperR) {
          qPitch.setFromAxisAngle(axisX, -0.62 - stroke * 0.14);
          qYaw.setFromAxisAngle(axisY, 0.55 + stroke * 0.12);
          qRoll.setFromAxisAngle(axisZ, 0.65);
          qDelta.copy(qYaw).multiply(qRoll).multiply(qPitch);
          qTarget.copy(qDelta).multiply(armRig.restUpperR);
          armRig.upperR.quaternion.slerp(qTarget, petBlend);
        }
        if (armRig.foreR) {
          qElbow.setFromAxisAngle(axisX, -0.52 - stroke * 0.18);
          qTarget.copy(armRig.restForeR).multiply(qElbow);
          armRig.foreR.quaternion.slerp(qTarget, petBlend);
        }
        if (armRig.upperL) {
          qPitch.setFromAxisAngle(axisX, -0.52);
          qYaw.setFromAxisAngle(axisY, -0.45);
          qRoll.setFromAxisAngle(axisZ, -0.58);
          qDelta.copy(qYaw).multiply(qRoll).multiply(qPitch);
          qTarget.copy(qDelta).multiply(armRig.restUpperL);
          armRig.upperL.quaternion.slerp(qTarget, petBlend);
        }
        if (armRig.foreL) {
          qElbow.setFromAxisAngle(axisX, -0.35);
          qTarget.copy(armRig.restForeL).multiply(qElbow);
          armRig.foreL.quaternion.slerp(qTarget, petBlend);
        }
      }
    };

    if (selectTalkingNpc(storeState) === 'chi_nhi') {
      if (animMode !== 'idle') setAnimMode('idle');
      if (nav.phase === 'chilling' && rootRef.current) {
        nav.y = CHI_NHI_SEAT_Y + motionBridge.eggChairBobY;
        rootRef.current.position.set(nav.x, nav.y, nav.z);
      }
      applyChillPoseBlends();
      return;
    }

    nav.phaseElapsed += dt;

    if (nav.phase === 'chilling') {
      motionBridge.eggChairOccupiedByChiNhi = true;
      nav.x = CHI_NHI_SEAT_POS[0];
      nav.z = CHI_NHI_SEAT_POS[1];
      nav.y = CHI_NHI_SEAT_Y + motionBridge.eggChairBobY;
      nav.rotY = CHI_NHI_SEAT_ROT_Y;
      nav.opacity = 1;

      if (nav.phaseElapsed >= 20.0) {
        nav.phase = 'walking_to_studio';
        nav.phaseElapsed = 0;
        nav.waypointIdx = 0;
        motionBridge.eggChairOccupiedByChiNhi = false;
        setAnimMode('walk');
      }
    } else if (nav.phase === 'walking_to_studio') {
      motionBridge.eggChairOccupiedByChiNhi = false;
      const wp = CHI_NHI_TO_STUDIO_PATH[nav.waypointIdx];
      if (!wp) {
        nav.phase = 'inside_studio';
        nav.phaseElapsed = 0;
        nav.y = 0;
        nav.opacity = 0;
        setAnimMode('idle');
        setLabelVisible(false);
      } else {
        const dx = wp[0] - nav.x;
        const dz = wp[1] - nav.z;
        const dist = Math.hypot(dx, dz);
        const speed = 1.65;
        if (dist <= 0.1) {
          nav.x = wp[0];
          nav.z = wp[1];
          nav.waypointIdx += 1;
        } else {
          nav.x += (dx / dist) * Math.min(dist, speed * dt);
          nav.z += (dz / dist) * Math.min(dist, speed * dt);
          const desiredYaw = Math.atan2(dx, dz);
          let diff = desiredYaw - nav.rotY;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          nav.rotY += diff * Math.min(1, dt * 7);
        }
        nav.y = THREE.MathUtils.lerp(nav.y, 0, Math.min(1, dt * 6));
        nav.opacity =
          nav.z < 1.72 ? THREE.MathUtils.clamp((nav.z - 0.94) / 0.78, 0, 1) : 1;
      }
    } else if (nav.phase === 'inside_studio') {
      motionBridge.eggChairOccupiedByChiNhi = false;
      nav.opacity = 0;
      if (nav.phaseElapsed >= 16.0) {
        nav.phase = 'walking_to_chair';
        nav.phaseElapsed = 0;
        nav.x = STUDIO_DOOR_WAYPOINT[0];
        nav.y = 0;
        nav.z = STUDIO_DOOR_WAYPOINT[1];
        nav.rotY = 0;
        nav.opacity = 0;
        nav.waypointIdx = 0;
        setAnimMode('walk');
        setLabelVisible(true);
      }
    } else if (nav.phase === 'walking_to_chair') {
      motionBridge.eggChairOccupiedByChiNhi = false;
      const wp = CHI_NHI_TO_CHAIR_PATH[nav.waypointIdx];
      if (!wp) {
        if (storeState.seatedGardenSeatId === 'garden_egg_chair') {
          nav.phase = 'waiting_chair';
          nav.phaseElapsed = 0;
          setAnimMode('idle');
        } else {
          // Final calm step onto the hanging egg chair
          const dx = CHI_NHI_SEAT_POS[0] - nav.x;
          const dz = CHI_NHI_SEAT_POS[1] - nav.z;
          const dist = Math.hypot(dx, dz);
          if (dist <= 0.08) {
            nav.x = CHI_NHI_SEAT_POS[0];
            nav.z = CHI_NHI_SEAT_POS[1];
            nav.y = CHI_NHI_SEAT_Y + motionBridge.eggChairBobY;
            nav.rotY = CHI_NHI_SEAT_ROT_Y;
            nav.phase = 'chilling';
            nav.phaseElapsed = 0;
            motionBridge.eggChairOccupiedByChiNhi = true;
            setAnimMode('idle');
          } else {
            const speed = 1.4;
            nav.x += (dx / dist) * Math.min(dist, speed * dt);
            nav.z += (dz / dist) * Math.min(dist, speed * dt);
            nav.y = THREE.MathUtils.lerp(nav.y, CHI_NHI_SEAT_Y, Math.min(1, dt * 6));
            const desiredYaw = Math.atan2(dx, dz);
            let diff = desiredYaw - nav.rotY;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            nav.rotY += diff * Math.min(1, dt * 7);
          }
        }
      } else {
        const dx = wp[0] - nav.x;
        const dz = wp[1] - nav.z;
        const dist = Math.hypot(dx, dz);
        const speed = 1.65;
        if (dist <= 0.1) {
          nav.x = wp[0];
          nav.z = wp[1];
          nav.waypointIdx += 1;
        } else {
          nav.x += (dx / dist) * Math.min(dist, speed * dt);
          nav.z += (dz / dist) * Math.min(dist, speed * dt);
          const desiredYaw = Math.atan2(dx, dz);
          let diff = desiredYaw - nav.rotY;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          nav.rotY += diff * Math.min(1, dt * 7);
        }
        nav.opacity =
          nav.z < 1.72 ? THREE.MathUtils.clamp((nav.z - 0.94) / 0.78, 0, 1) : 1;
      }
    } else if (nav.phase === 'waiting_chair') {
      motionBridge.eggChairOccupiedByChiNhi = false;
      nav.opacity = 1;
      nav.y = 0;
      const dx = CHI_NHI_SEAT_POS[0] - nav.x;
      const dz = CHI_NHI_SEAT_POS[1] - nav.z;
      const desiredYaw = Math.atan2(dx, dz);
      let diff = desiredYaw - nav.rotY;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      nav.rotY += diff * Math.min(1, dt * 5);
      if (storeState.seatedGardenSeatId !== 'garden_egg_chair') {
        nav.phase = 'walking_to_chair';
        nav.waypointIdx = CHI_NHI_TO_CHAIR_PATH.length;
        setAnimMode('walk');
      }
    }

    const alpha = nav.phase === 'inside_studio' ? 0 : nav.opacity;
    const isTrans = alpha < 0.995;
    for (const mat of fadeMaterials) {
      if (mat.transparent !== isTrans) {
        mat.transparent = isTrans;
        mat.needsUpdate = true;
      }
      mat.opacity = alpha;
      mat.depthWrite = alpha > 0.65;
    }

    if (labelRef.current) {
      labelRef.current.style.opacity = alpha.toFixed(3);
    }

    if (rootRef.current) {
      rootRef.current.visible = alpha > 0.02;
      rootRef.current.position.set(nav.x, nav.y, nav.z);
      rootRef.current.rotation.y = nav.rotY;
    }

    applyChillPoseBlends();

    motionBridge.courtyardMascots.chi_nhi.active = alpha > 0.25;
    motionBridge.courtyardMascots.chi_nhi.x = nav.x;
    motionBridge.courtyardMascots.chi_nhi.z = nav.z;
  });

  return (
    <group
      ref={rootRef}
      position={[CHI_NHI_SEAT_POS[0], CHI_NHI_SEAT_Y, CHI_NHI_SEAT_POS[1]]}
      rotation={[0, CHI_NHI_SEAT_ROT_Y, 0]}
    >
      <group ref={modelRef} scale={0.9}>
        <primitive object={clonedScene} />
      </group>

      {labelVisible && (
        <Html position={[0, 1.54, 0]} center zIndexRange={[2, 0]}>
          <div
            ref={labelRef}
            className="pointer-events-none whitespace-nowrap rounded-full bg-[#1C1626]/85 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-200 border border-amber-300/35 shadow-sm"
          >
            Chị Nhi
          </div>
        </Html>
      )}
    </group>
  );
}

function getWovenRattanTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#181A20';
  ctx.fillRect(0, 0, size, size);

  // Braided black charcoal horizontal rattan ribs
  for (let y = 0; y < size; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? '#2B2F39' : '#22252E';
    ctx.fillRect(0, y, size, 5);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fillRect(0, y + 1, size, 1.5);
  }
  // Subtle vertical structural weave ribs
  for (let x = 0; x < size; x += 18) {
    ctx.fillStyle = 'rgba(10, 12, 16, 0.45)';
    ctx.fillRect(x, 0, 4, size);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.fillRect(x + 4, 0, 2, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function HangingEggChair() {
  const [hovered, setHovered] = useState(false);
  const sitOnGardenSeat = useWorkshopStore((s) => s.sitOnGardenSeat);
  const gamePhase = useWorkshopStore((s) => s.gamePhase);
  const seatedGardenSeatId = useWorkshopStore((s) => s.seatedGardenSeatId);
  const isSeatedHere = seatedGardenSeatId === 'garden_egg_chair';

  const basketPivotRef = useRef<THREE.Group>(null);
  const rattanTex = useMemo(() => getWovenRattanTexture(), []);
  const standCurveGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.04, -0.06),
      new THREE.Vector3(0, 0.62, -0.52),
      new THREE.Vector3(0, 1.48, -0.45),
      new THREE.Vector3(0, 1.98, 0.08),
    ]);
    return new THREE.TubeGeometry(curve, 28, 0.028, 12, false);
  }, []);

  useEffect(() => {
    return () => {
      rattanTex?.dispose();
      standCurveGeo.dispose();
    };
  }, [rattanTex, standCurveGeo]);

  useFrame((state) => {
    if (!basketPivotRef.current) return;
    const t = state.clock.elapsedTime;
    const isOccupied = isSeatedHere || motionBridge.eggChairOccupiedByChiNhi;
    const swayAmp = isOccupied ? 0.048 : 0.02;
    const bobAmp = isOccupied ? 0.032 : 0.014;
    const bobY = Math.sin(t * 1.9) * bobAmp;
    motionBridge.eggChairBobY = bobY;
    basketPivotRef.current.position.y = 1.94 + bobY;
    basketPivotRef.current.rotation.z = Math.sin(t * 1.15) * swayAmp;
    basketPivotRef.current.rotation.x = Math.cos(t * 0.85) * (swayAmp * 0.45);
  });

  return (
    <group
      position={[-5.95, 0.055, 7.25]}
      rotation={[0, 1.25, 0]}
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
      onClick={(e) => {
        if (gamePhase !== 'playing') return;
        e.stopPropagation();
        sitOnGardenSeat('garden_egg_chair');
      }}
    >
      {/* Invisible click/hover volume */}
      <mesh position={[0, 0.95, 0]}>
        <cylinderGeometry args={[0.62, 0.62, 1.9, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>

      {/* Matte black tubular steel base ring + central crossbar */}
      <mesh position={[0, 0.032, 0]} rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <torusGeometry args={[0.56, 0.026, 12, 36]} />
        <meshStandardMaterial color="#1E2128" roughness={0.38} metalness={0.55} />
      </mesh>
      <mesh position={[0, 0.032, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.05, 0.04, 1.1]} />
        <meshStandardMaterial color="#1E2128" roughness={0.38} metalness={0.55} />
      </mesh>
      {/* 4 small leveling feet */}
      {[
        [-0.38, -0.38],
        [0.38, -0.38],
        [-0.38, 0.38],
        [0.38, 0.38],
      ].map(([fx, fz], idx) => (
        <mesh key={`egg_foot_${idx}`} position={[fx, 0.012, fz]}>
          <cylinderGeometry args={[0.024, 0.026, 0.024, 8]} />
          <meshStandardMaterial color="#111318" roughness={0.85} />
        </mesh>
      ))}

      {/* Curved matte black C-arm stand pole + top end-cap */}
      <mesh geometry={standCurveGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#21242D" roughness={0.35} metalness={0.6} />
      </mesh>
      <mesh position={[0, 2.0, 0.12]} rotation={[0.52, 0, 0]} castShadow>
        <cylinderGeometry args={[0.034, 0.034, 0.08, 14]} />
        <meshStandardMaterial color="#2C303A" roughness={0.32} metalness={0.65} />
      </mesh>

      {/* Suspension pivot at top of chain so the black woven egg basket rocks gently */}
      <group ref={basketPivotRef} position={[0, 1.94, 0.08]}>
        {/* 4 interlocking chain links */}
        {[0, 1, 2, 3].map((linkIdx) => (
          <mesh
            key={`chain_${linkIdx}`}
            position={[0, -0.06 - linkIdx * 0.075, 0]}
            rotation={[0, linkIdx % 2 === 0 ? 0 : Math.PI / 2, 0]}
          >
            <torusGeometry args={[0.026, 0.007, 8, 14]} />
            <meshStandardMaterial color="#4B505E" roughness={0.3} metalness={0.78} />
          </mesh>
        ))}

        {/* Egg Basket hanging comfortably below chain */}
        <group position={[0, -1.04, 0.02]} rotation={[-0.08, 0, 0]}>
          {/* Open-front charcoal woven egg shell (phiStart=PI -> open toward +Z) */}
          <mesh scale={[0.56, 0.72, 0.48]} castShadow receiveShadow>
            <sphereGeometry args={[1, 28, 22, Math.PI, Math.PI]} />
            <meshStandardMaterial
              map={rattanTex ?? undefined}
              color="#262932"
              roughness={0.72}
              metalness={0.08}
              side={THREE.DoubleSide}
            />
          </mesh>

          {/* Braided outer egg rim framing the open front */}
          <mesh scale={[0.56, 0.72, 1]} castShadow>
            <torusGeometry args={[1, 0.036, 12, 36]} />
            <meshStandardMaterial
              map={rattanTex ?? undefined}
              color="#1A1D24"
              roughness={0.66}
              metalness={0.12}
            />
          </mesh>

          {/* Signature woven circular cutout ring detail matching the photo */}
          <mesh position={[0.25, -0.06, -0.26]} rotation={[0.1, 0.65, 0]}>
            <torusGeometry args={[0.13, 0.018, 10, 24]} />
            <meshStandardMaterial color="#1A1D24" roughness={0.65} />
          </mesh>

          {/* Plush cushioned seat pad & backrest inside the basket */}
          <mesh position={[0, -0.44, -0.14]} scale={[1.15, 0.36, 0.92]} receiveShadow>
            <sphereGeometry args={[0.36, 18, 12]} />
            <meshStandardMaterial color="#3B3F4A" roughness={0.86} />
          </mesh>
          <mesh position={[0, -0.14, -0.34]} scale={[1.05, 0.95, 0.34]} receiveShadow>
            <sphereGeometry args={[0.34, 16, 12]} />
            <meshStandardMaterial color="#3B3F4A" roughness={0.86} />
          </mesh>
          {/* Warm cream throw pillow accent */}
          <mesh position={[-0.14, -0.28, -0.22]} rotation={[0.15, 0.35, 0.18]} scale={[0.9, 0.75, 0.42]}>
            <sphereGeometry args={[0.16, 12, 10]} />
            <meshStandardMaterial color="#EFE3D3" roughness={0.88} />
          </mesh>
        </group>
      </group>

      {hovered && gamePhase === 'playing' && !isSeatedHere && (
        <Html position={[0, 2.24, 0]} center zIndexRange={[10, 0]}>
          <div className="pointer-events-none whitespace-nowrap rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-extrabold text-studio-ink shadow-md border border-orange-200">
            🪑 Ngồi chill ghế xích đu
          </div>
        </Html>
      )}
    </group>
  );
}

export const CourtyardKoiPond3D = memo(function CourtyardKoiPond3D() {
  const gamePhase = useWorkshopStore((s) => s.gamePhase);
  const sceneArea = useWorkshopStore((s) => s.sceneArea);

  const pondStateRef = useRef<PondSharedState>(createInitialPondState());
  const pelletMeshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const rippleMeshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const waterMatRef = useRef<THREE.MeshStandardMaterial>(null);

  useEffect(() => {
    if (gamePhase === 'playing' && sceneArea === 'courtyard') {
      // Ensure player sees the mascot actively feeding the Koi when entering the garden
      pondStateRef.current = createInitialPondState();
    }
  }, [gamePhase, sceneArea]);

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta);
    const pond = pondStateRef.current;

    // Gentle living water surface shimmer
    if (waterMatRef.current) {
      waterMatRef.current.opacity = 0.58 + Math.sin(state.clock.elapsedTime * 1.4) * 0.03;
    }

    // Step food pellets
    for (let i = 0; i < MAX_PELLETS; i++) {
      const p = pond.pellets[i];
      const mesh = pelletMeshRefs.current[i];
      if (!p.active) {
        if (mesh) mesh.visible = false;
        continue;
      }

      if (!p.landed) {
        p.vy -= 9.8 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        if (p.y <= POND_WATER_Y + 0.008) {
          p.y = POND_WATER_Y + 0.008;
          p.landed = true;
          spawnRipple(pond, p.x, p.z, 1.05);
        }
      } else {
        p.life -= dt;
        p.y = POND_WATER_Y + 0.006 + Math.sin(state.clock.elapsedTime * 5 + i) * 0.004;
        if (p.life <= 0) {
          p.active = false;
        }
      }

      if (mesh) {
        mesh.visible = p.active;
        mesh.position.set(p.x, p.y, p.z);
      }
    }

    // Step water ripples
    for (let i = 0; i < MAX_RIPPLES; i++) {
      const r = pond.ripples[i];
      const mesh = rippleMeshRefs.current[i];
      if (!r.active) {
        if (mesh) mesh.visible = false;
        continue;
      }
      r.age += dt;
      const progress = r.age / r.duration;
      if (progress >= 1) {
        r.active = false;
        if (mesh) mesh.visible = false;
        continue;
      }
      if (mesh) {
        mesh.visible = true;
        mesh.position.set(r.x, POND_WATER_Y + 0.012, r.z);
        const s = (0.35 + progress * 1.75) * r.maxScale;
        mesh.scale.set(s, s, 1);
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = (1 - progress) * 0.65;
      }
    }
  });

  return (
    <group>
      {/* Hollow 4-sided raised stone pond coping replacing the solid GLB planter block */}
      {/* West wall */}
      <mesh position={[-4.93, 0.18, POND_CENTER_Z]} castShadow receiveShadow>
        <boxGeometry args={[0.24, 0.36, 5.2]} />
        <meshStandardMaterial color="#D8C2AC" roughness={0.86} />
      </mesh>
      {/* East wall */}
      <mesh position={[-2.17, 0.18, POND_CENTER_Z]} castShadow receiveShadow>
        <boxGeometry args={[0.24, 0.36, 5.2]} />
        <meshStandardMaterial color="#D8C2AC" roughness={0.86} />
      </mesh>
      {/* North wall */}
      <mesh position={[POND_CENTER_X, 0.18, 4.17]} castShadow receiveShadow>
        <boxGeometry args={[2.52, 0.36, 0.24]} />
        <meshStandardMaterial color="#D8C2AC" roughness={0.86} />
      </mesh>
      {/* South wall */}
      <mesh position={[POND_CENTER_X, 0.18, 9.13]} castShadow receiveShadow>
        <boxGeometry args={[2.52, 0.36, 0.24]} />
        <meshStandardMaterial color="#D8C2AC" roughness={0.86} />
      </mesh>

      {/* Deep teal pond basin floor fitting cleanly inside the hollow stone border */}
      <mesh position={[POND_CENTER_X, 0.075, POND_CENTER_Z]} receiveShadow>
        <boxGeometry args={[2.54, 0.05, 4.74]} />
        <meshStandardMaterial color="#163039" roughness={0.9} metalness={0.04} />
      </mesh>

      {/* Shimmering translucent Koi pond water surface (depthWrite false so submerged Koi stay crisp) */}
      <mesh
        position={[POND_CENTER_X, POND_WATER_Y, POND_CENTER_Z]}
        rotation={[-Math.PI / 2, 0, 0]}
        renderOrder={2}
        receiveShadow
      >
        <planeGeometry args={[2.56, 4.76]} />
        <meshStandardMaterial
          ref={waterMatRef}
          color="#329AA9"
          emissive="#164E63"
          emissiveIntensity={0.28}
          transparent
          opacity={0.58}
          depthWrite={false}
          roughness={0.08}
          metalness={0.18}
        />
      </mesh>

      {/* Decorative river stones on the coping edge & pond floor */}
      {POND_BORDER_ROCKS.map((rock, idx) => (
        <mesh
          key={`pond_rock_${idx}`}
          position={rock.pos}
          scale={rock.scale}
          castShadow={false}
          receiveShadow
        >
          <dodecahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color={rock.color} roughness={0.88} />
        </mesh>
      ))}

      {/* Cozy wooden feeding deck perched on the east rim right beside the mascot */}
      <group position={[-2.14, 0.375, FEEDING_SPOT_Z]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.38, 0.045, 0.92]} />
          <meshStandardMaterial color="#B57B4C" roughness={0.76} />
        </mesh>
        {[-0.3, 0, 0.3].map((pz) => (
          <mesh key={`plank_${pz}`} position={[0, 0.025, pz]} receiveShadow>
            <boxGeometry args={[0.36, 0.012, 0.24]} />
            <meshStandardMaterial color="#C88E5B" roughness={0.72} />
          </mesh>
        ))}
        {/* Miniature Koi food bucket sitting on the wooden deck */}
        <mesh position={[0.04, 0.085, 0.32]} castShadow>
          <cylinderGeometry args={[0.07, 0.055, 0.11, 14]} />
          <meshStandardMaterial color="#E6C9A2" roughness={0.7} />
        </mesh>
        <mesh position={[0.04, 0.135, 0.32]}>
          <cylinderGeometry args={[0.058, 0.058, 0.014, 12]} />
          <meshStandardMaterial color="#F59E0B" roughness={0.85} />
        </mesh>
      </group>

      {/* Traditional Japanese stone lantern (Toro) on the northwest pond corner */}
      <JapaneseStoneLantern position={[-4.68, 0.34, 4.44]} />

      {/* Black woven hanging egg swing chair on the grassy clearing beside the Koi pond */}
      <HangingEggChair />

      {/* Floating emerald lily pads & blooming lotus flowers */}
      {LILY_PADS.map((pad, idx) => (
        <group key={`lily_${idx}`} position={[pad.x, POND_WATER_Y + 0.008, pad.z]} rotation={[0, pad.rotY, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <circleGeometry args={[pad.radius, 18, 0.22, Math.PI * 1.86]} />
            <meshStandardMaterial color="#4D9E63" roughness={0.72} side={THREE.DoubleSide} />
          </mesh>
          {pad.hasLotus && (
            <group position={[0.02, 0.025, 0]}>
              <mesh scale={[1.1, 0.72, 1.1]}>
                <sphereGeometry args={[0.052, 10, 10]} />
                <meshStandardMaterial color={pad.lotusColor} roughness={0.5} />
              </mesh>
              <mesh position={[0, 0.022, 0]}>
                <sphereGeometry args={[0.022, 8, 8]} />
                <meshStandardMaterial color="#FDE047" roughness={0.45} />
              </mesh>
            </group>
          )}
        </group>
      ))}

      {/* 6 Animated Japanese Koi Fish */}
      {KOI_SPECS.map((spec, idx) => (
        <KoiFishActor
          key={spec.id}
          spec={spec}
          pondStateRef={pondStateRef}
          fishIndex={idx}
        />
      ))}

      {/* Falling & Floating Food Pellets */}
      {Array.from({ length: MAX_PELLETS }).map((_, i) => (
        <mesh
          key={`pellet_${i}`}
          ref={(el) => {
            pelletMeshRefs.current[i] = el;
          }}
          visible={false}
          raycast={NOOP_RAYCAST}
        >
          <sphereGeometry args={[0.024, 8, 8]} />
          <meshStandardMaterial color="#F59E0B" roughness={0.72} />
        </mesh>
      ))}

      {/* Expanding Water Ripples */}
      {Array.from({ length: MAX_RIPPLES }).map((_, i) => (
        <mesh
          key={`ripple_${i}`}
          ref={(el) => {
            rippleMeshRefs.current[i] = el;
          }}
          visible={false}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={NOOP_RAYCAST}
        >
          <ringGeometry args={[0.09, 0.135, 22]} />
          <meshBasicMaterial color="#E0F7FA" transparent opacity={0.5} depthWrite={false} />
        </mesh>
      ))}

      {/* Autonomous Miyako Mascot feeding the Koi & returning inside the Studio */}
      <Suspense fallback={null}>
        <KoiFeederMascot pondStateRef={pondStateRef} />
        <ChiNhiChillMascot />
      </Suspense>
    </group>
  );
});
