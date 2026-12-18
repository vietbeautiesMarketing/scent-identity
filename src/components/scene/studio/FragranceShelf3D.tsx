import { Html, RoundedBox } from '@react-three/drei';
import { memo, useCallback, useMemo } from 'react';
import * as THREE from 'three';
import { soundEngine } from '../../../audio/soundEngine';
import { SCENT_NOTES } from '../../../data/scentNotes';
import { MAIN_FAMILIES } from '../../../data/wheelConfig';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { MainFamily, ScentNote } from '../../../types/fragrance';
import { GRAPHICS_PRESETS } from '../../../utils/graphicsQuality';
import {
  CandleFlame3D,
  SoftLightWashPlane,
  VolumetricLightCone,
  WarmGlowHalo,
} from './StudioLightEffects';

const NO_RAYCAST = () => null;
const PILASTER_XS = [-3.6, 0, 3.6] as const;

const CABINET_PALETTES: Record<
  MainFamily,
  {
    backing: string;
    drawerBody: string;
    drawerFront: string;
    trim: string;
    shelfBoard: string;
    badgeBorder: string;
  }
> = {
  fresh: {
    backing: '#99D8B8',
    drawerBody: '#6EB894',
    drawerFront: '#BFE8D2',
    trim: '#4F9876',
    shelfBoard: '#D8F1E2',
    badgeBorder: '#34D399',
  },
  floral: {
    backing: '#F3B4CC',
    drawerBody: '#DA84A6',
    drawerFront: '#FAD5E3',
    trim: '#BE658A',
    shelfBoard: '#FCE4EE',
    badgeBorder: '#F472B6',
  },
  amber: {
    backing: '#F5B971',
    drawerBody: '#D9853B',
    drawerFront: '#FCD7A8',
    trim: '#B86522',
    shelfBoard: '#FDE5C6',
    badgeBorder: '#FB923C',
  },
  woody: {
    backing: '#BDA9E8',
    drawerBody: '#8F78C9',
    drawerFront: '#D8CCF5',
    trim: '#6E58A8',
    shelfBoard: '#E8E1FA',
    badgeBorder: '#A78BFA',
  },
};

// Memoised with primitive props and its own hover selector: hovering one bottle
// re-renders only that bottle instead of all 48 bottles and the whole shelf decor.
const ShelfBottle3D = memo(function ShelfBottle3D({
  note,
  x,
  y,
  z,
  isSelected,
  isHighlighted,
  usePhysicalGlass,
  onHover,
  onSelect,
}: {
  note: ScentNote;
  x: number;
  y: number;
  z: number;
  isSelected: boolean;
  isHighlighted: boolean;
  usePhysicalGlass: boolean;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
}) {
  const isHovered = useWorkshopStore((s) => s.hoveredNoteId === note.id);
  const scale = isHovered ? 1.24 : isSelected ? 1.14 : 1;

  return (
    <group
      position={[x, y + (isSelected ? 0.05 : 0), z]}
      scale={scale}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover(note.id);
        soundEngine.playHoverSparkle();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        onHover(null);
        document.body.style.cursor = 'auto';
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(note.id);
      }}
    >
      {/* Amber/Pastel Essential Oil Bottle */}
      <mesh position={[0, 0.12, 0]} castShadow>
        <cylinderGeometry args={[0.078, 0.082, 0.23, 14]} />
        {usePhysicalGlass ? (
          <meshPhysicalMaterial
            color={note.colorHex}
            roughness={0.12}
            clearcoat={0.95}
            clearcoatRoughness={0.06}
            reflectivity={0.95}
            envMapIntensity={1.4}
            emissive={isSelected || isHovered ? note.colorHex : '#000000'}
            emissiveIntensity={isSelected ? 0.35 : isHovered ? 0.25 : 0}
            transparent
            opacity={isHighlighted ? 0.94 : 0.45}
          />
        ) : (
          <meshStandardMaterial
            color={note.colorHex}
            roughness={0.22}
            metalness={0.08}
            emissive={isSelected || isHovered ? note.colorHex : '#000000'}
            emissiveIntensity={isSelected ? 0.35 : isHovered ? 0.25 : 0}
            transparent
            opacity={isHighlighted ? 0.95 : 0.45}
          />
        )}
      </mesh>
      {/* Bottle Label */}
      <mesh position={[0, 0.115, 0.083]}>
        <planeGeometry args={[0.09, 0.085]} />
        <meshStandardMaterial color="#FFFDF9" roughness={0.8} />
      </mesh>
      {/* Dropper Cap */}
      <mesh position={[0, 0.26, 0]} castShadow>
        <cylinderGeometry args={[0.038, 0.044, 0.065, 12]} />
        <meshStandardMaterial color={isSelected ? '#EC4899' : '#2E2942'} roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.31, 0]}>
        <sphereGeometry args={[0.028, 8, 8]} />
        <meshStandardMaterial color="#1E1B2E" roughness={0.6} />
      </mesh>

      {/* Selection Halo */}
      {isSelected && (
        <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.1, 0.135, 18]} />
          <meshBasicMaterial color="#EC4899" />
        </mesh>
      )}

      {/* Hover-only Tooltip (keeps shelf clean & uncluttered) */}
      {isHovered && (
        <Html position={[0, 0.56, 0]} center distanceFactor={9} zIndexRange={[20, 0]}>
          <div className="pointer-events-none whitespace-nowrap rounded-xl bg-white/95 px-2.5 py-1 text-[11px] font-bold text-studio-ink shadow-md border border-stone-200 flex items-center gap-1">
            <span>{note.emoji}</span>
            <span>{note.nameVi}</span>
            {isSelected && <span className="text-pink-500">✓</span>}
          </div>
        </Html>
      )}
    </group>
  );
});

