import { useFrame } from '@react-three/fiber';
import { memo, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { GRAPHICS_PRESETS } from '../../../utils/graphicsQuality';

let cachedGlowTex: THREE.CanvasTexture | null = null;

function getRadialGlowTexture(): THREE.CanvasTexture | null {
  if (cachedGlowTex) return cachedGlowTex;
  if (typeof document === 'undefined') return null;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 2, half, half, half);
  grad.addColorStop(0.0, 'rgba(255, 244, 214, 0.96)');
  grad.addColorStop(0.32, 'rgba(255, 206, 128, 0.48)');
  grad.addColorStop(0.7, 'rgba(251, 146, 60, 0.14)');
  grad.addColorStop(1.0, 'rgba(251, 146, 60, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedGlowTex = tex;
  return tex;
}

interface LampGlowSpec {
  pos: [number, number, number];
  radius: number;
  clipY: number;
  opacity: number;
}

const LAMP_GLOW_SPECS: LampGlowSpec[] = [
  { pos: [-1.55, 2.62, 3.5], radius: 0.85, clipY: 2.38, opacity: 0.48 },
  { pos: [1.55, 2.62, 3.5], radius: 0.85, clipY: 2.38, opacity: 0.48 },
  { pos: [-1.55, 2.62, 8.7], radius: 0.85, clipY: 2.38, opacity: 0.48 },
  { pos: [1.55, 2.62, 8.7], radius: 0.85, clipY: 2.38, opacity: 0.48 },
  { pos: [-1.85, 1.62, 11.5], radius: 0.62, clipY: 1.47, opacity: 0.52 },
  { pos: [1.85, 1.62, 11.5], radius: 0.62, clipY: 1.47, opacity: 0.52 },
  { pos: [-8.6, 3.135, 15.15], radius: 0.92, clipY: 2.86, opacity: 0.48 },
  { pos: [-3.4, 3.135, 15.15], radius: 0.92, clipY: 2.86, opacity: 0.48 },
  { pos: [3.4, 3.135, 15.15], radius: 0.92, clipY: 2.86, opacity: 0.48 },
  { pos: [8.6, 3.135, 15.15], radius: 0.92, clipY: 2.86, opacity: 0.48 },
];

const GROUND_LIGHT_POOLS: {
  pos: [number, number, number];
  size: number;
  opacity: number;
}[] = [
  // Promenade lampposts (centered slightly toward open stone path so curbs never clip them)
  { pos: [-1.15, 0.075, 3.5], size: 1.9, opacity: 0.3 },
  { pos: [1.15, 0.075, 3.5], size: 1.9, opacity: 0.3 },
  { pos: [-1.15, 0.075, 8.7], size: 1.9, opacity: 0.3 },
  { pos: [1.15, 0.075, 8.7], size: 1.9, opacity: 0.3 },
  // Open gate welcome pool (strictly in gateway gap away from pillars)
  { pos: [0, 0.075, 11.5], size: 2.0, opacity: 0.3 },
  // Even circular cap glow strictly inside the 0.68x0.68 gate pillar caps
  { pos: [-1.85, 1.476, 11.5], size: 0.62, opacity: 0.42 },
  { pos: [1.85, 1.476, 11.5], size: 0.62, opacity: 0.42 },
  // Front sidewalk lamps (centered on open walkway away from pillar walls)
  { pos: [-8.6, 0.064, 14.35], size: 2.2, opacity: 0.28 },
  { pos: [-3.4, 0.064, 14.35], size: 2.2, opacity: 0.28 },
  { pos: [3.4, 0.064, 14.35], size: 2.2, opacity: 0.28 },
  { pos: [8.6, 0.064, 14.35], size: 2.2, opacity: 0.28 },
  // Storefront doorway & window walkway washes
  { pos: [-2.35, 0.078, 1.8], size: 2.4, opacity: 0.28 },
  { pos: [0, 0.078, 1.75], size: 2.4, opacity: 0.36 },
  { pos: [2.35, 0.078, 1.8], size: 2.4, opacity: 0.28 },
];

const LAMP_GLOW_VERTEX = /* glsl */ `
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying vec3 vWorldPos;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vec4 mvPos = viewMatrix * worldPos;
    vViewPos = -mvPos.xyz;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const LAMP_GLOW_FRAGMENT = /* glsl */ `
  uniform float uClipY;
  uniform float uOpacity;
  uniform vec3 uColor;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying vec3 vWorldPos;

  void main() {
    float rim = clamp(dot(normalize(vNormalView), normalize(vViewPos)), 0.0, 1.0);
    float glow = pow(rim, 2.6);
    float clipMask = smoothstep(uClipY, uClipY + 0.08, vWorldPos.y);
    float alpha = glow * clipMask * uOpacity;
    if (alpha < 0.002) discard;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

function LampGlowSphere({
  spec,
  meshRef,
}: {
  spec: LampGlowSpec;
  meshRef: (el: THREE.Mesh | null) => void;
}) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: LAMP_GLOW_VERTEX,
        fragmentShader: LAMP_GLOW_FRAGMENT,
        uniforms: {
          uClipY: { value: spec.clipY },
          uOpacity: { value: spec.opacity },
          uColor: { value: new THREE.Color('#FFCE82') },
        },
        transparent: true,
        depthWrite: false,
        depthTest: true,
        blending: THREE.AdditiveBlending,
      }),
    [spec.clipY, spec.opacity]
  );

  return (
    <mesh ref={meshRef} position={spec.pos} material={material}>
      <sphereGeometry args={[spec.radius, 18, 14]} />
    </mesh>
  );
}

