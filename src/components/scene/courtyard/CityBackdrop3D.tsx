import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { GRAPHICS_PRESETS } from '../../../utils/graphicsQuality';
import { getBuildingFacadeTexture } from '../../../utils/studioTextures';

interface BuildingSpec {
  pos: [number, number, number];
  size: [number, number, number];
  color: string;
  roofColor: string;
}

const CITY_BUILDINGS: BuildingSpec[] = [
  // Back skyline row (mid-ground & far)
  { pos: [-11.5, 0, -10.5], size: [2.8, 5.2, 2.6], color: '#FCE7F3', roofColor: '#F9A8D4' },
  { pos: [-7.8, 0, -11.8], size: [3.2, 7.4, 2.8], color: '#E0F2FE', roofColor: '#BAE6FD' },
  { pos: [-3.9, 0, -10.6], size: [2.6, 4.8, 2.4], color: '#FEF3C7', roofColor: '#FDE68A' },
  { pos: [0.2, 0, -12.4], size: [3.4, 8.6, 3.0], color: '#EDE9FE', roofColor: '#DDD6FE' },
  { pos: [4.2, 0, -10.8], size: [2.9, 6.1, 2.6], color: '#DCFCE7', roofColor: '#A7F3D0' },
  { pos: [8.4, 0, -11.5], size: [3.1, 7.8, 2.8], color: '#FFEDD5', roofColor: '#FDBA74' },
  { pos: [12.5, 0, -10.2], size: [2.8, 5.4, 2.6], color: '#FCE7F3', roofColor: '#FBCFE8' },

  // Deeper atmospheric skyline silhouettes
  { pos: [-14.2, 0, -17.5], size: [3.8, 9.2, 3.4], color: '#EDE9FE', roofColor: '#DDD6FE' },
  { pos: [-5.6, 0, -18.2], size: [4.2, 11.4, 3.5], color: '#FFFDF9', roofColor: '#E6CCA9' },
  { pos: [2.4, 0, -19.0], size: [3.8, 10.2, 3.4], color: '#E0F2FE', roofColor: '#BAE6FD' },
  { pos: [10.6, 0, -17.8], size: [4.0, 9.5, 3.4], color: '#FEF3C7', roofColor: '#FDE68A' },

  // Left side neighborhood (visible beyond the French window & left wall)
  { pos: [-12.2, 0, -5.2], size: [2.6, 4.4, 2.8], color: '#FEF3C7', roofColor: '#FDBA74' },
  { pos: [-12.5, 0, -0.6], size: [2.8, 5.8, 3.0], color: '#DCFCE7', roofColor: '#86EFAC' },
  { pos: [-12.0, 0, 4.2], size: [2.6, 3.9, 2.6], color: '#FCE7F3', roofColor: '#F9A8D4' },
  { pos: [-16.5, 0, -2.5], size: [3.4, 8.2, 3.6], color: '#E0F2FE', roofColor: '#BAE6FD' },
  { pos: [-16.8, 0, 2.8], size: [3.2, 6.4, 3.2], color: '#EDE9FE', roofColor: '#DDD6FE' },

  // Right side neighborhood (beyond the Showcase Table side)
  { pos: [11.6, 0, -5.0], size: [2.6, 4.9, 2.8], color: '#E0F2FE', roofColor: '#BAE6FD' },
  { pos: [11.9, 0, -0.4], size: [2.8, 6.6, 3.0], color: '#FCE7F3', roofColor: '#F9A8D4' },
  { pos: [11.6, 0, 4.1], size: [2.5, 4.2, 2.6], color: '#FEF3C7', roofColor: '#FDE68A' },
  { pos: [16.2, 0, -2.0], size: [3.4, 8.8, 3.5], color: '#FFEDD5', roofColor: '#FDBA74' },
  { pos: [16.0, 0, 3.4], size: [3.0, 6.2, 3.2], color: '#DCFCE7', roofColor: '#A7F3D0' },
];

const STREET_TREES: [number, number, number][] = [
  [-9.2, -0.22, -6.2],
  [-4.4, -0.22, -6.2],
  [1.2, -0.22, -6.2],
  [6.4, -0.22, -6.2],
  [-9.4, -0.22, 1.8],
  [9.4, -0.22, -1.6],
  [9.4, -0.22, 2.8],
];

const STREET_LAMPS: [number, number, number][] = [
  [-6.8, -0.22, -6.1],
  [3.8, -0.22, -6.1],
  [-9.3, -0.22, -2.4],
  [9.3, -0.22, 0.8],
];

const CLOUD_SPECS = [
  { x: -10, y: 8.6, z: -15.5, scale: 1.15, speed: 0.14 },
  { x: -2, y: 9.8, z: -18.5, scale: 1.35, speed: 0.1 },
  { x: 7, y: 8.4, z: -14.8, scale: 1.05, speed: 0.16 },
  { x: 14, y: 9.4, z: -20.0, scale: 1.25, speed: 0.12 },
];

