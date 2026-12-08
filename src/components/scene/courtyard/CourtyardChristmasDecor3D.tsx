import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { memo, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { soundEngine } from '../../../audio/soundEngine';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { GRAPHICS_PRESETS, GraphicsTier } from '../../../utils/graphicsQuality';

const NO_RAYCAST = () => null;

function ChristmasWreath3D({
  position,
  rotation = [0, 0, 0],
  scale = 1,
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
}) {
  const berryAngles = useMemo(
    () => [0.25, 0.95, 1.75, 2.45, 3.25, 4.05, 4.95, 5.75],
    []
  );

  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* Evergreen Pine Ring */}
      <mesh castShadow>
        <torusGeometry args={[0.28, 0.085, 10, 22]} />
        <meshStandardMaterial color="#1B5E3A" roughness={0.82} />
      </mesh>
      <mesh rotation={[0, 0, 0.25]}>
        <torusGeometry args={[0.28, 0.068, 8, 18]} />
        <meshStandardMaterial color="#27794B" roughness={0.8} />
      </mesh>
      {/* Red Holly Berries */}
      {berryAngles.map((ang, idx) => (
        <mesh
          key={idx}
          position={[Math.cos(ang) * 0.28, Math.sin(ang) * 0.28, 0.065]}
        >
          <sphereGeometry args={[0.026, 8, 6]} />
          <meshStandardMaterial color={idx % 3 === 0 ? '#E5B95C' : '#DC2626'} roughness={0.35} />
        </mesh>
      ))}
      {/* Big Red Velvet Bow & Gold Bell */}
      <group position={[0, -0.26, 0.06]}>
        <mesh position={[-0.08, 0.02, 0]} rotation={[0, 0, 0.35]}>
          <boxGeometry args={[0.14, 0.075, 0.035]} />
          <meshStandardMaterial color="#DC2626" roughness={0.62} />
        </mesh>
        <mesh position={[0.08, 0.02, 0]} rotation={[0, 0, -0.35]}>
          <boxGeometry args={[0.14, 0.075, 0.035]} />
          <meshStandardMaterial color="#DC2626" roughness={0.62} />
        </mesh>
        <mesh position={[0, 0.015, 0.012]}>
          <sphereGeometry args={[0.042, 8, 8]} />
          <meshStandardMaterial color="#B91C1C" roughness={0.58} />
        </mesh>
        <mesh position={[-0.045, -0.1, 0]} rotation={[0, 0, 0.18]}>
          <boxGeometry args={[0.045, 0.16, 0.02]} />
          <meshStandardMaterial color="#DC2626" roughness={0.62} />
        </mesh>
        <mesh position={[0.045, -0.1, 0]} rotation={[0, 0, -0.18]}>
          <boxGeometry args={[0.045, 0.16, 0.02]} />
          <meshStandardMaterial color="#DC2626" roughness={0.62} />
        </mesh>
        <mesh position={[0, -0.055, 0.02]}>
          <sphereGeometry args={[0.028, 8, 8]} />
          <meshStandardMaterial color="#E5B95C" roughness={0.28} metalness={0.78} />
        </mesh>
      </group>
    </group>
  );
}

