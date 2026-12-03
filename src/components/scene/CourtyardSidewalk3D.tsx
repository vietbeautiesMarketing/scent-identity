import { memo } from 'react';

const SIDEWALK_Y = 0.055;
const ROAD_Y = 0.018;

const TREE_X_POSITIONS = [-11.4, -5.8, 5.8, 11.4] as const;
const LAMP_X_POSITIONS = [-8.6, -3.4, 3.4, 8.6] as const;
const BOLLARD_X_POSITIONS = [-4.6, -2.15, 2.15, 4.6] as const;
const CROSSWALK_STRIPE_X = [-1.2, -0.6, 0, 0.6, 1.2] as const;
const LANE_DASH_X = [-15.6, -13.0, -10.4, -7.8, -5.2, -2.8, 2.8, 5.2, 7.8, 10.4, 13.0, 15.6] as const;
const SEAM_X_POSITIONS = [-15, -12, -9, -6, -3, 3, 6, 9, 12, 15] as const;

function StreetTree({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Square stone tree-well border */}
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <boxGeometry args={[1.38, 0.08, 1.38]} />
        <meshStandardMaterial color="#D6CBB8" roughness={0.85} />
      </mesh>
      {/* Rich soil inside tree-well */}
      <mesh position={[0, 0.065, 0]} receiveShadow>
        <boxGeometry args={[1.08, 0.04, 1.08]} />
        <meshStandardMaterial color="#7C5E48" roughness={0.95} />
      </mesh>
      {/* Tree trunk */}
      <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.13, 0.19, 2.0, 10]} />
        <meshStandardMaterial color="#8B6347" roughness={0.9} />
      </mesh>
      {/* Layered pastel-green foliage canopy */}
      <mesh position={[0, 2.38, 0]} castShadow receiveShadow>
        <sphereGeometry args={[0.96, 16, 14]} />
        <meshStandardMaterial color="#8BC48A" roughness={0.85} />
      </mesh>
      <mesh position={[-0.48, 2.08, 0.34]} castShadow receiveShadow>
        <sphereGeometry args={[0.62, 14, 12]} />
        <meshStandardMaterial color="#9DD39A" roughness={0.85} />
      </mesh>
      <mesh position={[0.48, 2.12, -0.28]} castShadow receiveShadow>
        <sphereGeometry args={[0.64, 14, 12]} />
        <meshStandardMaterial color="#78B478" roughness={0.85} />
      </mesh>
      <mesh position={[0.14, 2.78, 0.16]} castShadow receiveShadow>
        <sphereGeometry args={[0.56, 14, 12]} />
        <meshStandardMaterial color="#A9DC9E" roughness={0.82} />
      </mesh>
    </group>
  );
}

function StreetLamp({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Cast-iron stepped pedestal */}
      <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.14, 0.2, 0.32, 12]} />
        <meshStandardMaterial color="#363842" roughness={0.55} metalness={0.35} />
      </mesh>
      {/* Slender column */}
      <mesh position={[0, 1.55, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.085, 2.55, 10]} />
        <meshStandardMaterial color="#3B3D48" roughness={0.5} metalness={0.4} />
      </mesh>
      {/* Lantern collar */}
      <mesh position={[0, 2.86, 0]}>
        <cylinderGeometry args={[0.15, 0.08, 0.12, 12]} />
        <meshStandardMaterial color="#363842" roughness={0.45} metalness={0.45} />
      </mesh>
      {/* Warm glowing cream lantern globe */}
      <mesh position={[0, 3.08, 0]}>
        <sphereGeometry args={[0.21, 14, 12]} />
        <meshStandardMaterial
          color="#FFF7E2"
          emissive="#FFE8B6"
          emissiveIntensity={0.85}
          roughness={0.25}
        />
      </mesh>
      {/* Vintage cap finial */}
      <mesh position={[0, 3.31, 0]}>
        <coneGeometry args={[0.2, 0.18, 12]} />
        <meshStandardMaterial color="#363842" roughness={0.45} metalness={0.45} />
      </mesh>
    </group>
  );
}

