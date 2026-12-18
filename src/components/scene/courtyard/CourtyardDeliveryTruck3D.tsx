import { Html, useAnimations, useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { memo, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { motionBridge } from '../../../state/motionBridge';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { selectTalkingNpc } from '../../../store/storySlice';
import { enablePaddedFrustumCulling } from '../../../utils/skinnedCulling';

const GUIDE_MODEL_URL = '/models/Mascot_Guide.glb';
useGLTF.preload(GUIDE_MODEL_URL);

const NOOP_RAYCAST: THREE.Object3D['raycast'] = () => null;

const SIDEWALK_Y = 0.055;
const TRUCK_PARK_X = -3.95;
const TRUCK_Z = 13.05;
const TRUCK_EXIT_X = -24.5;
const TRUCK_REVERSE_START_X = -21.5;

const STUDIO_DOOR_POS: [number, number] = [0.0, 0.95];
const TRUCK_BED_LOAD_POS: [number, number] = [-2.24, 12.95];
const TRUCK_CAB_DOOR_POS: [number, number] = [-4.05, 12.22];

const FROM_STUDIO_TO_TRUCK: [number, number][] = [
  [0.0, 4.8],
  [0.0, 11.4],
  [-1.05, 12.65],
  TRUCK_BED_LOAD_POS,
];

const FROM_TRUCK_TO_STUDIO: [number, number][] = [
  [-1.05, 12.65],
  [0.0, 11.4],
  [0.0, 4.8],
  STUDIO_DOOR_POS,
];

const FROM_CAB_TO_STUDIO: [number, number][] = [
  [-2.35, 12.38],
  [-1.05, 12.65],
  [0.0, 11.4],
  [0.0, 4.8],
  STUDIO_DOOR_POS,
];

const TOTAL_BAGS = 6;

// Even 3 x 2 grid slots inside the open pickup cargo bed (truck local coords)
const TRUCK_BAG_SLOTS: Array<[number, number, number]> = [
  [0.58, 0.56, -0.24],
  [0.58, 0.56, 0.24],
  [0.94, 0.56, -0.24],
  [0.94, 0.56, 0.24],
  [1.30, 0.56, -0.24],
  [1.30, 0.56, 0.24],
];

type DeliveryLoopPhase =
  | 'carrying_to_truck'
  | 'placing_bag'
  | 'returning_to_studio'
  | 'fetching_in_studio'
  | 'boarding'
  | 'driving_away'
  | 'away'
  | 'reversing_back'
  | 'exiting_cab';

interface DeliverySharedState {
  phase: DeliveryLoopPhase;
  phaseElapsed: number;
  truckX: number;
  truckSpeed: number;
  wheelAngle: number;
  loadedBags: number;
  carryingBag: boolean;
  hoangX: number;
  hoangZ: number;
  hoangRotY: number;
  hoangOpacity: number;
  hoangVisible: boolean;
  waypoints: [number, number][];
  waypointIdx: number;
}

function createInitialDeliveryState(): DeliverySharedState {
  // Start with Hoàng gently walking out of the Studio carrying the first orange bag
  return {
    phase: 'carrying_to_truck',
    phaseElapsed: 0,
    truckX: TRUCK_PARK_X,
    truckSpeed: 0,
    wheelAngle: 0,
    loadedBags: 0,
    carryingBag: true,
    hoangX: 0.0,
    hoangZ: 7.4,
    hoangRotY: 0,
    hoangOpacity: 1,
    hoangVisible: true,
    waypoints: FROM_STUDIO_TO_TRUCK,
    waypointIdx: 1,
  };
}

function getDoorLogoTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Rich crimson-red cursive script with soft crisp cream outline for sharp contrast on orange paint
  ctx.save();
  ctx.font = 'italic 700 66px "Brush Script MT", "Segoe Script", "Apple Chancery", Georgia, cursive';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(255, 248, 238, 0.88)';
  ctx.strokeText('Miyako Home', canvas.width / 2, canvas.height / 2 + 2);
  ctx.fillStyle = '#DC2626';
  ctx.fillText('Miyako Home', canvas.width / 2, canvas.height / 2 + 2);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function OrangePaperBag({
  position,
  rotationY = 0,
  scale = 1,
}: {
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {/* Orange craft paper body */}
      <mesh castShadow receiveShadow raycast={NOOP_RAYCAST}>
        <boxGeometry args={[0.17, 0.18, 0.12]} />
        <meshStandardMaterial color="#F97316" roughness={0.62} />
      </mesh>
      {/* Folded top rim highlight */}
      <mesh position={[0, 0.088, 0]} raycast={NOOP_RAYCAST}>
        <boxGeometry args={[0.174, 0.018, 0.124]} />
        <meshStandardMaterial color="#FB923C" roughness={0.55} />
      </mesh>
      {/* Cream Miyako emblem label patch on bag faces */}
      <mesh position={[0, 0.005, 0.062]} raycast={NOOP_RAYCAST}>
        <planeGeometry args={[0.085, 0.055]} />
        <meshStandardMaterial color="#FFF7ED" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.005, -0.062]} rotation={[0, Math.PI, 0]} raycast={NOOP_RAYCAST}>
        <planeGeometry args={[0.085, 0.055]} />
        <meshStandardMaterial color="#FFF7ED" roughness={0.7} />
      </mesh>
      {/* Arched twin rope handles */}
      {[-0.025, 0.025].map((hz) => (
        <mesh key={`handle_${hz}`} position={[0, 0.095, hz]} raycast={NOOP_RAYCAST}>
          <torusGeometry args={[0.036, 0.006, 6, 12, Math.PI]} />
          <meshStandardMaterial color="#FFF3E0" roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

function PickupWheel({
  position,
  wheelRef,
}: {
  position: [number, number, number];
  wheelRef: (el: THREE.Group | null) => void;
}) {
  return (
    <group ref={wheelRef} position={position}>
      {/* Rubber off-road tire */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow raycast={NOOP_RAYCAST}>
        <cylinderGeometry args={[0.26, 0.26, 0.18, 22]} />
        <meshStandardMaterial color="#1F2229" roughness={0.86} metalness={0.08} />
      </mesh>
      {/* Recessed dark alloy rim hub */}
      <mesh rotation={[Math.PI / 2, 0, 0]} raycast={NOOP_RAYCAST}>
        <cylinderGeometry args={[0.165, 0.165, 0.186, 16]} />
        <meshStandardMaterial color="#2C303A" roughness={0.42} metalness={0.55} />
      </mesh>
      {/* Machined 5-spoke silver alloy pattern */}
      {[0, 1, 2, 3, 4].map((spokeIdx) => {
        const angle = (spokeIdx / 5) * Math.PI * 2;
        return (
          <mesh
            key={`spoke_${spokeIdx}`}
            position={[Math.cos(angle) * 0.075, Math.sin(angle) * 0.075, 0]}
            rotation={[0, 0, angle]}
            raycast={NOOP_RAYCAST}
          >
            <boxGeometry args={[0.145, 0.034, 0.194]} />
            <meshStandardMaterial color="#E5E7EB" metalness={0.82} roughness={0.2} />
          </mesh>
        );
      })}
      {/* Chrome center cap */}
      <mesh rotation={[Math.PI / 2, 0, 0]} raycast={NOOP_RAYCAST}>
        <cylinderGeometry args={[0.048, 0.048, 0.198, 12]} />
        <meshStandardMaterial color="#F3F4F6" metalness={0.88} roughness={0.18} />
      </mesh>
    </group>
  );
}

export const CourtyardDeliveryTruck3D = memo(function CourtyardDeliveryTruck3D() {
  const gamePhase = useWorkshopStore((s) => s.gamePhase);
  const sceneArea = useWorkshopStore((s) => s.sceneArea);

  const deliveryRef = useRef<DeliverySharedState>(createInitialDeliveryState());
  const truckGroupRef = useRef<THREE.Group>(null);
  const wheelRefs = useRef<(THREE.Group | null)[]>([]);
  const bedBagRefs = useRef<(THREE.Group | null)[]>([]);
  const reverseLightMatRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);

  const doorLogoTex = useMemo(() => getDoorLogoTexture(), []);

  useEffect(() => {
    return () => {
      doorLogoTex?.dispose();
    };
  }, [doorLogoTex]);

  useEffect(() => {
    if (gamePhase === 'playing' && sceneArea === 'courtyard') {
      deliveryRef.current = createInitialDeliveryState();
    }
  }, [gamePhase, sceneArea]);

  // Vibrant glossy Miyako Orange body paint
  const orangePaintMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#F97316',
        roughness: 0.2,
        metalness: 0.24,
        clearcoat: 0.95,
        clearcoatRoughness: 0.14,
      }),
    []
  );

  useEffect(() => {
    return () => {
      orangePaintMat.dispose();
    };
  }, [orangePaintMat]);

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);
    const d = deliveryRef.current;
    d.phaseElapsed += dt;

    if (d.phase === 'driving_away') {
      d.truckSpeed = Math.min(4.4, d.truckSpeed + dt * 2.0);
      d.truckX -= d.truckSpeed * dt;
      d.wheelAngle += (d.truckSpeed * dt) / 0.26;

      if (d.truckX <= TRUCK_EXIT_X) {
        d.phase = 'away';
        d.phaseElapsed = 0;
        d.truckSpeed = 0;
        d.loadedBags = 0;
      }
    } else if (d.phase === 'away') {
      if (d.phaseElapsed >= 11.5) {
        d.phase = 'reversing_back';
        d.phaseElapsed = 0;
        d.truckX = TRUCK_REVERSE_START_X;
        d.truckSpeed = 3.2;
      }
    } else if (d.phase === 'reversing_back') {
      const remaining = TRUCK_PARK_X - d.truckX;
      if (remaining <= 0.04) {
        d.truckX = TRUCK_PARK_X;
        d.truckSpeed = 0;
        d.phase = 'exiting_cab';
        d.phaseElapsed = 0;
        d.hoangX = TRUCK_CAB_DOOR_POS[0];
        d.hoangZ = TRUCK_CAB_DOOR_POS[1];
        d.hoangRotY = -Math.PI / 2;
        d.hoangOpacity = 1;
        d.hoangVisible = true;
      } else {
        // Gentle smooth deceleration while reversing back into the parking spot
        d.truckSpeed = THREE.MathUtils.clamp(remaining * 1.25, 0.85, 3.4);
        d.truckX += Math.min(remaining, d.truckSpeed * dt);
        d.wheelAngle -= (d.truckSpeed * dt) / 0.26;
      }
    }

    if (truckGroupRef.current) {
      truckGroupRef.current.visible = d.phase !== 'away';
      truckGroupRef.current.position.set(d.truckX, SIDEWALK_Y, TRUCK_Z);
    }

    // Keep dynamic collision & jump-platform hitbox synced with the pickup truck
    motionBridge.deliveryTruck.active = d.phase !== 'away';
    motionBridge.deliveryTruck.x = d.truckX;
    motionBridge.deliveryTruck.z = TRUCK_Z;
    motionBridge.deliveryTruck.y = SIDEWALK_Y;

    for (let i = 0; i < 4; i++) {
      const wheel = wheelRefs.current[i];
      if (wheel) {
        wheel.rotation.z = d.wheelAngle;
      }
    }

    // Highlight white reverse backup lights whenever truck is reversing into the spot
    const reverseEmissive = d.phase === 'reversing_back' ? 2.4 : 0.15;
    for (let i = 0; i < 2; i++) {
      const mat = reverseLightMatRefs.current[i];
      if (mat) {
        mat.emissiveIntensity = reverseEmissive;
      }
    }

    for (let i = 0; i < TOTAL_BAGS; i++) {
      const bedBag = bedBagRefs.current[i];
      if (bedBag) {
        bedBag.visible = i < d.loadedBags;
      }
    }
  });

  return (
    <group>
      {/* Glossy Orange Mazda BT-50 Style Pickup Truck facing LEFT (-X) */}
      <group ref={truckGroupRef} position={[TRUCK_PARK_X, SIDEWALK_Y, TRUCK_Z]}>
        {/* Lower chassis / underbody frame */}
        <mesh position={[0.02, 0.34, 0]} castShadow raycast={NOOP_RAYCAST}>
          <boxGeometry args={[3.22, 0.14, 1.18]} />
          <meshStandardMaterial color="#181A20" roughness={0.85} />
        </mesh>

        {/* Sculpted Front Hood & Front Bumper Block (-X front) */}
        <mesh
          position={[-1.16, 0.62, 0]}
          material={orangePaintMat}
          castShadow
          receiveShadow
          raycast={NOOP_RAYCAST}
        >
          <boxGeometry args={[0.96, 0.44, 1.32]} />
        </mesh>
        {/* Subtle downward hood slope cowl */}
        <mesh
          position={[-1.08, 0.85, 0]}
          rotation={[0, 0, 0.08]}
          material={orangePaintMat}
          castShadow
          raycast={NOOP_RAYCAST}
        >
          <boxGeometry args={[0.9, 0.08, 1.24]} />
        </mesh>

        {/* Crew Cab Body & Roof */}
        <mesh
          position={[-0.22, 0.64, 0]}
          material={orangePaintMat}
          castShadow
          receiveShadow
          raycast={NOOP_RAYCAST}
        >
          <boxGeometry args={[1.18, 0.48, 1.34]} />
        </mesh>
        {/* Upper Greenhouse Cabin */}
        <mesh
          position={[-0.14, 1.04, 0]}
          material={orangePaintMat}
          castShadow
          receiveShadow
          raycast={NOOP_RAYCAST}
        >
          <boxGeometry args={[1.04, 0.4, 1.22]} />
        </mesh>
        {/* Angled Windshield Trim */}
        <mesh
          position={[-0.68, 1.0, 0]}
          rotation={[0, 0, -0.52]}
          raycast={NOOP_RAYCAST}
        >
          <boxGeometry args={[0.08, 0.44, 1.16]} />
          <meshStandardMaterial color="#202835" roughness={0.12} metalness={0.55} />
        </mesh>
        {/* Tinted Side Windows + Glossy Black B-Pillar */}
        {[-0.615, 0.615].map((wz, sideIdx) => (
          <group key={`cab_glass_${sideIdx}`} position={[-0.14, 1.03, wz]}>
            <mesh raycast={NOOP_RAYCAST}>
              <boxGeometry args={[0.92, 0.28, 0.02]} />
              <meshStandardMaterial color="#1E293B" roughness={0.1} metalness={0.6} />
            </mesh>
            <mesh position={[0.02, 0, wz > 0 ? 0.008 : -0.008]} raycast={NOOP_RAYCAST}>
              <boxGeometry args={[0.08, 0.32, 0.022]} />
              <meshStandardMaterial color="#111318" roughness={0.35} />
            </mesh>
          </group>
        ))}

        {/* Sporty Sail-Plane Roll Bar behind cab connecting to cargo rails */}
        {[-0.59, 0.59].map((sz, i) => (
          <mesh
            key={`sail_${i}`}
            position={[0.48, 0.99, sz]}
            rotation={[0, 0, -0.45]}
            material={orangePaintMat}
            castShadow
            raycast={NOOP_RAYCAST}
          >
            <boxGeometry args={[0.38, 0.34, 0.14]} />
          </mesh>
        ))}

        {/* Open Cargo Bed Sides & Tailgate (+X rear, recessed dark cargo bay) */}
        {[-0.61, 0.61].map((bz, i) => (
          <group key={`bed_wall_${i}`}>
            <mesh
              position={[0.98, 0.64, bz]}
              material={orangePaintMat}
              castShadow
              receiveShadow
              raycast={NOOP_RAYCAST}
            >
              <boxGeometry args={[1.32, 0.46, 0.12]} />
            </mesh>
            {/* Silver beltline trim stripe */}
            <mesh position={[0.98, 0.78, bz > 0 ? bz + 0.062 : bz - 0.062]} raycast={NOOP_RAYCAST}>
              <boxGeometry args={[1.28, 0.025, 0.012]} />
              <meshStandardMaterial color="#E5E7EB" metalness={0.78} roughness={0.22} />
            </mesh>
          </group>
        ))}
        {/* Dark Recessed Cargo Bed Floor */}
        <mesh position={[0.96, 0.44, 0]} receiveShadow raycast={NOOP_RAYCAST}>
          <boxGeometry args={[1.28, 0.06, 1.1]} />
          <meshStandardMaterial color="#1E242D" roughness={0.88} />
        </mesh>
        {/* Front Bed Bulkhead behind cab */}
        <mesh position={[0.36, 0.64, 0]} raycast={NOOP_RAYCAST}>
          <boxGeometry args={[0.08, 0.44, 1.12]} />
          <meshStandardMaterial color="#1E242D" roughness={0.85} />
        </mesh>
        {/* Tailgate + Chrome Handle, Center Emblem, Taillights & Reverse Backup Lights */}
        <mesh
          position={[1.6, 0.64, 0]}
          material={orangePaintMat}
          castShadow
          receiveShadow
          raycast={NOOP_RAYCAST}
        >
          <boxGeometry args={[0.1, 0.46, 1.32]} />
        </mesh>
        <mesh position={[1.655, 0.72, 0]} raycast={NOOP_RAYCAST}>
          <boxGeometry args={[0.025, 0.045, 0.16]} />
          <meshStandardMaterial color="#E5E7EB" metalness={0.85} roughness={0.2} />
        </mesh>
        <mesh position={[1.655, 0.58, 0]} rotation={[0, 0, Math.PI / 2]} raycast={NOOP_RAYCAST}>
          <cylinderGeometry args={[0.055, 0.055, 0.02, 14]} />
          <meshStandardMaterial color="#E5E7EB" metalness={0.88} roughness={0.18} />
        </mesh>
        {/* Bright Chrome Rear Bumper Bar */}
        <mesh position={[1.64, 0.36, 0]} castShadow raycast={NOOP_RAYCAST}>
          <boxGeometry args={[0.14, 0.11, 1.34]} />
          <meshStandardMaterial color="#D1D5DB" metalness={0.86} roughness={0.2} />
        </mesh>
        {/* Taillights + Reverse Backup Lamps */}
        {[-0.56, 0.56].map((tz, i) => (
          <group key={`taillight_${i}`}>
            <mesh position={[1.64, 0.73, tz]} raycast={NOOP_RAYCAST}>
              <boxGeometry args={[0.05, 0.11, 0.16]} />
              <meshStandardMaterial
                color="#EF4444"
                emissive="#DC2626"
                emissiveIntensity={1.6}
                roughness={0.2}
              />
            </mesh>
            <mesh position={[1.642, 0.635, tz]} raycast={NOOP_RAYCAST}>
              <boxGeometry args={[0.048, 0.06, 0.14]} />
              <meshStandardMaterial
                ref={(el) => {
                  reverseLightMatRefs.current[i] = el;
                }}
                color="#F8FAFC"
                emissive="#FFFBEB"
                emissiveIntensity={0.15}
                roughness={0.18}
              />
            </mesh>
          </group>
        ))}

        {/* BT-50 Front Grille, Chrome U-Bar, Emblem, Headlights & Fog Lights (-X face) */}
        <mesh position={[-1.645, 0.62, 0]} raycast={NOOP_RAYCAST}>
          <boxGeometry args={[0.04, 0.24, 0.62]} />
          <meshStandardMaterial color="#18181B" roughness={0.5} metalness={0.3} />
        </mesh>
        <mesh position={[-1.655, 0.5, 0]} raycast={NOOP_RAYCAST}>
          <boxGeometry args={[0.04, 0.032, 0.66]} />
          <meshStandardMaterial color="#E5E7EB" metalness={0.88} roughness={0.18} />
        </mesh>
        <mesh position={[-1.665, 0.62, 0]} rotation={[0, 0, Math.PI / 2]} raycast={NOOP_RAYCAST}>
          <cylinderGeometry args={[0.058, 0.058, 0.02, 14]} />
          <meshStandardMaterial color="#F3F4F6" metalness={0.9} roughness={0.15} />
        </mesh>
        {/* Warm Glowing Headlights */}
        {[-0.5, 0.5].map((hz, i) => (
          <group key={`headlight_${i}`}>
            <mesh position={[-1.63, 0.66, hz]} raycast={NOOP_RAYCAST}>
              <boxGeometry args={[0.06, 0.13, 0.24]} />
              <meshStandardMaterial
                color="#FFFBEB"
                emissive="#FDE68A"
                emissiveIntensity={2.1}
                roughness={0.12}
              />
            </mesh>
            <mesh position={[-1.64, 0.45, hz]} raycast={NOOP_RAYCAST}>
              <cylinderGeometry args={[0.038, 0.038, 0.04, 12]} />
              <meshStandardMaterial
                color="#FFF7ED"
                emissive="#FDE68A"
                emissiveIntensity={1.4}
              />
            </mesh>
          </group>
        ))}
        {/* Subtle Warm Forward Headlight Glow */}
        <pointLight
          position={[-2.15, 0.65, 0]}
          color="#FFE8A8"
          intensity={1.1}
          distance={5.5}
          decay={2}
        />

        {/* Chrome Side Mirrors, Door Handles & Tubular Running Boards */}
        {[-0.68, 0.68].map((sz, i) => {
          const sign = sz > 0 ? 1 : -1;
          return (
            <group key={`side_trim_${i}`}>
              <mesh position={[-0.66, 0.92, sign * 0.72]} raycast={NOOP_RAYCAST}>
                <boxGeometry args={[0.1, 0.09, 0.12]} />
                <meshStandardMaterial color="#E5E7EB" metalness={0.86} roughness={0.18} />
              </mesh>
              <mesh position={[-0.36, 0.75, sign * 0.678]} raycast={NOOP_RAYCAST}>
                <boxGeometry args={[0.1, 0.028, 0.025]} />
                <meshStandardMaterial color="#E5E7EB" metalness={0.85} roughness={0.2} />
              </mesh>
              <mesh position={[0.08, 0.75, sign * 0.678]} raycast={NOOP_RAYCAST}>
                <boxGeometry args={[0.1, 0.028, 0.025]} />
                <meshStandardMaterial color="#E5E7EB" metalness={0.85} roughness={0.2} />
              </mesh>
              <mesh position={[-0.18, 0.23, sign * 0.7]} castShadow raycast={NOOP_RAYCAST}>
                <boxGeometry args={[1.38, 0.045, 0.12]} />
                <meshStandardMaterial color="#D1D5DB" metalness={0.78} roughness={0.25} />
              </mesh>
            </group>
          );
        })}

        {/* Red Cursive "Miyako Home" Decal on Both Orange Side Doors */}
        {doorLogoTex && (
          <>
            <mesh position={[-0.14, 0.59, 0.675]} raycast={NOOP_RAYCAST}>
              <planeGeometry args={[1.05, 0.33]} />
              <meshBasicMaterial map={doorLogoTex} transparent depthWrite={false} />
            </mesh>
            <mesh position={[-0.14, 0.59, -0.675]} rotation={[0, Math.PI, 0]} raycast={NOOP_RAYCAST}>
              <planeGeometry args={[1.05, 0.33]} />
              <meshBasicMaterial map={doorLogoTex} transparent depthWrite={false} />
            </mesh>
          </>
        )}

        {/* 4 Spinning Alloy Wheels */}
        <PickupWheel position={[-1.06, 0.26, 0.66]} wheelRef={(el) => (wheelRefs.current[0] = el)} />
        <PickupWheel position={[-1.06, 0.26, -0.66]} wheelRef={(el) => (wheelRefs.current[1] = el)} />
        <PickupWheel position={[1.04, 0.26, 0.66]} wheelRef={(el) => (wheelRefs.current[2] = el)} />
        <PickupWheel position={[1.04, 0.26, -0.66]} wheelRef={(el) => (wheelRefs.current[3] = el)} />

        {/* 6 Orange Miyako Paper Bags Stacked Evenly Inside the Pickup Bed */}
        {TRUCK_BAG_SLOTS.map((slot, idx) => (
          <group
            key={`bed_bag_${idx}`}
            ref={(el) => {
              bedBagRefs.current[idx] = el;
            }}
            visible={false}
          >
            <OrangePaperBag
              position={slot}
              rotationY={(idx % 2 === 0 ? 1 : -1) * 0.06}
            />
          </group>
        ))}
      </group>

      {/* Mascot "Hoàng" wearing the black Mascot_Guide outfit */}
      <Suspense fallback={null}>
        <HoangDeliveryMascot deliveryRef={deliveryRef} />
      </Suspense>
    </group>
  );
});

