import { useFrame } from '@react-three/fiber';
import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

const NO_RAYCAST = () => null;

let cachedWashTexture: THREE.CanvasTexture | null = null;
let cachedSunbeamTexture: THREE.CanvasTexture | null = null;

function getSoftEllipticalWashTexture(): THREE.CanvasTexture | null {
  if (cachedWashTexture) return cachedWashTexture;
  if (typeof document === 'undefined') return null;

  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);

  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, 'rgb(255, 255, 255)');
  grad.addColorStop(0.28, 'rgb(190, 190, 190)');
  grad.addColorStop(0.62, 'rgb(70, 70, 70)');
  grad.addColorStop(1, 'rgb(0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  cachedWashTexture = tex;
  return tex;
}

function getSoftSunbeamTexture(): THREE.CanvasTexture | null {
  if (cachedSunbeamTexture) return cachedSunbeamTexture;
  if (typeof document === 'undefined') return null;

  const w = 64;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, w, h);

  // Smooth horizontal feather so beam edges are completely invisible
  const hGrad = ctx.createLinearGradient(0, 0, w, 0);
  hGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
  hGrad.addColorStop(0.24, 'rgba(255, 255, 255, 0.55)');
  hGrad.addColorStop(0.5, 'rgba(255, 255, 255, 1)');
  hGrad.addColorStop(0.76, 'rgba(255, 255, 255, 0.55)');
  hGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, w, h);

  // Multiply vertical fade (soft top entry, gentle dissolve toward floor)
  ctx.globalCompositeOperation = 'multiply';
  const vGrad = ctx.createLinearGradient(0, 0, 0, h);
  vGrad.addColorStop(0, 'rgb(20, 20, 20)');
  vGrad.addColorStop(0.2, 'rgb(255, 255, 255)');
  vGrad.addColorStop(0.55, 'rgb(185, 185, 185)');
  vGrad.addColorStop(0.88, 'rgb(45, 45, 45)');
  vGrad.addColorStop(1, 'rgb(0, 0, 0)');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  cachedSunbeamTexture = tex;
  return tex;
}

const HALO_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormalDir;
  varying vec3 vViewDir;

  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormalDir = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const HALO_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec3 vNormalDir;
  varying vec3 vViewDir;

  void main() {
    float ndotv = max(dot(normalize(vNormalDir), normalize(vViewDir)), 0.0);
    float glow = pow(ndotv, 2.8);
    gl_FragColor = vec4(uColor, uOpacity * glow);
  }
`;

const CONE_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalDir;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormalDir = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const CONE_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;
  varying vec3 vNormalDir;
  varying vec3 vViewDir;

  void main() {
    float edge = pow(abs(dot(normalize(vNormalDir), normalize(vViewDir))), 1.85);
    float vFade = smoothstep(0.0, 0.65, vUv.y) * smoothstep(1.0, 0.84, vUv.y);
    gl_FragColor = vec4(uColor, uOpacity * edge * vFade);
  }
`;

export const WarmGlowHalo = memo(function WarmGlowHalo({
  position = [0, 0, 0],
  radius = 0.25,
  color = '#FFE0A3',
  opacity = 0.2,
  innerOpacity: _innerOpacity,
}: {
  position?: [number, number, number];
  radius?: number;
  color?: string;
  opacity?: number;
  innerOpacity?: number;
}) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color(color) },
          uOpacity: { value: Math.min(0.28, opacity) },
        },
        vertexShader: HALO_VERTEX_SHADER,
        fragmentShader: HALO_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
        side: THREE.FrontSide,
      }),
    [color, opacity]
  );

  useEffect(() => () => material.dispose(), [material]);

  return (
    <mesh position={position} raycast={NO_RAYCAST} material={material}>
      <sphereGeometry args={[radius, 14, 10]} />
    </mesh>
  );
});

export const VolumetricLightCone = memo(function VolumetricLightCone({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  radius = 0.85,
  height = 2.1,
  color = '#FFE7BA',
  opacity = 0.14,
}: {
  position?: [number, number, number];
  rotation?: [number, number, number];
  radius?: number;
  height?: number;
  color?: string;
  opacity?: number;
}) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color(color) },
          uOpacity: { value: opacity },
        },
        vertexShader: CONE_VERTEX_SHADER,
        fragmentShader: CONE_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
        side: THREE.FrontSide,
      }),
    [color, opacity]
  );

  useEffect(() => () => material.dispose(), [material]);

  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, -height / 2, 0]} raycast={NO_RAYCAST} material={material}>
        <coneGeometry args={[radius, height, 24, 1, true]} />
      </mesh>
    </group>
  );
});

export const SoftLightWashPlane = memo(function SoftLightWashPlane({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  size,
  color = '#FFE8B8',
  opacity = 0.18,
  variant = 'wash',
}: {
  position?: [number, number, number];
  rotation?: [number, number, number];
  size: [number, number];
  color?: string;
  opacity?: number;
  variant?: 'wash' | 'sunbeam';
}) {
  const alphaTex = useMemo(
    () => (variant === 'sunbeam' ? getSoftSunbeamTexture() : getSoftEllipticalWashTexture()),
    [variant]
  );

  return (
    <mesh position={position} rotation={rotation} raycast={NO_RAYCAST}>
      <planeGeometry args={size} />
      <meshBasicMaterial
        color={color}
        alphaMap={alphaTex ?? undefined}
        transparent
        opacity={opacity}
        depthWrite={false}
        side={THREE.DoubleSide}
        blending={THREE.NormalBlending}
      />
    </mesh>
  );
});

function AnimatedFlameFlicker({
  phase,
  children,
}: {
  phase: number;
  children: React.ReactNode;
}) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const g = groupRef.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    const wave =
      Math.sin(t * 6.5 + phase) * 0.5 + Math.sin(t * 11.3 + phase * 1.7) * 0.5;
    g.scale.set(1 + wave * 0.04, 1 + wave * 0.07, 1 + wave * 0.04);
  });

  return <group ref={groupRef}>{children}</group>;
}

export const CandleFlame3D = memo(function CandleFlame3D({
  position = [0, 0, 0],
  scale = 1,
  lightLevel,
  animated,
  phase = 0,
}: {
  position?: [number, number, number];
  scale?: number;
  lightLevel: 0 | 1 | 2 | 3;
  animated: boolean;
  phase?: number;
}) {
  const content = (
    <>
      <mesh scale={[0.75, 1.35, 0.75]} raycast={NO_RAYCAST}>
        <sphereGeometry args={[0.036, 10, 8]} />
        <meshStandardMaterial
          color="#FEF08A"
          emissive="#FB923C"
          emissiveIntensity={lightLevel >= 2 ? 1.35 : 1.15}
          roughness={0.2}
        />
      </mesh>
      {lightLevel >= 2 && (
        <WarmGlowHalo radius={0.14} color="#FDBA74" opacity={0.18} />
      )}
    </>
  );

  return (
    <group position={position} scale={scale}>
      {animated ? (
        <AnimatedFlameFlicker phase={phase}>{content}</AnimatedFlameFlicker>
      ) : (
        content
      )}
    </group>
  );
});