function SidewalkBollard({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.075, 0.09, 0.68, 10]} />
        <meshStandardMaterial color="#3C3E4A" roughness={0.5} metalness={0.35} />
      </mesh>
      <mesh position={[0, 0.64, 0]}>
        <cylinderGeometry args={[0.082, 0.082, 0.07, 10]} />
        <meshStandardMaterial color="#D9A84E" roughness={0.35} metalness={0.6} />
      </mesh>
      <mesh position={[0, 0.72, 0]} castShadow>
        <sphereGeometry args={[0.08, 10, 8]} />
        <meshStandardMaterial color="#3C3E4A" roughness={0.45} metalness={0.4} />
      </mesh>
    </group>
  );
}

function StreetPlanter({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Cream-terracotta planter box */}
      <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.92, 0.48, 0.62]} />
        <meshStandardMaterial color="#E5CEB8" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.49, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.0, 0.08, 0.7]} />
        <meshStandardMaterial color="#D9BFA6" roughness={0.78} />
      </mesh>
      {/* Shrubbery & blossoms */}
      <mesh position={[0, 0.68, 0]} castShadow receiveShadow>
        <sphereGeometry args={[0.32, 12, 10]} />
        <meshStandardMaterial color="#87C38F" roughness={0.85} />
      </mesh>
      <mesh position={[-0.26, 0.62, 0.05]} castShadow>
        <sphereGeometry args={[0.23, 10, 8]} />
        <meshStandardMaterial color="#9BD49F" roughness={0.85} />
      </mesh>
      <mesh position={[0.26, 0.63, -0.04]} castShadow>
        <sphereGeometry args={[0.24, 10, 8]} />
        <meshStandardMaterial color="#7CB983" roughness={0.85} />
      </mesh>
      {/* Pastel blossom dots */}
      <mesh position={[-0.12, 0.86, 0.16]}>
        <sphereGeometry args={[0.075, 8, 8]} />
        <meshStandardMaterial color="#FB923C" roughness={0.6} />
      </mesh>
      <mesh position={[0.16, 0.82, 0.14]}>
        <sphereGeometry args={[0.07, 8, 8]} />
        <meshStandardMaterial color="#F9A8D4" roughness={0.6} />
      </mesh>
    </group>
  );
}

function MiyakoPostbox({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Pedestal */}
      <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.11, 0.14, 0.44, 12]} />
        <meshStandardMaterial color="#3B3D48" roughness={0.55} metalness={0.35} />
      </mesh>
      {/* Miyako-orange vintage cylindrical postbox */}
      <mesh position={[0, 0.78, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.22, 0.22, 0.72, 14]} />
        <meshStandardMaterial color="#F97316" roughness={0.45} metalness={0.15} />
      </mesh>
      {/* Domed cap */}
      <mesh position={[0, 1.14, 0]} castShadow>
        <sphereGeometry args={[0.22, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#EA580C" roughness={0.4} metalness={0.2} />
      </mesh>
      {/* Cream mail slot plate */}
      <mesh position={[0, 0.9, -0.215]}>
        <boxGeometry args={[0.24, 0.08, 0.03]} />
        <meshStandardMaterial color="#FFF7ED" roughness={0.5} />
      </mesh>
    </group>
  );
}

/**
 * Exterior sidewalk, curbstone, avenue roadway, crosswalk, and streetfront props
 * outside the Miyako Home garden fence (z >= 11.95).
 */