function SnowyBrickChimney() {
  return (
    <group position={[1.95, 6.25, -0.25]}>
      {/* Brick Stack */}
      <RoundedBox args={[0.88, 1.35, 0.88]} radius={0.03} position={[0, 0.675, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#991B1B" roughness={0.86} />
      </RoundedBox>
      {/* Brick Cornice Collar */}
      <RoundedBox args={[1.02, 0.16, 1.02]} radius={0.025} position={[0, 1.38, 0]} castShadow>
        <meshStandardMaterial color="#7F1D1D" roughness={0.82} />
      </RoundedBox>
      {/* Thick Fluffy Snow Cap */}
      <RoundedBox args={[1.06, 0.12, 1.06]} radius={0.05} position={[0, 1.49, 0]} castShadow>
        <meshStandardMaterial color="#F8FAFC" roughness={0.85} />
      </RoundedBox>
      <mesh position={[0, 1.48, 0]}>
        <cylinderGeometry args={[0.3, 0.3, 0.11, 14]} />
        <meshStandardMaterial color="#272030" roughness={0.95} />
      </mesh>
      {/* Soft Smoke Puffs */}
      <mesh position={[0.08, 1.84, 0.04]}>
        <sphereGeometry args={[0.16, 10, 8]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.95} transparent opacity={0.72} />
      </mesh>
      <mesh position={[0.24, 2.18, 0.08]}>
        <sphereGeometry args={[0.21, 10, 8]} />
        <meshStandardMaterial color="#F1F5F9" roughness={0.95} transparent opacity={0.55} />
      </mesh>
    </group>
  );
}

function SantaBodyAndSack({
  leftLegRef,
  rightLegRef,
  hatPomRef,
}: {
  leftLegRef?: React.Ref<THREE.Group>;
  rightLegRef?: React.Ref<THREE.Group>;
  hatPomRef?: React.Ref<THREE.Mesh>;
}) {
  return (
    <group>
      {/* Plump Crimson Coat Torso */}
      <mesh position={[0, 0.08, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.28, 0.52, 14]} />
        <meshStandardMaterial color="#DC2626" roughness={0.68} />
      </mesh>
      {/* White Fur Coat Hem & Vertical Front Trim */}
      <mesh position={[0, -0.17, 0]}>
        <cylinderGeometry args={[0.295, 0.3, 0.09, 14]} />
        <meshStandardMaterial color="#FFFDF9" roughness={0.9} />
      </mesh>
      {/* Black Belt & Gold Buckle */}
      <mesh position={[0, -0.02, 0]}>
        <cylinderGeometry args={[0.265, 0.275, 0.075, 14]} />
        <meshStandardMaterial color="#1C1626" roughness={0.45} />
      </mesh>
      <mesh position={[0, -0.02, 0.265]}>
        <boxGeometry args={[0.12, 0.095, 0.03]} />
        <meshStandardMaterial color="#F59E0B" roughness={0.28} metalness={0.8} />
      </mesh>

      {/* Head & Playful Look-Back Pose */}
      <group position={[0, 0.48, 0.02]} rotation={[0.08, 0.32, 0]}>
        {/* Warm Peach Head */}
        <mesh castShadow>
          <sphereGeometry args={[0.175, 14, 12]} />
          <meshStandardMaterial color="#FDE2C8" roughness={0.75} />
        </mesh>
        {/* Rosy Nose & Cheeks */}
        <mesh position={[0, -0.015, 0.175]}>
          <sphereGeometry args={[0.035, 8, 8]} />
          <meshStandardMaterial color="#EF4444" roughness={0.55} />
        </mesh>
        {[-0.08, 0.08].map((cx, ci) => (
          <mesh key={ci} position={[cx, -0.035, 0.145]}>
            <sphereGeometry args={[0.032, 8, 6]} />
            <meshStandardMaterial color="#FCA5A5" roughness={0.7} />
          </mesh>
        ))}
        {/* Eyes */}
        {[-0.055, 0.055].map((ex, ei) => (
          <mesh key={ei} position={[ex, 0.03, 0.155]}>
            <sphereGeometry args={[0.018, 6, 6]} />
            <meshStandardMaterial color="#1C1626" roughness={0.4} />
          </mesh>
        ))}
        {/* Fluffy Multi-Sphere White Beard & Mustache */}
        <mesh position={[0, -0.11, 0.14]}>
          <sphereGeometry args={[0.12, 10, 8]} />
          <meshStandardMaterial color="#FFFDF9" roughness={0.92} />
        </mesh>
        <mesh position={[-0.075, -0.08, 0.12]}>
          <sphereGeometry args={[0.075, 8, 8]} />
          <meshStandardMaterial color="#FFFDF9" roughness={0.92} />
        </mesh>
        <mesh position={[0.075, -0.08, 0.12]}>
          <sphereGeometry args={[0.075, 8, 8]} />
          <meshStandardMaterial color="#FFFDF9" roughness={0.92} />
        </mesh>
        {/* Classic Santa Hat with White Fur Band & Pom-Pom */}
        <mesh position={[0, 0.1, -0.01]} rotation={[-0.18, 0, -0.12]}>
          <torusGeometry args={[0.165, 0.045, 8, 16]} />
          <meshStandardMaterial color="#FFFDF9" roughness={0.9} />
        </mesh>
        <mesh position={[0.03, 0.26, -0.05]} rotation={[-0.28, 0, -0.22]} castShadow>
          <coneGeometry args={[0.155, 0.34, 14]} />
          <meshStandardMaterial color="#DC2626" roughness={0.68} />
        </mesh>
        <mesh ref={hatPomRef} position={[0.09, 0.42, -0.1]}>
          <sphereGeometry args={[0.05, 8, 8]} />
          <meshStandardMaterial color="#FFFDF9" roughness={0.9} />
        </mesh>
      </group>

      {/* Arms Reaching Up to Grip the Snowy Parapet */}
      {[-0.24, 0.24].map((ax, ai) => (
        <group key={ai} position={[ax, 0.28, -0.05]} rotation={[-0.75, 0, ai === 0 ? 0.18 : -0.18]}>
          <mesh position={[0, 0.14, 0]} castShadow>
            <cylinderGeometry args={[0.068, 0.078, 0.32, 10]} />
            <meshStandardMaterial color="#DC2626" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.3, 0]}>
            <cylinderGeometry args={[0.075, 0.075, 0.055, 10]} />
            <meshStandardMaterial color="#FFFDF9" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.36, 0]}>
            <sphereGeometry args={[0.068, 8, 8]} />
            <meshStandardMaterial color="#15803D" roughness={0.72} />
          </mesh>
        </group>
      ))}

      {/* Legs & Boots Climbing the Rope Ladder */}
      <group ref={leftLegRef} position={[-0.12, -0.2, 0.02]}>
        <mesh position={[0, -0.13, 0]} castShadow>
          <cylinderGeometry args={[0.078, 0.07, 0.24, 10]} />
          <meshStandardMaterial color="#DC2626" roughness={0.7} />
        </mesh>
        <mesh position={[0, -0.24, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 0.045, 10]} />
          <meshStandardMaterial color="#FFFDF9" roughness={0.9} />
        </mesh>
        <RoundedBox args={[0.12, 0.14, 0.17]} radius={0.03} position={[0, -0.32, -0.02]} castShadow>
          <meshStandardMaterial color="#1C1626" roughness={0.4} />
        </RoundedBox>
      </group>
      <group ref={rightLegRef} position={[0.12, -0.2, 0.02]}>
        <mesh position={[0, -0.13, 0]} castShadow>
          <cylinderGeometry args={[0.078, 0.07, 0.24, 10]} />
          <meshStandardMaterial color="#DC2626" roughness={0.7} />
        </mesh>
        <mesh position={[0, -0.24, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 0.045, 10]} />
          <meshStandardMaterial color="#FFFDF9" roughness={0.9} />
        </mesh>
        <RoundedBox args={[0.12, 0.14, 0.17]} radius={0.03} position={[0, -0.32, -0.02]} castShadow>
          <meshStandardMaterial color="#1C1626" roughness={0.4} />
        </RoundedBox>
      </group>

      {/* Overflowing Red Velvet Gift Sack Slung on Back */}
      <group position={[-0.08, 0.14, 0.34]} rotation={[0.22, 0.12, 0.1]}>
        <mesh castShadow>
          <sphereGeometry args={[0.25, 12, 10]} />
          <meshStandardMaterial color="#B91C1C" roughness={0.76} />
        </mesh>
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[0.08, 0.14, 0.08, 10]} />
          <meshStandardMaterial color="#E5B95C" roughness={0.4} />
        </mesh>
        {/* Gifts & Candy Cane Peeking Out of Sack */}
        <RoundedBox args={[0.14, 0.14, 0.14]} radius={0.015} position={[-0.06, 0.3, 0]} rotation={[0.2, 0.3, 0.15]}>
          <meshStandardMaterial color="#22C55E" roughness={0.5} />
        </RoundedBox>
        <RoundedBox args={[0.12, 0.12, 0.12]} radius={0.015} position={[0.08, 0.28, -0.02]} rotation={[-0.15, 0.4, -0.2]}>
          <meshStandardMaterial color="#F59E0B" roughness={0.45} />
        </RoundedBox>
        <mesh position={[0.03, 0.36, 0.05]} rotation={[0, 0, -0.3]}>
          <cylinderGeometry args={[0.018, 0.018, 0.24, 8]} />
          <meshStandardMaterial color="#FFFDF9" roughness={0.5} />
        </mesh>
      </group>
    </group>
  );
}

