import { Html, RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { motionBridge } from '../../../state/motionBridge';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { GRAPHICS_PRESETS } from '../../../utils/graphicsQuality';
import {
  BotanicalAccent,
  CollarStyle,
  DiffuserDesign,
  ReedCount,
  ReedStyle,
} from '../../../types/fragrance';

interface ReedDiffuser3DProps {
  design: DiffuserDesign;
  liquidColorHex: string;
  secondaryColorHex?: string;
  position?: [number, number, number];
  scale?: number;
  showParticles?: boolean;
  showLabelOverlay?: boolean;
  useBenchSpin?: boolean;
  onClick?: () => void;
  onPointerOver?: () => void;
  onPointerOut?: () => void;
}

const COLLAR_COLORS: Record<CollarStyle, { color: string; roughness: number; metalness: number }> = {
  oak: { color: '#D6B08C', roughness: 0.72, metalness: 0.04 },
  champagne_gold: { color: '#E8C987', roughness: 0.28, metalness: 0.8 },
  matte_silver: { color: '#CBD5E1', roughness: 0.38, metalness: 0.72 },
  pastel_clay: { color: '#F3D5DE', roughness: 0.68, metalness: 0.05 },
  rose_gold: { color: '#E8A792', roughness: 0.26, metalness: 0.85 },
  jade_celadon: { color: '#8FC9AE', roughness: 0.22, metalness: 0.12 },
  midnight_lacquer: { color: '#1E2A4A', roughness: 0.14, metalness: 0.35 },
  pearl: { color: '#F1ECE4', roughness: 0.18, metalness: 0.28 },
  copper_patina: { color: '#5FA294', roughness: 0.55, metalness: 0.6 },
  obsidian_gold: { color: '#2A2320', roughness: 0.2, metalness: 0.9 },
  zodiac_gold: { color: '#F2B632', roughness: 0.16, metalness: 0.92 },
  lucky_red: { color: '#C81E1E', roughness: 0.18, metalness: 0.3 },
};

const REED_COLORS: Record<ReedStyle, string> = {
  natural_rattan: '#D7B384',
  black_fiber: '#262335',
  wavy_art: '#E3C39D',
  gilded: '#D4A84B',
  lavender: '#A58BC9',
  rosewood: '#9E5A4C',
  starlight: '#B9C8F5',
  peach_blossom: '#F4A6BC',
};

function getReedTransforms(count: ReedCount): { angleZ: number; angleX: number; height: number }[] {
  if (count === 3) {
    return [
      { angleZ: -0.22, angleX: 0.08, height: 0.66 },
      { angleZ: 0.02, angleX: -0.14, height: 0.72 },
      { angleZ: 0.24, angleX: 0.1, height: 0.64 },
    ];
  }
  if (count === 7) {
    return [
      { angleZ: -0.32, angleX: 0.14, height: 0.64 },
      { angleZ: -0.2, angleX: -0.18, height: 0.7 },
      { angleZ: -0.08, angleX: 0.22, height: 0.68 },
      { angleZ: 0.0, angleX: -0.03, height: 0.75 },
      { angleZ: 0.1, angleX: -0.2, height: 0.69 },
      { angleZ: 0.22, angleX: 0.16, height: 0.66 },
      { angleZ: 0.33, angleX: -0.1, height: 0.63 },
    ];
  }
  // 5 reeds
  return [
    { angleZ: -0.26, angleX: 0.12, height: 0.65 },
    { angleZ: -0.12, angleX: -0.16, height: 0.71 },
    { angleZ: 0.01, angleX: 0.04, height: 0.74 },
    { angleZ: 0.14, angleX: -0.14, height: 0.69 },
    { angleZ: 0.27, angleX: 0.15, height: 0.64 },
  ];
}

function WavyReedStick({
  color,
  height,
  seed,
}: {
  color: string;
  height: number;
  seed: number;
}) {
  const geometry = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const steps = 12;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = t * height;
      const wave = Math.sin(t * Math.PI * 2.2 + seed) * 0.024 * t;
      const waveZ = Math.cos(t * Math.PI * 1.6 + seed) * 0.014 * t;
      pts.push(new THREE.Vector3(wave, y, waveZ));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, 16, 0.0085, 6, false);
  }, [height, seed]);

  return (
    <mesh geometry={geometry} castShadow>
      <meshStandardMaterial color={color} roughness={0.65} />
    </mesh>
  );
}

