import { Html, RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import { SCENT_NOTE_MAP } from '../../data/scentNotes';
import { motionBridge } from '../../state/motionBridge';
import { useWorkshopStore } from '../../store/useWorkshopStore';
import { AvatarAppearance } from '../../types/participant';

interface Avatar3DProps {
  participantId: string;
  displayName: string;
  avatar: AvatarAppearance;
  initialPosition: [number, number, number];
  initialRotationY: number;
  heldNoteIds: string[];
  isLocalPlayer?: boolean;
  onClick?: () => void;
}

export function Avatar3D({
  participantId,
  displayName,
  avatar,
  initialPosition,
  initialRotationY,
  heldNoteIds,
  isLocalPlayer = false,
  onClick,
}: Avatar3DProps) {
  const activeZone = useWorkshopStore((s) => s.activeZone);
  const seatedStoolId = useWorkshopStore((s) => s.seatedStoolId);
  const groupRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const leftFootRef = useRef<THREE.Mesh>(null);
  const rightFootRef = useRef<THREE.Mesh>(null);
  const smoothPos = useRef(new THREE.Vector3(...initialPosition));
  const smoothRot = useRef(initialRotationY);

  useLayoutEffect(() => {
    if (groupRef.current) {
      groupRef.current.position.copy(smoothPos.current);
      groupRef.current.rotation.y = smoothRot.current;
    }
  }, []);

  useFrame((state, delta) => {
    if (!groupRef.current || !bodyRef.current) return;
    const t = state.clock.getElapsedTime();

    let livePos = initialPosition;
    let liveTarget = initialPosition;
    let liveRot = initialRotationY;

    if (isLocalPlayer) {
      livePos = motionBridge.playerPos;
      liveTarget = motionBridge.playerTarget;
      liveRot = motionBridge.playerRotY;
    } else {
      const botMotion = motionBridge.bots[participantId];
      if (botMotion) {
        livePos = botMotion.position;
        liveTarget = botMotion.targetPosition;
        liveRot = botMotion.rotationY;
      }
    }

    smoothPos.current.lerp(new THREE.Vector3(...livePos), Math.min(1, delta * 14));
    groupRef.current.position.copy(smoothPos.current);

    let diff = liveRot - smoothRot.current;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    smoothRot.current += diff * Math.min(1, delta * 12);
    groupRef.current.rotation.y = smoothRot.current;

    const isSeated = isLocalPlayer && Boolean(motionBridge.playerSeatedStoolId);
    const moving =
      !isSeated &&
      (isLocalPlayer
        ? motionBridge.playerMoving
        : Math.hypot(liveTarget[0] - livePos[0], liveTarget[2] - livePos[2]) > 0.12);

    const targetBodyY = isSeated
      ? 0.25 + Math.sin(t * 2.2) * 0.01
      : moving
      ? Math.abs(Math.sin(t * 10)) * 0.08
      : Math.sin(t * 2.4) * 0.015;

    bodyRef.current.position.y = THREE.MathUtils.lerp(
      bodyRef.current.position.y,
      targetBodyY,
      Math.min(1, delta * 14)
    );

    if (leftFootRef.current && rightFootRef.current) {
      const targetFootZ = isSeated ? 0.17 : 0.02;
      const targetFootY = isSeated ? 0.06 : 0.1;
      leftFootRef.current.position.z = THREE.MathUtils.lerp(
        leftFootRef.current.position.z,
        targetFootZ,
        Math.min(1, delta * 12)
      );
      rightFootRef.current.position.z = THREE.MathUtils.lerp(
        rightFootRef.current.position.z,
        targetFootZ,
        Math.min(1, delta * 12)
      );
      leftFootRef.current.position.y = targetFootY;
      rightFootRef.current.position.y = targetFootY;
    }
  });

  const hideGroundHalo = isLocalPlayer && Boolean(seatedStoolId);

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
      {/* Subtle ground halo for local player when standing */}
      {isLocalPlayer && !hideGroundHalo && (
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.34, 0.42, 32]} />
          <meshBasicMaterial color="#F472B6" transparent opacity={0.65} />
        </mesh>
      )}

      <group ref={bodyRef}>
        {/* Cute Capsule Torso */}
        <mesh position={[0, 0.48, 0]} castShadow>
          <capsuleGeometry args={[0.22, 0.28, 12, 18]} />
          <meshStandardMaterial color={avatar.outfitHex} roughness={0.62} />
        </mesh>

        {/* Cream Apron Pocket Detail */}
        <RoundedBox args={[0.24, 0.22, 0.08]} radius={0.03} position={[0, 0.44, 0.19]}>
          <meshStandardMaterial color="#FAF6F0" roughness={0.75} />
        </RoundedBox>

        {/* Chibi Head */}
        <mesh position={[0, 0.96, 0]} castShadow>
          <sphereGeometry args={[0.25, 22, 18]} />
          <meshStandardMaterial color={avatar.skinHex} roughness={0.65} />
        </mesh>

        {/* Soft Hair Cap */}
        <mesh position={[0, 1.01, -0.03]} castShadow>
          <sphereGeometry args={[0.262, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
          <meshStandardMaterial color={avatar.hairHex} roughness={0.7} />
        </mesh>

        {/* Eyes & Rosy Cheeks */}
        <mesh position={[-0.08, 0.95, 0.225]}>
          <sphereGeometry args={[0.022, 8, 8]} />
          <meshBasicMaterial color="#1E1B2E" />
        </mesh>
        <mesh position={[0.08, 0.95, 0.225]}>
          <sphereGeometry args={[0.022, 8, 8]} />
          <meshBasicMaterial color="#1E1B2E" />
        </mesh>
        <mesh position={[-0.14, 0.91, 0.205]}>
          <sphereGeometry args={[0.028, 8, 8]} />
          <meshBasicMaterial color="#FDA4AF" />
        </mesh>
        <mesh position={[0.14, 0.91, 0.205]}>
          <sphereGeometry args={[0.028, 8, 8]} />
          <meshBasicMaterial color="#FDA4AF" />
        </mesh>

        {/* Accessories */}
        {avatar.accessory === 'beret' && (
          <mesh position={[0.04, 1.2, -0.02]} rotation={[0.1, 0, -0.22]} castShadow>
            <cylinderGeometry args={[0.2, 0.16, 0.08, 18]} />
            <meshStandardMaterial color="#FB7185" roughness={0.75} />
          </mesh>
        )}

        {avatar.accessory === 'headphones' && (
          <group>
            <mesh position={[0, 1.08, 0]} rotation={[0, 0, 0]}>
              <torusGeometry args={[0.26, 0.026, 10, 24, Math.PI]} />
              <meshStandardMaterial color="#1E1B2E" roughness={0.4} />
            </mesh>
            <mesh position={[-0.26, 0.96, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.07, 0.07, 0.05, 14]} />
              <meshStandardMaterial color="#DDD6FE" roughness={0.45} />
            </mesh>
            <mesh position={[0.26, 0.96, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.07, 0.07, 0.05, 14]} />
              <meshStandardMaterial color="#DDD6FE" roughness={0.45} />
            </mesh>
          </group>
        )}

        {avatar.accessory === 'sprout' && (
          <group position={[0, 1.24, 0]}>
            <mesh>
              <cylinderGeometry args={[0.01, 0.01, 0.12, 8]} />
              <meshStandardMaterial color="#22C55E" />
            </mesh>
            <mesh position={[0.045, 0.05, 0]} rotation={[0, 0, -0.5]}>
              <sphereGeometry args={[0.04, 10, 8]} />
              <meshStandardMaterial color="#4ADE80" />
            </mesh>
            <mesh position={[-0.045, 0.05, 0]} rotation={[0, 0, 0.5]}>
              <sphereGeometry args={[0.04, 10, 8]} />
              <meshStandardMaterial color="#4ADE80" />
            </mesh>
          </group>
        )}

        {avatar.accessory === 'star_clips' && (
          <group>
            <mesh position={[-0.19, 1.11, 0.12]}>
              <octahedronGeometry args={[0.036, 0]} />
              <meshStandardMaterial color="#FDE047" roughness={0.3} />
            </mesh>
            <mesh position={[0.19, 1.11, 0.12]}>
              <octahedronGeometry args={[0.036, 0]} />
              <meshStandardMaterial color="#BAE6FD" roughness={0.3} />
            </mesh>
          </group>
        )}

        {/* Wooden Tasting Tray Held in Front with Selected Oil Miniatures */}
        <group position={[0, 0.56, 0.34]}>
          <RoundedBox args={[0.36, 0.035, 0.2]} radius={0.012} castShadow>
            <meshStandardMaterial color="#DEB887" roughness={0.72} />
          </RoundedBox>
          {heldNoteIds.slice(0, 4).map((noteId, idx) => {
            const note = SCENT_NOTE_MAP[noteId];
            if (!note) return null;
            const offsetX = (idx - (Math.min(heldNoteIds.length, 4) - 1) / 2) * 0.075;
            return (
              <group key={noteId} position={[offsetX, 0.06, 0]}>
                <mesh castShadow>
                  <cylinderGeometry args={[0.024, 0.024, 0.09, 12]} />
                  <meshStandardMaterial color={note.colorHex} roughness={0.3} />
                </mesh>
                <mesh position={[0, 0.055, 0]}>
                  <cylinderGeometry args={[0.012, 0.012, 0.025, 10]} />
                  <meshStandardMaterial color="#1E1B2E" roughness={0.5} />
                </mesh>
              </group>
            );
          })}
        </group>

        {/* Simple Feet */}
        <mesh ref={leftFootRef} position={[-0.09, 0.1, 0.02]} castShadow>
          <sphereGeometry args={[0.075, 10, 10]} />
          <meshStandardMaterial color="#2E2942" roughness={0.8} />
        </mesh>
        <mesh ref={rightFootRef} position={[0.09, 0.1, 0.02]} castShadow>
          <sphereGeometry args={[0.075, 10, 10]} />
          <meshStandardMaterial color="#2E2942" roughness={0.8} />
        </mesh>
      </group>

      {/* Clean Compact Nameplate only in roam mode */}
      {activeZone === 'roam' && (
        <Html position={[0, 1.46, 0]} center distanceFactor={11} zIndexRange={[10, 0]}>
          <div
            className={`pointer-events-none select-none whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-bold shadow-sm border ${
              isLocalPlayer
                ? 'bg-studio-ink/90 text-white border-white/40'
                : 'bg-white/85 text-studio-ink border-stone-200/80'
            }`}
          >
            {displayName}
          </div>
        </Html>
      )}
    </group>
  );
}