function AnimatedSantaMotion() {
  const torsoRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const hatPomRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (torsoRef.current) {
      torsoRef.current.position.y = Math.sin(t * 2.8) * 0.035;
      torsoRef.current.rotation.z = Math.sin(t * 1.4) * 0.04;
    }
    if (leftLegRef.current) {
      leftLegRef.current.rotation.x = Math.sin(t * 2.8) * 0.18;
    }
    if (rightLegRef.current) {
      rightLegRef.current.rotation.x = -Math.sin(t * 2.8) * 0.18;
    }
    if (hatPomRef.current) {
      hatPomRef.current.position.x = 0.09 + Math.sin(t * 3.6) * 0.02;
    }
  });

  return (
    <group ref={torsoRef}>
      <SantaBodyAndSack
        leftLegRef={leftLegRef}
        rightLegRef={rightLegRef}
        hatPomRef={hatPomRef}
      />
    </group>
  );
}

function ClimbingSanta3D({ animated }: { animated: boolean }) {
  const rungYs = useMemo(() => [3.5, 3.78, 4.06, 4.34, 4.62, 4.9, 5.18, 5.44], []);

  return (
    <group>
      <SnowyBrickChimney />

      {/* Rope & Wooden Ladder Hanging Down Front Parapet */}
      <group position={[2.45, 0, 1.02]}>
        {[-0.22, 0.22].map((rx, ri) => (
          <mesh key={ri} position={[rx, 4.42, 0]} castShadow>
            <cylinderGeometry args={[0.018, 0.018, 2.22, 8]} />
            <meshStandardMaterial color="#B48A64" roughness={0.88} />
          </mesh>
        ))}
        {rungYs.map((ry, idx) => (
          <mesh key={idx} position={[0, ry, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.022, 0.022, 0.5, 8]} />
            <meshStandardMaterial color="#D6B08C" roughness={0.78} />
          </mesh>
        ))}
      </group>

      {/* Climbing Santa Figure Anchored at Roofline */}
      <group
        position={[2.45, 5.08, 1.18]}
        scale={1.18}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
        onClick={(e) => {
          e.stopPropagation();
          soundEngine.playSleighJingle();
        }}
      >
        {animated ? <AnimatedSantaMotion /> : <SantaBodyAndSack />}
      </group>
    </group>
  );
}

