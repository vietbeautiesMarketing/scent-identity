import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { memo, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { soundEngine } from '../../../audio/soundEngine';
import { motionBridge } from '../../../state/motionBridge';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { selectTalkingNpc } from '../../../store/storySlice';

const NOOP_RAYCAST: THREE.Object3D['raycast'] = () => null;

const CHI_NHI_CHAIR_YAW = 1.25;
const CHI_NHI_LAP_POS: [number, number] = [-5.70, 7.37];
const CHI_NHI_LAP_BASE_Y = 0.49;
const BOT_CHAIR_APPROACH: [number, number] = [-5.28, 7.48];
const BOT_START_POS: [number, number] = [-5.25, 8.15];

// Collision-free stroll loop strictly outside the Koi pond (garden_bed_left X:-5.4..-1.72, Z:3.75..9.45)
const BOT_ROAM_WAYPOINTS: [number, number][] = [
  [-5.32, 7.85],
  [-5.32, 3.3],
  [-1.35, 3.3],
  [-1.35, 7.6],
  [-1.35, 9.85],
  [-5.32, 9.85],
];

type BotPhase =
  | 'walk_to_chi_nhi'
  | 'jump_onto_lap'
  | 'on_lap'
  | 'jump_off_lap'
  | 'roaming'
  | 'rest_grass';

export interface BotCatModelProps {
  isWalking: boolean;
  isCurled: boolean;
  isPurring?: boolean;
}

/** Sculpted creamy-white & ginger domestic cat (Bột) reusable in both courtyard and dialogue portrait. */
export function BotCatModel({
  isWalking,
  isCurled,
  isPurring = false,
}: BotCatModelProps) {
  const bodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const tailGroupRef = useRef<THREE.Group>(null);
  const tailTipRef = useRef<THREE.Group>(null);
  const legRefs = useRef<(THREE.Group | null)[]>([]);

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta);
    const t = state.clock.elapsedTime;

    if (bodyRef.current) {
      const targetBodyY = isCurled
        ? 0.088
        : isWalking
          ? 0.15 + Math.abs(Math.sin(t * 9.5)) * 0.012
          : 0.145;
      bodyRef.current.position.y = THREE.MathUtils.lerp(
        bodyRef.current.position.y,
        targetBodyY,
        Math.min(1, dt * 10)
      );

      const purrScale = isPurring ? 1 + Math.sin(t * 3.8) * 0.022 : 1;
      const targetSy = (isCurled ? 0.88 : 1) * purrScale;
      const targetSx = (isCurled ? 1.07 : 1) * purrScale;
      bodyRef.current.scale.set(
        THREE.MathUtils.lerp(bodyRef.current.scale.x, targetSx, Math.min(1, dt * 8)),
        THREE.MathUtils.lerp(bodyRef.current.scale.y, targetSy, Math.min(1, dt * 8)),
        THREE.MathUtils.lerp(bodyRef.current.scale.z, isCurled ? 1.04 : 1, Math.min(1, dt * 8))
      );
    }

    if (headRef.current) {
      const targetHeadPitch = isCurled ? 0.24 + Math.sin(t * 2.2) * 0.04 : Math.sin(t * 1.4) * 0.03;
      const targetHeadYaw = isCurled ? -0.18 + Math.sin(t * 1.5) * 0.05 : Math.sin(t * 0.9) * 0.08;
      headRef.current.rotation.x = THREE.MathUtils.lerp(
        headRef.current.rotation.x,
        targetHeadPitch,
        Math.min(1, dt * 7)
      );
      headRef.current.rotation.y = THREE.MathUtils.lerp(
        headRef.current.rotation.y,
        targetHeadYaw,
        Math.min(1, dt * 7)
      );
    }

    if (tailGroupRef.current) {
      const targetYaw = isCurled
        ? -0.95 + Math.sin(t * 2.3) * 0.14
        : Math.sin(t * (isWalking ? 5.2 : 2.1)) * 0.26;
      const targetPitch = isCurled ? -0.18 : 0.32 + Math.sin(t * 2.8) * 0.08;
      tailGroupRef.current.rotation.y = THREE.MathUtils.lerp(
        tailGroupRef.current.rotation.y,
        targetYaw,
        Math.min(1, dt * 8)
      );
      tailGroupRef.current.rotation.x = THREE.MathUtils.lerp(
        tailGroupRef.current.rotation.x,
        targetPitch,
        Math.min(1, dt * 8)
      );
    }
    if (tailTipRef.current) {
      tailTipRef.current.rotation.y = isCurled
        ? -0.45 + Math.sin(t * 3.1) * 0.18
        : Math.sin(t * 4.5 - 0.6) * 0.2;
    }

    const stride = isWalking ? Math.sin(t * 9.5) * 0.42 : 0;
    const legs: Array<[number, number, number]> = isCurled
      ? [
          [-1.25, -0.042, 0.12],
          [-1.25, -0.042, -0.12],
          [-0.95, -0.048, 0.08],
          [-0.95, -0.048, -0.08],
        ]
      : [
          [stride, -0.045, 0],
          [-stride, -0.045, 0],
          [-stride, -0.045, 0],
          [stride, -0.045, 0],
        ];
    for (let i = 0; i < 4; i++) {
      const leg = legRefs.current[i];
      if (!leg) continue;
      leg.rotation.x = THREE.MathUtils.lerp(leg.rotation.x, legs[i][0], Math.min(1, dt * 11));
      leg.position.y = THREE.MathUtils.lerp(leg.position.y, legs[i][1], Math.min(1, dt * 11));
      leg.rotation.z = THREE.MathUtils.lerp(leg.rotation.z, legs[i][2], Math.min(1, dt * 11));
    }
  });

  return (
    <group>
      <group ref={bodyRef} position={[0, 0.145, 0]}>
        {/* Plump creamy-white domestic shorthair torso */}
        <mesh scale={[0.92, 0.84, 1.48]} castShadow receiveShadow raycast={NOOP_RAYCAST}>
          <sphereGeometry args={[0.105, 20, 16]} />
          <meshStandardMaterial color="#F7F4ED" roughness={0.86} />
        </mesh>

        {/* Soft rounded hip haunches */}
        <mesh position={[0, -0.005, -0.075]} scale={[1.02, 0.9, 1.05]} castShadow raycast={NOOP_RAYCAST}>
          <sphereGeometry args={[0.095, 16, 12]} />
          <meshStandardMaterial color="#F4EFE5" roughness={0.86} />
        </mesh>

        {/* Cozy chest ruff */}
        <mesh position={[0, 0.01, 0.105]} scale={[0.92, 0.9, 0.85]} raycast={NOOP_RAYCAST}>
          <sphereGeometry args={[0.082, 14, 12]} />
          <meshStandardMaterial color="#FBF9F4" roughness={0.84} />
        </mesh>

        {/* Expressive domestic cat head */}
        <group ref={headRef} position={[0, 0.095, 0.145]}>
          {/* Slightly broad cheek-heavy feline skull */}
          <mesh scale={[1.06, 0.92, 0.98]} castShadow raycast={NOOP_RAYCAST}>
            <sphereGeometry args={[0.092, 20, 16]} />
            <meshStandardMaterial color="#F8F5EE" roughness={0.84} />
          </mesh>

          {/* Soft chubby cheeks */}
          <mesh position={[-0.042, -0.022, 0.045]} scale={[1.0, 0.85, 0.88]} raycast={NOOP_RAYCAST}>
            <sphereGeometry args={[0.042, 12, 10]} />
            <meshStandardMaterial color="#FAF8F2" roughness={0.85} />
          </mesh>
          <mesh position={[0.042, -0.022, 0.045]} scale={[1.0, 0.85, 0.88]} raycast={NOOP_RAYCAST}>
            <sphereGeometry args={[0.042, 12, 10]} />
            <meshStandardMaterial color="#FAF8F2" roughness={0.85} />
          </mesh>

          {/* Short cream muzzle & pink feline nose */}
          <mesh position={[0, -0.024, 0.078]} scale={[1.08, 0.82, 0.95]} raycast={NOOP_RAYCAST}>
            <sphereGeometry args={[0.036, 12, 10]} />
            <meshStandardMaterial color="#FCFBF8" roughness={0.82} />
          </mesh>
          <mesh position={[0, -0.012, 0.111]} scale={[1.2, 0.82, 0.8]} raycast={NOOP_RAYCAST}>
            <sphereGeometry args={[0.012, 10, 8]} />
            <meshStandardMaterial color="#E69AA6" roughness={0.55} />
          </mesh>

          {/* Signature symmetrical parted ginger-orange bangs ("mái bổ luống") */}
          <mesh
            position={[-0.042, 0.056, 0.032]}
            rotation={[0.24, -0.18, 0.28]}
            scale={[1.05, 0.56, 1.25]}
            raycast={NOOP_RAYCAST}
          >
            <sphereGeometry args={[0.039, 14, 10]} />
            <meshStandardMaterial color="#D48441" roughness={0.86} />
          </mesh>
          <mesh
            position={[0.042, 0.056, 0.032]}
            rotation={[0.24, 0.18, -0.28]}
            scale={[1.05, 0.56, 1.25]}
            raycast={NOOP_RAYCAST}
          >
            <sphereGeometry args={[0.039, 14, 10]} />
            <meshStandardMaterial color="#D48441" roughness={0.86} />
          </mesh>
          {/* Tiny ginger forehead freckle seen on right brow in reference photo */}
          <mesh position={[-0.014, 0.034, 0.078]} scale={[1, 1, 0.6]} raycast={NOOP_RAYCAST}>
            <sphereGeometry args={[0.0085, 8, 6]} />
            <meshStandardMaterial color="#C77434" roughness={0.88} />
          </mesh>

          {/* Left & Right pointed domestic ears with pink inner leather */}
          {[
            [-0.06, 0.078, -0.006, 0.36],
            [0.06, 0.078, -0.006, -0.36],
          ].map(([ex, ey, ez, rz], idx) => (
            <group
              key={`bot_ear_${idx}`}
              position={[ex, ey, ez]}
              rotation={[isCurled ? 0.22 : 0.14, idx === 0 ? -0.24 : 0.24, rz]}
            >
              <mesh castShadow raycast={NOOP_RAYCAST}>
                <coneGeometry args={[0.036, 0.075, 10]} />
                <meshStandardMaterial color="#F7F4ED" roughness={0.85} />
              </mesh>
              <mesh position={[0, -0.004, 0.013]} scale={[0.62, 0.72, 0.45]} raycast={NOOP_RAYCAST}>
                <coneGeometry args={[0.032, 0.062, 8]} />
                <meshStandardMaterial color="#EBB0BA" roughness={0.82} />
              </mesh>
            </group>
          ))}

          {/* Olive-hazel eyes when awake OR happy relaxed eyelids when curled/petted */}
          {!isCurled ? (
            <>
              {[-0.038, 0.038].map((ex, idx) => (
                <group
                  key={`bot_eye_${idx}`}
                  position={[ex, 0.004, 0.081]}
                  rotation={[0, idx === 0 ? -0.22 : 0.22, 0]}
                >
                  <mesh scale={[1.15, 0.9, 0.55]} raycast={NOOP_RAYCAST}>
                    <sphereGeometry args={[0.014, 10, 10]} />
                    <meshStandardMaterial color="#7C7742" roughness={0.35} />
                  </mesh>
                  <mesh position={[0, 0, 0.006]} scale={[0.42, 0.85, 0.4]} raycast={NOOP_RAYCAST}>
                    <sphereGeometry args={[0.009, 8, 8]} />
                    <meshStandardMaterial color="#16181C" roughness={0.2} />
                  </mesh>
                  <mesh position={[0.004, 0.004, 0.0085]} raycast={NOOP_RAYCAST}>
                    <sphereGeometry args={[0.0028, 6, 6]} />
                    <meshBasicMaterial color="#FFFFFF" />
                  </mesh>
                </group>
              ))}
            </>
          ) : (
            <>
              {[-0.038, 0.038].map((ex, idx) => (
                <mesh
                  key={`bot_sleep_eye_${idx}`}
                  position={[ex, 0.002, 0.084]}
                  rotation={[0.08, idx === 0 ? -0.22 : 0.22, idx === 0 ? 0.14 : -0.14]}
                  raycast={NOOP_RAYCAST}
                >
                  <boxGeometry args={[0.024, 0.0042, 0.006]} />
                  <meshStandardMaterial color="#3A2D26" roughness={0.8} />
                </mesh>
              ))}
            </>
          )}

          {/* Delicate whiskers */}
          {[-1, 1].map((side) =>
            [-0.018, -0.027].map((wy, wIdx) => (
              <mesh
                key={`whisker_${side}_${wIdx}`}
                position={[side * 0.068, wy, 0.072]}
                rotation={[0, side * -0.24, side * (wIdx === 0 ? 0.12 : -0.08)]}
                raycast={NOOP_RAYCAST}
              >
                <boxGeometry args={[0.056, 0.002, 0.002]} />
                <meshStandardMaterial color="#CFC6B8" roughness={0.7} />
              </mesh>
            ))
          )}
        </group>

        {/* 4 short creamy-white legs with soft pink paw pads underneath */}
        {[
          [-0.056, -0.045, 0.092],
          [0.056, -0.045, 0.092],
          [-0.062, -0.045, -0.095],
          [0.062, -0.045, -0.095],
        ].map(([lx, ly, lz], idx) => (
          <group
            key={`bot_leg_${idx}`}
            ref={(el) => {
              legRefs.current[idx] = el;
            }}
            position={[lx, ly, lz]}
          >
            <mesh position={[0, -0.045, 0]} castShadow raycast={NOOP_RAYCAST}>
              <capsuleGeometry args={[0.023, 0.062, 4, 8]} />
              <meshStandardMaterial color="#F6F3EC" roughness={0.86} />
            </mesh>
            <mesh position={[0, -0.082, 0.014]} scale={[1.05, 0.72, 1.25]} raycast={NOOP_RAYCAST}>
              <sphereGeometry args={[0.025, 10, 8]} />
              <meshStandardMaterial color="#FAF8F3" roughness={0.84} />
            </mesh>
            {/* Tiny pink toe bean */}
            <mesh position={[0, -0.092, 0.018]} scale={[0.9, 0.35, 0.9]} raycast={NOOP_RAYCAST}>
              <sphereGeometry args={[0.014, 8, 6]} />
              <meshStandardMaterial color="#EBB1BC" roughness={0.7} />
            </mesh>
          </group>
        ))}

        {/* Long warm ginger-orange tail (from reference photo 1) */}
        <group ref={tailGroupRef} position={[0, 0.02, -0.155]}>
          <mesh position={[0, 0.008, -0.048]} rotation={[Math.PI / 2 - 0.18, 0, 0]} castShadow raycast={NOOP_RAYCAST}>
            <capsuleGeometry args={[0.02, 0.085, 4, 10]} />
            <meshStandardMaterial color="#DE9A5C" roughness={0.85} />
          </mesh>
          <group ref={tailTipRef} position={[0, 0.018, -0.105]}>
            <mesh position={[0, 0.012, -0.052]} rotation={[Math.PI / 2 - 0.24, 0, 0]} castShadow raycast={NOOP_RAYCAST}>
              <capsuleGeometry args={[0.017, 0.095, 4, 10]} />
              <meshStandardMaterial color="#D68744" roughness={0.85} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}

