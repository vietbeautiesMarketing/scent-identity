import { useGLTF, useTexture } from '@react-three/drei';
import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { GRAPHICS_PRESETS, GraphicsTier } from '../../../utils/graphicsQuality';
import {
  getGardenGrassTexture,
  getGardenGravelTexture,
  getRoofTileTextures,
  getStoneTrimTextures,
  getStuccoPlasterTextures,
} from '../../../utils/studioTextures';

const ENVIRONMENT_URL = '/models/Miyako_Environment.glb';
const SIGNBOARD_LOGO_URL = '/miyako-signboard-logo.jpg';
const WALL_SIGNBOARD_URL = '/miyako-wall-signboard.jpg';
useGLTF.preload(ENVIRONMENT_URL);
useTexture.preload(SIGNBOARD_LOGO_URL);
useTexture.preload(WALL_SIGNBOARD_URL);

/**
 * The Blender-authored garden sits 6.3 units behind the gameplay origin:
 * its boutique door lands exactly on the existing courtyard doorway (z = 0.8)
 * and its promenade reaches the outer gate at z = 11.4.
 */
export const GARDEN_ENVIRONMENT_OFFSET_Z = 6.3;

/**
 * The Blender file stacks several flat ground layers on the same depth plane:
 * stone path (y = 0.04), curb/stepping stones (y = 0.04..0.07) and lawn (0.06).
 * A tiny polygon offset per layer keeps those coplanar faces from flickering.
 * Negative values pull a surface towards the camera, positive values push it back.
 */
const DEPTH_BIAS_BY_NAME: Record<string, [factor: number, units: number]> = {
  Env_Ground_Base: [3, 3],
  Env_Stone_Path: [2, 2],
  Env_Grass_Light: [-1, -1],
  Env_Stone_Curb: [-1, -1],
  Env_Soil: [-1, -1],
  Env_Grass_Mid: [-1, -1],
  Env_Awning_Pink: [-1, -1],
  Env_Awning_White: [-2, -2],
  Env_Hero_Glow: [-2, -2],
  Env_Lamp_Glow: [-2, -2],
  Env_Glass_Warm: [-1, -1],
};

const SHADOW_CASTER_NAMES = new Set([
  'Env_Wall_Cream',
  'Env_Wall_Trim',
  'Env_Wood_Dark',
  'Env_Wood_Warm',
  'Env_Iron_Dark',
  'Env_Awning_Pink',
  'Env_Awning_White',
  'Env_Roof_Coral',
  'Env_Door_Yellow',
  'Env_Brass',
  'Env_Sign_Dark',
  'Env_Bush_Mint',
  'Env_Bush_Sage',
  'Env_Hero_Trim',
  'Env_Hero_Cream',
  'Env_Hero_Gold',
  'Env_Hero_Roof',
]);

let cachedGlassCanvas: HTMLCanvasElement | null = null;
let cachedTiledGlassMaterial: THREE.MeshPhysicalMaterial | null = null;
let cachedPaneGlassMaterial: THREE.MeshPhysicalMaterial | null = null;

function getBoutiqueGlassCanvas(): HTMLCanvasElement | null {
  if (cachedGlassCanvas) return cachedGlassCanvas;
  if (typeof document === 'undefined') return null;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Warm cozy golden interior boutique glow behind glossy evening window panes
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0.0, '#F2B060');
  grad.addColorStop(0.36, '#FFE8B3');
  grad.addColorStop(0.72, '#FFCB7A');
  grad.addColorStop(1.0, '#E29248');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Soft warm diagonal glass glint streaks
  const drawStreak = (xStart: number, width: number, alpha: number) => {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(xStart, size);
    ctx.lineTo(xStart + width, size);
    ctx.lineTo(xStart + size + width, 0);
    ctx.lineTo(xStart + size, 0);
    ctx.closePath();
    ctx.fillStyle = `rgba(255, 250, 232, ${alpha})`;
    ctx.fill();
    ctx.restore();
  };

  drawStreak(-340, 78, 0.45);
  drawStreak(-235, 32, 0.28);
  drawStreak(45, 90, 0.44);
  drawStreak(160, 34, 0.28);
  drawStreak(430, 78, 0.42);

  // Subtle warm inner glass bevel highlight
  ctx.strokeStyle = 'rgba(255, 240, 200, 0.48)';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, size - 10, size - 10);

  cachedGlassCanvas = canvas;
  return canvas;
}