function StreetTree({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.35, 0]}>
        <cylinderGeometry args={[0.08, 0.11, 0.7, 8]} />
        <meshStandardMaterial color="#B08968" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.92, 0]}>
        <sphereGeometry args={[0.42, 12, 10]} />
        <meshStandardMaterial color="#A7F3D0" roughness={0.78} />
      </mesh>
      <mesh position={[0.18, 1.12, 0.08]}>
        <sphereGeometry args={[0.26, 10, 8]} />
        <meshStandardMaterial color="#86EFAC" roughness={0.78} />
      </mesh>
    </group>
  );
}

function StreetLamp({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.85, 0]}>
        <cylinderGeometry args={[0.04, 0.055, 1.7, 8]} />
        <meshStandardMaterial color="#4A425E" roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.74, 0]}>
        <sphereGeometry args={[0.12, 10, 10]} />
        <meshBasicMaterial color="#FEF3C7" />
      </mesh>
    </group>
  );
}

export function DriftingClouds({ nightMode = false }: { nightMode?: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const cloudColor = nightMode ? '#333D6B' : '#FFFFFF';
  const mainOpacity = nightMode ? 0.52 : 0.85;
  const sideOpacity = nightMode ? 0.46 : 0.82;

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    groupRef.current.children.forEach((child, idx) => {
      const spec = CLOUD_SPECS[idx];
      if (!spec) return;
      child.position.x += spec.speed * delta;
      if (child.position.x > 20) child.position.x = -20;
    });
  });

  return (
    <group ref={groupRef}>
      {CLOUD_SPECS.map((c, idx) => (
        <group key={idx} position={[c.x, c.y, c.z]} scale={c.scale}>
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[0.75, 12, 10]} />
            <meshBasicMaterial color={cloudColor} transparent opacity={mainOpacity} />
          </mesh>
          <mesh position={[-0.65, -0.14, 0.08]}>
            <sphereGeometry args={[0.55, 10, 8]} />
            <meshBasicMaterial color={cloudColor} transparent opacity={sideOpacity} />
          </mesh>
          <mesh position={[0.68, -0.12, -0.05]}>
            <sphereGeometry args={[0.58, 10, 8]} />
            <meshBasicMaterial color={cloudColor} transparent opacity={sideOpacity} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function CityBackdrop3D() {
  const facadeTex = useMemo(() => getBuildingFacadeTexture(), []);
  const resolvedTier = useWorkshopStore((s) => s.resolvedGraphicsTier);
  const enableFullCityProps = GRAPHICS_PRESETS[resolvedTier].enableFullCityProps;

  return (
    <group>
      {/* Studio Architectural Plinth Grounding the Workshop */}
      <RoundedBox args={[16.5, 0.26, 10.5]} radius={0.05} position={[0, -0.14, 0.1]} receiveShadow>
        <meshStandardMaterial color="#E9DFD1" roughness={0.88} />
      </RoundedBox>

      {/* Expansive Pastel City Ground & Avenue Surface */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.28, -4]} receiveShadow>
        <planeGeometry args={[90, 75]} />
        <meshStandardMaterial color="#ECE4DA" roughness={0.95} />
      </mesh>

      {/* Pale Sidewalk Apron Surrounding Studio Boutique */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.25, 2.2]}>
        <planeGeometry args={[28, 28]} />
        <meshStandardMaterial color="#F5EFE7" roughness={0.9} />
      </mesh>

      {/* Subtle City Street Bands (Back, Left, Right) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.265, -7.6]}>
        <planeGeometry args={[48, 2.8]} />
        <meshStandardMaterial color="#DCD6DC" roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-10.2, -0.265, -1.5]}>
        <planeGeometry args={[2.6, 22]} />
        <meshStandardMaterial color="#DCD6DC" roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[10.2, -0.265, -1.5]}>
        <planeGeometry args={[2.6, 22]} />
        <meshStandardMaterial color="#DCD6DC" roughness={0.95} />
      </mesh>

      {/* Soft Dashed Street Center Lines */}
      {[-14, -10, -6, -2, 2, 6, 10, 14].map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, -0.258, -7.6]}>
          <planeGeometry args={[1.5, 0.12]} />
          <meshBasicMaterial color="#FFFDF9" transparent opacity={0.7} />
        </mesh>
      ))}

      {/* Stylized Low-Poly Pastel City Buildings */}
      {CITY_BUILDINGS.map((b, idx) => (
        <group key={idx} position={[b.pos[0], b.size[1] / 2 - 0.28, b.pos[2]]}>
          <mesh>
            <boxGeometry args={b.size} />
            <meshStandardMaterial
              map={facadeTex ?? undefined}
              color={b.color}
              roughness={0.85}
            />
          </mesh>
          {/* Clean Pastel Rooftop Cap */}
          <mesh position={[0, b.size[1] / 2 + 0.08, 0]}>
            <boxGeometry args={[b.size[0] + 0.12, 0.16, b.size[2] + 0.12]} />
            <meshStandardMaterial color={b.roofColor} roughness={0.8} />
          </mesh>
        </group>
      ))}

      {/* Minimal Street Trees & Lampposts */}
      {STREET_TREES.map((pos, idx) => (
        <StreetTree key={idx} position={pos} />
      ))}
      {enableFullCityProps &&
        STREET_LAMPS.map((pos, idx) => <StreetLamp key={idx} position={pos} />)}

      {/* Gentle Drifting Pastel Sky Clouds */}
      {enableFullCityProps && <DriftingClouds />}
    </group>
  );
}