function PorchMiniChristmasTree({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Gold-Trimmed Crimson Planter */}
      <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.2, 0.15, 0.32, 14]} />
        <meshStandardMaterial color="#B91C1C" roughness={0.62} />
      </mesh>
      <mesh position={[0, 0.31, 0]}>
        <cylinderGeometry args={[0.215, 0.205, 0.045, 14]} />
        <meshStandardMaterial color="#E2BA5E" roughness={0.32} metalness={0.75} />
      </mesh>
      {/* 4 Layered Evergreen Cones */}
      {[
        [0.54, 0.42, 0.52, '#1B5E3A'],
        [0.82, 0.34, 0.46, '#216E45'],
        [1.08, 0.26, 0.4, '#27794B'],
        [1.3, 0.18, 0.32, '#2D8554'],
      ].map(([y, rad, h, col], i) => (
        <mesh key={i} position={[0, y as number, 0]} castShadow>
          <coneGeometry args={[rad as number, h as number, 14]} />
          <meshStandardMaterial color={col as string} roughness={0.8} />
        </mesh>
      ))}
      {/* Glowing Gold Star Topper */}
      <mesh position={[0, 1.5, 0]}>
        <octahedronGeometry args={[0.085, 0]} />
        <meshStandardMaterial
          color="#FEF08A"
          emissive="#F59E0B"
          emissiveIntensity={0.95}
          roughness={0.25}
        />
      </mesh>
      {/* Colorful Ornaments */}
      {[
        [0.24, 0.52, 0.18, '#DC2626'],
        [-0.22, 0.58, 0.2, '#FDE68A'],
        [0.16, 0.84, 0.18, '#FDE68A'],
        [-0.18, 0.9, 0.15, '#DC2626'],
        [0.1, 1.12, 0.14, '#DC2626'],
      ].map(([ox, oy, oz, col], idx) => (
        <mesh key={idx} position={[ox as number, oy as number, oz as number]}>
          <sphereGeometry args={[0.042, 8, 8]} />
          <meshStandardMaterial color={col as string} roughness={0.35} />
        </mesh>
      ))}
    </group>
  );
}