function buildGlassMaterial(repeatWrapping: boolean): THREE.MeshPhysicalMaterial {
  const canvas = getBoutiqueGlassCanvas();
  let texture: THREE.CanvasTexture | undefined;
  if (canvas) {
    texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = repeatWrapping ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    texture.wrapT = repeatWrapping ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
  }

  return new THREE.MeshPhysicalMaterial({
    map: texture,
    color: '#FFFFFF',
    roughness: 0.08,
    metalness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    reflectivity: 1.0,
    envMapIntensity: 1.65,
    emissive: new THREE.Color('#FFBA66'),
    emissiveIntensity: 0.68,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
}

function getTiledGlassMaterial(): THREE.MeshPhysicalMaterial {
  if (!cachedTiledGlassMaterial) {
    cachedTiledGlassMaterial = buildGlassMaterial(true);
  }
  return cachedTiledGlassMaterial;
}

function getBoutiquePaneGlassMaterial(): THREE.MeshPhysicalMaterial {
  if (!cachedPaneGlassMaterial) {
    cachedPaneGlassMaterial = buildGlassMaterial(false);
  }
  return cachedPaneGlassMaterial;
}

function ensureBoxProjectedUVs(geometry: THREE.BufferGeometry, scale = 0.52) {
  if (geometry.attributes.uv) return;
  const pos = geometry.attributes.position;
  const norm = geometry.attributes.normal;
  if (!pos) return;

  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = norm ? Math.abs(norm.getX(i)) : 0;
    const nz = norm ? Math.abs(norm.getZ(i)) : 1;

    const u = nx > nz ? z * scale : x * scale;
    const v = y * scale;
    uvs[i * 2] = u;
    uvs[i * 2 + 1] = v;
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
}

function ensurePlanarXZUVs(geometry: THREE.BufferGeometry, scale = 0.52) {
  if (geometry.attributes.uv) return;
  const pos = geometry.attributes.position;
  if (!pos) return;

  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uvs[i * 2] = pos.getX(i) * scale;
    uvs[i * 2 + 1] = pos.getZ(i) * scale;
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
}

const NOOP_RAYCAST: THREE.Object3D['raycast'] = () => null;

const LEFT_POND_PRUNE_MESHES = new Set([
  'Env_Wall_Trim',
  'Env_Soil',
  'Env_Bush_Mint',
  'Env_Bush_Sage',
  'Env_Flower_Pink',
  'Env_Flower_Yellow',
  'Env_Flower_Orange',
]);

function shouldPruneLeftPondMesh(name: string): boolean {
  return LEFT_POND_PRUNE_MESHES.has(name) || name.startsWith('Env_Lush_');
}

function pruneTrianglesInWorldBox(
  geometry: THREE.BufferGeometry,
  minX: number,
  maxX: number,
  maxY: number,
  minZWorld: number,
  maxZWorld: number
) {
  if (geometry.userData.leftPondPruned) return;
  geometry.userData.leftPondPruned = true;

  const pos = geometry.attributes.position;
  if (!pos) return;

  const minZLocal = minZWorld - GARDEN_ENVIRONMENT_OFFSET_Z;
  const maxZLocal = maxZWorld - GARDEN_ENVIRONMENT_OFFSET_Z;

  const isInsidePruneBox = (ia: number, ib: number, ic: number) => {
    const cx = (pos.getX(ia) + pos.getX(ib) + pos.getX(ic)) / 3;
    const cy = (pos.getY(ia) + pos.getY(ib) + pos.getY(ic)) / 3;
    const cz = (pos.getZ(ia) + pos.getZ(ib) + pos.getZ(ic)) / 3;
    return (
      cx >= minX &&
      cx <= maxX &&
      cy <= maxY &&
      cz >= minZLocal &&
      cz <= maxZLocal
    );
  };

  if (geometry.index) {
    const index = geometry.index;
    const arr = index.array;
    const kept: number[] = [];
    for (let i = 0; i < arr.length; i += 3) {
      const a = arr[i];
      const b = arr[i + 1];
      const c = arr[i + 2];
      if (!isInsidePruneBox(a, b, c)) {
        kept.push(a, b, c);
      }
    }
    if (kept.length !== arr.length) {
      geometry.setIndex(kept);
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
    }
    return;
  }

  let modified = false;
  for (let i = 0; i < pos.count; i += 3) {
    if (i + 2 >= pos.count) break;
    if (isInsidePruneBox(i, i + 1, i + 2)) {
      pos.setXYZ(i, 0, -100, 0);
      pos.setXYZ(i + 1, 0, -100, 0);
      pos.setXYZ(i + 2, 0, -100, 0);
      modified = true;
    }
  }
  if (modified) {
    pos.needsUpdate = true;
    geometry.computeBoundingSphere();
  }
}

const PEBBLE_COUNT_BY_TIER: Record<GraphicsTier, number> = {
  ultra_low: 80,
  low: 140,
  medium: 190,
  high: 240,
  ultra: 240,
};

const MAX_PATH_PEBBLES = 240;

const PEBBLE_PALETTE = ['#ECE3D5', '#D6C6B0', '#B7A997', '#A39584', '#DEC3AA'];

function GardenPathPebbles({ resolvedTier }: { resolvedTier: GraphicsTier }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const count = PEBBLE_COUNT_BY_TIER[resolvedTier];

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    let seed = 424242;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    for (let i = 0; i < MAX_PATH_PEBBLES; i++) {
      let px = 0;
      let py = 0.044;
      let pz = 5.0;

      if (i < 168) {
        // Central stone promenade edges flanking stepping stones
        const side = i % 2 === 0 ? -1 : 1;
        px = side * (0.48 + rand() * 1.08);
        pz = 2.1 + rand() * 9.1;
      } else if (i < 208) {
        // Boutique porch & front stone apron margins
        const side = i % 2 === 0 ? -1 : 1;
        px = side * (1.1 + rand() * 3.0);
        pz = 2.05 + rand() * 1.6;
      } else {
        // Front gate & welcome stone apron outer edges
        const side = i % 2 === 0 ? -1 : 1;
        px = side * (1.25 + rand() * 2.95);
        pz = 12.0 + rand() * 1.7;
        py = 0.06;
      }

      const sx = 0.68 + rand() * 0.78;
      const sy = 0.34 + rand() * 0.18;
      const sz = 0.68 + rand() * 0.78;

      dummy.position.set(px, py, pz);
      dummy.rotation.set(
        (rand() - 0.5) * 0.22,
        rand() * Math.PI * 2,
        (rand() - 0.5) * 0.22
      );
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      color.set(PEBBLE_PALETTE[Math.floor(rand() * PEBBLE_PALETTE.length)]);
      mesh.setColorAt(i, color);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, []);

  useEffect(() => {
    if (meshRef.current) {
      meshRef.current.count = count;
    }
  }, [count]);

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, MAX_PATH_PEBBLES]}
      castShadow={false}
      receiveShadow
      frustumCulled={false}
      raycast={NOOP_RAYCAST}
    >
      <dodecahedronGeometry args={[0.058, 0]} />
      <meshStandardMaterial roughness={0.88} metalness={0.02} />
    </instancedMesh>
  );
}