const FESTOON_SPANS: {
  start: [number, number, number];
  end: [number, number, number];
  bulbs: number;
  sag: number;
}[] = [
  { start: [-1.55, 2.58, 3.5], end: [1.55, 2.58, 3.5], bulbs: 6, sag: 0.34 },
  { start: [-1.55, 2.58, 8.7], end: [1.55, 2.58, 8.7], bulbs: 6, sag: 0.34 },
  { start: [-1.55, 2.58, 3.5], end: [1.55, 2.58, 8.7], bulbs: 8, sag: 0.48 },
  { start: [1.55, 2.58, 3.5], end: [-1.55, 2.58, 8.7], bulbs: 8, sag: 0.48 },
];

const PORCH_LANTERNS: [number, number, number][] = [
  [-1.4, 0.24, 1.85],
  [1.4, 0.24, 1.85],
];

const FLOWERBED_CANDLE_JARS: [number, number, number][] = [
  [-1.95, 0.42, 4.3],
  [1.95, 0.42, 4.3],
  [-1.95, 0.42, 8.9],
  [1.95, 0.42, 8.9],
];

interface FestoonSegment {
  midpoint: [number, number, number];
  quaternion: THREE.Quaternion;
  length: number;
}

function buildFestoonGeometryData() {
  const bulbs: [number, number, number][] = [];
  const segments: FestoonSegment[] = [];
  const up = new THREE.Vector3(0, 1, 0);

  for (const span of FESTOON_SPANS) {
    const start = new THREE.Vector3(...span.start);
    const end = new THREE.Vector3(...span.end);
    const points: THREE.Vector3[] = [start];

    for (let i = 1; i <= span.bulbs; i++) {
      const t = i / (span.bulbs + 1);
      const pt = new THREE.Vector3().lerpVectors(start, end, t);
      pt.y -= Math.sin(t * Math.PI) * span.sag;
      points.push(pt);
      bulbs.push([pt.x, pt.y - 0.045, pt.z]);
    }
    points.push(end);

    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      const dir = new THREE.Vector3().subVectors(b, a);
      const len = dir.length();
      const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
      const quat = new THREE.Quaternion().setFromUnitVectors(up, dir.normalize());
      segments.push({
        midpoint: [mid.x, mid.y, mid.z],
        quaternion: quat,
        length: len,
      });
    }
  }

  return { bulbs, segments };
}

