import { Html, RoundedBox } from '@react-three/drei';
import { useMemo, useState } from 'react';
import { STUDIO_STOOLS, StudioStoolSpec } from '../../state/motionBridge';
import { useWorkshopStore } from '../../store/useWorkshopStore';
import { getPosterTexture } from '../../utils/studioTextures';

function FramedPoster({
  variant,
  position,
  rotation = [0, 0, 0],
}: {
  variant: 'wheel' | 'botanical' | 'ritual';
  position: [number, number, number];
  rotation?: [number, number, number];
}) {
  const tex = useMemo(() => getPosterTexture(variant), [variant]);

  return (
    <group position={position} rotation={rotation}>
      <RoundedBox args={[0.92, 1.2, 0.06]} radius={0.02} castShadow>
        <meshStandardMaterial color="#D6B08C" roughness={0.72} />
      </RoundedBox>
      <mesh position={[0, 0, 0.032]}>
        <planeGeometry args={[0.78, 1.05]} />
        <meshStandardMaterial map={tex ?? undefined} roughness={0.85} />
      </mesh>
    </group>
  );
}

function CushionedStool({ stool }: { stool: StudioStoolSpec }) {
  const sitOnStool = useWorkshopStore((s) => s.sitOnStool);
  const seatedStoolId = useWorkshopStore((s) => s.seatedStoolId);
  const activeZone = useWorkshopStore((s) => s.activeZone);
  const [hovered, setHovered] = useState(false);
  const isSeated = seatedStoolId === stool.id;

  return (
    <group
      position={stool.position}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
      onClick={(e) => {
        e.stopPropagation();
        sitOnStool(stool.id);
      }}
    >
      <mesh position={[0, 0.44, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.22, 0.08, 18]} />
        <meshStandardMaterial
          color={stool.cushionColor}
          roughness={0.82}
          emissive={hovered || isSeated ? stool.cushionColor : '#000000'}
          emissiveIntensity={hovered ? 0.28 : isSeated ? 0.18 : 0}
        />
      </mesh>
      <mesh position={[0, 0.39, 0]} castShadow>
        <cylinderGeometry args={[0.21, 0.2, 0.04, 18]} />
        <meshStandardMaterial color="#DFC3A2" roughness={0.75} />
      </mesh>
      {(hovered || isSeated) && (
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.25, 0.31, 24]} />
          <meshBasicMaterial color="#EC4899" transparent opacity={0.65} />
        </mesh>
      )}
      {hovered && activeZone === 'roam' && !isSeated && (
        <Html position={[0, 0.82, 0]} center distanceFactor={10} zIndexRange={[10, 0]}>
          <div className="pointer-events-none whitespace-nowrap rounded-full bg-studio-ink/90 text-white px-2.5 py-0.5 text-[10px] font-bold shadow-md">
            🪑 Ngồi xuống
          </div>
        </Html>
      )}
      {[0, 1, 2, 3].map((i) => {
        const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
        return (
          <mesh
            key={i}
            position={[Math.cos(ang) * 0.14, 0.19, Math.sin(ang) * 0.14]}
            rotation={[Math.sin(ang) * 0.08, 0, -Math.cos(ang) * 0.08]}
            castShadow
          >
            <cylinderGeometry args={[0.024, 0.018, 0.39, 8]} />
            <meshStandardMaterial color="#D6B08C" roughness={0.72} />
          </mesh>
        );
      })}
    </group>
  );
}