function ShelfArchEmblem3D({ familyId }: { familyId: MainFamily }) {
  return (
    <group position={[0, 3.56, 0.02]}>
      {/* Cream-Gold Medallion Relief Backing */}
      <mesh position={[0, 0, -0.01]} receiveShadow>
        <circleGeometry args={[0.35, 24]} />
        <meshStandardMaterial color="#FFFDF8" roughness={0.68} />
      </mesh>
      <mesh castShadow>
        <torusGeometry args={[0.36, 0.022, 10, 28]} />
        <meshStandardMaterial color="#E2BA5E" roughness={0.28} metalness={0.78} />
      </mesh>

      {familyId === 'fresh' && (
        <group position={[0, -0.02, 0.04]} rotation={[0, 0, -0.18]}>
          {/* Curved Botanical Stem */}
          <mesh position={[0, 0, 0]} castShadow>
            <cylinderGeometry args={[0.014, 0.018, 0.42, 8]} />
            <meshStandardMaterial color="#2D7A4E" roughness={0.72} />
          </mesh>
          {/* 5 Sculpted Glossy Leaves */}
          {[
            [-0.085, -0.08, 0.02, 0.65],
            [0.085, -0.03, 0.02, -0.65],
            [-0.08, 0.07, 0.025, 0.58],
            [0.08, 0.12, 0.025, -0.58],
            [0, 0.21, 0.03, 0],
          ].map(([lx, ly, lz, rz], idx) => (
            <mesh
              key={idx}
              position={[lx, ly, lz]}
              rotation={[0, 0, rz]}
              scale={[0.85, 1.45, 0.45]}
              castShadow
            >
              <sphereGeometry args={[0.068, 10, 8]} />
              <meshStandardMaterial
                color={idx % 2 === 0 ? '#34D399' : '#10B981'}
                roughness={0.42}
              />
            </mesh>
          ))}
          {/* Dewdrop Accent */}
          <mesh position={[-0.08, 0.1, 0.06]}>
            <sphereGeometry args={[0.022, 8, 8]} />
            <meshStandardMaterial color="#E0F2FE" emissive="#BAE6FD" emissiveIntensity={0.45} roughness={0.15} />
          </mesh>
        </group>
      )}

      {familyId === 'floral' && (
        <group position={[0, 0, 0.04]}>
          {/* 2 Tiny Leaves Behind Blossom */}
          {[-0.16, 0.16].map((lx, i) => (
            <mesh
              key={i}
              position={[lx, -0.12, -0.01]}
              rotation={[0, 0, i === 0 ? 0.65 : -0.65]}
              scale={[0.8, 1.35, 0.4]}
            >
              <sphereGeometry args={[0.068, 8, 8]} />
              <meshStandardMaterial color="#6EE7B7" roughness={0.55} />
            </mesh>
          ))}
          {/* 5 Plump Blush-Pink Petals */}
          {[0, 1, 2, 3, 4].map((p) => {
            const ang = (p / 5) * Math.PI * 2 + Math.PI / 2;
            return (
              <mesh
                key={p}
                position={[Math.cos(ang) * 0.125, Math.sin(ang) * 0.125, 0.015]}
                rotation={[0, 0, ang - Math.PI / 2]}
                scale={[0.92, 1.25, 0.5]}
                castShadow
              >
                <sphereGeometry args={[0.092, 10, 8]} />
                <meshStandardMaterial color={p % 2 === 0 ? '#F472B6' : '#F9A8D4'} roughness={0.45} />
              </mesh>
            );
          })}
          {/* Golden Blossom Stamen Center */}
          <mesh position={[0, 0, 0.055]} castShadow>
            <sphereGeometry args={[0.065, 10, 8]} />
            <meshStandardMaterial color="#FBBF24" emissive="#FDE68A" emissiveIntensity={0.28} roughness={0.35} />
          </mesh>
        </group>
      )}

      {familyId === 'amber' && (
        <group position={[0, 0, 0.04]}>
          {/* Delicate Inner Gold Ring */}
          <mesh position={[0, 0, -0.01]}>
            <torusGeometry args={[0.21, 0.012, 8, 22]} />
            <meshStandardMaterial color="#E5B95C" roughness={0.28} metalness={0.8} />
          </mesh>
          {/* Faceted Glowing Amber Honey Crystal */}
          <mesh position={[0, 0.01, 0.025]} scale={[0.92, 1.3, 0.72]} castShadow>
            <octahedronGeometry args={[0.15, 0]} />
            <meshStandardMaterial
              color="#F59E0B"
              emissive="#FB923C"
              emissiveIntensity={0.35}
              roughness={0.2}
              metalness={0.18}
            />
          </mesh>
          {/* Flanking Honey Droplets */}
          {[-0.16, 0.16].map((dx, i) => (
            <mesh key={i} position={[dx, -0.07, 0.02]} scale={[0.8, 1.15, 0.8]}>
              <sphereGeometry args={[0.042, 8, 8]} />
              <meshStandardMaterial color="#FBBF24" roughness={0.25} />
            </mesh>
          ))}
        </group>
      )}

      {familyId === 'woody' && (
        <group position={[0, 0, 0.04]}>
          {/* Warm Bark-Rimmed Cedar Wood Slice */}
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.2, 0.21, 0.065, 18]} />
            <meshStandardMaterial color="#8B5E3C" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0, 0.035]}>
            <circleGeometry args={[0.175, 18]} />
            <meshStandardMaterial color="#E2C099" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0, 0.038]}>
            <torusGeometry args={[0.105, 0.008, 6, 18]} />
            <meshStandardMaterial color="#B98B63" roughness={0.8} />
          </mesh>
          {/* Lush Moss Tuft Accent */}
          {[
            [0.11, -0.1, 0.05, 0.062, '#4ADE80'],
            [0.17, -0.04, 0.045, 0.048, '#22C55E'],
            [0.05, -0.14, 0.045, 0.045, '#86EFAC'],
          ].map(([mx, my, mz, r, col], idx) => (
            <mesh key={idx} position={[mx as number, my as number, mz as number]} castShadow>
              <sphereGeometry args={[r as number, 8, 8]} />
              <meshStandardMaterial color={col as string} roughness={0.82} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}

function FamilySignatureShelfProp({
  familyId,
  accentHex,
  lightLevel,
  animatedLights,
}: {
  familyId: MainFamily;
  accentHex: string;
  lightLevel: 0 | 1 | 2 | 3;
  animatedLights: boolean;
}) {
  if (familyId === 'fresh') {
    return (
      <group position={[-1.31, 1.93, -0.04]}>
        <mesh position={[0, 0.075, 0]} castShadow>
          <cylinderGeometry args={[0.048, 0.056, 0.15, 12]} />
          <meshStandardMaterial color="#A7F3D0" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.155, 0]}>
          <cylinderGeometry args={[0.026, 0.026, 0.025, 10]} />
          <meshStandardMaterial color="#E2BA5E" roughness={0.3} metalness={0.75} />
        </mesh>
        {[-0.14, 0, 0.14].map((ang, i) => (
          <mesh key={i} position={[ang * 0.06, 0.24, 0]} rotation={[0, 0, ang]}>
            <cylinderGeometry args={[0.005, 0.006, 0.18, 6]} />
            <meshStandardMaterial color="#3F322A" roughness={0.85} />
          </mesh>
        ))}
      </group>
    );
  }

  if (familyId === 'floral') {
    return (
      <group position={[-1.31, 1.93, -0.04]}>
        <mesh position={[0, 0.075, 0]} castShadow>
          <cylinderGeometry args={[0.038, 0.058, 0.15, 12]} />
          <meshStandardMaterial color="#FBCFE8" roughness={0.55} />
        </mesh>
        {[
          [-0.03, 0.19, 0.02, '#F472B6'],
          [0.035, 0.21, -0.01, '#FFFDF9'],
          [0, 0.24, 0.015, '#F9A8D4'],
        ].map(([bx, by, bz, col], i) => (
          <mesh key={i} position={[bx as number, by as number, bz as number]}>
            <sphereGeometry args={[0.032, 8, 8]} />
            <meshStandardMaterial color={col as string} roughness={0.68} />
          </mesh>
        ))}
      </group>
    );
  }

  if (familyId === 'amber') {
    return (
      <group position={[-1.31, 1.93, -0.04]}>
        <mesh position={[0, 0.06, 0]} castShadow>
          <cylinderGeometry args={[0.056, 0.054, 0.12, 12]} />
          <meshStandardMaterial color="#1C1626" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.06, 0.057]}>
          <planeGeometry args={[0.055, 0.048]} />
          <meshStandardMaterial color="#E5B95C" roughness={0.32} metalness={0.7} />
        </mesh>
        <CandleFlame3D
          position={[0, 0.145, 0]}
          scale={0.82}
          lightLevel={lightLevel}
          animated={animatedLights}
          phase={1.1}
        />
      </group>
    );
  }

  return (
    <group position={[-1.31, 1.93, -0.04]}>
      <mesh position={[0, 0.03, 0]} castShadow>
        <cylinderGeometry args={[0.068, 0.072, 0.055, 12]} />
        <meshStandardMaterial color="#B48A64" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.08, 0]} castShadow>
        <cylinderGeometry args={[0.054, 0.058, 0.045, 12]} />
        <meshStandardMaterial color="#D6B08C" roughness={0.74} />
      </mesh>
      <mesh position={[0, 0.135, 0]} castShadow>
        <sphereGeometry args={[0.038, 10, 8]} />
        <meshStandardMaterial color={accentHex} roughness={0.42} />
      </mesh>
    </group>
  );
}

