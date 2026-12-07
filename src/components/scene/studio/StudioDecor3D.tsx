import { Html, RoundedBox } from '@react-three/drei';
import { memo, useMemo, useState } from 'react';
import { STUDIO_STOOLS, StudioStoolSpec } from '../../../state/motionBridge';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { getPosterTexture } from '../../../utils/studioTextures';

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
          <meshBasicMaterial color="#F97316" transparent opacity={0.65} />
        </mesh>
      )}
      {hovered && activeZone === 'roam' && !isSeated && (
        <Html position={[0, 0.82, 0]} center zIndexRange={[10, 0]}>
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
  potColor = '#FAF6F0',
}: {
  position: [number, number, number];
  scale?: number;
  potColor?: string;
}) {
  return (
    <group position={position} scale={scale}>
      {/* Clean Sculptural Ceramic Pot */}
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.28, 0.2, 0.5, 16]} />
        <meshStandardMaterial color={potColor} roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.495, 0]}>
        <cylinderGeometry args={[0.25, 0.25, 0.04, 14]} />
        <meshStandardMaterial color="#6B4C3B" roughness={0.95} />
      </mesh>
      {/* Sturdy Trunk */}
      <mesh position={[0, 0.78, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.06, 0.65, 10]} />
        <meshStandardMaterial color="#8B6347" roughness={0.85} />
      </mesh>
      {/* Sculptural Pastel-Green Canopy Clusters */}
      <mesh position={[0, 1.24, 0]} castShadow receiveShadow>
        <sphereGeometry args={[0.42, 16, 14]} />
        <meshStandardMaterial color="#8BD4A8" roughness={0.72} />
      </mesh>
      <mesh position={[-0.32, 1.08, 0.14]} castShadow receiveShadow>
        <sphereGeometry args={[0.26, 14, 12]} />
        <meshStandardMaterial color="#9EE0B7" roughness={0.72} />
      </mesh>
      <mesh position={[0.32, 1.1, -0.1]} castShadow receiveShadow>
        <sphereGeometry args={[0.28, 14, 12]} />
        <meshStandardMaterial color="#7BC599" roughness={0.72} />
      </mesh>
    </group>
  );
}

function OrangeCircleArtwork({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} rotation={[0, Math.PI / 2, 0]}>
      <RoundedBox args={[0.88, 1.12, 0.05]} radius={0.02} castShadow>
        <meshStandardMaterial color="#D6B08C" roughness={0.72} />
      </RoundedBox>
      <mesh position={[0, 0, 0.028]}>
        <planeGeometry args={[0.72, 0.96]} />
        <meshStandardMaterial color="#FFFDF9" roughness={0.88} />
      </mesh>
      <mesh position={[0, 0.04, 0.032]}>
        <circleGeometry args={[0.2, 28]} />
        <meshStandardMaterial color="#FB923C" roughness={0.6} />
      </mesh>
    </group>
  );
}