function GardenFestoonStrings() {
  const { bulbs, segments } = useMemo(() => buildFestoonGeometryData(), []);

  return (
    <group>
      {segments.map((seg, idx) => (
        <mesh
          key={`wire-${idx}`}
          position={seg.midpoint}
          quaternion={seg.quaternion}
        >
          <cylinderGeometry args={[0.008, 0.008, seg.length, 5]} />
          <meshBasicMaterial color="#262235" />
        </mesh>
      ))}
      {bulbs.map((pos, idx) => (
        <group key={`bulb-${idx}`} position={pos}>
          <mesh position={[0, 0.036, 0]}>
            <cylinderGeometry args={[0.014, 0.014, 0.028, 6]} />
            <meshBasicMaterial color="#262235" />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.042, 8, 6]} />
            <meshStandardMaterial
              color="#FFF3C4"
              emissive="#FDBA74"
              emissiveIntensity={2.0}
              roughness={0.2}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

interface FireflySeed {
  baseX: number;
  baseY: number;
  baseZ: number;
  freqX: number;
  freqY: number;
  freqZ: number;
  phase: number;
  radius: number;
}

function GardenFireflies({ count }: { count: number }) {
  const seeds = useMemo<FireflySeed[]>(
    () =>
      Array.from({ length: count }, (_, idx) => {
        const side = idx % 2 === 0 ? -1 : 1;
        const n = (idx * 37) % 100;
        const m = (idx * 73) % 100;
        return {
          baseX: side * (2.25 + (n / 100) * 2.15),
          baseY: 0.65 + ((idx * 19) % 11) * 0.095,
          baseZ: 4.1 + (m / 100) * 4.9,
          freqX: 0.45 + (idx % 4) * 0.14,
          freqY: 0.9 + (idx % 3) * 0.28,
          freqZ: 0.5 + ((idx + 1) % 4) * 0.12,
          phase: idx * 1.37,
          radius: 0.28 + (idx % 3) * 0.1,
        };
      }),
    [count]
  );

  const meshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const matRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    for (let i = 0; i < seeds.length; i++) {
      const f = seeds[i];
      const mesh = meshRefs.current[i];
      const mat = matRefs.current[i];
      if (!mesh || !mat) continue;

      mesh.position.set(
        f.baseX + Math.sin(t * f.freqX + f.phase) * f.radius,
        f.baseY + Math.sin(t * f.freqY + f.phase * 1.3) * 0.22,
        f.baseZ + Math.cos(t * f.freqZ + f.phase) * f.radius
      );
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.6 + f.phase * 2.1);
      const scale = 0.65 + pulse * 0.65;
      mesh.scale.setScalar(scale);
      mat.opacity = 0.25 + pulse * 0.72;
    }
  });

  return (
    <group>
      {seeds.map((f, idx) => (
        <mesh
          key={`firefly-${idx}`}
          ref={(el) => {
            meshRefs.current[idx] = el;
          }}
          position={[f.baseX, f.baseY, f.baseZ]}
        >
          <sphereGeometry args={[0.028, 6, 6]} />
          <meshBasicMaterial
            ref={(el) => {
              matRefs.current[idx] = el;
            }}
            color={idx % 2 === 0 ? '#FDE68A' : '#FDBA74'}
            transparent
            opacity={0.7}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}

export const CourtyardNightAmbience3D = memo(function CourtyardNightAmbience3D() {
  const resolvedTier = useWorkshopStore((s) => s.resolvedGraphicsTier);
  const cfg = GRAPHICS_PRESETS[resolvedTier];
  const glowTex = useMemo(() => getRadialGlowTexture(), []);

  const starGeo = useMemo(() => {
    const count = 150;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // Deterministic pseudo-random stars across upper sky dome
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233 + 1.5) * 43758.5453;
      const s3 = Math.sin(i * 39.425 + 4.1) * 43758.5453;
      const r1 = s1 - Math.floor(s1);
      const r2 = s2 - Math.floor(s2);
      const r3 = s3 - Math.floor(s3);
      positions[i * 3] = (r1 - 0.5) * 72;
      positions[i * 3 + 1] = 8.5 + r2 * 19.5;
      positions[i * 3 + 2] = -8 - r3 * 30;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  const starMatRef = useRef<THREE.PointsMaterial>(null);
  const haloRefs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (starMatRef.current) {
      starMatRef.current.opacity = 0.72 + Math.sin(t * 1.4) * 0.16;
    }
    for (let i = 0; i < haloRefs.current.length; i++) {
      const mesh = haloRefs.current[i];
      if (!mesh) continue;
      const breathe = 1 + Math.sin(t * 2.1 + i * 0.9) * 0.045;
      mesh.scale.setScalar(breathe);
    }
  });

  const fireflyCount =
    resolvedTier === 'ultra' || resolvedTier === 'high' ? 16 : 10;

  return (
    <group>
      {/* Twinkling Evening Starfield */}
      <points geometry={starGeo}>
        <pointsMaterial
          ref={starMatRef}
          color="#FFF7E2"
          size={0.18}
          sizeAttenuation
          transparent
          opacity={0.78}
          depthWrite={false}
        />
      </points>

      {/* Luminous Moon & Soft Sky Halo */}
      <group position={[11.5, 13.5, -20]}>
        <mesh>
          <sphereGeometry args={[1.45, 20, 16]} />
          <meshBasicMaterial color="#FFF7DB" />
        </mesh>
        {glowTex && (
          <sprite scale={[7.5, 7.5, 1]}>
            <spriteMaterial
              map={glowTex}
              color="#FDE68A"
              transparent
              opacity={0.45}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </sprite>
        )}
      </group>

      {/* Strategic Evening Point Lights */}
      <pointLight
        position={[0, 3.2, 2.2]}
        color="#FFBA6B"
        intensity={3.6}
        distance={12}
        decay={1.5}
      />
      {cfg.enablePointLights && (
        <>
          <pointLight
            position={[0, 2.6, 6.2]}
            color="#FFBD6E"
            intensity={2.9}
            distance={11}
            decay={1.5}
          />
          <pointLight
            position={[0, 2.5, 12.2]}
            color="#FFC273"
            intensity={2.7}
            distance={12}
            decay={1.5}
          />
        </>
      )}

      {/* Soft Volumetric 3D Lamp Glow Halos (Clipped cleanly above pillar caps & ledges) */}
      {LAMP_GLOW_SPECS.map((spec, idx) => (
        <LampGlowSphere
          key={`halo-${idx}`}
          spec={spec}
          meshRef={(el) => {
            haloRefs.current[idx] = el;
          }}
        />
      ))}

      {/* Additive Ground & Storefront Warm Light Pools */}
      {glowTex &&
        GROUND_LIGHT_POOLS.map((pool, idx) => (
          <mesh
            key={`pool-${idx}`}
            position={pool.pos}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <planeGeometry args={[pool.size, pool.size]} />
            <meshBasicMaterial
              map={glowTex}
              color="#FFC575"
              transparent
              opacity={pool.opacity}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        ))}

      {/* Overhead Festoon Cafe String Fairy Lights */}
      <GardenFestoonStrings />

      {/* Warm Glowing Porch Lanterns Flanking Boutique Door */}
      {PORCH_LANTERNS.map((pos, idx) => (
        <group key={`porch-lantern-${idx}`} position={pos}>
          <mesh position={[0, -0.07, 0]}>
            <cylinderGeometry args={[0.11, 0.13, 0.05, 10]} />
            <meshStandardMaterial color="#2C253E" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.04, 0]}>
            <cylinderGeometry args={[0.095, 0.095, 0.18, 10]} />
            <meshStandardMaterial
              color="#FFF4D6"
              emissive="#FDBA74"
              emissiveIntensity={1.9}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[0, 0.16, 0]}>
            <coneGeometry args={[0.12, 0.09, 10]} />
            <meshStandardMaterial color="#2C253E" roughness={0.5} />
          </mesh>
        </group>
      ))}

      {/* Glowing Pathway Candle Jars Along Flower Beds */}
      {FLOWERBED_CANDLE_JARS.map((pos, idx) => (
        <group key={`candle-jar-${idx}`} position={pos}>
          <mesh>
            <cylinderGeometry args={[0.055, 0.06, 0.11, 8]} />
            <meshStandardMaterial
              color="#FFF7E2"
              emissive="#FFBE6B"
              emissiveIntensity={1.7}
              roughness={0.25}
            />
          </mesh>
        </group>
      ))}

      {/* Drifting Fireflies Over Garden Flower Beds */}
      {cfg.enableAmbientParticles && <GardenFireflies count={fireflyCount} />}
    </group>
  );
});