function ShelfCounterLedgeDecor({
  bayIdx,
  accentHex,
  lightLevel,
  animatedLights,
}: {
  bayIdx: number;
  accentHex: string;
  lightLevel: 0 | 1 | 2 | 3;
  animatedLights: boolean;
}) {
  return (
    <group>
      {/* Left: Oak Tasting Tray with Fanned Paper Scent Blotters */}
      <group position={[-1.08, 0.54, 0.04]}>
        <RoundedBox args={[0.36, 0.02, 0.22]} radius={0.008} position={[0, 0.01, 0]} castShadow>
          <meshStandardMaterial color="#C89F72" roughness={0.72} />
        </RoundedBox>
        <mesh position={[-0.08, 0.04, 0]} castShadow>
          <cylinderGeometry args={[0.025, 0.03, 0.045, 10]} />
          <meshStandardMaterial color="#E2BA5E" roughness={0.3} metalness={0.78} />
        </mesh>
        {[-0.28, 0, 0.28].map((rot, idx) => (
          <mesh
            key={idx}
            position={[0.05 + idx * 0.022, 0.075, 0]}
            rotation={[0.15, rot, rot * 0.55]}
          >
            <boxGeometry args={[0.024, 0.12, 0.005]} />
            <meshStandardMaterial color="#FFFDF9" roughness={0.85} />
          </mesh>
        ))}
      </group>

      {/* Center: Stacked Lookbooks & Family Accent Crystal */}
      <group position={[0, 0.54, 0.04]}>
        <RoundedBox args={[0.34, 0.032, 0.24]} radius={0.008} position={[0, 0.016, 0]} castShadow>
          <meshStandardMaterial color="#FAF3E9" roughness={0.75} />
        </RoundedBox>
        <RoundedBox
          args={[0.28, 0.028, 0.2]}
          radius={0.008}
          position={[0.01, 0.046, 0]}
          rotation={[0, 0.1, 0]}
          castShadow
        >
          <meshStandardMaterial color="#E5D5C3" roughness={0.75} />
        </RoundedBox>
        <mesh position={[0.01, 0.092, 0]} castShadow>
          <octahedronGeometry args={[0.038, 0]} />
          <meshStandardMaterial
            color={accentHex}
            roughness={0.25}
            metalness={0.2}
            emissive={accentHex}
            emissiveIntensity={0.18}
          />
        </mesh>
      </group>

      {/* Right: Alternating Mini Miyako Gift Boxes vs. Glowing Candle Jar */}
      {bayIdx % 2 === 0 ? (
        <group position={[1.04, 0.54, 0.04]}>
          <RoundedBox args={[0.22, 0.09, 0.18]} radius={0.01} position={[0, 0.045, 0]} castShadow>
            <meshStandardMaterial color="#1C1626" roughness={0.45} />
          </RoundedBox>
          <mesh position={[0, 0.045, 0]}>
            <boxGeometry args={[0.032, 0.094, 0.184]} />
            <meshStandardMaterial color="#E5B95C" roughness={0.28} metalness={0.75} />
          </mesh>
          <RoundedBox
            args={[0.16, 0.07, 0.14]}
            radius={0.01}
            position={[0.015, 0.125, 0]}
            rotation={[0, 0.18, 0]}
            castShadow
          >
            <meshStandardMaterial color="#FB923C" roughness={0.55} />
          </RoundedBox>
          <mesh position={[0.015, 0.125, 0]} rotation={[0, 0.18, 0]}>
            <boxGeometry args={[0.024, 0.074, 0.144]} />
            <meshStandardMaterial color="#FFFDF9" roughness={0.65} />
          </mesh>
        </group>
      ) : (
        <group position={[1.04, 0.54, 0.04]}>
          <RoundedBox args={[0.24, 0.02, 0.18]} radius={0.008} position={[0, 0.01, 0]} castShadow>
            <meshStandardMaterial color="#D6B08C" roughness={0.7} />
          </RoundedBox>
          <mesh position={[-0.04, 0.07, 0]} castShadow>
            <cylinderGeometry args={[0.048, 0.046, 0.1, 12]} />
            <meshStandardMaterial color="#F5D0FE" roughness={0.35} />
          </mesh>
          <CandleFlame3D
            position={[-0.04, 0.142, 0]}
            scale={0.78}
            lightLevel={lightLevel}
            animated={animatedLights}
            phase={bayIdx * 1.4 + 0.5}
          />
          <mesh position={[0.06, 0.055, 0.02]} castShadow>
            <cylinderGeometry args={[0.03, 0.034, 0.07, 10]} />
            <meshStandardMaterial color="#E2BA5E" roughness={0.3} metalness={0.75} />
          </mesh>
        </group>
      )}
    </group>
  );
}