function BotanicalAccentMesh({ accent }: { accent: BotanicalAccent }) {
  if (accent === 'none') return null;

  if (accent === 'sola_flower') {
    return (
      <group position={[0.04, 0.52, 0.03]} rotation={[0.25, 0.4, -0.2]}>
        {/* Stem */}
        <mesh position={[0, -0.12, 0]} castShadow>
          <cylinderGeometry args={[0.006, 0.006, 0.26, 6]} />
          <meshStandardMaterial color="#C8B49A" roughness={0.75} />
        </mesh>
        {/* Soft ivory sola flower petals */}
        {[0, 1, 2, 3, 4].map((idx) => {
          const ang = (idx / 5) * Math.PI * 2;
          return (
            <mesh
              key={idx}
              position={[Math.cos(ang) * 0.032, 0.02, Math.sin(ang) * 0.032]}
              rotation={[0.5, ang, 0.3]}
              castShadow
            >
              <sphereGeometry args={[0.03, 10, 8]} />
              <meshStandardMaterial color="#FFFDF9" roughness={0.8} />
            </mesh>
          );
        })}
        <mesh position={[0, 0.025, 0]}>
          <sphereGeometry args={[0.02, 10, 8]} />
          <meshStandardMaterial color="#FDE68A" roughness={0.7} />
        </mesh>
      </group>
    );
  }

  if (accent === 'eucalyptus') {
    return (
      <group position={[-0.05, 0.46, 0.02]} rotation={[0.12, 0.2, 0.28]}>
        <mesh position={[0, -0.06, 0]} castShadow>
          <cylinderGeometry args={[0.006, 0.006, 0.34, 6]} />
          <meshStandardMaterial color="#5E7A66" roughness={0.75} />
        </mesh>
        {[0.02, 0.08, 0.14].map((y, idx) => (
          <group key={idx} position={[0, y, 0]}>
            <mesh position={[0.028, 0, 0.01]} rotation={[0.2, 0, -0.4]} castShadow>
              <cylinderGeometry args={[0.024, 0.024, 0.006, 12]} />
              <meshStandardMaterial color="#86B99B" roughness={0.7} />
            </mesh>
            <mesh position={[-0.028, 0.02, -0.01]} rotation={[-0.2, 0, 0.4]} castShadow>
              <cylinderGeometry args={[0.022, 0.022, 0.006, 12]} />
              <meshStandardMaterial color="#6FA686" roughness={0.7} />
            </mesh>
          </group>
        ))}
      </group>
    );
  }

  if (accent === 'dried_orange') {
    return (
      <group position={[0.09, 0.37, 0.07]} rotation={[0.3, -0.4, 0.35]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.062, 0.062, 0.014, 16]} />
          <meshStandardMaterial color="#FB923C" roughness={0.6} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.048, 0.048, 0.016, 16]} />
          <meshStandardMaterial color="#FDBA74" roughness={0.55} />
        </mesh>
      </group>
    );
  }

  // bunny_tail
  return (
    <group position={[-0.03, 0.56, -0.02]} rotation={[-0.1, 0.3, 0.16]}>
      <mesh position={[0, -0.14, 0]}>
        <cylinderGeometry args={[0.005, 0.005, 0.32, 6]} />
        <meshStandardMaterial color="#D6C3A5" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.03, 0]} scale={[0.85, 1.5, 0.85]} castShadow>
        <sphereGeometry args={[0.032, 12, 10]} />
        <meshStandardMaterial color="#FCE7F3" roughness={0.92} />
      </mesh>
    </group>
  );
}

function ScentParticles3D({
  primaryHex,
  secondaryHex,
  count,
}: {
  primaryHex: string;
  secondaryHex: string;
  count: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const particles = useMemo(
    () =>
      Array.from({ length: count }).map((_, i) => ({
        x: Math.cos(i * 1.9) * 0.13,
        z: Math.sin(i * 2.3) * 0.13,
        speed: 0.22 + (i % 3) * 0.08,
        phase: i * 0.7,
        size: 0.018 + (i % 2) * 0.008,
        color: i % 2 === 0 ? primaryHex : secondaryHex,
      })),
    [count, primaryHex, secondaryHex]
  );

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.getElapsedTime();
    groupRef.current.children.forEach((child, idx) => {
      const p = particles[idx];
      if (!p) return;
      const cycle = ((t * p.speed + p.phase) % 1 + 1) % 1;
      child.position.y = 0.65 + cycle * 0.55;
      child.position.x = p.x + Math.sin(t * 1.6 + p.phase) * 0.035;
      child.position.z = p.z + Math.cos(t * 1.3 + p.phase) * 0.035;
      const scaleFade = Math.sin(cycle * Math.PI);
      child.scale.setScalar(Math.max(0.01, scaleFade));
    });
  });

  return (
    <group ref={groupRef}>
      {particles.map((p, idx) => (
        <mesh key={idx}>
          <sphereGeometry args={[p.size, 8, 8]} />
          <meshBasicMaterial color={p.color} transparent opacity={0.62} />
        </mesh>
      ))}
    </group>
  );
}