const LAWN_BLADE_COUNT_BY_TIER: Record<GraphicsTier, number> = {
  ultra_low: 120,
  low: 210,
  medium: 300,
  high: 390,
  ultra: 390,
};

const MAX_LAWN_BLADES = 390; // 130 3-blade grass tufts

const GRASS_BLADE_PALETTE = ['#7BB37A', '#8CC488', '#6A9F6B', '#9FD496', '#619364'];

function GardenLawnGrassTufts({ resolvedTier }: { resolvedTier: GraphicsTier }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const count = LAWN_BLADE_COUNT_BY_TIER[resolvedTier];

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    let seed = 884422;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const totalTufts = MAX_LAWN_BLADES / 3;

    for (let tIdx = 0; tIdx < totalTufts; tIdx++) {
      const side = tIdx % 2 === 0 ? -1 : 1;
      let tx = 0;
      let tz = 6.0;

      if (tIdx < 48) {
        // Outer left & right lawn wings beside flower beds (keep clear of left Koi pond & hanging egg chair)
        tx = side * (5.26 + rand() * 1.55);
        tz = 2.15 + rand() * 8.3;
        if (Math.hypot(tx - -5.95, tz - 7.25) < 0.72) {
          tx = -5.45;
          tz = 5.15 + rand() * 1.2;
        }
      } else if (tIdx < 80) {
        // Front lawn strips between flower beds & garden gate wall
        tx = side * (1.95 + rand() * 4.8);
        tz = 9.42 + rand() * 1.08;
      } else if (tIdx < 104) {
        // Back lawn strips between flower beds & boutique windows
        tx = side * (2.05 + rand() * 4.7);
        tz = 2.15 + rand() * 1.73;
      } else {
        // Inner edging hugging flower bed borders (clear of the benches at z 5.0..6.4)
        tx = side * (1.84 + rand() * 0.14);
        tz = rand() > 0.45 ? 6.52 + rand() * 2.73 : 4.05 + rand() * 0.83;
      }

      const baseYaw = rand() * Math.PI * 2;
      const tuftHeightScale = 0.78 + rand() * 0.56;

      for (let b = 0; b < 3; b++) {
        const instanceIdx = tIdx * 3 + b;
        const yaw = baseYaw + (b / 3) * Math.PI * 2 + (rand() - 0.5) * 0.45;
        const lean = 0.18 + rand() * 0.24;
        const bladeHeight = 0.19 * tuftHeightScale * (0.85 + rand() * 0.3);

        dummy.position.set(
          tx + Math.cos(yaw) * 0.032,
          0.06 + bladeHeight * 0.44 - 0.015,
          tz + Math.sin(yaw) * 0.032
        );
        dummy.rotation.set(Math.sin(yaw) * lean, yaw, -Math.cos(yaw) * lean);
        dummy.scale.set(
          0.9 + rand() * 0.35,
          bladeHeight / 0.19,
          0.9 + rand() * 0.35
        );
        dummy.updateMatrix();
        mesh.setMatrixAt(instanceIdx, dummy.matrix);

        color.set(
          GRASS_BLADE_PALETTE[Math.floor(rand() * GRASS_BLADE_PALETTE.length)]
        );
        mesh.setColorAt(instanceIdx, color);
      }
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, []);

  useEffect(() => {
    if (meshRef.current) {
      meshRef.current.count = count;
    }
  }, [count]);

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, MAX_LAWN_BLADES]}
      castShadow={false}
      receiveShadow
      frustumCulled={false}
      raycast={NOOP_RAYCAST}
    >
      <coneGeometry args={[0.028, 0.19, 3]} />
      <meshStandardMaterial roughness={0.86} metalness={0.02} />
    </instancedMesh>
  );
}