function BetweenBayPilasters({ lightLevel }: { lightLevel: 0 | 1 | 2 | 3 }) {
  return (
    <group>
      {PILASTER_XS.map((px, idx) => (
        <group key={px} position={[px, 0, 0]}>
          {/* Fluted Cream-Oak Pilaster Column with Brass Cap */}
          <RoundedBox args={[0.24, 3.1, 0.22]} radius={0.02} position={[0, 1.55, -0.22]} receiveShadow>
            <meshStandardMaterial color="#EFE3D3" roughness={0.8} />
          </RoundedBox>
          <mesh position={[0, 1.55, -0.105]} receiveShadow>
            <boxGeometry args={[0.06, 2.75, 0.02]} />
            <meshStandardMaterial color="#DFC3A2" roughness={0.74} />
          </mesh>
          <RoundedBox args={[0.28, 0.06, 0.26]} radius={0.015} position={[0, 3.12, -0.22]} castShadow>
            <meshStandardMaterial color="#E2BA5E" roughness={0.32} metalness={0.72} />
          </RoundedBox>

          {/* Warm Brass & Frosted-Glass Wall Sconce */}
          <group position={[0, 2.48, -0.02]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.065, 0.065, 0.03, 12]} />
              <meshStandardMaterial color="#E2BA5E" roughness={0.28} metalness={0.8} />
            </mesh>
            <mesh position={[0, 0, 0.05]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.014, 0.014, 0.09, 8]} />
              <meshStandardMaterial color="#D4A344" roughness={0.3} metalness={0.8} />
            </mesh>
            <mesh position={[0, 0.06, 0.09]}>
              <cylinderGeometry args={[0.014, 0.014, 0.12, 8]} />
              <meshStandardMaterial color="#D4A344" roughness={0.3} metalness={0.8} />
            </mesh>
            <mesh position={[0, 0.14, 0.09]}>
              <sphereGeometry args={[0.075, 12, 10]} />
              <meshStandardMaterial
                color="#FFF9E6"
                emissive="#FDE68A"
                emissiveIntensity={lightLevel >= 2 ? 0.92 : 0.8}
                roughness={0.22}
              />
            </mesh>
            {lightLevel >= 2 && (
              <WarmGlowHalo
                position={[0, 0.14, 0.09]}
                radius={0.22}
                color="#FFE4AA"
                opacity={0.22}
              />
            )}
            {lightLevel >= 3 && (
              <VolumetricLightCone
                position={[0, 0.1, 0.09]}
                radius={0.38}
                height={0.85}
                color="#FFE8BE"
                opacity={0.11}
              />
            )}
          </group>

          {/* Subtle Base Plinth Collar */}
          <RoundedBox args={[0.28, 0.18, 0.28]} radius={0.015} position={[0, 0.09, -0.22]} receiveShadow>
            <meshStandardMaterial color="#D6B08C" roughness={0.75} />
          </RoundedBox>
          {lightLevel >= 2 && (
            <SoftLightWashPlane
              position={[0, 2.75, -0.09]}
              size={[0.22, 0.48]}
              color="#FEF3C7"
              opacity={0.08 + idx * 0.005}
            />
          )}
        </group>
      ))}
    </group>
  );
}

