import { Html, RoundedBox } from '@react-three/drei';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import { memo, useRef } from 'react';
import * as THREE from 'three';
import { setPlayerWalkTarget } from '../../../state/motionBridge';
import { getGreetingYear, getSeason } from '../../../engine/season';
import { useDayKey } from '../../../hooks/useSeason';
import { useWorkshopStore } from '../../../store/useWorkshopStore';

const NOOP_RAYCAST: THREE.Object3D['raycast'] = () => null;

interface GiftBoxSpec {
  id: string;
  position: [number, number, number];
  size: [number, number, number];
  bodyColor: string;
  lidColor: string;
  ribbonColor: string;
}

const BIG_GIFT_BOXES: GiftBoxSpec[] = [
  {
    id: 'large_crimson',
    position: [6.75, 0, 4.85],
    size: [1.28, 0.88, 1.22],
    bodyColor: '#DC2626',
    lidColor: '#B91C1C',
    ribbonColor: '#E5B95C',
  },
  {
    id: 'medium_emerald',
    position: [5.48, 0, 4.95],
    size: [0.98, 0.58, 0.96],
    bodyColor: '#1B5E3A',
    lidColor: '#164E30',
    ribbonColor: '#FFFDF9',
  },
  {
    id: 'tall_orange',
    position: [6.95, 0, 3.72],
    size: [0.94, 1.26, 0.92],
    bodyColor: '#F97316',
    lidColor: '#EA580C',
    ribbonColor: '#FDE68A',
  },
  {
    id: 'small_cream',
    position: [5.72, 0, 3.92],
    size: [0.68, 0.42, 0.66],
    bodyColor: '#FAF3E9',
    lidColor: '#F5E8D5',
    ribbonColor: '#DC2626',
  },
];

/** The green box reads as Noel, so it turns gold for the rest of the year. */
const GOLD_BOX_COLORS = { bodyColor: '#F2B632', lidColor: '#DE9F1E', ribbonColor: '#DC2626' };