function BoutiqueWindowPane({
  position,
  width,
  height,
}: {
  position: [number, number, number];
  width: number;
  height: number;
}) {
  const glassMaterial = getBoutiquePaneGlassMaterial();
  const trimThickness = 0.036;

  return (
    <group position={position}>
      {/* Glossy sky-reflecting boutique window glass */}
      <mesh material={glassMaterial}>
        <planeGeometry args={[width, height]} />
      </mesh>
      {/* Slim cream-gold perimeter trim & '+' mullion crossbars */}
      <mesh position={[0, height / 2, 0.006]}>
        <boxGeometry args={[width + trimThickness, trimThickness, 0.016]} />
        <meshStandardMaterial color="#E6D2B5" roughness={0.45} metalness={0.25} />
      </mesh>
      <mesh position={[0, -height / 2, 0.006]}>
        <boxGeometry args={[width + trimThickness, trimThickness, 0.016]} />
        <meshStandardMaterial color="#E6D2B5" roughness={0.45} metalness={0.25} />
      </mesh>
      <mesh position={[-width / 2, 0, 0.006]}>
        <boxGeometry args={[trimThickness, height + trimThickness, 0.016]} />
        <meshStandardMaterial color="#E6D2B5" roughness={0.45} metalness={0.25} />
      </mesh>
      <mesh position={[width / 2, 0, 0.006]}>
        <boxGeometry args={[trimThickness, height + trimThickness, 0.016]} />
        <meshStandardMaterial color="#E6D2B5" roughness={0.45} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0, 0.006]}>
        <boxGeometry args={[width, 0.028, 0.014]} />
        <meshStandardMaterial color="#E6D2B5" roughness={0.45} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0, 0.006]}>
        <boxGeometry args={[0.028, height, 0.014]} />
        <meshStandardMaterial color="#E6D2B5" roughness={0.45} metalness={0.25} />
      </mesh>
    </group>
  );
}

function DoorGlassLeaf({ x }: { x: number }) {
  const glassMaterial = getBoutiquePaneGlassMaterial();
  const width = 0.6;
  const height = 1.48;
  const trimThickness = 0.032;

  return (
    <group position={[x, 1.5, 0.836]}>
      {/* Glossy reflective French-door glass pane cleanly in front of Env_Wood_Warm */}
      <mesh material={glassMaterial}>
        <planeGeometry args={[width, height]} />
      </mesh>
      {/* Slim cream-gold trim border */}
      <mesh position={[0, height / 2, 0.006]}>
        <boxGeometry args={[width + trimThickness, trimThickness, 0.014]} />
        <meshStandardMaterial color="#E6D2B5" roughness={0.45} metalness={0.25} />
      </mesh>
      <mesh position={[0, -height / 2, 0.006]}>
        <boxGeometry args={[width + trimThickness, trimThickness, 0.014]} />
        <meshStandardMaterial color="#E6D2B5" roughness={0.45} metalness={0.25} />
      </mesh>
      <mesh position={[-width / 2, 0, 0.006]}>
        <boxGeometry args={[trimThickness, height + trimThickness, 0.014]} />
        <meshStandardMaterial color="#E6D2B5" roughness={0.45} metalness={0.25} />
      </mesh>
      <mesh position={[width / 2, 0, 0.006]}>
        <boxGeometry args={[trimThickness, height + trimThickness, 0.014]} />
        <meshStandardMaterial color="#E6D2B5" roughness={0.45} metalness={0.25} />
      </mesh>
      {/* Horizontal French-door mullion bars */}
      <mesh position={[0, 0.25, 0.006]}>
        <boxGeometry args={[width, 0.028, 0.014]} />
        <meshStandardMaterial color="#E6D2B5" roughness={0.45} metalness={0.25} />
      </mesh>
      <mesh position={[0, -0.25, 0.006]}>
        <boxGeometry args={[width, 0.028, 0.014]} />
        <meshStandardMaterial color="#E6D2B5" roughness={0.45} metalness={0.25} />
      </mesh>
    </group>
  );
}