function walkStepToward(
  d: DeliverySharedState,
  targetX: number,
  targetZ: number,
  speed: number,
  dt: number,
  arrivalThreshold = 0.12
): boolean {
  const dx = targetX - d.hoangX;
  const dz = targetZ - d.hoangZ;
  const dist = Math.hypot(dx, dz);

  if (dist <= arrivalThreshold) {
    d.hoangX = targetX;
    d.hoangZ = targetZ;
    return true;
  }

  d.hoangX += (dx / dist) * Math.min(dist, speed * dt);
  d.hoangZ += (dz / dist) * Math.min(dist, speed * dt);

  const desiredYaw = Math.atan2(dx, dz);
  let diff = desiredYaw - d.hoangRotY;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  d.hoangRotY += diff * Math.min(1, dt * 8);
  return false;
}

function HoangDeliveryMascot({
  deliveryRef,
}: {
  deliveryRef: React.MutableRefObject<DeliverySharedState>;
}) {
  const { scene, animations } = useGLTF(GUIDE_MODEL_URL);
  const clonedScene = useMemo(() => cloneSkeleton(scene), [scene]);
  const rootRef = useRef<THREE.Group>(null);
  const modelRef = useRef<THREE.Group>(null);
  const heldBagRef = useRef<THREE.Group>(null);
  const labelRef = useRef<HTMLDivElement>(null);

  const [animMode, setAnimMode] = useState<'idle' | 'walk'>('walk');
  const [labelVisible, setLabelVisible] = useState(true);

  const armRig = useMemo(() => {
    const upperL = clonedScene.getObjectByName('UpperArm_L') ?? null;
    const upperR = clonedScene.getObjectByName('UpperArm_R') ?? null;
    const foreL = clonedScene.getObjectByName('ForeArm_L') ?? null;
    const foreR = clonedScene.getObjectByName('ForeArm_R') ?? null;
    const handL = clonedScene.getObjectByName('Hand_L') ?? null;
    const handR = clonedScene.getObjectByName('Hand_R') ?? null;
    return {
      upperL,
      upperR,
      foreL,
      foreR,
      handL,
      handR,
      restUpperL: upperL ? upperL.quaternion.clone() : new THREE.Quaternion(),
      restUpperR: upperR ? upperR.quaternion.clone() : new THREE.Quaternion(),
      restForeL: foreL ? foreL.quaternion.clone() : new THREE.Quaternion(),
      restForeR: foreR ? foreR.quaternion.clone() : new THREE.Quaternion(),
    };
  }, [clonedScene]);

  const carryBlendRef = useRef(1);
  const scratchRef = useRef({
    axisX: new THREE.Vector3(1, 0, 0),
    axisY: new THREE.Vector3(0, 1, 0),
    axisZ: new THREE.Vector3(0, 0, 1),
    qPitch: new THREE.Quaternion(),
    qInwardY: new THREE.Quaternion(),
    qInwardZ: new THREE.Quaternion(),
    qDelta: new THREE.Quaternion(),
    qTarget: new THREE.Quaternion(),
    qElbow: new THREE.Quaternion(),
    handLPos: new THREE.Vector3(),
    handRPos: new THREE.Vector3(),
    midPos: new THREE.Vector3(),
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
    const walkAction = actions['Guide_Walk'] ?? Object.values(actions)[0];
    const idleAction = actions['Guide_Idle'] ?? Object.values(actions)[0];
    const target = animMode === 'walk' ? walkAction : idleAction;

    for (const act of Object.values(actions)) {
      if (act && act !== target && act.isRunning()) {
        act.fadeOut(0.18);
      }
    }
    if (target) {
      target.enabled = true;
      target
        .reset()
        .setLoop(THREE.LoopRepeat, Infinity)
        .setEffectiveWeight(1)
        .setEffectiveTimeScale(animMode === 'walk' ? 0.94 : 1.0)
        .fadeIn(0.18)
        .play();
    }
    return () => {
      target?.fadeOut(0.15);
    };
  }, [actions, animMode]);

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);
    const d = deliveryRef.current;

    if (selectTalkingNpc(useWorkshopStore.getState()) === 'hoang') {
      if (animMode !== 'idle') setAnimMode('idle');
      return;
    }

    if (d.phase === 'carrying_to_truck') {
      const wp = d.waypoints[d.waypointIdx];
      if (!wp) {
        d.phase = 'placing_bag';
        d.phaseElapsed = 0;
        if (animMode !== 'idle') setAnimMode('idle');
      } else {
        const arrived = walkStepToward(d, wp[0], wp[1], 1.32, dt);
        if (arrived) {
          d.waypointIdx += 1;
        }
        d.hoangOpacity =
          d.hoangZ < 1.72
            ? THREE.MathUtils.clamp((d.hoangZ - 0.95) / 0.77, 0, 1)
            : 1;
        if (animMode !== 'walk') setAnimMode('walk');
      }
      d.hoangVisible = true;
      if (!labelVisible) setLabelVisible(true);
    } else if (d.phase === 'placing_bag') {
      d.hoangOpacity = 1;
      // Face the truck bed calmly while gently setting the orange bag aboard
      const desiredYaw = -Math.PI / 2;
      let diff = desiredYaw - d.hoangRotY;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      d.hoangRotY += diff * Math.min(1, dt * 8);

      if (d.phaseElapsed >= 0.9) {
        d.carryingBag = false;
        d.loadedBags = Math.min(TOTAL_BAGS, d.loadedBags + 1);
        d.phaseElapsed = 0;
        if (d.loadedBags >= TOTAL_BAGS) {
          d.phase = 'boarding';
          if (animMode !== 'walk') setAnimMode('walk');
        } else {
          d.phase = 'returning_to_studio';
          d.waypoints = FROM_TRUCK_TO_STUDIO;
          d.waypointIdx = 0;
          if (animMode !== 'walk') setAnimMode('walk');
        }
      }
    } else if (d.phase === 'returning_to_studio') {
      const wp = d.waypoints[d.waypointIdx];
      if (!wp) {
        d.phase = 'fetching_in_studio';
        d.phaseElapsed = 0;
        d.hoangVisible = false;
        d.hoangOpacity = 0;
        if (animMode !== 'idle') setAnimMode('idle');
        if (labelVisible) setLabelVisible(false);
      } else {
        const arrived = walkStepToward(d, wp[0], wp[1], 1.38, dt);
        if (arrived) {
          d.waypointIdx += 1;
        }
        d.hoangOpacity =
          d.hoangZ < 1.72
            ? THREE.MathUtils.clamp((d.hoangZ - 0.95) / 0.77, 0, 1)
            : 1;
        if (animMode !== 'walk') setAnimMode('walk');
      }
    } else if (d.phase === 'fetching_in_studio') {
      d.hoangVisible = false;
      d.hoangOpacity = 0;
      if (d.phaseElapsed >= 1.35) {
        // Exit Studio carrying the next orange paper bag toward the orange pickup
        d.phase = 'carrying_to_truck';
        d.phaseElapsed = 0;
        d.carryingBag = true;
        d.hoangX = STUDIO_DOOR_POS[0];
        d.hoangZ = STUDIO_DOOR_POS[1];
        d.hoangRotY = 0;
        d.hoangOpacity = 0;
        d.hoangVisible = true;
        d.waypoints = FROM_STUDIO_TO_TRUCK;
        d.waypointIdx = 0;
        if (animMode !== 'walk') setAnimMode('walk');
        if (!labelVisible) setLabelVisible(true);
      }
    } else if (d.phase === 'boarding') {
      d.hoangOpacity = 1;
      const arrived = walkStepToward(
        d,
        TRUCK_CAB_DOOR_POS[0],
        TRUCK_CAB_DOOR_POS[1],
        1.45,
        dt,
        0.15
      );
      if (arrived) {
        d.hoangVisible = false;
        d.phase = 'driving_away';
        d.phaseElapsed = 0;
        d.truckSpeed = 0.55;
        if (animMode !== 'idle') setAnimMode('idle');
        if (labelVisible) setLabelVisible(false);
      }
    } else if (d.phase === 'exiting_cab') {
      d.hoangVisible = true;
      d.carryingBag = false;
      d.hoangOpacity = 1;
      if (!labelVisible) setLabelVisible(true);
      if (animMode !== 'idle') setAnimMode('idle');

      // Brief pause after stepping out of the reversed pickup, then walk back into the Studio
      if (d.phaseElapsed >= 0.65) {
        d.phase = 'returning_to_studio';
        d.phaseElapsed = 0;
        d.waypoints = FROM_CAB_TO_STUDIO;
        d.waypointIdx = 0;
        if (animMode !== 'walk') setAnimMode('walk');
      }
    } else {
      d.hoangVisible = false;
      d.hoangOpacity = 0;
      if (labelVisible) setLabelVisible(false);
    }

    const alpha = d.hoangVisible ? d.hoangOpacity : 0;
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
      const groundY = d.hoangZ > 12.1 ? SIDEWALK_Y : 0;
      rootRef.current.position.set(d.hoangX, groundY, d.hoangZ);
      rootRef.current.rotation.y = d.hoangRotY;
    }

    motionBridge.courtyardMascots.hoang.active = alpha > 0.25;
    motionBridge.courtyardMascots.hoang.x = d.hoangX;
    motionBridge.courtyardMascots.hoang.z = d.hoangZ;

    // Two-handed carrying arm pose + clasp bag directly between Hand_L and Hand_R
    const wantCarry = d.hoangVisible && d.carryingBag;
    carryBlendRef.current = THREE.MathUtils.lerp(
      carryBlendRef.current,
      wantCarry ? 1 : 0,
      Math.min(1, dt * 10)
    );

    const { upperL, upperR, foreL, foreR, handL, handR, restUpperL, restUpperR, restForeL, restForeR } =
      armRig;
    const {
      axisX,
      axisY,
      axisZ,
      qPitch,
      qInwardY,
      qInwardZ,
      qDelta,
      qTarget,
      qElbow,
      handLPos,
      handRPos,
      midPos,
    } = scratchRef.current;

    if (carryBlendRef.current > 0.005 && upperL && upperR) {
      const w = carryBlendRef.current;
      // Left arm reaches forward (-X pitch) and inward (-Y, -Z)
      qInwardY.setFromAxisAngle(axisY, -0.56);
      qPitch.setFromAxisAngle(axisX, -1.18);
      qInwardZ.setFromAxisAngle(axisZ, -0.45);
      qDelta.copy(qInwardY).multiply(qPitch).multiply(qInwardZ);
      qTarget.copy(qDelta).multiply(restUpperL);
      upperL.quaternion.slerp(qTarget, w);

      // Right arm reaches forward (-X pitch) and inward (+Y, +Z)
      qInwardY.setFromAxisAngle(axisY, 0.56);
      qPitch.setFromAxisAngle(axisX, -1.18);
      qInwardZ.setFromAxisAngle(axisZ, 0.45);
      qDelta.copy(qInwardY).multiply(qPitch).multiply(qInwardZ);
      qTarget.copy(qDelta).multiply(restUpperR);
      upperR.quaternion.slerp(qTarget, w);

      if (foreL && foreR) {
        qElbow.setFromAxisAngle(axisX, -0.22);
        qTarget.copy(restForeL).multiply(qElbow);
        foreL.quaternion.slerp(qTarget, w * 0.7);
        qTarget.copy(restForeR).multiply(qElbow);
        foreR.quaternion.slerp(qTarget, w * 0.7);
      }
    }

    if (heldBagRef.current) {
      heldBagRef.current.visible = wantCarry && alpha > 0.02;
      if (heldBagRef.current.visible) {
        heldBagRef.current.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (!mesh.isMesh || !mesh.material) return;
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const mat of mats) {
            if (mat.transparent !== isTrans) {
              mat.transparent = isTrans;
              mat.needsUpdate = true;
            }
            mat.opacity = alpha;
            mat.depthWrite = alpha > 0.65;
          }
        });
      }
      if (wantCarry && rootRef.current && handL && handR) {
        rootRef.current.updateMatrixWorld(true);
        handL.getWorldPosition(handLPos);
        handR.getWorldPosition(handRPos);
        midPos.copy(handLPos).add(handRPos).multiplyScalar(0.5);
        rootRef.current.worldToLocal(midPos);
        heldBagRef.current.position.set(midPos.x, midPos.y - 0.025, midPos.z + 0.01);
      }
    }
  });

  return (
    <group ref={rootRef} position={[0, 0, 7.4]}>
      <group ref={modelRef} scale={0.9}>
        <primitive object={clonedScene} />
      </group>

      {/* Orange Miyako paper bag clasped snugly between Hoàng's two hands */}
      <group ref={heldBagRef} position={[0, 0.46, 0.28]} visible={false}>
        <OrangePaperBag position={[0, 0, 0]} scale={1.24} />
      </group>

      {labelVisible && (
        <Html position={[0, 1.56, 0]} center zIndexRange={[2, 0]}>
          <div
            ref={labelRef}
            className="pointer-events-none whitespace-nowrap rounded-full bg-[#1C1626]/85 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-200 border border-amber-300/35 shadow-sm"
          >
            Hoàng
          </div>
        </Html>
      )}
    </group>
  );
}