function Snowman3D({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} rotation={[0, -0.45, 0]}>
      {/* Stacked Snow Spheres */}
      <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
        <sphereGeometry args={[0.26, 14, 12]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.6, 0]} castShadow receiveShadow>
        <sphereGeometry args={[0.2, 14, 12]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.88, 0]} castShadow>
        <sphereGeometry args={[0.145, 12, 10]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.85} />
      </mesh>
      {/* Red Knitted Scarf */}
      <mesh position={[0, 0.74, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.145, 0.036, 8, 16]} />
        <meshStandardMaterial color="#DC2626" roughness={0.72} />
      </mesh>
      <mesh position={[0.11, 0.63, 0.1]} rotation={[0.15, 0, -0.22]}>
        <boxGeometry args={[0.055, 0.22, 0.03]} />
        <meshStandardMaterial color="#DC2626" roughness={0.72} />
      </mesh>
      {/* Carrot Nose, Coal Eyes & Coat Buttons */}
      <mesh position={[0, 0.88, 0.18]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.028, 0.11, 8]} />
        <meshStandardMaterial color="#F97316" roughness={0.6} />
      </mesh>
      {[-0.048, 0.048].map((ex, i) => (
        <mesh key={i} position={[ex, 0.92, 0.132]}>
          <sphereGeometry args={[0.016, 6, 6]} />
          <meshStandardMaterial color="#1C1626" roughness={0.4} />
        </mesh>
      ))}
      {[0.54, 0.64].map((by, i) => (
        <mesh key={i} position={[0, by, 0.192]}>
          <sphereGeometry args={[0.02, 6, 6]} />
          <meshStandardMaterial color="#1C1626" roughness={0.5} />
        </mesh>
      ))}
      {/* Twig Arms */}
      {[-0.22, 0.22].map((ax, ai) => (
        <mesh key={ai} position={[ax, 0.64, 0]} rotation={[0, 0, ai === 0 ? 0.65 : -0.65]} castShadow>
          <cylinderGeometry args={[0.015, 0.02, 0.28, 6]} />
          <meshStandardMaterial color="#6B4C3B" roughness={0.9} />
        </mesh>
      ))}
      {/* Top Hat */}
      <mesh position={[0, 1.0, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.18, 0.025, 14]} />
        <meshStandardMaterial color="#1C1626" roughness={0.55} />
      </mesh>
      <mesh position={[0, 1.04, 0]}>
        <cylinderGeometry args={[0.125, 0.125, 0.04, 14]} />
        <meshStandardMaterial color="#DC2626" roughness={0.65} />
      </mesh>
      <mesh position={[0, 1.12, 0]} castShadow>
        <cylinderGeometry args={[0.115, 0.12, 0.15, 14]} />
        <meshStandardMaterial color="#1C1626" roughness={0.55} />
      </mesh>
    </group>
  );
}