function WallMirrorAndSconces({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} rotation={[0, -Math.PI / 2, 0]}>
      {/* Warm Oak Mirror Frame */}
      <RoundedBox args={[0.82, 1.12, 0.05]} radius={0.04} castShadow>
        <meshStandardMaterial color="#D6B08C" roughness={0.68} />
      </RoundedBox>
      {/* Glossy Mirror Surface */}
      <mesh position={[0, 0, 0.028]}>
        <planeGeometry args={[0.68, 0.98]} />
        <meshPhysicalMaterial
          color="#EAF6FF"
          roughness={0.08}
          metalness={0.35}
          clearcoat={1}
          reflectivity={1}
        />
      </mesh>
      {/* Flanking Warm Glowing Globe Wall Sconces */}
      {[-0.56, 0.56].map((sx, idx) => (
        <group key={idx} position={[sx, 0.14, 0.06]}>
          <mesh position={[0, 0, -0.02]}>
            <cylinderGeometry args={[0.04, 0.04, 0.05, 10]} />
            <meshStandardMaterial color="#E5B95C" roughness={0.3} metalness={0.7} />
          </mesh>
          <mesh position={[0, 0, 0.06]}>
            <sphereGeometry args={[0.095, 12, 10]} />
            <meshStandardMaterial
              color="#FFF9E6"
              emissive="#FDE68A"
              emissiveIntensity={0.9}
              roughness={0.2}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export const StudioDecor3D = memo(function StudioDecor3D() {
  const fairyLights = useMemo(() => {
    return Array.from({ length: 17 }).map((_, i) => {
      const t = i / 16;
      const x = -7.8 + t * 15.6;
      const sag = Math.sin(t * Math.PI * 3) * 0.18;
      const y = 3.85 - Math.abs(sag);
      return { x, y, color: i % 3 === 0 ? '#FEF08A' : i % 3 === 1 ? '#FBCFE8' : '#BAE6FD' };
    });
  }, []);

  const leftWallSlats = useMemo(
    () => Array.from({ length: 24 }, (_, i) => -5.4 + i * 0.54),
    []
  );
  const rightWallSlats = useMemo(
    () => Array.from({ length: 24 }, (_, i) => -5.4 + i * 0.54),
    []
  );

  return (
    <group>
      {/* Warm Oak Baseboard & Wainscot Chair Rail along Back, Left & Right Walls */}
      <mesh position={[0, 0.08, -5.64]} receiveShadow>
        <boxGeometry args={[19.8, 0.16, 0.06]} />
        <meshStandardMaterial color="#DFC3A2" roughness={0.75} />
      </mesh>
      <mesh position={[-9.85, 0.08, 1.0]} receiveShadow>
        <boxGeometry args={[0.06, 0.16, 13.6]} />
        <meshStandardMaterial color="#DFC3A2" roughness={0.75} />
      </mesh>
      <mesh position={[-9.85, 1.25, 1.0]} receiveShadow>
        <boxGeometry args={[0.08, 0.08, 13.6]} />
        <meshStandardMaterial color="#DFC3A2" roughness={0.72} />
      </mesh>
      {leftWallSlats.map((sz, i) => (
        <mesh key={`lslat_${i}`} position={[-9.84, 0.66, sz]} receiveShadow>
          <boxGeometry args={[0.03, 1.12, 0.06]} />
          <meshStandardMaterial color="#ECE4DA" roughness={0.85} />
        </mesh>
      ))}

      <mesh position={[9.85, 0.08, 1.0]} receiveShadow>
        <boxGeometry args={[0.06, 0.16, 13.6]} />
        <meshStandardMaterial color="#DFC3A2" roughness={0.75} />
      </mesh>
      <mesh position={[9.85, 1.25, 1.0]} receiveShadow>
        <boxGeometry args={[0.08, 0.08, 13.6]} />
        <meshStandardMaterial color="#DFC3A2" roughness={0.72} />
      </mesh>
      {rightWallSlats.map((sz, i) => (
        <mesh key={`rslat_${i}`} position={[9.84, 0.66, sz]} receiveShadow>
          <boxGeometry args={[0.03, 1.12, 0.06]} />
          <meshStandardMaterial color="#ECE4DA" roughness={0.85} />
        </mesh>
      ))}

      {/* Sunlit Arched French Window on Left Wall with Hanging Greenery Garlands */}
      <group position={[-9.84, 2.2, 0.2]}>
        {/* Outer Warm Oak Frame */}
        <mesh rotation={[0, Math.PI / 2, 0]} position={[0, 0, 0]}>
          <planeGeometry args={[2.1, 2.1]} />
          <meshStandardMaterial color="#D6B08C" roughness={0.7} />
        </mesh>
        <mesh rotation={[0, Math.PI / 2, 0]} position={[0.005, 1.04, 0]}>
          <circleGeometry args={[1.05, 28, 0, Math.PI]} />
          <meshStandardMaterial color="#D6B08C" roughness={0.7} />
        </mesh>
        {/* Glossy Sunlit Glass Panes */}
        <mesh rotation={[0, Math.PI / 2, 0]} position={[0.02, 0, 0]}>
          <planeGeometry args={[1.82, 1.88]} />
          <meshPhysicalMaterial
            color="#DFF1FF"
            roughness={0.08}
            metalness={0.18}
            clearcoat={1}
            emissive="#FFFBEB"
            emissiveIntensity={0.35}
          />
        </mesh>
        <mesh rotation={[0, Math.PI / 2, 0]} position={[0.02, 0.94, 0]}>
          <circleGeometry args={[0.91, 28, 0, Math.PI]} />
          <meshPhysicalMaterial
            color="#CFEAFF"
            roughness={0.08}
            metalness={0.18}
            clearcoat={1}
            emissive="#FFFBEB"
            emissiveIntensity={0.35}
          />
        </mesh>
        {/* Crisp White Cross Mullions */}
        <mesh position={[0.035, 0.42, 0]}>
          <boxGeometry args={[0.04, 2.7, 0.07]} />
          <meshStandardMaterial color="#FFFDF9" roughness={0.65} />
        </mesh>
        <mesh position={[0.035, 0.12, 0]}>
          <boxGeometry args={[0.04, 0.07, 1.84]} />
          <meshStandardMaterial color="#FFFDF9" roughness={0.65} />
        </mesh>
        {/* Hanging Sage Greenery Garlands on Both Sides */}
        {[-0.95, 0.95].map((gz, sideIdx) => (
          <group key={sideIdx} position={[0.08, 0.72, gz]}>
            {[0, -0.18, -0.36, -0.54].map((gy, dotIdx) => (
              <mesh key={dotIdx} position={[0, gy, 0]} castShadow>
                <sphereGeometry args={[0.085, 10, 8]} />
                <meshStandardMaterial color={dotIdx % 2 === 0 ? '#78B986' : '#96CFA2'} roughness={0.8} />
              </mesh>
            ))}
          </group>
        ))}
        {/* Warm Sunlight Beam on Floor */}
        <mesh position={[3.2, -2.18, 0]} rotation={[-Math.PI / 2, 0, 0.08]}>
          <planeGeometry args={[4.4, 2.6]} />
          <meshBasicMaterial color="#FEF9C3" transparent opacity={0.18} />
        </mesh>
      </group>

      {/* Left-Wall Minimalist Orange-Circle Miyako Artworks */}
      <OrangeCircleArtwork position={[-9.82, 2.55, -2.5]} />
      <OrangeCircleArtwork position={[-9.82, 2.55, 2.9]} />

      {/* Back-Left Fluted Cream-Oak Counter ([-8.3, 0, -4.05]) */}
      <group position={[-8.3, 0, -4.05]}>
        <RoundedBox args={[1.65, 0.88, 0.82]} radius={0.04} position={[0, 0.44, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#FAF3E9" roughness={0.78} />
        </RoundedBox>
        <RoundedBox args={[1.76, 0.08, 0.92]} radius={0.03} position={[0, 0.9, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#DFC3A2" roughness={0.72} />
        </RoundedBox>
        {/* Vertical Fluted Slats on Counter Front */}
        {[-0.66, -0.44, -0.22, 0, 0.22, 0.44, 0.66].map((fx, i) => (
          <mesh key={i} position={[fx, 0.44, 0.415]}>
            <boxGeometry args={[0.05, 0.72, 0.03]} />
            <meshStandardMaterial color="#E8DCCD" roughness={0.8} />
          </mesh>
        ))}
        {/* Brass Plaque & Countertop Accent */}
        <mesh position={[0, 0.65, 0.43]}>
          <boxGeometry args={[0.36, 0.1, 0.02]} />
          <meshStandardMaterial color="#E5B95C" roughness={0.32} metalness={0.65} />
        </mesh>
        <mesh position={[-0.45, 1.03, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.08, 0.18, 12]} />
          <meshStandardMaterial color="#F9A8D4" roughness={0.45} />
        </mesh>
        <RoundedBox args={[0.34, 0.1, 0.24]} radius={0.015} position={[0.35, 0.99, 0.04]} castShadow>
          <meshStandardMaterial color="#DFC3A2" roughness={0.7} />
        </RoundedBox>
      </group>

      {/* Right-Wall Tall Arched Cream-Oak Display Cabinet ([9.35, 0, 0.4]) */}
      <group position={[9.35, 0, 0.4]}>
        <RoundedBox args={[0.72, 2.4, 1.55]} radius={0.06} position={[0, 1.2, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#DFC3A2" roughness={0.75} />
        </RoundedBox>
        <mesh position={[-0.32, 1.35, 0]} receiveShadow>
          <boxGeometry args={[0.12, 1.85, 1.28]} />
          <meshStandardMaterial color="#FAF3E9" roughness={0.85} />
        </mesh>
        {[0.8, 1.4, 2.0].map((sy, idx) => (
          <mesh key={idx} position={[-0.24, sy, 0]} castShadow>
            <boxGeometry args={[0.42, 0.06, 1.32]} />
            <meshStandardMaterial color="#D6B08C" roughness={0.7} />
          </mesh>
        ))}
      </group>

      {/* Right-Wall Mirrors & Glowing Globe Wall Sconces */}
      <WallMirrorAndSconces position={[9.82, 2.5, -1.7]} />
      <WallMirrorAndSconces position={[9.82, 2.5, 2.2]} />

      {/* Right-Wall Cozy Pink-Cushioned Lounge Bench ([9.25, 0, 3.9]) */}
      <group position={[9.25, 0, 3.9]}>
        <RoundedBox args={[0.78, 0.42, 1.65]} radius={0.04} position={[0, 0.21, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#DFC3A2" roughness={0.75} />
        </RoundedBox>
        <RoundedBox args={[0.72, 0.14, 1.58]} radius={0.05} position={[0, 0.47, 0]} castShadow>
          <meshStandardMaterial color="#F9A8D4" roughness={0.85} />
        </RoundedBox>
        <RoundedBox args={[0.22, 0.34, 0.34]} radius={0.06} position={[0.14, 0.66, -0.5]} rotation={[0, 0, 0.2]} castShadow>
          <meshStandardMaterial color="#FDE68A" roughness={0.85} />
        </RoundedBox>
      </group>

      {/* Warm Fairy Lights Garland Strung Above Fragrance Shelves */}
      {fairyLights.map((bulb, idx) => (
        <mesh key={idx} position={[bulb.x, bulb.y, -5.45]}>
          <sphereGeometry args={[0.055, 10, 8]} />
          <meshBasicMaterial color={bulb.color} />
        </mesh>
      ))}

      {/* Sittable Cushioned Oak Stools tucked at Workbenches */}
      {STUDIO_STOOLS.map((stool) => (
        <CushionedStool key={stool.id} stool={stool} />
      ))}

      {/* 4 Sculptural Pastel-Green Potted Trees in All 4 Studio Corners */}
      <LushBotanicalPlant position={[-8.9, 0, -4.85]} scale={1.15} potColor="#FAF6F0" />
      <LushBotanicalPlant position={[-8.8, 0, 5.2]} scale={1.08} potColor="#FAF6F0" />
      <LushBotanicalPlant position={[8.65, 0, -4.6]} scale={1.1} potColor="#FAF6F0" />
      <LushBotanicalPlant position={[8.55, 0, 5.4]} scale={1.12} potColor="#FAF6F0" />

      {/* Unused FramedPoster reference preserved safely if needed later */}
      {false && <FramedPoster variant="ritual" position={[0, 0, 0]} />}
    </group>
  );
});
