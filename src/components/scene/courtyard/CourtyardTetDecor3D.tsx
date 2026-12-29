import { Html } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { TetStage } from '../../../engine/season';
import { canClaimLixi } from '../../../engine/tetEvent';
import { LOC_TREE_POS, setCourtyardWalkTarget } from '../../../state/motionBridge';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import type { GraphicsTier } from '../../../utils/graphicsQuality';
import { BlossomTree3D } from '../seasonal/BlossomTree3D';
import { CoupletScroll3D, LixiEnvelope3D, RedLantern3D } from '../seasonal/TetProps3D';

const NO_RAYCAST = () => null;

const LANTERN_X = [-2.75, -1.95, -1.15, 1.15, 1.95, 2.75];

const PETAL_COUNT_BY_TIER: Record<GraphicsTier, number> = {
  ultra_low: 0,
  low: 50,
  medium: 100,
  high: 150,
  ultra: 200,
};

/** Kumquat tree in the right flower bed; more lì xì go up as Tết gets closer. */
const ENVELOPES_BY_STAGE: Record<TetStage, number> = { 0: 0, 1: 6, 2: 10, 3: 16, 4: 22 };

/** Round, lumpy crown like a potted quất: [x, y, z, radius, colour]. */
const CROWN_Y = 1.22;
const FOLIAGE: [x: number, y: number, z: number, r: number, color: string][] = [
  [0, CROWN_Y, 0, 0.52, '#4F9A45'],
  [0.3, 1.02, 0.2, 0.34, '#66AE4E'],
  [-0.32, 1.05, 0.14, 0.33, '#5BA34A'],
  [0.05, 1.03, -0.34, 0.34, '#4F9A45'],
  [-0.2, 1.5, 0.12, 0.33, '#66AE4E'],
  [0.24, 1.48, -0.08, 0.34, '#5BA34A'],
  [0.03, 1.7, 0.03, 0.26, '#74B957'],
];

/** `i`-th of `n` evenly spread points on the outside of the crown, `out` above the leaves. */
function onCrown(i: number, n: number, out: number): { pos: [number, number, number]; angle: number } {
  const dirY = 0.88 - (1.45 * (i + 0.5)) / n;
  const flat = Math.sqrt(1 - dirY * dirY);
  const angle = i * 2.39996;
  const dir = [Math.cos(angle) * flat, dirY, Math.sin(angle) * flat];
  let reach = 0;
  for (const [x, y, z, r] of FOLIAGE) {
    // Far side of each leaf ball along this direction from the crown centre.
    const c = [x, y - CROWN_Y, z];
    const along = c[0] * dir[0] + c[1] * dir[1] + c[2] * dir[2];
    const off = c[0] ** 2 + c[1] ** 2 + c[2] ** 2 - along ** 2;
    if (off < r * r) reach = Math.max(reach, along + Math.sqrt(r * r - off));
  }
  const d = reach + out;
  return { pos: [dir[0] * d, CROWN_Y + dir[1] * d, dir[2] * d], angle };
}

function LocTree3D({ stage }: { stage: TetStage }) {
  const fruits = useMemo(
    () => Array.from({ length: 46 }, (_, i) => onCrown(i, 46, 0.01).pos),
    []
  );
  const count = ENVELOPES_BY_STAGE[stage];
  const envelopes = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const { pos, angle } = onCrown(i, count, 0.05);
        return { pos, rotY: Math.PI / 2 - angle };
      }),
    [count]
  );

  return (
    <group position={[LOC_TREE_POS[0], 0.38, LOC_TREE_POS[1]]}>
      <mesh position={[0, 0.17, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.32, 0.23, 0.34, 18]} />
        <meshStandardMaterial color="#B91C1C" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.33, 0]}>
        <cylinderGeometry args={[0.345, 0.33, 0.055, 18]} />
        <meshStandardMaterial color="#E5B95C" roughness={0.32} metalness={0.7} />
      </mesh>
      <mesh position={[0, 0.55, 0]}>
        <cylinderGeometry args={[0.05, 0.065, 0.5, 8]} />
        <meshStandardMaterial color="#6B4A35" roughness={0.9} />
      </mesh>
      {FOLIAGE.map(([x, y, z, r, color], i) => (
        <mesh key={i} position={[x, y, z]} castShadow>
          <sphereGeometry args={[r, 14, 11]} />
          <meshStandardMaterial color={color} roughness={0.8} />
        </mesh>
      ))}
      {fruits.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.062, 9, 7]} />
          <meshStandardMaterial color="#FB923C" emissive="#EA580C" emissiveIntensity={0.3} roughness={0.45} />
        </mesh>
      ))}
      {envelopes.map((e, i) => (
        <LixiEnvelope3D key={i} position={e.pos} rotation={[0, e.rotY, 0]} />
      ))}
    </group>
  );
}

