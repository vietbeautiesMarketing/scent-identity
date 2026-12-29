import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { TetStage } from '../../../engine/season';
import type { GraphicsTier } from '../../../utils/graphicsQuality';

const NO_RAYCAST = () => null;

export type BlossomKind = 'mai' | 'dao';

const COLORS: Record<BlossomKind, { petal: string; center: string; bud: string; wood: string }> = {
  mai: { petal: '#FFD21F', center: '#D9700B', bud: '#B9C94A', wood: '#6B4A35' },
  dao: { petal: '#FF9DBB', center: '#D6336C', bud: '#E8527F', wood: '#5B3B33' },
};

/** Share of branch spots that are open flowers, per stage: buds now, full bloom at Tết. */
const OPEN_SHARE: Record<TetStage, number> = { 0: 0, 1: 0.12, 2: 0.4, 3: 0.65, 4: 1 };

const SPOTS_BY_TIER: Record<GraphicsTier, number> = {
  ultra_low: 60,
  low: 110,
  medium: 190,
  high: 250,
  ultra: 300,
};

const POT_TOP = 0.46;

function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Grows a small branching tree; returns one wood geometry and the spots where flowers sit. */
function growTree(seed: number): { wood: THREE.BufferGeometry; twigs: [THREE.Vector3, THREE.Vector3][] } {
  const rand = seeded(seed);
  const parts: THREE.BufferGeometry[] = [];
  const twigs: [THREE.Vector3, THREE.Vector3][] = [];
  const up = new THREE.Vector3(0, 1, 0);

  const grow = (from: THREE.Vector3, dir: THREE.Vector3, len: number, radius: number, depth: number) => {
    const to = from.clone().addScaledVector(dir, len);
    const geo = new THREE.CylinderGeometry(radius * 0.68, radius, len, depth === 0 ? 8 : 5);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, dir));
    const mid = from.clone().lerp(to, 0.5);
    geo.translate(mid.x, mid.y, mid.z);
    parts.push(geo);
    if (depth >= 2) twigs.push([from, to]);
    if (depth >= 4) return;

    const children = depth === 0 ? 4 : 3;
    const spin = rand() * Math.PI * 2;
    for (let i = 0; i < children; i += 1) {
      const angle = spin + (i / children) * Math.PI * 2 + (rand() - 0.5) * 0.7;
      const lean = 0.5 + rand() * 0.45;
      const side = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
      const next = dir.clone().multiplyScalar(Math.cos(lean)).addScaledVector(side, Math.sin(lean));
      next.y = Math.max(next.y, 0.12);
      next.normalize();
      const start = from.clone().lerp(to, i === 0 ? 1 : 0.6 + rand() * 0.4);
      grow(start, next, len * (0.6 + rand() * 0.18), radius * 0.6, depth + 1);
    }
  };
  grow(new THREE.Vector3(0, POT_TOP, 0), new THREE.Vector3(0.08, 1, 0.04).normalize(), 0.5, 0.055, 0);

  const wood = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());
  return { wood, twigs };
}

/** Five round petals and a small centre in one coloured geometry, about 1 unit wide. */
function buildFlower(kind: BlossomKind): THREE.BufferGeometry {
  const { petal, center } = COLORS[kind];
  const paint = (geo: THREE.BufferGeometry, hex: string) => {
    const c = new THREE.Color(hex);
    const n = geo.getAttribute('position').count;
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 1) c.toArray(colors, i * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  };
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 5; i += 1) {
    const g = new THREE.CircleGeometry(0.25, 7);
    g.scale(0.85, 1, 1);
    g.translate(0, 0.27, 0);
    g.rotateX(0.32);
    g.rotateZ((i / 5) * Math.PI * 2);
    parts.push(paint(g, petal));
  }
  const core = new THREE.CircleGeometry(0.1, 6);
  core.translate(0, 0, 0.05);
  parts.push(paint(core, center));
  const flower = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());
  return flower;
}

export const BlossomTree3D = memo(function BlossomTree3D({
  kind,
  stage,
  tier,
  position,
  scale = 1,
  seed = 7,
  potColor = '#B91C1C',
}: {
  kind: BlossomKind;
  stage: TetStage;
  tier: GraphicsTier;
  position: [number, number, number];
  scale?: number;
  seed?: number;
  potColor?: string;
}) {
  const { wood, twigs } = useMemo(() => growTree(seed), [seed]);
  const flower = useMemo(() => buildFlower(kind), [kind]);
  const colors = COLORS[kind];

  useEffect(() => () => wood.dispose(), [wood]);
  useEffect(() => () => flower.dispose(), [flower]);

  const spots = SPOTS_BY_TIER[tier];
  const openCount = Math.round(spots * OPEN_SHARE[stage]);
  const budCount = Math.max(12, Math.round((spots - openCount) * 0.55));
  const flowersRef = useRef<THREE.InstancedMesh>(null);
  const budsRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const rand = seeded(seed * 31 + 5);
    const dummy = new THREE.Object3D();
    const fill = (mesh: THREE.InstancedMesh | null, count: number, size: number, spread: number) => {
      if (!mesh) return;
      for (let i = 0; i < count; i += 1) {
        const [a, b] = twigs[Math.floor(rand() * twigs.length)];
        dummy.position.lerpVectors(a, b, 0.25 + rand() * 0.75);
        dummy.position.x += (rand() - 0.5) * spread;
        dummy.position.y += (rand() - 0.5) * spread;
        dummy.position.z += (rand() - 0.5) * spread;
        // Face outward from the trunk with some jitter, so the crown reads from every side.
        dummy.lookAt(
          dummy.position.x * 2 + (rand() - 0.5) * 0.8,
          dummy.position.y + 0.25 + (rand() - 0.5) * 0.8,
          dummy.position.z * 2 + (rand() - 0.5) * 0.8
        );
        dummy.rotateZ(rand() * Math.PI);
        dummy.scale.setScalar(size * (0.8 + rand() * 0.45));
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    };
    fill(flowersRef.current, openCount, 0.115, 0.07);
    fill(budsRef.current, budCount, 0.02, 0.03);
  }, [twigs, seed, openCount, budCount]);

  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.3, 0.2, 0.44, 18]} />
        <meshStandardMaterial color={potColor} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.43, 0]}>
        <cylinderGeometry args={[0.325, 0.31, 0.06, 18]} />
        <meshStandardMaterial color="#E5B95C" roughness={0.32} metalness={0.7} />
      </mesh>
      <mesh position={[0, 0.455, 0]}>
        <cylinderGeometry args={[0.27, 0.27, 0.03, 14]} />
        <meshStandardMaterial color="#5B4032" roughness={0.95} />
      </mesh>
      <mesh geometry={wood} castShadow>
        <meshStandardMaterial color={colors.wood} roughness={0.9} />
      </mesh>
      {openCount > 0 && (
        <instancedMesh
          key={`f${openCount}`}
          ref={flowersRef}
          args={[flower, undefined, openCount]}
          raycast={NO_RAYCAST}
        >
          <meshStandardMaterial
            vertexColors
            side={THREE.DoubleSide}
            roughness={0.7}
            emissive={colors.petal}
            emissiveIntensity={0.16}
          />
        </instancedMesh>
      )}
      <instancedMesh
        key={`b${budCount}`}
        ref={budsRef}
        args={[undefined, undefined, budCount]}
        raycast={NO_RAYCAST}
      >
        <sphereGeometry args={[1, 6, 5]} />
        <meshStandardMaterial color={colors.bud} roughness={0.7} />
      </instancedMesh>
    </group>
  );
});