export function LushBotanicalPlant({
  position,
  scale = 1,
  potColor = '#E6CCB2',
}: {
  position: [number, number, number];
  scale?: number;
  potColor?: string;
}) {
  return (
    <group position={position} scale={scale}>
      {/* Ribbed Ceramic/Terracotta Pot */}
      <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.25, 0.18, 0.48, 14]} />
        <meshStandardMaterial color={potColor} roughness={0.75} />
      </mesh>
      {/* Pot Rim */}
      <mesh position={[0, 0.48, 0]} castShadow>
        <cylinderGeometry args={[0.265, 0.26, 0.06, 14]} />
        <meshStandardMaterial color={potColor} roughness={0.72} />
      </mesh>
      {/* Soil */}
      <mesh position={[0, 0.46, 0]}>
        <cylinderGeometry args={[0.23, 0.23, 0.04, 14]} />
        <meshStandardMaterial color="#5C4033" roughness={0.95} />
      </mesh>
      {/* Stems */}
      <mesh position={[0, 0.72, 0]} rotation={[0.05, 0, 0.06]} castShadow>
        <cylinderGeometry args={[0.025, 0.035, 0.52, 8]} />
        <meshStandardMaterial color="#7F5539" roughness={0.85} />
      </mesh>
      <mesh position={[-0.08, 0.65, 0.05]} rotation={[0.2, 0, 0.35]} castShadow>
        <cylinderGeometry args={[0.018, 0.025, 0.42, 8]} />
        <meshStandardMaterial color="#7F5539" roughness={0.85} />
      </mesh>
      {/* Layered Monstera / Fiddle-Leaf Foliage Clusters */}
      {[
        { pos: [0, 0.96, 0], rot: [0.2, 0, 0.1], s: 0.22, c: '#4ADE80' },
        { pos: [-0.22, 0.84, 0.12], rot: [0.4, 0.6, 0.4], s: 0.18, c: '#86EFAC' },
        { pos: [0.22, 0.88, -0.08], rot: [-0.3, -0.5, -0.35], s: 0.19, c: '#34D399' },
        { pos: [0.08, 0.78, 0.22], rot: [0.5, 0.1, -0.15], s: 0.16, c: '#6EE7B7' },
        { pos: [-0.14, 0.74, -0.18], rot: [-0.45, 0.3, 0.25], s: 0.17, c: '#4ADE80' },
        { pos: [0.02, 1.1, -0.04], rot: [0.1, 0.4, -0.1], s: 0.15, c: '#A7F3D0' },
      ].map((leaf, idx) => (
        <mesh
          key={idx}
          position={leaf.pos as [number, number, number]}
          rotation={leaf.rot as [number, number, number]}
          scale={[1.25, 0.36, 0.95]}
          castShadow
        >
          <sphereGeometry args={[leaf.s, 12, 10]} />
          <meshStandardMaterial color={leaf.c} roughness={0.62} />
        </mesh>
      ))}
    </group>
  );
}