function FallingPetals3D({ count }: { count: number }) {
  const { geo, speeds, phases } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const spd = new Float32Array(count);
    const ph = new Float32Array(count);
    const pink = new THREE.Color('#FF9DBB');
    const yellow = new THREE.Color('#FFD84A');
    const fract = (n: number) => n - Math.floor(n);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (fract(Math.sin(i * 19.31) * 43758.5453) - 0.5) * 18;
      pos[i * 3 + 1] = 0.3 + fract(Math.sin(i * 47.17 + 0.7) * 43758.5453) * 6.5;
      pos[i * 3 + 2] = 0.5 + fract(Math.sin(i * 83.43 + 1.9) * 43758.5453) * 14;
      (i % 3 === 0 ? yellow : pink).toArray(col, i * 3);
      spd[i] = 0.32 + (i % 5) * 0.07;
      ph[i] = i * 0.91;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return { geo: g, speeds: spd, phases: ph };
  }, [count]);
  const petalMap = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(16, 16, 14, 8, 0.7, 0, Math.PI * 2);
    ctx.fill();
    return new THREE.CanvasTexture(c);
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);
  useEffect(() => () => petalMap.dispose(), [petalMap]);

  useFrame((state, delta) => {
    const attr = geo.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);
    for (let i = 0; i < count; i++) {
      arr[i * 3 + 1] -= speeds[i] * dt;
      arr[i * 3] += Math.sin(t * 1.1 + phases[i]) * 0.42 * dt;
      arr[i * 3 + 2] += Math.cos(t * 0.8 + phases[i]) * 0.2 * dt;
      if (arr[i * 3 + 1] < 0.06) arr[i * 3 + 1] = 6.8;
    }
    attr.needsUpdate = true;
  });

  return (
    <points geometry={geo} raycast={NO_RAYCAST} frustumCulled={false}>
      <pointsMaterial map={petalMap} vertexColors size={0.13} sizeAttenuation transparent opacity={0.92} depthWrite={false} />
    </points>
  );
}

export const CourtyardTetDecor3D = memo(function CourtyardTetDecor3D({ stage }: { stage: TetStage }) {
  const tier = useWorkshopStore((s) => s.resolvedGraphicsTier);
  const petals = stage >= 4 ? PETAL_COUNT_BY_TIER[tier] : 0;
  return (
    <group>
      {LANTERN_X.map((x) => (
        <RedLantern3D key={x} position={[x, 2.08, 1.95]} />
      ))}
      <BlossomTree3D kind="mai" stage={stage} tier={tier} position={[-2.35, 0.08, 1.78]} seed={11} />
      {stage >= 2 && (
        <>
          <BlossomTree3D kind="dao" stage={stage} tier={tier} position={[2.35, 0.08, 1.78]} seed={23} />
          {/* The first line of a couplet hangs on the viewer's right */}
          <CoupletScroll3D text="Xuân sang cội phúc sinh nhành lộc" position={[4.12, 1.75, 0.96]} scale={1.2} />
          <CoupletScroll3D text="Tết về cây đức trổ thêm hoa" position={[-4.12, 1.75, 0.96]} scale={1.2} />
        </>
      )}
      <LocTree3D stage={stage} />
      {petals > 0 && <FallingPetals3D count={petals} />}
    </group>
  );
});

function makeLixiTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#FFF7ED';
  ctx.beginPath();
  ctx.arc(64, 64, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#F2B632';
  ctx.stroke();
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(42, 28, 44, 72);
  ctx.fillStyle = '#FFD45E';
  ctx.beginPath();
  ctx.arc(64, 60, 12, 0, Math.PI * 2);
  ctx.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Click target, "ready to pick" marker and E prompt of the Cây Lộc. Kept outside StaticInstancer. */
export const LocTreeInteract3D = memo(function LocTreeInteract3D({ dayKey }: { dayKey: string }) {
  const canPick = useWorkshopStore((s) => canClaimLixi(s.tetProgress, dayKey, 'tree'));
  const isNear = useWorkshopStore((s) => s.isNearLocTree);
  const openTetLoc = useWorkshopStore((s) => s.openTetLoc);
  const spriteRef = useRef<THREE.Sprite>(null);
  const map = useMemo(makeLixiTexture, []);
  useEffect(() => () => map.dispose(), [map]);

  useFrame(({ clock }) => {
    if (spriteRef.current) spriteRef.current.position.y = 2.75 + Math.sin(clock.elapsedTime * 2.4) * 0.07;
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    const s = useWorkshopStore.getState();
    if (s.gamePhase !== 'playing' || s.isTransitioningArea) return;
    e.stopPropagation();
    if (s.isNearLocTree) s.openTetLoc();
    else setCourtyardWalkTarget(1.3, LOC_TREE_POS[1] + 0.2);
  };

  return (
    <group position={[LOC_TREE_POS[0], 0, LOC_TREE_POS[1]]}>
      <mesh
        position={[0, 1.25, 0]}
        onClick={handleClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <cylinderGeometry args={[0.55, 0.55, 1.8, 10]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
      {canPick && (
        <sprite ref={spriteRef} position={[0, 2.75, 0]} scale={[0.42, 0.42, 1]} raycast={NO_RAYCAST} renderOrder={20}>
          <spriteMaterial map={map} transparent depthWrite={false} />
        </sprite>
      )}
      {isNear && (
        <Html position={[0, 2.35, 0]} center zIndexRange={[10, 0]}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openTetLoc();
            }}
            className="pointer-events-auto whitespace-nowrap rounded-full bg-gradient-to-r from-[#DC2626] to-[#B91C1C] px-3 py-1 text-[11px] font-black text-white shadow-lg border border-amber-200 hover:scale-105 transition"
          >
            {canPick ? 'E • Hái Lộc 🧧' : 'Cây Lộc 🧧'}
          </button>
        </Html>
      )}
    </group>
  );
});
