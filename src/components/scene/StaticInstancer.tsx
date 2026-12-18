import { useFrame } from '@react-three/fiber';
import { type ReactNode, useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Automatic draw-call batching for decor subtrees, without changing the picture.
 *
 * After its children mount, the instancer watches them for a short window, then replaces
 * every group of >= `minCount` meshes that
 *   - share identical geometry parameters and identical (opaque) material settings,
 *   - never moved or changed material during the window,
 *   - have no pointer handlers on themselves or an ancestor inside the subtree,
 * with one THREE.InstancedMesh. The originals stay in the React tree but are hidden, so
 * R3F keeps owning them; if any of them unmounts, or `rebuildKey` changes, the batch is
 * torn down and rebuilt from scratch.
 *
 * Anything animated (flicker, sway, hover scale) changes during the window and is left
 * alone. Transparent materials are skipped so blending order stays exactly as before.
 * Mark a subtree with `userData={{ noInstancing: true }}` to opt it out explicitly.
 */

const OBSERVE_FRAMES = 45;
const ORPHAN_CHECK_INTERVAL = 30;
const BATCHABLE_MATERIALS = new Set([
  'MeshStandardMaterial',
  'MeshBasicMaterial',
  'MeshLambertMaterial',
  'MeshPhongMaterial',
]);

type AnyMaterial = THREE.Material & Record<string, unknown>;

function texId(value: unknown): string {
  return value instanceof THREE.Texture ? value.uuid : '';
}

function colorHex(value: unknown): string {
  return value instanceof THREE.Color ? value.getHexString() : '';
}

export function materialBatchKey(material: THREE.Material | THREE.Material[]): string | null {
  if (Array.isArray(material)) return null;
  if (!BATCHABLE_MATERIALS.has(material.type)) return null;
  const m = material as AnyMaterial;
  if (m.transparent || m.opacity !== 1 || m.alphaTest !== 0) return null;
  if (m.vertexColors) return null;
  return [
    m.type,
    colorHex(m.color),
    colorHex(m.emissive),
    m.emissiveIntensity,
    m.roughness,
    m.metalness,
    texId(m.map),
    texId(m.emissiveMap),
    texId(m.normalMap),
    texId(m.roughnessMap),
    texId(m.metalnessMap),
    texId(m.aoMap),
    texId(m.bumpMap),
    m.bumpScale,
    texId(m.envMap),
    m.envMapIntensity,
    m.side,
    m.depthWrite,
    m.depthTest,
    m.colorWrite,
    m.flatShading,
    m.toneMapped,
    m.wireframe,
    m.fog,
    m.blending,
    m.polygonOffset,
    m.polygonOffsetFactor,
    m.polygonOffsetUnits,
    m.shininess,
    colorHex(m.specular),
  ].join('|');
}

export function geometryBatchKey(geometry: THREE.BufferGeometry): string {
  if (Object.keys(geometry.morphAttributes).length > 0) return `uuid:${geometry.uuid}`;
  const params = (geometry as THREE.BufferGeometry & { parameters?: Record<string, unknown> })
    .parameters;
  if (!params) return `uuid:${geometry.uuid}`;
  for (const value of Object.values(params)) {
    if (typeof value !== 'number' && typeof value !== 'boolean') return `uuid:${geometry.uuid}`;
  }
  return `${geometry.type}:${JSON.stringify(params)}`;
}

function hasHandlersUpTo(obj: THREE.Object3D, root: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur && cur !== root) {
    const r3f = (cur as unknown as { __r3f?: { eventCount?: number } }).__r3f;
    if (r3f?.eventCount && r3f.eventCount > 0) return true;
    if (cur.userData?.noInstancing) return true;
    cur = cur.parent;
  }
  return false;
}

function visibleUpTo(obj: THREE.Object3D, root: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur && cur !== root) {
    if (!cur.visible) return false;
    cur = cur.parent;
  }
  return true;
}

interface Candidate {
  mesh: THREE.Mesh;
  key: string;
  matrix: number[];
  materialKey: string;
  stable: boolean;
}

interface Batch {
  instanced: THREE.InstancedMesh;
  sources: THREE.Mesh[];
  materialKey: string;
  matrices: Float64Array;
}

function batchIsStale(batch: Batch): boolean {
  for (let i = 0; i < batch.sources.length; i += 1) {
    const src = batch.sources[i];
    if (!src.parent) return true;
    if (materialBatchKey(src.material) !== batch.materialKey) return true;
    const e = src.matrixWorld.elements;
    const off = i * 16;
    for (let j = 0; j < 16; j += 1) {
      if (Math.abs(e[j] - batch.matrices[off + j]) > 1e-6) return true;
    }
  }
  return false;
}