/** Courtyard actor for Bột: strolls the safe garden and hops onto Chị Nhi's lap whenever she chills on the egg chair. */
export const BotCat3D = memo(function BotCat3D() {
  const rootRef = useRef<THREE.Group>(null);
  const [isWalking, setIsWalking] = useState(true);
  const [isCurled, setIsCurled] = useState(false);

  const stateRef = useRef<{
    phase: BotPhase;
    phaseElapsed: number;
    x: number;
    y: number;
    z: number;
    rotY: number;
    waypointIdx: number;
    jumpStartX: number;
    jumpStartY: number;
    jumpStartZ: number;
    jumpStartRotY: number;
  }>({
    phase: 'walk_to_chi_nhi',
    phaseElapsed: 0,
    x: BOT_START_POS[0],
    y: 0.05,
    z: BOT_START_POS[1],
    rotY: Math.PI,
    waypointIdx: 0,
    jumpStartX: BOT_START_POS[0],
    jumpStartY: 0.05,
    jumpStartZ: BOT_START_POS[1],
    jumpStartRotY: Math.PI,
  });

  useEffect(() => {
    motionBridge.courtyardMascots.bot = {
      active: true,
      x: BOT_START_POS[0],
      z: BOT_START_POS[1],
    };
    return () => {
      motionBridge.chiNhiState.botOnLap = false;
      motionBridge.courtyardMascots.bot.active = false;
    };
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);
    const nav = stateRef.current;
    const storeState = useWorkshopStore.getState();

    if (selectTalkingNpc(storeState) === 'bot') {
      if (isWalking) setIsWalking(false);
      if (nav.phase === 'on_lap') {
        nav.y = CHI_NHI_LAP_BASE_Y + motionBridge.eggChairBobY;
        if (rootRef.current) {
          rootRef.current.position.set(nav.x, nav.y, nav.z);
        }
      }
      return;
    }

    nav.phaseElapsed += dt;
    const chiNhiSitting = motionBridge.chiNhiState.sittingOnChair;

    const moveToward = (tx: number, tz: number, speed: number, turnRate = 9) => {
      const dx = tx - nav.x;
      const dz = tz - nav.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= 0.08) {
        nav.x = tx;
        nav.z = tz;
        return true;
      }
      nav.x += (dx / dist) * Math.min(dist, speed * dt);
      nav.z += (dz / dist) * Math.min(dist, speed * dt);
      const desiredYaw = Math.atan2(dx, dz);
      let diff = desiredYaw - nav.rotY;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      nav.rotY += diff * Math.min(1, dt * turnRate);
      return false;
    };

    if (nav.phase === 'walk_to_chi_nhi') {
      motionBridge.chiNhiState.botOnLap = false;
      if (!chiNhiSitting) {
        nav.phase = 'roaming';
        nav.phaseElapsed = 0;
        if (!isWalking) setIsWalking(true);
        if (isCurled) setIsCurled(false);
      } else {
        if (!isWalking) setIsWalking(true);
        if (isCurled) setIsCurled(false);

        // If on the east promenade across the pond, route safely north or south of garden_bed_left
        let targetX = BOT_CHAIR_APPROACH[0];
        let targetZ = BOT_CHAIR_APPROACH[1];
        if (nav.x > -4.5 && nav.z > 3.55 && nav.z < 9.55) {
          targetX = nav.x;
          targetZ = nav.z < 6.6 ? 3.3 : 9.85;
        } else if (nav.x > -4.5) {
          targetX = -5.32;
          targetZ = nav.z < 6.6 ? 3.3 : 9.85;
        }

        const reached = moveToward(targetX, targetZ, 1.38);
        nav.y = THREE.MathUtils.lerp(nav.y, 0.05, Math.min(1, dt * 10));

        if (reached && targetX === BOT_CHAIR_APPROACH[0] && targetZ === BOT_CHAIR_APPROACH[1]) {
          nav.phase = 'jump_onto_lap';
          nav.phaseElapsed = 0;
          nav.jumpStartX = nav.x;
          nav.jumpStartY = nav.y;
          nav.jumpStartZ = nav.z;
          nav.jumpStartRotY = nav.rotY;
          setIsWalking(false);
          setIsCurled(false);
        }
      }
    } else if (nav.phase === 'jump_onto_lap') {
      const duration = 0.52;
      const u = Math.min(1, nav.phaseElapsed / duration);
      const lapY = CHI_NHI_LAP_BASE_Y + motionBridge.eggChairBobY;
      nav.x = THREE.MathUtils.lerp(nav.jumpStartX, CHI_NHI_LAP_POS[0], u);
      nav.z = THREE.MathUtils.lerp(nav.jumpStartZ, CHI_NHI_LAP_POS[1], u);
      nav.y = THREE.MathUtils.lerp(nav.jumpStartY, lapY, u) + Math.sin(u * Math.PI) * 0.38;

      const targetLapYaw = CHI_NHI_CHAIR_YAW - 1.15;
      let diff = targetLapYaw - nav.jumpStartRotY;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      nav.rotY = nav.jumpStartRotY + diff * u;

      if (u >= 1) {
        nav.phase = 'on_lap';
        nav.phaseElapsed = 0;
        nav.x = CHI_NHI_LAP_POS[0];
        nav.z = CHI_NHI_LAP_POS[1];
        nav.y = lapY;
        nav.rotY = targetLapYaw;
        motionBridge.chiNhiState.botOnLap = true;
        setIsCurled(true);
        setIsWalking(false);
      }
    } else if (nav.phase === 'on_lap') {
      motionBridge.chiNhiState.botOnLap = true;
      nav.x = CHI_NHI_LAP_POS[0];
      nav.z = CHI_NHI_LAP_POS[1];
      nav.y = CHI_NHI_LAP_BASE_Y + motionBridge.eggChairBobY;
      nav.rotY = CHI_NHI_CHAIR_YAW - 1.15;

      if (!chiNhiSitting) {
        motionBridge.chiNhiState.botOnLap = false;
        nav.phase = 'jump_off_lap';
        nav.phaseElapsed = 0;
        nav.jumpStartX = nav.x;
        nav.jumpStartY = nav.y;
        nav.jumpStartZ = nav.z;
        nav.jumpStartRotY = nav.rotY;
        setIsCurled(false);
        setIsWalking(false);
      }
    } else if (nav.phase === 'jump_off_lap') {
      motionBridge.chiNhiState.botOnLap = false;
      const duration = 0.46;
      const u = Math.min(1, nav.phaseElapsed / duration);
      nav.x = THREE.MathUtils.lerp(nav.jumpStartX, BOT_CHAIR_APPROACH[0], u);
      nav.z = THREE.MathUtils.lerp(nav.jumpStartZ, BOT_CHAIR_APPROACH[1], u);
      nav.y = THREE.MathUtils.lerp(nav.jumpStartY, 0.05, u) + Math.sin(u * Math.PI) * 0.3;

      if (u >= 1) {
        nav.phase = 'roaming';
        nav.phaseElapsed = 0;
        nav.waypointIdx = 0;
        nav.y = 0.05;
        setIsWalking(true);
      }
    } else if (nav.phase === 'roaming') {
      motionBridge.chiNhiState.botOnLap = false;
      if (chiNhiSitting) {
        nav.phase = 'walk_to_chi_nhi';
        nav.phaseElapsed = 0;
      } else {
        if (!isWalking) setIsWalking(true);
        if (isCurled) setIsCurled(false);
        const wp = BOT_ROAM_WAYPOINTS[nav.waypointIdx];
        const reached = moveToward(wp[0], wp[1], 1.15, 7);
        nav.y = 0.05;
        if (reached) {
          nav.waypointIdx = (nav.waypointIdx + 1) % BOT_ROAM_WAYPOINTS.length;
          if (nav.waypointIdx % 2 === 1) {
            nav.phase = 'rest_grass';
            nav.phaseElapsed = 0;
            setIsWalking(false);
          }
        }
      }
    } else if (nav.phase === 'rest_grass') {
      motionBridge.chiNhiState.botOnLap = false;
      if (chiNhiSitting) {
        nav.phase = 'walk_to_chi_nhi';
        nav.phaseElapsed = 0;
        setIsWalking(true);
      } else if (nav.phaseElapsed >= 3.2) {
        nav.phase = 'roaming';
        nav.phaseElapsed = 0;
        setIsWalking(true);
      }
    }

    if (rootRef.current) {
      rootRef.current.position.set(nav.x, nav.y, nav.z);
      rootRef.current.rotation.y = nav.rotY;
    }

    motionBridge.courtyardMascots.bot = {
      active: true,
      x: nav.x,
      z: nav.z,
    };
  });

  return (
    <group
      ref={rootRef}
      position={[BOT_START_POS[0], 0.05, BOT_START_POS[1]]}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
      onClick={(e) => {
        e.stopPropagation();
        soundEngine.playCatMeow();
      }}
    >
      <BotCatModel isWalking={isWalking} isCurled={isCurled} isPurring={isCurled} />

      <Html position={[0, 0.42, 0]} center zIndexRange={[2, 0]}>
        <div className="pointer-events-none whitespace-nowrap rounded-full bg-[#1C1626]/85 px-2.5 py-0.5 text-[10px] font-extrabold text-orange-200 border border-orange-300/40 shadow-sm">
          Bột
        </div>
      </Html>
    </group>
  );
});