export const FragranceShelf3D = memo(function FragranceShelf3D() {
  const drops = useWorkshopStore((s) => s.drops);
  const selectedFamilyFilter = useWorkshopStore((s) => s.selectedFamilyFilter);
  const selectedSubfamilyFilter = useWorkshopStore((s) => s.selectedSubfamilyFilter);
  const selectedLayerFilter = useWorkshopStore((s) => s.selectedLayerFilter);
  const setHoveredNoteId = useWorkshopStore((s) => s.setHoveredNoteId);
  const toggleNoteOnTray = useWorkshopStore((s) => s.toggleNoteOnTray);
  const activeZone = useWorkshopStore((s) => s.activeZone);
  const goToZone = useWorkshopStore((s) => s.goToZone);
  const resolvedTier = useWorkshopStore((s) => s.resolvedGraphicsTier);
  const cfg = GRAPHICS_PRESETS[resolvedTier];
  const {
    usePhysicalGlass,
    studioLightLevel: lightLevel,
    enableRichShelfDecor,
    enableAnimatedLights,
  } = cfg;

  const selectedIds = useMemo(() => new Set(drops.map((d) => d.noteId)), [drops]);
  const handleSelectBottle = useCallback(
    (id: string) => {
      goToZone('shelf');
      toggleNoteOnTray(id);
    },
    [goToZone, toggleNoteOnTray]
  );

  return (
    <group position={[0, 0, -5.15]}>
      {lightLevel >= 1 && <BetweenBayPilasters lightLevel={lightLevel} />}

      {MAIN_FAMILIES.map((family, bayIdx) => {
        const bayNotes = SCENT_NOTES.filter((n) => n.family === family.id);
        const palette = CABINET_PALETTES[family.id];
        return (
          <group key={family.id} position={[family.shelfX, 0, 0]}>
            {/* Invisible click target for the whole bay. Kept off the decor group itself so
                R3F doesn't raycast every decor mesh and StaticInstancer can batch them.
                Sits just behind the bottles so bottle hover/click still wins. */}
            <mesh
              position={[0, 2.15, -0.22]}
              visible={false}
              onClick={(e) => {
                e.stopPropagation();
                goToZone('shelf');
              }}
            >
              <boxGeometry args={[3.15, 4.3, 0.54]} />
              <meshBasicMaterial />
            </mesh>
            {/* Pastel Arch Cabinet Backing + Semicircular Arch Dome */}
            <RoundedBox args={[3.15, 2.7, 0.48]} radius={0.08} position={[0, 1.35, -0.25]} receiveShadow>
              <meshStandardMaterial color={palette.backing} roughness={0.85} />
            </RoundedBox>
            <mesh position={[0, 2.7, -0.25]} rotation={[Math.PI / 2, 0, 0]} receiveShadow>
              <cylinderGeometry args={[1.575, 1.575, 0.48, 28, 1, false, Math.PI / 2, Math.PI]} />
              <meshStandardMaterial color={palette.backing} roughness={0.85} />
            </mesh>

            {/* Architectural Champagne-Gold Arch Rim & Signature Side Pilasters */}
            {lightLevel >= 1 && (
              <>
                <mesh position={[0, 2.7, -0.01]} castShadow>
                  <torusGeometry args={[1.56, 0.044, 10, 28, Math.PI]} />
                  <meshStandardMaterial color="#E2BA5E" roughness={0.3} metalness={0.75} />
                </mesh>
                {[-1.55, 1.55].map((px, pi) => (
                  <mesh key={pi} position={[px, 1.35, -0.01]} receiveShadow>
                    <boxGeometry args={[0.08, 2.7, 0.5]} />
                    <meshStandardMaterial color={palette.trim} roughness={0.72} />
                  </mesh>
                ))}
              </>
            )}

            {/* Backlit Arch Dome Wash + Inner Hairline Gold Fillet */}
            {lightLevel >= 2 && (
              <>
                <mesh position={[0, 2.7, -0.002]} raycast={NO_RAYCAST}>
                  <circleGeometry args={[1.42, 24, 0, Math.PI]} />
                  <meshBasicMaterial
                    color="#FFF5DC"
                    transparent
                    opacity={0.08}
                    depthWrite={false}
                    blending={THREE.NormalBlending}
                  />
                </mesh>
                <mesh position={[0, 2.7, 0.003]}>
                  <torusGeometry args={[1.42, 0.014, 8, 24, Math.PI]} />
                  <meshStandardMaterial color="#E5B95C" roughness={0.32} metalness={0.78} />
                </mesh>
              </>
            )}

            {/* Top Arch Eucalyptus Swag Accents */}
            {enableRichShelfDecor &&
              [-1.18, 1.18].map((sx, sideIdx) => (
                <group
                  key={sideIdx}
                  position={[sx, 3.62, 0.03]}
                  rotation={[0, 0, sideIdx === 0 ? 0.52 : -0.52]}
                >
                  {[0, -0.13, -0.26].map((ly, li) => (
                    <mesh
                      key={li}
                      position={[li * (sideIdx === 0 ? -0.03 : 0.03), ly, 0]}
                      scale={[1.15, 0.72, 0.7]}
                    >
                      <sphereGeometry args={[0.055, 8, 8]} />
                      <meshStandardMaterial
                        color={li % 2 === 0 ? '#7EC497' : '#A7E3BA'}
                        roughness={0.76}
                      />
                    </mesh>
                  ))}
                </group>
              ))}

            {/* Lower Signature-Colored Drawer Cabinet under each Arch */}
            <RoundedBox args={[3.15, 0.48, 0.62]} radius={0.03} position={[0, 0.24, -0.04]} castShadow receiveShadow>
              <meshStandardMaterial color={palette.drawerBody} roughness={0.78} />
            </RoundedBox>
            <RoundedBox args={[3.26, 0.08, 0.68]} radius={0.03} position={[0, 0.5, -0.04]} castShadow receiveShadow>
              <meshStandardMaterial color={palette.trim} roughness={0.72} />
            </RoundedBox>
            {[-0.75, 0.75].map((dx, i) => (
              <group key={i} position={[dx, 0.24, 0.28]}>
                {lightLevel >= 1 && (
                  <RoundedBox args={[1.38, 0.37, 0.018]} radius={0.012} position={[0, 0, -0.008]}>
                    <meshStandardMaterial color={palette.trim} roughness={0.72} />
                  </RoundedBox>
                )}
                <RoundedBox args={[1.32, 0.32, 0.028]} radius={0.015}>
                  <meshStandardMaterial color={palette.drawerFront} roughness={0.75} />
                </RoundedBox>
                {lightLevel >= 1 ? (
                  <group position={[0, 0, 0.025]}>
                    <mesh>
                      <boxGeometry args={[0.34, 0.028, 0.028]} />
                      <meshStandardMaterial color="#E5B95C" roughness={0.28} metalness={0.75} />
                    </mesh>
                    {[-0.12, 0.12].map((sx, si) => (
                      <mesh key={si} position={[sx, 0, -0.01]}>
                        <cylinderGeometry args={[0.01, 0.01, 0.022, 8]} />
                        <meshStandardMaterial color="#C89B42" roughness={0.32} metalness={0.75} />
                      </mesh>
                    ))}
                  </group>
                ) : (
                  <mesh position={[0, 0, 0.025]}>
                    <sphereGeometry args={[0.035, 10, 8]} />
                    <meshStandardMaterial color="#E5B95C" roughness={0.3} metalness={0.65} />
                  </mesh>
                )}
              </group>
            ))}

            {/* Toe-Kick Warm LED Underglow */}
            {lightLevel >= 2 && (
              <>
                <mesh position={[0, 0.022, 0.295]} raycast={NO_RAYCAST}>
                  <boxGeometry args={[2.86, 0.018, 0.024]} />
                  <meshBasicMaterial color="#FEF08A" />
                </mesh>
                <SoftLightWashPlane
                  position={[0, 0.015, 0.42]}
                  rotation={[-Math.PI / 2, 0, 0]}
                  size={[2.9, 0.38]}
                  color="#FDE68A"
                  opacity={0.14}
                />
              </>
            )}

            {/* Curated Lower Counter Ledge Decor */}
            {enableRichShelfDecor && (
              <ShelfCounterLedgeDecor
                bayIdx={bayIdx}
                accentHex={family.accentHex}
                lightLevel={lightLevel}
                animatedLights={enableAnimatedLights}
              />
            )}

            {/* Hanging Brass Pendant Globe Lamp in front of Arch */}
            <group position={[0, 4.12, 0.55]}>
              <mesh position={[0, 0.63, 0]}>
                <cylinderGeometry args={[0.06, 0.075, 0.04, 12]} />
                <meshStandardMaterial color="#E2BA5E" roughness={0.28} metalness={0.78} />
              </mesh>
              <mesh position={[0, 0.32, 0]}>
                <cylinderGeometry args={[0.012, 0.012, 0.65, 8]} />
                <meshStandardMaterial color="#E5B95C" roughness={0.3} metalness={0.7} />
              </mesh>
              <mesh position={[0, 0.14, 0]}>
                <cylinderGeometry args={[0.032, 0.052, 0.06, 12]} />
                <meshStandardMaterial color="#E2BA5E" roughness={0.28} metalness={0.8} />
              </mesh>
              <mesh position={[0, 0, 0]}>
                <sphereGeometry args={[0.14, 14, 12]} />
                <meshStandardMaterial
                  color="#FFF9E6"
                  emissive="#FDE68A"
                  emissiveIntensity={lightLevel >= 2 ? 0.9 : 0.78}
                  roughness={0.22}
                />
              </mesh>
              {lightLevel >= 2 && (
                <WarmGlowHalo
                  radius={0.3}
                  color="#FFE4AA"
                  opacity={0.22}
                />
              )}
              {lightLevel >= 3 && (
                <VolumetricLightCone
                  position={[0, -0.1, 0]}
                  rotation={[-0.14, 0, 0]}
                  radius={0.88}
                  height={2.15}
                  color="#FFE6B8"
                  opacity={0.13}
                />
              )}
            </group>

            {/* Two Signature Shelves + Brass LED Channels & Soft Back-Panel Light Washes */}
            <RoundedBox args={[2.9, 0.1, 0.56]} radius={0.03} position={[0, 0.92, -0.02]} castShadow receiveShadow>
              <meshStandardMaterial color={palette.shelfBoard} roughness={0.72} />
            </RoundedBox>
            {lightLevel >= 1 && (
              <mesh position={[0, 0.865, 0.135]}>
                <boxGeometry args={[2.76, 0.025, 0.055]} />
                <meshStandardMaterial color="#DFB459" roughness={0.3} metalness={0.75} />
              </mesh>
            )}
            <mesh position={[0, 0.86, 0.14]}>
              <boxGeometry args={[2.7, 0.02, 0.04]} />
              <meshBasicMaterial color="#FEF9C3" />
            </mesh>

            <RoundedBox args={[2.9, 0.1, 0.56]} radius={0.03} position={[0, 1.88, -0.02]} castShadow receiveShadow>
              <meshStandardMaterial color={palette.shelfBoard} roughness={0.72} />
            </RoundedBox>
            {lightLevel >= 1 && (
              <mesh position={[0, 1.825, 0.135]}>
                <boxGeometry args={[2.76, 0.025, 0.055]} />
                <meshStandardMaterial color="#DFB459" roughness={0.3} metalness={0.75} />
              </mesh>
            )}
            <mesh position={[0, 1.82, 0.14]}>
              <boxGeometry args={[2.7, 0.02, 0.04]} />
              <meshBasicMaterial color="#FEF9C3" />
            </mesh>

            {lightLevel >= 2 && (
              <>
                <SoftLightWashPlane
                  position={[0, 1.56, -0.002]}
                  size={[2.68, 0.42]}
                  color="#FFF3D6"
                  opacity={0.16}
                />
                <SoftLightWashPlane
                  position={[0, 0.72, -0.002]}
                  size={[2.68, 0.36]}
                  color="#FFF3D6"
                  opacity={0.15}
                />
              </>
            )}

            {/* Right Top Shelf Ceramic Bud Vase + Brass Collar & Botanical Sprig */}
            <group position={[1.31, 1.93, -0.04]}>
              <mesh position={[0, 0.08, 0]} castShadow>
                <cylinderGeometry args={[0.044, 0.06, 0.16, 12]} />
                <meshStandardMaterial color="#FFFDF9" roughness={0.75} />
              </mesh>
              {lightLevel >= 1 && (
                <>
                  <mesh position={[0, 0.145, 0]}>
                    <cylinderGeometry args={[0.047, 0.047, 0.018, 12]} />
                    <meshStandardMaterial color="#E2BA5E" roughness={0.3} metalness={0.78} />
                  </mesh>
                  <mesh position={[0, 0.21, 0]}>
                    <sphereGeometry args={[0.058, 10, 8]} />
                    <meshStandardMaterial color="#7EC497" roughness={0.74} />
                  </mesh>
                </>
              )}
            </group>

            {/* Rich Shelf Side-End Props (strictly outside bottle X bounds ±1.075) */}
            {enableRichShelfDecor && (
              <>
                <FamilySignatureShelfProp
                  familyId={family.id}
                  accentHex={family.accentHex}
                  lightLevel={lightLevel}
                  animatedLights={enableAnimatedLights}
                />
                {/* Lower Left: Brass Apothecary Bell Jar */}
                <group position={[-1.32, 0.97, -0.04]}>
                  <mesh position={[0, 0.015, 0]} castShadow>
                    <cylinderGeometry args={[0.052, 0.056, 0.03, 12]} />
                    <meshStandardMaterial color="#D4A344" roughness={0.32} metalness={0.75} />
                  </mesh>
                  <mesh position={[0, 0.085, 0]}>
                    <cylinderGeometry args={[0.04, 0.042, 0.11, 12]} />
                    <meshStandardMaterial
                      color="#FFFBEB"
                      roughness={0.22}
                      transparent
                      opacity={0.62}
                    />
                  </mesh>
                  <mesh position={[0, 0.155, 0]}>
                    <sphereGeometry args={[0.016, 8, 8]} />
                    <meshStandardMaterial color="#E5B95C" roughness={0.28} metalness={0.8} />
                  </mesh>
                </group>
                {/* Lower Right: Ceramic Saucer & Accent Essence Sphere */}
                <group position={[1.32, 0.97, -0.04]}>
                  <mesh position={[0, 0.012, 0]} castShadow>
                    <cylinderGeometry args={[0.058, 0.042, 0.024, 12]} />
                    <meshStandardMaterial color="#FAF3E9" roughness={0.7} />
                  </mesh>
                  <mesh position={[0, 0.055, 0]} castShadow>
                    <sphereGeometry args={[0.036, 10, 8]} />
                    <meshStandardMaterial color={family.accentHex} roughness={0.35} />
                  </mesh>
                </group>
              </>
            )}

            {/* 3D Sculpted Family Emblem Mounted on Pastel Arch */}
            <ShelfArchEmblem3D familyId={family.id} />

            {/* Family Header Badge (text only; 3D emblem sits above it on the arch) */}
            {activeZone === 'roam' && (
              <Html position={[0, 2.96, 0.05]} center zIndexRange={[5, 0]}>
                <button
                  type="button"
                  onClick={() => goToZone('shelf')}
                  style={{ borderColor: palette.badgeBorder }}
                  className="whitespace-nowrap rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-extrabold text-studio-ink shadow-sm border-2 hover:scale-105 transition"
                >
                  {family.labelVi} ({family.labelEn})
                </button>
              </Html>
            )}

            {/* 12 Essential Oil Bottles per Bay (6 top shelf, 6 lower shelf) */}
            {bayNotes.map((note, idx) => {
              const row = idx < 6 ? 0 : 1;
              const col = idx % 6;
              const bx = (col - 2.5) * 0.43;
              const by = row === 0 ? 1.93 : 0.97;
              const bz = 0.08;

              const matchesFilter =
                (selectedFamilyFilter === 'all' || note.family === selectedFamilyFilter) &&
                (!selectedSubfamilyFilter || note.subfamily === selectedSubfamilyFilter) &&
                (selectedLayerFilter === 'all' || note.layer === selectedLayerFilter);

              return (
                <ShelfBottle3D
                  key={note.id}
                  note={note}
                  x={bx}
                  y={by}
                  z={bz}
                  isSelected={selectedIds.has(note.id)}
                  isHighlighted={matchesFilter}
                  usePhysicalGlass={usePhysicalGlass}
                  onHover={setHoveredNoteId}
                  onSelect={handleSelectBottle}
                />
              );
            })}
          </group>
        );
      })}
    </group>
  );
});