const WALL_FLOWER_TROUGH_SPOTS: Array<{
  x: number;
  z: number;
  leafScale: number;
  flowerColor: string;
  heightOffset: number;
}> = [
  { x: -1.32, z: 0.025, leafScale: 0.115, flowerColor: '#FB923C', heightOffset: 0.02 },
  { x: -1.04, z: -0.02, leafScale: 0.105, flowerColor: '#F9A8D4', heightOffset: 0.03 },
  { x: -0.76, z: 0.025, leafScale: 0.12, flowerColor: '#FFF7ED', heightOffset: 0.025 },
  { x: -0.46, z: -0.01, leafScale: 0.11, flowerColor: '#FDE047', heightOffset: 0.02 },
  { x: -0.16, z: 0.02, leafScale: 0.125, flowerColor: '#FB923C', heightOffset: 0.03 },
  { x: 0.14, z: -0.02, leafScale: 0.11, flowerColor: '#F9A8D4', heightOffset: 0.02 },
  { x: 0.44, z: 0.025, leafScale: 0.118, flowerColor: '#FFF7ED', heightOffset: 0.025 },
  { x: 0.74, z: -0.01, leafScale: 0.11, flowerColor: '#FB923C', heightOffset: 0.02 },
  { x: 1.04, z: 0.02, leafScale: 0.112, flowerColor: '#FDE047', heightOffset: 0.025 },
  { x: 1.32, z: -0.01, leafScale: 0.105, flowerColor: '#F9A8D4', heightOffset: 0.018 },
];