function CandyCaneCluster({ position, flip = false }: { position: [number, number, number]; flip?: boolean }) {
  return (
    <group position={position} rotation={[0, flip ? -0.4 : 0.4, 0]}>
      {/* Giant Candy Cane */}
      <mesh position={[0, 0.28, 0]} castShadow>
        <cylinderGeometry args={[0.032, 0.032, 0.54, 10]} />
        <meshStandardMaterial color="#FFFDF9" roughness={0.4} />
      </mesh>
      {[0.12, 0.24, 0.36, 0.48].map((sy, i) => (
        <mesh key={i} position={[0, sy, 0]}>
          <cylinderGeometry args={[0.035, 0.035, 0.045, 10]} />
          <meshStandardMaterial color="#DC2626" roughness={0.42} />
        </mesh>
      ))}
      <mesh position={[0.065, 0.54, 0]}>
        <torusGeometry args={[0.065, 0.032, 8, 12, Math.PI]} />
        <meshStandardMaterial color="#DC2626" roughness={0.42} />
      </mesh>
      {/* Wrapped Mini Gift Box */}
      <RoundedBox args={[0.24, 0.18, 0.22]} radius={0.015} position={[0.16, 0.09, 0.08]} castShadow>
        <meshStandardMaterial color={flip ? '#16A34A' : '#DC2626'} roughness={0.52} />
      </RoundedBox>
      <mesh position={[0.16, 0.09, 0.08]}>
        <boxGeometry args={[0.04, 0.186, 0.226]} />
        <meshStandardMaterial color="#E5B95C" roughness={0.3} metalness={0.72} />
      </mesh>
    </group>
  );
}

function AwningGarland({ bulbCount }: { bulbCount: number }) {
  const bulbs = useMemo(() => {
    return Array.from({ length: bulbCount }, (_, i) => {
      const t = i / (bulbCount - 1);
      const x = -2.85 + t * 6.2;
      const sag = Math.abs(Math.sin(t * Math.PI * 3)) * 0.12;
      return {
        x,
        y: 2.5 - sag,
        color: i % 3 === 0 ? '#EF4444' : i % 3 === 1 ? '#FDE68A' : '#86EFAC',
      };
    });
  }, [bulbCount]);

  return (
    <group position={[0, 0, 1.88]}>
      {/* Lush Pine Garland Spine */}
      <mesh position={[0.25, 2.53, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.075, 0.075, 6.4, 10]} />
        <meshStandardMaterial color="#1B5E3A" roughness={0.85} />
      </mesh>
      {bulbs.map((b, idx) => (
        <mesh key={idx} position={[b.x, b.y, 0.05]}>
          <sphereGeometry args={[0.042, 8, 6]} />
          <meshStandardMaterial
            color={b.color}
            emissive={b.color}
            emissiveIntensity={1.15}
            roughness={0.25}
          />
        </mesh>
      ))}
    </group>
  );
}