export function ReedDiffuser3D({
  design,
  liquidColorHex,
  secondaryColorHex = '#FCE7F3',
  position = [0, 0, 0],
  scale = 1,
  showParticles = true,
  showLabelOverlay = false,
  useBenchSpin = false,
  onClick,
  onPointerOver,
  onPointerOut,
}: ReedDiffuser3DProps) {
  const rootRef = useRef<THREE.Group>(null);
  const resolvedTier = useWorkshopStore((s) => s.resolvedGraphicsTier);
  const usePhysicalGlass = GRAPHICS_PRESETS[resolvedTier].usePhysicalGlass;
  const collarMat = COLLAR_COLORS[design.collarStyle];
  const reedColor = REED_COLORS[design.reedStyle];
  const reedSpecs = useMemo(() => getReedTransforms(design.reedCount), [design.reedCount]);

  const isCeramic = design.vesselShape === 'ceramic';

  useFrame((_, delta) => {
    if (!rootRef.current) return;
    if (useBenchSpin) {
      rootRef.current.rotation.y = THREE.MathUtils.lerp(
        rootRef.current.rotation.y,
        motionBridge.benchSpinY,
        Math.min(1, delta * 12)
      );
    }
  });

  return (
    <group
      ref={rootRef}
      position={position}
      scale={scale}
      onPointerOver={(e) => {
        if (onPointerOver) {
          e.stopPropagation();
          onPointerOver();
        }
      }}
      onPointerOut={(e) => {
        if (onPointerOut) {
          e.stopPropagation();
          onPointerOut();
        }
      }}
      onClick={(e) => {
        if (onClick) {
          e.stopPropagation();
          onClick();
        }
      }}
    >
      {/* Vessel Body + Inner Liquid */}
      {design.vesselShape === 'apothecary' && (
        <group>
          {/* Inner Essential Oil Liquid */}
          <mesh position={[0, 0.125, 0]}>
            <cylinderGeometry args={[0.135, 0.142, 0.19, 24]} />
            <meshStandardMaterial
              color={liquidColorHex}
              roughness={0.14}
              metalness={0.05}
              transparent
              opacity={0.9}
            />
          </mesh>
          {/* Minimalist Shatterproof Crystal Vessel */}
          <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.145, 0.155, 0.28, 28]} />
            {usePhysicalGlass ? (
              <meshPhysicalMaterial
                color="#FFFFFF"
                roughness={0.05}
                clearcoat={1}
                clearcoatRoughness={0.04}
                reflectivity={1}
                ior={1.5}
                envMapIntensity={1.7}
                transparent
                opacity={0.46}
                depthWrite={false}
              />
            ) : (
              <meshStandardMaterial
                color="#FFFFFF"
                roughness={0.1}
                metalness={0.14}
                envMapIntensity={1.35}
                transparent
                opacity={0.44}
              />
            )}
          </mesh>
          {/* Crystal Base Foot Rim */}
          <mesh position={[0, 0.014, 0]}>
            <cylinderGeometry args={[0.157, 0.157, 0.024, 28]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.12} metalness={0.15} transparent opacity={0.72} />
          </mesh>
          {/* Crystal Shoulder */}
          <mesh position={[0, 0.32, 0]} castShadow>
            <cylinderGeometry args={[0.055, 0.145, 0.06, 24]} />
            {usePhysicalGlass ? (
              <meshPhysicalMaterial
                color="#FFFFFF"
                roughness={0.05}
                clearcoat={1}
                clearcoatRoughness={0.04}
                reflectivity={1}
                ior={1.5}
                envMapIntensity={1.7}
                transparent
                opacity={0.48}
                depthWrite={false}
              />
            ) : (
              <meshStandardMaterial
                color="#FFFFFF"
                roughness={0.1}
                metalness={0.14}
                transparent
                opacity={0.46}
              />
            )}
          </mesh>
        </group>
      )}

      {design.vesselShape === 'ribbed' && (
        <group>
          <mesh position={[0, 0.125, 0]}>
            <cylinderGeometry args={[0.128, 0.132, 0.19, 20]} />
            <meshStandardMaterial color={liquidColorHex} roughness={0.15} transparent opacity={0.88} />
          </mesh>
          <mesh position={[0, 0.17, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.148, 0.148, 0.31, 14]} />
            {usePhysicalGlass ? (
              <meshPhysicalMaterial
                color="#F8FAFC"
                roughness={0.08}
                clearcoat={1}
                clearcoatRoughness={0.05}
                reflectivity={1}
                ior={1.5}
                envMapIntensity={1.7}
                transparent
                opacity={0.47}
                depthWrite={false}
                flatShading
              />
            ) : (
              <meshStandardMaterial
                color="#F8FAFC"
                roughness={0.14}
                metalness={0.15}
                transparent
                opacity={0.46}
                flatShading
              />
            )}
          </mesh>
        </group>
      )}

      {design.vesselShape === 'cube' && (
        <group>
          <RoundedBox args={[0.23, 0.17, 0.23]} radius={0.03} smoothness={4} position={[0, 0.115, 0]}>
            <meshStandardMaterial color={liquidColorHex} roughness={0.14} transparent opacity={0.9} />
          </RoundedBox>
          <RoundedBox
            args={[0.27, 0.28, 0.27]}
            radius={0.04}
            smoothness={4}
            position={[0, 0.15, 0]}
            castShadow
            receiveShadow
          >
            {usePhysicalGlass ? (
              <meshPhysicalMaterial
                color="#FFFFFF"
                roughness={0.05}
                clearcoat={1}
                clearcoatRoughness={0.04}
                reflectivity={1}
                ior={1.5}
                envMapIntensity={1.7}
                transparent
                opacity={0.44}
                depthWrite={false}
              />
            ) : (
              <meshStandardMaterial
                color="#FFFFFF"
                roughness={0.1}
                metalness={0.14}
                transparent
                opacity={0.42}
              />
            )}
          </RoundedBox>
        </group>
      )}

      {design.vesselShape === 'ceramic' && (
        <group>
          <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.11, 0.155, 0.31, 24]} />
            <meshStandardMaterial color="#FAF4EC" roughness={0.78} />
          </mesh>
          {/* Pastel glaze ring matching scent color */}
          <mesh position={[0, 0.08, 0]}>
            <cylinderGeometry args={[0.147, 0.157, 0.12, 24]} />
            <meshStandardMaterial color={liquidColorHex} roughness={0.65} />
          </mesh>
        </group>
      )}

      {/* Minimalist Paper Label on Front */}
      <mesh position={[0, 0.15, isCeramic ? 0.137 : design.vesselShape === 'cube' ? 0.137 : 0.151]}>
        <planeGeometry args={[0.16, 0.11]} />
        <meshStandardMaterial color="#FFFDF9" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.175, isCeramic ? 0.138 : design.vesselShape === 'cube' ? 0.138 : 0.152]}>
        <planeGeometry args={[0.11, 0.015]} />
        <meshBasicMaterial color={liquidColorHex} />
      </mesh>

      {/* Neck Collar */}
      <mesh position={[0, 0.355, 0]} castShadow>
        <cylinderGeometry args={[0.058, 0.062, 0.065, 20]} />
        <meshStandardMaterial
          color={collarMat.color}
          roughness={collarMat.roughness}
          metalness={collarMat.metalness}
        />
      </mesh>

      {/* Diffuser Reeds */}
      <group position={[0, 0.36, 0]}>
        {reedSpecs.map((spec, idx) => (
          <group key={idx} rotation={[spec.angleX, 0, spec.angleZ]}>
            {design.reedStyle === 'wavy_art' ? (
              <WavyReedStick color={reedColor} height={spec.height} seed={idx * 1.4} />
            ) : (
              <mesh position={[0, spec.height / 2, 0]} castShadow>
                <cylinderGeometry args={[0.008, 0.008, spec.height, 8]} />
                <meshStandardMaterial color={reedColor} roughness={0.68} />
              </mesh>
            )}
          </group>
        ))}
      </group>

      {/* Botanical Accent */}
      <BotanicalAccentMesh accent={design.botanicalAccent} />

      {/* Rising Scent Aura Particles */}
      {showParticles && (
        <ScentParticles3D
          primaryHex={liquidColorHex}
          secondaryHex={secondaryColorHex}
          count={design.reedCount + 2}
        />
      )}

      {showLabelOverlay && design.customName && (
        <Html position={[0, 1.08, 0]} center distanceFactor={9}>
          <div className="pointer-events-none whitespace-nowrap rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-studio-ink shadow-sm border border-stone-200/80">
            {design.customName}
          </div>
        </Html>
      )}
    </group>
  );
}
