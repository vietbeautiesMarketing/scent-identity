import { Html, RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { SCENT_NOTE_MAP } from '../../data/scentNotes';
import { AvatarAppearance, ChatBubbleState } from '../../types/participant';

interface Avatar3DProps {
  displayName: string;
  avatar: AvatarAppearance;
  position: [number, number, number];
  targetPosition: [number, number, number];
  rotationY: number;
  heldNoteIds: string[];
  bubble?: ChatBubbleState | null;
  isLocalPlayer?: boolean;
  onClick?: () => void;
}

export function Avatar3D({
  displayName,
  avatar,
  position,
  targetPosition,
  rotationY,
  heldNoteIds,
  bubble,
  isLocalPlayer = false,
  onClick,
}: Avatar3DProps) {
  const groupRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const smoothPos = useRef(new THREE.Vector3(...position));
  const smoothRot = useRef(rotationY);

  useFrame((state, delta) => {
    if (!groupRef.current || !bodyRef.current) return;
    const t = state.clock.getElapsedTime();

    smoothPos.current.lerp(new THREE.Vector3(...position), Math.min(1, delta * 9));
    groupRef.current.position.copy(smoothPos.current);

    // Smooth shortest angle rotation
    let diff = rotationY - smoothRot.current;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    smoothRot.current += diff * Math.min(1, delta * 10);
    groupRef.current.rotation.y = smoothRot.current;

    const moving =
      Math.hypot(targetPosition[0] - position[0], targetPosition[2] - position[2]) > 0.14;
    const bob = moving ? Math.abs(Math.sin(t * 10)) * 0.08 : Math.sin(t * 2.4) * 0.015;
    bodyRef.current.position.y = bob;
  });

  return (
    <group
      ref={groupRef}
      position={position}
      onClick={(e) => {
        if (onClick) {
          e.stopPropagation();
          onClick();
        }
      }}
    >
      {/* Subtle ground halo for local player */}
      {isLocalPlayer && (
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
        <mesh position={[-0.09, 0.1, 0.02]} castShadow>
          <sphereGeometry args={[0.075, 10, 10]} />
          <meshStandardMaterial color="#2E2942" roughness={0.8} />
        </mesh>
        <mesh position={[0.09, 0.1, 0.02]} castShadow>
          <sphereGeometry args={[0.075, 10, 10]} />
          <meshStandardMaterial color="#2E2942" roughness={0.8} />
        </mesh>
      </group>

      {/* Nameplate + Bot Speech Bubble */}
      <Html position={[0, 1.56, 0]} center distanceFactor={11} zIndexRange={[10, 0]}>
        <div className="pointer-events-none flex flex-col items-center gap-1 select-none">
          {bubble && (
            <div className="max-w-[180px] rounded-2xl bg-white/95 px-2.5 py-1 text-center text-[11px] font-semibold leading-tight text-studio-ink shadow-md border border-pink-200/80 animate-float-slow">
              {bubble.text}
            </div>
          )}
          <div
            className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-bold shadow-sm border ${
              isLocalPlayer
                ? 'bg-studio-ink text-white border-white/40'
                : 'bg-white/90 text-studio-ink border-stone-200'
            }`}
          >
            {displayName}
          </div>
        </div>
      </Html>
    </group>
  );
}