const FrontRightWallSignboard = memo(function FrontRightWallSignboard() {
  const wallSignTex = useTexture(WALL_SIGNBOARD_URL);

  const { faceMaterial, cutoutTexture } = useMemo(() => {
    let mapTex: THREE.Texture = wallSignTex;

    const img = wallSignTex.image as
      | (CanvasImageSource & { width?: number; height?: number })
      | undefined;

    if (typeof document !== 'undefined' && img && img.width && img.height) {
      const w = img.width;
      const h = img.height;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, w, h);
        try {
          const imageData = ctx.getImageData(0, 0, w, h);
          const data = imageData.data;
          for (let i = 0; i < data.length; i += 4) {
            const lum = Math.max(data[i], data[i + 1], data[i + 2]);
            if (lum <= 24) {
              data[i + 3] = 0;
            } else if (lum < 92) {
              const t = (lum - 24) / (92 - 24);
              data[i + 3] = Math.round(t * 255);
              // Brighten semi-transparent anti-aliased edge pixels to avoid dark haloing
              data[i] = Math.min(255, Math.round(215 + t * 40));
              data[i + 1] = Math.min(255, Math.round(212 + t * 43));
              data[i + 2] = Math.min(255, Math.round(205 + t * 50));
            } else {
              data[i + 3] = 255;
            }
          }
          ctx.putImageData(imageData, 0, 0);
          const canvasTex = new THREE.CanvasTexture(canvas);
          canvasTex.flipY = true;
          canvasTex.colorSpace = THREE.SRGBColorSpace;
          canvasTex.anisotropy = 16;
          canvasTex.minFilter = THREE.LinearMipmapLinearFilter;
          canvasTex.magFilter = THREE.LinearFilter;
          canvasTex.needsUpdate = true;
          mapTex = canvasTex;
        } catch {
          // Fall back to base texture if pixel read is unavailable
        }
      }
    }

    if (mapTex === wallSignTex) {
      wallSignTex.flipY = true;
      wallSignTex.colorSpace = THREE.SRGBColorSpace;
      wallSignTex.anisotropy = 16;
      wallSignTex.needsUpdate = true;
    }

    const material = new THREE.MeshStandardMaterial({
      map: mapTex,
      emissiveMap: mapTex,
      emissive: new THREE.Color('#FFF6E5'),
      emissiveIntensity: 0.95,
      color: '#FFFFFF',
      transparent: true,
      alphaTest: 0.06,
      roughness: 0.2,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });

    return {
      faceMaterial: material,
      cutoutTexture: mapTex !== wallSignTex ? mapTex : null,
    };
  }, [wallSignTex]);

  useEffect(() => {
    return () => {
      faceMaterial.dispose();
      cutoutTexture?.dispose();
    };
  }, [faceMaterial, cutoutTexture]);

  const signW = 3.45;
  const signH = 1.15;
  const trimT = 0.052;
  const frameDepth = 0.05;
  const signCenterY = 1.42;

  return (
    <group position={[4.25, 0, 11.72]}>
      {/* Slim brushed-gold mounting stanchions anchoring the open frame onto the garden wall top */}
      {[-1.42, 1.42].map((px) => (
        <group key={`post_${px}`} position={[px, 0.78, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.065, 0.16, 0.065]} />
            <meshStandardMaterial color="#E5B46A" metalness={0.7} roughness={0.26} />
          </mesh>
          <mesh position={[0, -0.075, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.12, 0.03, 0.12]} />
            <meshStandardMaterial color="#D49B4B" metalness={0.72} roughness={0.28} />
          </mesh>
        </group>
      ))}

      {/* Hollow brushed-gold architectural open frame (zero backing board behind lettering) */}
      <mesh
        position={[0, signCenterY + signH / 2 + trimT / 2 - 0.004, 0]}
        castShadow
      >
        <boxGeometry args={[signW + trimT * 2, trimT, frameDepth]} />
        <meshStandardMaterial color="#E5B46A" metalness={0.7} roughness={0.24} />
      </mesh>
      <mesh
        position={[0, signCenterY - signH / 2 - trimT / 2 + 0.004, 0]}
        castShadow
      >
        <boxGeometry args={[signW + trimT * 2, trimT, frameDepth]} />
        <meshStandardMaterial color="#E5B46A" metalness={0.7} roughness={0.24} />
      </mesh>
      <mesh
        position={[-signW / 2 - trimT / 2 + 0.004, signCenterY, 0]}
        castShadow
      >
        <boxGeometry args={[trimT, signH + trimT * 2, frameDepth]} />
        <meshStandardMaterial color="#E5B46A" metalness={0.7} roughness={0.24} />
      </mesh>
      <mesh
        position={[signW / 2 + trimT / 2 - 0.004, signCenterY, 0]}
        castShadow
      >
        <boxGeometry args={[trimT, signH + trimT * 2, frameDepth]} />
        <meshStandardMaterial color="#E5B46A" metalness={0.7} roughness={0.24} />
      </mesh>

      {/* Transparent-cutout luminous Miyako Home / VIETBEAUTIES lettering (exact 3:1 ratio, enlarged) */}
      <mesh position={[0, signCenterY, 0.004]} material={faceMaterial}>
        <planeGeometry args={[signW, signH]} />
      </mesh>

      {/* Overhead twin brass boutique gallery lamps mounted atop the gold frame */}
      {[-1.05, 1.05].map((lx) => (
        <group key={`lamp_${lx}`} position={[lx, signCenterY + signH / 2 + trimT, 0]}>
          {/* Mounting collar */}
          <mesh position={[0, 0.01, 0]}>
            <cylinderGeometry args={[0.045, 0.045, 0.025, 16]} />
            <meshStandardMaterial color="#E5B46A" metalness={0.72} roughness={0.24} />
          </mesh>
          {/* Curved neck arm reaching forward */}
          <mesh position={[0, 0.065, 0.095]} rotation={[0.45, 0, 0]}>
            <cylinderGeometry args={[0.016, 0.016, 0.24, 10]} />
            <meshStandardMaterial color="#E5B46A" metalness={0.72} roughness={0.24} />
          </mesh>
          {/* Angled bronze lamp shade + warm glowing bulb */}
          <group position={[0, 0.07, 0.2]} rotation={[-0.45, 0, 0]}>
            <mesh>
              <coneGeometry args={[0.105, 0.12, 18, 1, false]} />
              <meshStandardMaterial color="#2D2336" metalness={0.55} roughness={0.32} />
            </mesh>
            <mesh position={[0, -0.048, 0]}>
              <sphereGeometry args={[0.048, 14, 14]} />
              <meshStandardMaterial
                color="#FFF6DC"
                emissive="#FFE6A8"
                emissiveIntensity={2.2}
                roughness={0.18}
              />
            </mesh>
          </group>
        </group>
      ))}

      {/* Subtle warm gallery light washing the open-frame lettering & floral trough */}
      <pointLight
        position={[0, 1.95, 0.55]}
        color="#FFD79A"
        intensity={0.95}
        distance={4.8}
        decay={2}
      />

      {/* Corner botanical sprigs & warm fairy-light pearls */}
      {[-signW / 2 - trimT * 0.4, signW / 2 + trimT * 0.4].map((cx) => {
        const dir = cx < 0 ? -1 : 1;
        return (
          <group
            key={`corner_${cx}`}
            position={[cx, signCenterY + signH / 2 + trimT * 0.2, 0.025]}
          >
            <mesh position={[dir * 0.02, 0.02, 0.01]}>
              <sphereGeometry args={[0.036, 12, 12]} />
              <meshStandardMaterial
                color="#FFF3D1"
                emissive="#FFE4A1"
                emissiveIntensity={2.0}
              />
            </mesh>
            <mesh position={[dir * 0.055, -0.1, 0.01]} rotation={[0, 0, dir * 0.35]}>
              <dodecahedronGeometry args={[0.085, 0]} />
              <meshStandardMaterial color="#5E9E66" roughness={0.84} />
            </mesh>
            <mesh position={[dir * 0.035, -0.2, 0.02]} rotation={[0, 0, -dir * 0.2]}>
              <dodecahedronGeometry args={[0.068, 0]} />
              <meshStandardMaterial color="#7BC07D" roughness={0.82} />
            </mesh>
            <mesh position={[dir * 0.055, -0.14, 0.06]}>
              <sphereGeometry args={[0.032, 10, 10]} />
              <meshStandardMaterial color="#FB923C" roughness={0.62} />
            </mesh>
          </group>
        );
      })}

      {/* Low cream-stone planter trough tucked along wall base with Miyako florals */}
      <group position={[0, 0.11, 0.2]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.95, 0.22, 0.20]} />
          <meshStandardMaterial color="#EFE3D3" roughness={0.85} metalness={0.02} />
        </mesh>
        {/* Slim cream stone lip */}
        <mesh position={[0, 0.115, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.02, 0.03, 0.23]} />
          <meshStandardMaterial color="#F7EFE4" roughness={0.8} />
        </mesh>
        {/* Dark garden soil bed */}
        <mesh position={[0, 0.115, 0]}>
          <boxGeometry args={[2.84, 0.02, 0.16]} />
          <meshStandardMaterial color="#4A3222" roughness={0.95} />
        </mesh>
        {/* Lush foliage & blossoms along the trough */}
        {WALL_FLOWER_TROUGH_SPOTS.map((spot, idx) => (
          <group key={`trough_flower_${idx}`} position={[spot.x, 0.16, spot.z]}>
            <mesh castShadow={false}>
              <dodecahedronGeometry args={[spot.leafScale, 0]} />
              <meshStandardMaterial
                color={idx % 2 === 0 ? '#68AA6E' : '#81C482'}
                roughness={0.86}
              />
            </mesh>
            <mesh
              position={[0.02, spot.leafScale * 0.68 + spot.heightOffset, 0.02]}
            >
              <sphereGeometry args={[0.038, 10, 10]} />
              <meshStandardMaterial color={spot.flowerColor} roughness={0.58} />
            </mesh>
            <mesh
              position={[-0.045, spot.leafScale * 0.5 + spot.heightOffset * 0.5, 0.035]}
            >
              <sphereGeometry args={[0.026, 8, 8]} />
              <meshStandardMaterial color="#FFFDF7" roughness={0.65} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
});

// Module-level caches: the GLB scene is cached by useGLTF across courtyard visits, so the
// materials assigned to it must outlive a single mount too.
let gravelMaterialCache: THREE.MeshStandardMaterial | null = null;
let grassMaterialCache: THREE.MeshStandardMaterial | null = null;

function getGravelMaterial(): THREE.MeshStandardMaterial {
  if (!gravelMaterialCache) {
    const tex = getGardenGravelTexture();
    gravelMaterialCache = new THREE.MeshStandardMaterial({
      map: tex ?? undefined,
      color: '#F5EDE2',
      roughness: 0.92,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: DEPTH_BIAS_BY_NAME.Env_Stone_Path[0],
      polygonOffsetUnits: DEPTH_BIAS_BY_NAME.Env_Stone_Path[1],
    });
  }
  return gravelMaterialCache;
}

function getGrassMaterial(): THREE.MeshStandardMaterial {
  if (!grassMaterialCache) {
    const tex = getGardenGrassTexture();
    grassMaterialCache = new THREE.MeshStandardMaterial({
      map: tex ?? undefined,
      color: '#EEF6EC',
      roughness: 0.92,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: DEPTH_BIAS_BY_NAME.Env_Grass_Light[0],
      polygonOffsetUnits: DEPTH_BIAS_BY_NAME.Env_Grass_Light[1],
    });
  }
  return grassMaterialCache;
}

export const GardenEnvironment3D = memo(function GardenEnvironment3D() {
  const { scene } = useGLTF(ENVIRONMENT_URL);
  const signboardTex = useTexture(SIGNBOARD_LOGO_URL);
  const resolvedTier = useWorkshopStore((s) => s.resolvedGraphicsTier);
  const signboardMaterial = useMemo(() => {
    signboardTex.flipY = true;
    signboardTex.colorSpace = THREE.SRGBColorSpace;
    signboardTex.anisotropy = 16;
    signboardTex.minFilter = THREE.LinearMipmapLinearFilter;
    signboardTex.magFilter = THREE.LinearFilter;
    signboardTex.needsUpdate = true;

    return new THREE.MeshStandardMaterial({
      map: signboardTex,
      emissiveMap: signboardTex,
      emissive: new THREE.Color('#FFF8EE'),
      emissiveIntensity: 0.65,
      color: '#FFFFFF',
      roughness: 0.32,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
  }, [signboardTex]);
  const gravelMaterial = useMemo(() => getGravelMaterial(), []);
  const grassMaterial = useMemo(() => getGrassMaterial(), []);

  const stuccoTex = useMemo(() => getStuccoPlasterTextures(), []);
  const roofTex = useMemo(() => getRoofTileTextures(), []);
  const stoneTrimTex = useMemo(() => getStoneTrimTextures(), []);

  useEffect(() => {
    const glassMaterial = getTiledGlassMaterial();

    // useGLTF caches `scene` for the whole session. Geometry pruning, UV generation and
    // material patching only need to happen once; redoing them on every courtyard visit
    // cost a main-thread stall plus shader re-acquisition. Only tier-dependent visibility
    // is re-applied each time.
    const alreadyProcessed = scene.userData.miyakoProcessed === true;

    scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;

      // The 70k-triangle wildflower carpet is the first thing to drop on weak devices.
      if (object.name.startsWith('Env_Lush_')) {
        object.visible = GRAPHICS_PRESETS[resolvedTier].enableWildflowers;
      }
      if (alreadyProcessed) return;

      object.receiveShadow = true;
      object.castShadow = SHADOW_CASTER_NAMES.has(object.name);

      if (shouldPruneLeftPondMesh(object.name)) {
        pruneTrianglesInWorldBox(object.geometry, -5.06, -2.02, 1.45, 4.02, 9.28);
      }

      if (object.name === 'Env_Glass_Warm') {
        ensureBoxProjectedUVs(object.geometry, 0.52);
        object.material = glassMaterial;
        return;
      }

      if (object.name === 'Env_Stone_Path') {
        ensurePlanarXZUVs(object.geometry, 0.52);
        object.material = gravelMaterial;
        return;
      }

      if (object.name === 'Env_Grass_Light') {
        ensurePlanarXZUVs(object.geometry, 0.42);
        object.material = grassMaterial;
        return;
      }

      if (object.name === 'Env_Hero_Logo') {
        object.visible = false;
        return;
      }

      if ((object.name === 'Env_Wall_Cream' || object.name === 'Env_Hero_Cream') && stuccoTex) {
        ensureBoxProjectedUVs(object.geometry, 0.35);
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of materials) {
          if (material instanceof THREE.MeshStandardMaterial) {
            material.map = stuccoTex.map;
            material.bumpMap = stuccoTex.bumpMap;
            material.bumpScale = 0.025;
            material.roughness = 0.88;
            material.needsUpdate = true;
          }
        }
      }

      if ((object.name === 'Env_Roof_Coral' || object.name === 'Env_Hero_Roof') && roofTex) {
        ensureBoxProjectedUVs(object.geometry, 0.48);
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of materials) {
          if (material instanceof THREE.MeshStandardMaterial) {
            material.map = roofTex.map;
            material.bumpMap = roofTex.bumpMap;
            material.bumpScale = 0.036;
            material.roughness = 0.84;
            material.needsUpdate = true;
          }
        }
      }

      if ((object.name === 'Env_Wall_Trim' || object.name === 'Env_Hero_Trim') && stoneTrimTex) {
        ensureBoxProjectedUVs(object.geometry, 0.5);
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of materials) {
          if (material instanceof THREE.MeshStandardMaterial) {
            material.map = stoneTrimTex.map;
            material.bumpMap = stoneTrimTex.bumpMap;
            material.bumpScale = 0.018;
            material.roughness = 0.82;
            material.needsUpdate = true;
          }
        }
      }

      if (object.name === 'Env_Lamp_Glow' || object.name === 'Env_Hero_Glow') {
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of materials) {
          if (material instanceof THREE.MeshStandardMaterial) {
            if (object.name === 'Env_Lamp_Glow') {
              material.color.set('#FFF4D2');
              material.emissive.set('#FFDA85');
              material.emissiveIntensity = 2.1;
              material.roughness = 0.2;
            } else {
              material.emissive.set('#FFD27D');
              material.emissiveIntensity = 1.65;
            }
            material.needsUpdate = true;
          }
        }
      }

      const depthBias = DEPTH_BIAS_BY_NAME[object.name];
      if (depthBias) {
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of materials) {
          material.polygonOffset = true;
          material.polygonOffsetFactor = depthBias[0];
          material.polygonOffsetUnits = depthBias[1];
          material.needsUpdate = true;
        }
      }
    });
    scene.userData.miyakoProcessed = true;
  }, [scene, resolvedTier, gravelMaterial, grassMaterial, stuccoTex, roofTex, stoneTrimTex]);

  return (
    <group>
      <primitive object={scene} position={[0, 0, GARDEN_ENVIRONMENT_OFFSET_Z]} />

      {/* Dedicated front-facing circular signboard facing +Z cleanly */}
      <mesh position={[0, 6.05, 1.065]} material={signboardMaterial}>
        <circleGeometry args={[1.08, 64]} />
      </mesh>

      {/* Front-right courtyard entrance wall Miyako Home / VIETBEAUTIES signboard */}
      <FrontRightWallSignboard />

      {/* 3D Instanced River Pebbles scattered cleanly around promenade & walkway borders */}
      <GardenPathPebbles resolvedTier={resolvedTier} />

      {/* 3D Instanced Grass Tufts on the open lawn wings & margins around flower beds */}
      <GardenLawnGrassTufts resolvedTier={resolvedTier} />

      {/* Ground-floor glossy shopfront window panes */}
      <BoutiqueWindowPane position={[-2.55, 1.62, 0.824]} width={2.0} height={1.5} />
      <BoutiqueWindowPane position={[2.55, 1.62, 0.824]} width={2.0} height={1.5} />

      {/* Second-floor glossy boutique window panes */}
      <BoutiqueWindowPane position={[-2.15, 4.35, 0.814]} width={1.42} height={1.14} />
      <BoutiqueWindowPane position={[2.15, 4.35, 0.814]} width={1.42} height={1.14} />

      {/* French-door glass panels on both leaves of the boutique double door */}
      <DoorGlassLeaf x={-0.52} />
      <DoorGlassLeaf x={0.52} />
    </group>
  );
});
