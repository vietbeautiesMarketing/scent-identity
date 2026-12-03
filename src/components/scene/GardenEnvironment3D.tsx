import { useGLTF } from '@react-three/drei';
import { memo, useEffect } from 'react';
import * as THREE from 'three';
import { useWorkshopStore } from '../../store/useWorkshopStore';
import { GRAPHICS_PRESETS } from '../../utils/graphicsQuality';

const ENVIRONMENT_URL = '/models/Miyako_Environment.glb';
useGLTF.preload(ENVIRONMENT_URL);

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

  // Luminous cool sky-blue top reflection fading into warm glowing boutique interior
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0.0, '#9AD8FF');
  grad.addColorStop(0.36, '#D8F1FF');
  grad.addColorStop(0.68, '#FFF4DC');
  grad.addColorStop(1.0, '#FBD8A2');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // High-contrast diagonal specular glass glint streaks
  const drawStreak = (xStart: number, width: number, alpha: number) => {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(xStart, size);
    ctx.lineTo(xStart + width, size);
    ctx.lineTo(xStart + size + width, 0);
    ctx.lineTo(xStart + size, 0);
    ctx.closePath();
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.fill();
    ctx.restore();
  };

  drawStreak(-340, 78, 0.78);
  drawStreak(-235, 32, 0.42);
  drawStreak(45, 90, 0.76);
  drawStreak(160, 34, 0.42);
  drawStreak(430, 78, 0.74);

  // Subtle inner glass edge bevel highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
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
    roughness: 0.06,
    metalness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 1.0,
    envMapIntensity: 1.9,
    emissive: new THREE.Color('#FFF0D4'),
    emissiveIntensity: 0.16,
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

export const GardenEnvironment3D = memo(function GardenEnvironment3D() {
  const { scene } = useGLTF(ENVIRONMENT_URL);
  const resolvedTier = useWorkshopStore((s) => s.resolvedGraphicsTier);

  useEffect(() => {
    const glassMaterial = getTiledGlassMaterial();

    scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;

      object.receiveShadow = true;
      object.castShadow = SHADOW_CASTER_NAMES.has(object.name);
      // The 70k-triangle wildflower carpet is the first thing to drop on weak devices.
      if (object.name.startsWith('Env_Lush_')) {
        object.visible = GRAPHICS_PRESETS[resolvedTier].enableWildflowers;
      }

      if (object.name === 'Env_Glass_Warm') {
        ensureBoxProjectedUVs(object.geometry, 0.52);
        object.material = glassMaterial;
        return;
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
  }, [scene, resolvedTier]);

  return (
    <group>
      <primitive object={scene} position={[0, 0, GARDEN_ENVIRONMENT_OFFSET_Z]} />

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