function BigGiftBox3D({
  spec,
  onGiftClick,
}: {
  spec: GiftBoxSpec;
  onGiftClick: (e: ThreeEvent<MouseEvent>) => void;
}) {
  const [w, h, d] = spec.size;
  const lidH = Math.min(0.14, h * 0.22);
  const bodyH = h - lidH * 0.55;
  const ribbonW = Math.max(0.08, Math.min(w, d) * 0.14);

  return (
    <group
      position={spec.position}
      onClick={onGiftClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Gift Box Main Body */}
      <RoundedBox
        args={[w, bodyH, d]}
        radius={0.04}
        position={[0, bodyH / 2, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={spec.bodyColor} roughness={0.55} />
      </RoundedBox>

      {/* Overhanging Lid flush at top = h */}
      <RoundedBox
        args={[w + 0.06, lidH, d + 0.06]}
        radius={0.03}
        position={[0, h - lidH / 2, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color={spec.lidColor} roughness={0.48} />
      </RoundedBox>

      {/* Crossed Ribbons (X and Z axes) */}
      <mesh position={[0, h / 2 + 0.002, 0]} raycast={NOOP_RAYCAST}>
        <boxGeometry args={[ribbonW, h + 0.014, d + 0.072]} />
        <meshStandardMaterial color={spec.ribbonColor} roughness={0.32} metalness={0.35} />
      </mesh>
      <mesh position={[0, h / 2 + 0.002, 0]} raycast={NOOP_RAYCAST}>
        <boxGeometry args={[w + 0.072, h + 0.014, ribbonW]} />
        <meshStandardMaterial color={spec.ribbonColor} roughness={0.32} metalness={0.35} />
      </mesh>

      {/* Sculpted Bow on Top */}
      <group position={[0, h + 0.045, 0]}>
        <mesh position={[-0.085, 0.02, 0]} rotation={[0.2, 0, 0.45]} raycast={NOOP_RAYCAST}>
          <torusGeometry args={[0.075, 0.024, 8, 16]} />
          <meshStandardMaterial color={spec.ribbonColor} roughness={0.3} metalness={0.38} />
        </mesh>
        <mesh position={[0.085, 0.02, 0]} rotation={[0.2, 0, -0.45]} raycast={NOOP_RAYCAST}>
          <torusGeometry args={[0.075, 0.024, 8, 16]} />
          <meshStandardMaterial color={spec.ribbonColor} roughness={0.3} metalness={0.38} />
        </mesh>
        <mesh position={[0, 0.02, 0]} raycast={NOOP_RAYCAST}>
          <sphereGeometry args={[0.045, 10, 8]} />
          <meshStandardMaterial color={spec.ribbonColor} roughness={0.28} metalness={0.4} />
        </mesh>
      </group>
    </group>
  );
}

export const StudioGiftCorner3D = memo(function StudioGiftCorner3D() {
  const gamePhase = useWorkshopStore((s) => s.gamePhase);
  const activeZone = useWorkshopStore((s) => s.activeZone);
  const isNearGiftCorner = useWorkshopStore((s) => s.isNearGiftCorner);
  const setGiftCardOpen = useWorkshopStore((s) => s.setGiftCardOpen);

  const dayKey = useDayKey();
  const greetingYear = getGreetingYear(dayKey);
  const isChristmas = getSeason(dayKey) === 'christmas';

  const ringRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!ringRef.current || !isNearGiftCorner) return;
    const pulse = 1 + 0.045 * Math.sin(clock.elapsedTime * 3.8);
    ringRef.current.scale.set(pulse, pulse, 1);
  });

  const handleGiftClick = (e: ThreeEvent<MouseEvent>) => {
    if (gamePhase !== 'playing' || activeZone !== 'roam') return;
    e.stopPropagation();
    if (useWorkshopStore.getState().isNearGiftCorner) {
      setGiftCardOpen(true);
    } else {
      setPlayerWalkTarget(4.9, 4.6);
    }
  };

  return (
    <group>
      {/* Cozy Cream-Gold Decorative Mat beneath Gift Cluster */}
      <mesh
        position={[6.25, 0.008, 4.45]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
        raycast={NOOP_RAYCAST}
      >
        <circleGeometry args={[1.65, 40]} />
        <meshStandardMaterial color="#FAF0E2" roughness={0.94} />
      </mesh>
      <mesh
        position={[6.25, 0.01, 4.45]}
        rotation={[-Math.PI / 2, 0, 0]}
        raycast={NOOP_RAYCAST}
      >
        <ringGeometry args={[1.54, 1.63, 40]} />
        <meshStandardMaterial color="#D4A359" roughness={0.55} metalness={0.3} />
      </mesh>
      <mesh
        position={[6.25, 0.011, 4.45]}
        rotation={[-Math.PI / 2, 0, 0]}
        raycast={NOOP_RAYCAST}
      >
        <ringGeometry args={[1.45, 1.49, 40]} />
        <meshStandardMaterial color="#C94A4A" roughness={0.68} />
      </mesh>

      {/* 4 Big Jumpable & Interactive Gift Boxes */}
      {BIG_GIFT_BOXES.map((spec) => (
        <BigGiftBox3D
          key={spec.id}
          spec={spec.id === 'medium_emerald' && !isChristmas ? { ...spec, ...GOLD_BOX_COLORS } : spec}
          onGiftClick={handleGiftClick}
        />
      ))}

      {/* Proximity Glow Ring & E-Prompt */}
      {gamePhase === 'playing' && activeZone === 'roam' && isNearGiftCorner && (
        <>
          <mesh
            ref={ringRef}
            position={[6.25, 0.022, 4.45]}
            rotation={[-Math.PI / 2, 0, 0]}
            raycast={NOOP_RAYCAST}
          >
            <ringGeometry args={[1.68, 1.82, 48]} />
            <meshBasicMaterial
              color="#FB923C"
              transparent
              opacity={0.78}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>

          <Html position={[6.25, 1.92, 4.35]} center zIndexRange={[10, 0]}>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setGiftCardOpen(true);
              }}
              className="pointer-events-auto whitespace-nowrap rounded-full bg-gradient-to-r from-[#FB923C] to-[#F97316] px-3 py-1 text-[11px] font-black text-white shadow-lg border border-amber-200 hover:scale-105 transition"
            >
              E • Mở Quà Chúc Mừng {greetingYear} 🎁
            </button>
          </Html>
        </>
      )}
    </group>
  );
});