function CourtyardSnowfall3D({ count }: { count: number }) {
  const { geo, speeds, phases } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const spd = new Float32Array(count);
    const ph = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const s1 = Math.sin(i * 19.31) * 43758.5453;
      const s2 = Math.sin(i * 47.17 + 0.7) * 43758.5453;
      const s3 = Math.sin(i * 83.43 + 1.9) * 43758.5453;
      pos[i * 3] = ((s1 - Math.floor(s1)) - 0.5) * 20;
      pos[i * 3 + 1] = 0.4 + (s2 - Math.floor(s2)) * 10.5;
      pos[i * 3 + 2] = -0.5 + (s3 - Math.floor(s3)) * 15;
      spd[i] = 0.65 + (i % 5) * 0.14;
      ph[i] = i * 0.91;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return { geo: g, speeds: spd, phases: ph };
  }, [count]);

  useFrame((state, delta) => {
    const attr = geo.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const t = state.clock.elapsedTime;
    const clampedDelta = Math.min(delta, 0.05);

    for (let i = 0; i < count; i++) {
      arr[i * 3 + 1] -= speeds[i] * clampedDelta;
      arr[i * 3] += Math.sin(t * 0.8 + phases[i]) * 0.18 * clampedDelta;
      if (arr[i * 3 + 1] < 0.2) {
        arr[i * 3 + 1] = 10.8;
      }
    }
    attr.needsUpdate = true;
  });

  return (
    <points geometry={geo} raycast={NO_RAYCAST}>
      <pointsMaterial
        color="#FFFFFF"
        size={0.11}
        sizeAttenuation
        transparent
        opacity={0.78}
        depthWrite={false}
      />
    </points>
  );
}

const SNOW_COUNT_BY_TIER: Record<GraphicsTier, number> = {
  ultra_low: 0,
  low: 60,
  medium: 120,
  high: 190,
  ultra: 260,
};

export const CourtyardChristmasDecor3D = memo(function CourtyardChristmasDecor3D() {
  const resolvedTier = useWorkshopStore((s) => s.resolvedGraphicsTier);
  const cfg = GRAPHICS_PRESETS[resolvedTier];
  const snowCount = SNOW_COUNT_BY_TIER[resolvedTier];

  return (
    <group>
      {/* Santa Claus Climbing onto the Studio Roofline + Snowy Brick Chimney */}
      <ClimbingSanta3D animated={resolvedTier !== 'ultra_low'} />

      {/* Soft Snow Drifts Along Facade Parapet Ledges */}
      {[-2.85, 2.85].map((sx, idx) => (
        <RoundedBox
          key={idx}
          args={[2.7, 0.1, 0.36]}
          radius={0.045}
          position={[sx, 5.51, 0.86]}
          receiveShadow
        >
          <meshStandardMaterial color="#F8FAFC" roughness={0.86} />
        </RoundedBox>
      ))}

      {/* Festive Wreaths on Storefront Doorway, Upper Facade & Gate Pillars */}
      <ChristmasWreath3D position={[0, 2.86, 1.88]} scale={1.05} />
      <ChristmasWreath3D position={[-3.55, 4.35, 0.96]} scale={0.78} />
      <ChristmasWreath3D position={[3.55, 4.35, 0.96]} scale={0.78} />
      <ChristmasWreath3D position={[-1.85, 1.12, 11.88]} scale={0.68} />
      <ChristmasWreath3D position={[1.85, 1.12, 11.88]} scale={0.68} />

      {/* Storefront Awning Pine Garland & Warm Holiday Bulbs */}
      <AwningGarland bulbCount={resolvedTier === 'ultra_low' ? 9 : 17} />

      {/* Flanking Outdoor Mini Christmas Trees on Studio Porch (safe outside doorway path) */}
      <PorchMiniChristmasTree position={[-2.35, 0.08, 1.78]} />
      <PorchMiniChristmasTree position={[2.35, 0.08, 1.78]} />

      {/* Cute Snowman on Right Raised Flowerbed */}
      <Snowman3D position={[3.45, 0.38, 6.4]} />

      {/* Giant Candy Canes & Gift Clusters on Raised Flowerbeds (Medium+) */}
      {cfg.enableRichShelfDecor && (
        <>
          <CandyCaneCluster position={[-2.18, 0.42, 4.18]} />
          <CandyCaneCluster position={[2.18, 0.42, 4.18]} flip />
          <CandyCaneCluster position={[-2.18, 0.42, 8.95]} />
          <CandyCaneCluster position={[2.18, 0.42, 8.95]} flip />
        </>
      )}

      {/* Gentle Twilight Snowfall (tiered across low..ultra) */}
      {snowCount > 0 && <CourtyardSnowfall3D count={snowCount} />}
    </group>
  );
});