export function StudioDecor3D() {
  const fairyLights = useMemo(() => {
    return Array.from({ length: 15 }).map((_, i) => {
      const t = i / 14;
      const x = -6.8 + t * 13.6;
      const sag = Math.sin(t * Math.PI * 3) * 0.18;
      const y = 3.55 - Math.abs(sag);
      return { x, y, color: i % 3 === 0 ? '#FEF08A' : i % 3 === 1 ? '#FBCFE8' : '#BAE6FD' };
    });
  }, []);

  return (
    <group>
      {/* Warm Oak Baseboard Molding along Back & Left Walls */}
      <mesh position={[0, 0.08, -4.34]} receiveShadow>
        <boxGeometry args={[15.8, 0.16, 0.06]} />
        <meshStandardMaterial color="#DFC3A2" roughness={0.75} />
      </mesh>
      <mesh position={[-7.69, 0.08, 0]} receiveShadow>
        <boxGeometry args={[0.06, 0.16, 9.8]} />
        <meshStandardMaterial color="#DFC3A2" roughness={0.75} />
      </mesh>

      {/* Sunlit Arched French Window on Left Wall */}
      <group position={[-7.67, 2.1, -0.75]}>
        {/* Outer Oak Frame */}
        <mesh rotation={[0, Math.PI / 2, 0]} position={[-0.02, 0, 0]}>
          <planeGeometry args={[2.3, 2.3]} />
          <meshStandardMaterial color="#E6CCA9" roughness={0.7} />
        </mesh>
        {/* Glowing Daylight Pane */}
        <mesh rotation={[0, Math.PI / 2, 0]} position={[0, 0, 0]}>
          <planeGeometry args={[2.05, 2.05]} />
          <meshBasicMaterial color="#FFFBEB" />
        </mesh>
        {/* Rounded Arch Header */}
        <mesh rotation={[0, Math.PI / 2, 0]} position={[0, 1.02, 0]}>
          <circleGeometry args={[1.025, 28, 0, Math.PI]} />
          <meshBasicMaterial color="#FFFBEB" />
        </mesh>
        {/* Oak Mullion Crossbars */}
        <mesh position={[0.015, 0.25, 0]}>
          <boxGeometry args={[0.04, 2.6, 0.06]} />
          <meshStandardMaterial color="#D6B08C" roughness={0.72} />
        </mesh>
        <mesh position={[0.015, 0.15, 0]}>
          <boxGeometry args={[0.04, 0.06, 2.08]} />
          <meshStandardMaterial color="#D6B08C" roughness={0.72} />
        </mesh>
        {/* Sheer Pastel Blush Curtains */}
        <mesh position={[0.06, 0.25, -1.08]} castShadow>
          <cylinderGeometry args={[0.14, 0.18, 2.8, 12]} />
          <meshStandardMaterial color="#FCE7F3" roughness={0.92} transparent opacity={0.9} />
        </mesh>
        <mesh position={[0.06, 0.25, 1.08]} castShadow>
          <cylinderGeometry args={[0.14, 0.18, 2.8, 12]} />
          <meshStandardMaterial color="#FCE7F3" roughness={0.92} transparent opacity={0.9} />
        </mesh>
        {/* Oak Windowsill + Miniature Bottles */}
        <RoundedBox args={[0.26, 0.08, 2.4]} radius={0.02} position={[0.1, -1.06, 0]} castShadow>
          <meshStandardMaterial color="#DFC3A2" roughness={0.7} />
        </RoundedBox>
        <mesh position={[0.12, -0.94, -0.45]} castShadow>
          <cylinderGeometry args={[0.06, 0.07, 0.16, 12]} />
          <meshStandardMaterial color="#86EFAC" roughness={0.5} />
        </mesh>
        <mesh position={[0.12, -0.93, 0.42]} castShadow>
          <cylinderGeometry args={[0.055, 0.065, 0.18, 12]} />
          <meshPhysicalMaterial color="#F9A8D4" roughness={0.2} transparent opacity={0.85} />
        </mesh>
        {/* Warm Sunlight Beams on Floor */}
        <mesh position={[2.6, -2.08, 0.45]} rotation={[-Math.PI / 2, 0, 0.12]}>
          <planeGeometry args={[3.6, 2.3]} />
          <meshBasicMaterial color="#FEF9C3" transparent opacity={0.22} />
        </mesh>
      </group>

      {/* Framed Gen Z Studio Wall Art Posters */}
      <FramedPoster variant="wheel" position={[-7.66, 2.35, 1.75]} rotation={[0, Math.PI / 2, 0]} />
      <FramedPoster variant="botanical" position={[-7.66, 2.35, -3.1]} rotation={[0, Math.PI / 2, 0]} />
      <FramedPoster variant="ritual" position={[7.4, 2.25, -4.32]} rotation={[0, 0, 0]} />

      {/* Warm Fairy Lights Garland Strung Above Fragrance Shelves */}
      {fairyLights.map((bulb, idx) => (
        <mesh key={idx} position={[bulb.x, bulb.y, -4.18]}>
          <sphereGeometry args={[0.055, 10, 8]} />
          <meshBasicMaterial color={bulb.color} />
        </mesh>
      ))}

      {/* Sittable Cushioned Oak Stools tucked at Workbenches */}
      {STUDIO_STOOLS.map((stool) => (
        <CushionedStool key={stool.id} stool={stool} />
      ))}

      {/* Left-Corner Cozy Bar Cart ([-6.1, 0, 2.55]) */}
      <group position={[-6.1, 0, 2.55]}>
        {/* Lower & Upper Oak Shelves */}
        <RoundedBox args={[1.1, 0.06, 0.72]} radius={0.025} position={[0, 0.34, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#E6CCA9" roughness={0.72} />
        </RoundedBox>
        <RoundedBox args={[1.1, 0.06, 0.72]} radius={0.025} position={[0, 0.88, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#FAF3E9" roughness={0.6} />
        </RoundedBox>
        {/* Brass Frame Posts */}
        {[
          [-0.48, 0.46, -0.3],
          [0.48, 0.46, -0.3],
          [-0.48, 0.46, 0.3],
          [0.48, 0.46, 0.3],
        ].map((p, idx) => (
          <mesh key={idx} position={p as [number, number, number]} castShadow>
            <cylinderGeometry args={[0.024, 0.024, 0.9, 10]} />
            <meshStandardMaterial color="#E8C987" roughness={0.3} metalness={0.75} />
          </mesh>
        ))}
        {/* Stacked Pastel Art Books */}
        <RoundedBox args={[0.32, 0.05, 0.24]} radius={0.01} position={[-0.22, 0.94, 0.06]} rotation={[0, 0.18, 0]} castShadow>
          <meshStandardMaterial color="#F9A8D4" roughness={0.75} />
        </RoundedBox>
        <RoundedBox args={[0.28, 0.045, 0.22]} radius={0.01} position={[-0.21, 0.988, 0.05]} rotation={[0, -0.1, 0]} castShadow>
          <meshStandardMaterial color="#DDD6FE" roughness={0.75} />
        </RoundedBox>
        {/* Ceramic Vase with Fluffy Pampas Reeds */}
        <mesh position={[0.24, 1.06, -0.05]} castShadow>
          <cylinderGeometry args={[0.09, 0.13, 0.3, 16]} />
          <meshStandardMaterial color="#FFFDF9" roughness={0.8} />
        </mesh>
        {[-0.08, 0, 0.08].map((rx, idx) => (
          <group key={idx} position={[0.24 + rx * 0.3, 1.2, -0.05]} rotation={[0.08 * (idx - 1), 0, rx * 1.4]}>
            <mesh position={[0, 0.18, 0]}>
              <cylinderGeometry args={[0.006, 0.006, 0.36, 6]} />
              <meshStandardMaterial color="#D6B08C" />
            </mesh>
            <mesh position={[0, 0.34, 0]} scale={[0.8, 1.7, 0.8]}>
              <sphereGeometry args={[0.045, 10, 8]} />
              <meshStandardMaterial color="#FCE7F3" roughness={0.95} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Right-Corner Woven Basket holding Tall Diffuser Reeds */}
      <group position={[6.55, 0, -2.55]}>
        <mesh position={[0, 0.22, 0]} castShadow>
          <cylinderGeometry args={[0.24, 0.18, 0.44, 16]} />
          <meshStandardMaterial color="#DEB887" roughness={0.85} />
        </mesh>
        {[-0.14, -0.05, 0.04, 0.12].map((ang, idx) => (
          <mesh key={idx} position={[ang * 0.4, 0.56, 0]} rotation={[0.1 * (idx - 1), 0, ang]} castShadow>
            <cylinderGeometry args={[0.012, 0.012, 0.78, 8]} />
            <meshStandardMaterial color={idx % 2 === 0 ? '#D7B384' : '#262335'} roughness={0.7} />
          </mesh>
        ))}
      </group>

      {/* Lush Layered Indoor Plants in Studio Corners */}
      <LushBotanicalPlant position={[-7.0, 0, -3.55]} scale={1.15} potColor="#F3D5DE" />
      <LushBotanicalPlant position={[7.05, 0, -3.45]} scale={1.05} potColor="#E6CCB2" />
      <LushBotanicalPlant position={[-7.05, 0, 3.35]} scale={0.95} potColor="#DCFCE7" />
      <LushBotanicalPlant position={[6.85, 0, 3.2]} scale={1.0} potColor="#EDE9FE" />
    </group>
  );
}