export function StaticInstancer({
  children,
  rebuildKey,
  minCount = 4,
  enabled = true,
}: {
  children: ReactNode;
  /** Change this whenever the subtree's content changes wholesale (e.g. graphics tier). */
  rebuildKey?: string | number;
  minCount?: number;
  enabled?: boolean;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const candidatesRef = useRef<Candidate[] | null>(null);
  const framesLeftRef = useRef(0);
  const batchesRef = useRef<Batch[]>([]);
  const orphanTickRef = useRef(0);

  const teardown = () => {
    const root = rootRef.current;
    for (const batch of batchesRef.current) {
      root?.remove(batch.instanced);
      batch.instanced.dispose();
      for (const src of batch.sources) src.visible = true;
    }
    batchesRef.current = [];
  };

  const startObserving = () => {
    teardown();
    candidatesRef.current = null;
    framesLeftRef.current = OBSERVE_FRAMES;
  };

  useEffect(() => {
    if (!enabled) {
      teardown();
      candidatesRef.current = null;
      framesLeftRef.current = 0;
      return;
    }
    startObserving();
    return teardown;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, rebuildKey]);

  useFrame(() => {
    const root = rootRef.current;
    if (!root || !enabled) return;

    // Rebuild if React unmounted, moved or restyled any batched source (hidden sources
    // still get their props and world matrices updated, so drift is detectable).
    if (batchesRef.current.length > 0) {
      orphanTickRef.current += 1;
      if (orphanTickRef.current >= ORPHAN_CHECK_INTERVAL) {
        orphanTickRef.current = 0;
        if (batchesRef.current.some(batchIsStale)) startObserving();
      }
      return;
    }

    if (framesLeftRef.current <= 0) return;

    if (!candidatesRef.current) {
      const list: Candidate[] = [];
      root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        if ((mesh as unknown as THREE.InstancedMesh).isInstancedMesh) return;
        if ((mesh as unknown as THREE.SkinnedMesh).isSkinnedMesh) return;
        if (!visibleUpTo(mesh, root)) return;
        if (hasHandlersUpTo(mesh, root)) return;
        const matKey = materialBatchKey(mesh.material);
        if (!matKey) return;
        list.push({
          mesh,
          key: [
            geometryBatchKey(mesh.geometry),
            matKey,
            mesh.castShadow,
            mesh.receiveShadow,
            mesh.renderOrder,
            mesh.frustumCulled,
            mesh.layers.mask,
          ].join('#'),
          matrix: mesh.matrixWorld.elements.slice(),
          materialKey: matKey,
          stable: true,
        });
      });
      candidatesRef.current = list;
    }

    // Anything that moves or changes material during the window is animated: leave it.
    for (const c of candidatesRef.current) {
      if (!c.stable) continue;
      const e = c.mesh.matrixWorld.elements;
      for (let i = 0; i < 16; i += 1) {
        if (Math.abs(e[i] - c.matrix[i]) > 1e-7) {
          c.stable = false;
          break;
        }
      }
      if (c.stable && materialBatchKey(c.mesh.material) !== c.materialKey) c.stable = false;
      if (c.stable && (!c.mesh.parent || !visibleUpTo(c.mesh, root))) c.stable = false;
    }

    framesLeftRef.current -= 1;
    if (framesLeftRef.current > 0) return;

    const groups = new Map<string, THREE.Mesh[]>();
    for (const c of candidatesRef.current) {
      if (!c.stable) continue;
      const arr = groups.get(c.key);
      if (arr) arr.push(c.mesh);
      else groups.set(c.key, [c.mesh]);
    }
    candidatesRef.current = null;

    root.updateWorldMatrix(true, false);
    const rootInverse = root.matrixWorld.clone().invert();
    const local = new THREE.Matrix4();

    for (const meshes of groups.values()) {
      if (meshes.length < minCount) continue;
      const matrices = new Float64Array(meshes.length * 16);
      meshes.forEach((m, i) => matrices.set(m.matrixWorld.elements, i * 16));
      const first = meshes[0];
      const instanced = new THREE.InstancedMesh(
        first.geometry,
        first.material as THREE.Material,
        meshes.length
      );
      meshes.forEach((m, i) => {
        local.multiplyMatrices(rootInverse, m.matrixWorld);
        instanced.setMatrixAt(i, local);
      });
      instanced.instanceMatrix.needsUpdate = true;
      instanced.castShadow = first.castShadow;
      instanced.receiveShadow = first.receiveShadow;
      instanced.renderOrder = first.renderOrder;
      instanced.frustumCulled = first.frustumCulled;
      instanced.layers.mask = first.layers.mask;
      instanced.raycast = () => undefined;
      instanced.name = 'StaticInstancer.batch';
      if (import.meta.env.DEV) instanced.userData.sources = meshes;
      instanced.computeBoundingSphere();
      root.add(instanced);
      for (const m of meshes) m.visible = false;
      batchesRef.current.push({
        instanced,
        sources: meshes,
        materialKey: materialBatchKey(first.material) ?? '',
        matrices,
      });
    }
  });

  return <group ref={rootRef}>{children}</group>;
}