export const CourtyardSidewalk3D = memo(function CourtyardSidewalk3D() {
  return (
    <group>
      {/* Main front sidewalk pavement (z = 11.95 .. 15.65) */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, SIDEWALK_Y, 13.8]}
        receiveShadow
      >
        <planeGeometry args={[38, 3.7]} />
        <meshStandardMaterial
          color="#EFE7DC"
          roughness={0.88}
          polygonOffset
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>

      {/* Welcome stone apron directly outside the open garden gate */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, SIDEWALK_Y + 0.002, 13.65]}
        receiveShadow
      >
        <planeGeometry args={[3.0, 3.3]} />
        <meshStandardMaterial
          color="#E7DCCB"
          roughness={0.86}
          polygonOffset
          polygonOffsetFactor={-2}
          polygonOffsetUnits={-2}
        />
      </mesh>

      {/* Horizontal paving joint seam line */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, SIDEWALK_Y + 0.003, 13.8]}
        receiveShadow
      >
        <planeGeometry args={[38, 0.05]} />
        <meshStandardMaterial
          color="#DFD4C3"
          roughness={0.92}
          polygonOffset
          polygonOffsetFactor={-2}
          polygonOffsetUnits={-2}
        />
      </mesh>

      {/* Vertical paving joint seam lines along the sidewalk */}
      {SEAM_X_POSITIONS.map((x) => (
        <mesh
          key={`seam_${x}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[x, SIDEWALK_Y + 0.003, 13.8]}
          receiveShadow
        >
          <planeGeometry args={[0.05, 3.7]} />
          <meshStandardMaterial
            color="#DFD4C3"
            roughness={0.92}
            polygonOffset
            polygonOffsetFactor={-2}
            polygonOffsetUnits={-2}
          />
        </mesh>
      ))}

      {/* Raised front stone curbstone */}
      <mesh position={[0, 0.055, 15.65]} castShadow receiveShadow>
        <boxGeometry args={[38, 0.11, 0.26]} />
        <meshStandardMaterial color="#DDD3C5" roughness={0.82} />
      </mesh>

      {/* Avenue asphalt roadway (z = 15.75 .. 21.75) */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, ROAD_Y, 18.75]}
        receiveShadow
      >
        <planeGeometry args={[42, 6.0]} />
        <meshStandardMaterial color="#C8C3CE" roughness={0.92} />
      </mesh>

      {/* Dashed white center lane markings */}
      {LANE_DASH_X.map((x) => (
        <mesh
          key={`dash_${x}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[x, ROAD_Y + 0.004, 18.75]}
          receiveShadow
        >
          <planeGeometry args={[1.35, 0.16]} />
          <meshStandardMaterial
            color="#FBF8F3"
            roughness={0.75}
            polygonOffset
            polygonOffsetFactor={-1}
            polygonOffsetUnits={-1}
          />
        </mesh>
      ))}

      {/* Zebra crosswalk aligned with the garden gate entrance */}
      {CROSSWALK_STRIPE_X.map((x) => (
        <mesh
          key={`crosswalk_${x}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[x, ROAD_Y + 0.005, 18.75]}
          receiveShadow
        >
          <planeGeometry args={[0.38, 4.6]} />
          <meshStandardMaterial
            color="#FAF5EC"
            roughness={0.78}
            polygonOffset
            polygonOffsetFactor={-1}
            polygonOffsetUnits={-1}
          />
        </mesh>
      ))}

      {/* Opposite sidewalk curbstone & pavement strip */}
      <mesh position={[0, 0.055, 21.85]} castShadow receiveShadow>
        <boxGeometry args={[42, 0.11, 0.26]} />
        <meshStandardMaterial color="#DDD3C5" roughness={0.82} />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, SIDEWALK_Y, 23.5]}
        receiveShadow
      >
        <planeGeometry args={[42, 3.4]} />
        <meshStandardMaterial
          color="#ECE4D8"
          roughness={0.88}
          polygonOffset
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>

      {/* Street trees in stone tree-wells */}
      {TREE_X_POSITIONS.map((x) => (
        <StreetTree key={`tree_${x}`} position={[x, SIDEWALK_Y, 14.85]} />
      ))}

      {/* Vintage street lamps */}
      {LAMP_X_POSITIONS.map((x) => (
        <StreetLamp key={`lamp_${x}`} position={[x, SIDEWALK_Y, 15.15]} />
      ))}

      {/* Crosswalk approach bollards */}
      {BOLLARD_X_POSITIONS.map((x) => (
        <SidewalkBollard key={`bollard_${x}`} position={[x, SIDEWALK_Y, 15.32]} />
      ))}

      {/* Flanking flower planters & Miyako-orange postbox */}
      <StreetPlanter position={[-5.1, SIDEWALK_Y, 14.3]} />
      <StreetPlanter position={[5.1, SIDEWALK_Y, 14.3]} />
      <MiyakoPostbox position={[-6.8, SIDEWALK_Y, 14.6]} />
    </group>
  );
});
