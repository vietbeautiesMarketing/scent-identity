import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { memo, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { soundEngine } from '../../../audio/soundEngine';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { GRAPHICS_PRESETS } from '../../../utils/graphicsQuality';
import { SoftLightWashPlane, WarmGlowHalo } from './StudioLightEffects';

const NO_RAYCAST = () => null;

function StudioWreath3D({
  position,
  rotation = [0, 0, 0],
  scale = 1,
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
}) {
  const accentAngles = useMemo(
    () => [0.3, 1.1, 1.9, 2.7, 3.6, 4.4, 5.3, 6.0],
    []
  );

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh castShadow>
        <torusGeometry args={[0.26, 0.075, 10, 22]} />
        <meshStandardMaterial color="#1B5E3A" roughness={0.82} />
      </mesh>
      <mesh rotation={[0, 0, 0.25]}>
        <torusGeometry args={[0.26, 0.06, 8, 18]} />
        <meshStandardMaterial color="#27794B" roughness={0.8} />
      </mesh>
      {accentAngles.map((ang, i) => (
        <mesh key={i} position={[Math.cos(ang) * 0.26, Math.sin(ang) * 0.26, 0.055]}>
          <sphereGeometry args={[0.024, 8, 6]} />
          <meshStandardMaterial color={i % 3 === 0 ? '#E5B95C' : '#DC2626'} roughness={0.35} />
        </mesh>
      ))}
      <group position={[0, -0.24, 0.055]}>
        <mesh position={[-0.075, 0.02, 0]} rotation={[0, 0, 0.35]}>
          <boxGeometry args={[0.13, 0.068, 0.032]} />
          <meshStandardMaterial color="#DC2626" roughness={0.62} />
        </mesh>
        <mesh position={[0.075, 0.02, 0]} rotation={[0, 0, -0.35]}>
          <boxGeometry args={[0.13, 0.068, 0.032]} />
          <meshStandardMaterial color="#DC2626" roughness={0.62} />
        </mesh>
        <mesh position={[0, 0.015, 0.01]}>
          <sphereGeometry args={[0.038, 8, 8]} />
          <meshStandardMaterial color="#B91C1C" roughness={0.58} />
        </mesh>
        <mesh position={[-0.04, -0.09, 0]} rotation={[0, 0, 0.18]}>
          <boxGeometry args={[0.04, 0.14, 0.018]} />
          <meshStandardMaterial color="#DC2626" roughness={0.62} />
        </mesh>
        <mesh position={[0.04, -0.09, 0]} rotation={[0, 0, -0.18]}>
          <boxGeometry args={[0.04, 0.14, 0.018]} />
          <meshStandardMaterial color="#DC2626" roughness={0.62} />
        </mesh>
        <mesh position={[0, -0.05, 0.018]}>
          <sphereGeometry args={[0.025, 8, 8]} />
          <meshStandardMaterial color="#E5B95C" roughness={0.28} metalness={0.78} />
        </mesh>
      </group>
    </group>
  );
}

interface TreeBulbSpec {
  pos: [number, number, number];
}

function AnimatedTreeFairyLights({ bulbs }: { bulbs: TreeBulbSpec[] }) {
  const matRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    for (let i = 0; i < matRefs.current.length; i++) {
      const mat = matRefs.current[i];
      if (!mat) continue;
      mat.emissiveIntensity = 0.85 + 0.22 * Math.sin(t * 2.4 + i * 0.85);
    }
  });

  return (
    <>
      {bulbs.map((b, idx) => (
        <mesh key={idx} position={b.pos} raycast={NO_RAYCAST}>
          <sphereGeometry args={[0.026, 6, 6]} />
          <meshStandardMaterial
            ref={(el) => {
              matRefs.current[idx] = el;
            }}
            color="#FFFBEB"
            emissive="#FDE68A"
            emissiveIntensity={0.9}
            roughness={0.2}
          />
        </mesh>
      ))}
    </>
  );
}

const TREE_GIFT_SPECS: {
  pos: [number, number, number];
  size: [number, number, number];
  rotY: number;
  boxColor: string;
  ribbonColor: string;
}[] = [
  { pos: [0.58, 0.13, 0.42], size: [0.34, 0.22, 0.28], rotY: 0.35, boxColor: '#DC2626', ribbonColor: '#E5B95C' },
  { pos: [0.22, 0.16, 0.68], size: [0.3, 0.28, 0.28], rotY: -0.2, boxColor: '#1B5E3A', ribbonColor: '#FFFDF9' },
  { pos: [0.76, 0.1, -0.08], size: [0.28, 0.17, 0.24], rotY: -0.45, boxColor: '#1C1626', ribbonColor: '#E5B95C' },
  { pos: [-0.26, 0.12, 0.66], size: [0.28, 0.2, 0.24], rotY: 0.55, boxColor: '#FB923C', ribbonColor: '#FFFDF9' },
  { pos: [0.46, 0.31, 0.44], size: [0.22, 0.15, 0.2], rotY: 0.12, boxColor: '#FAF3E9', ribbonColor: '#DC2626' },
];

function StudioChristmasTree3D({
  lightLevel,
  enableRichDecor,
  animatedLights,
}: {
  lightLevel: 0 | 1 | 2 | 3;
  enableRichDecor: boolean;
  animatedLights: boolean;
}) {
  const tiers = useMemo(
    () => [
      { y: 0.85, r: 0.94, h: 0.92, col: '#1B5E3A' },
      { y: 1.38, r: 0.78, h: 0.84, col: '#216E45' },
      { y: 1.88, r: 0.62, h: 0.76, col: '#257A4C' },
      { y: 2.34, r: 0.46, h: 0.68, col: '#2B8654' },
      { y: 2.78, r: 0.3, h: 0.58, col: '#31915C' },
    ],
    []
  );

  const ornamentCount = lightLevel === 0 ? 8 : enableRichDecor ? 24 : 14;
  const ornaments = useMemo(() => {
    const palette = ['#DC2626', '#E5B95C', '#F9A8D4'];
    return Array.from({ length: ornamentCount }, (_, i) => {
      const t = (i + 0.5) / ornamentCount;
      const y = 0.68 + t * 2.18;
      const coneR = 0.9 - t * 0.66;
      const angle = i * 2.35;
      return {
        pos: [Math.cos(angle) * coneR, y, Math.sin(angle) * coneR] as [number, number, number],
        color: palette[i % palette.length],
        size: i % 3 === 1 ? 0.056 : 0.05,
      };
    });
  }, [ornamentCount]);

  const fairyBulbs = useMemo<TreeBulbSpec[]>(() => {
    const count = lightLevel === 0 ? 12 : 24;
    return Array.from({ length: count }, (_, i) => {
      const t = (i + 0.4) / count;
      const y = 0.62 + t * 2.28;
      const coneR = (0.92 - t * 0.66) * 0.96;
      const angle = i * 1.48 + 0.6;
      return {
        pos: [Math.cos(angle) * coneR, y, Math.sin(angle) * coneR],
      };
    });
  }, [lightLevel]);

  return (
    <group
      position={[-6.3, 0, 5.25]}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
      onClick={(e) => {
        e.stopPropagation();
        soundEngine.playChristmasTreeChime();
      }}
    >
      {/* Soft Warm Floor Glow Under the Christmas Tree */}
      {lightLevel >= 2 && (
        <SoftLightWashPlane
          position={[0.15, 0.014, -0.1]}
          rotation={[-Math.PI / 2, 0, 0]}
          size={[2.6, 2.6]}
          color="#FFE4AA"
          opacity={0.18}
        />
      )}

      {/* Knitted Cream Tree Skirt with Crimson & Gold Trim */}
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <cylinderGeometry args={[1.02, 1.06, 0.04, 24]} />
        <meshStandardMaterial color="#FAF3E9" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.042, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.92, 1.02, 24]} />
        <meshStandardMaterial color="#DC2626" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.044, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.88, 0.92, 24]} />
        <meshStandardMaterial color="#E2BA5E" roughness={0.35} metalness={0.65} />
      </mesh>

      {/* Sturdy Oak Trunk */}
      <mesh position={[0, 0.3, 0]} castShadow>
        <cylinderGeometry args={[0.13, 0.16, 0.56, 12]} />
        <meshStandardMaterial color="#6B4C3B" roughness={0.88} />
      </mesh>

      {/* 5 Layered Evergreen Pine Tiers */}
      {tiers.map((tier, idx) => (
        <group key={idx}>
          <mesh position={[0, tier.y, 0]} castShadow receiveShadow>
            <coneGeometry args={[tier.r, tier.h, 18]} />
            <meshStandardMaterial color={tier.col} roughness={0.8} />
          </mesh>
          {enableRichDecor && (
            <mesh position={[0, tier.y - tier.h * 0.44, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[tier.r * 0.95, 0.025, 6, 18]} />
              <meshStandardMaterial color="#F8FAFC" roughness={0.88} />
            </mesh>
          )}
        </group>
      ))}

      {/* Glowing Gold 3D Star Topper */}
      <group position={[0, 3.2, 0]}>
        <mesh castShadow>
          <octahedronGeometry args={[0.15, 0]} />
          <meshStandardMaterial
            color="#FEF08A"
            emissive="#F59E0B"
            emissiveIntensity={0.92}
            roughness={0.25}
          />
        </mesh>
        <mesh rotation={[0, Math.PI / 4, 0]}>
          <octahedronGeometry args={[0.125, 0]} />
          <meshStandardMaterial
            color="#FDE68A"
            emissive="#F59E0B"
            emissiveIntensity={0.85}
            roughness={0.28}
          />
        </mesh>
        {lightLevel >= 2 && (
          <WarmGlowHalo radius={0.32} color="#FFE4AA" opacity={0.2} />
        )}
      </group>

      {/* Spiral Bauble Ornaments */}
      {ornaments.map((orn, idx) => (
        <mesh key={idx} position={orn.pos} castShadow>
          <sphereGeometry args={[orn.size, 10, 8]} />
          <meshStandardMaterial
            color={orn.color}
            roughness={orn.color === '#E5B95C' ? 0.25 : 0.35}
            metalness={orn.color === '#E5B95C' ? 0.72 : 0.15}
          />
        </mesh>
      ))}

      {/* Crimson Velvet Bows on Mid-Tiers */}
      {enableRichDecor &&
        [
          [0.62, 1.18, 0.35, 0.55],
          [0.45, 1.68, 0.45, 0.78],
          [-0.25, 2.08, 0.46, -0.45],
          [0.32, 2.45, 0.28, 0.85],
        ].map(([bx, by, bz, ry], idx) => (
          <group key={idx} position={[bx, by, bz]} rotation={[0, ry, 0]}>
            <mesh position={[-0.045, 0, 0]} rotation={[0, 0, 0.3]}>
              <boxGeometry args={[0.08, 0.045, 0.025]} />
              <meshStandardMaterial color="#DC2626" roughness={0.62} />
            </mesh>
            <mesh position={[0.045, 0, 0]} rotation={[0, 0, -0.3]}>
              <boxGeometry args={[0.08, 0.045, 0.025]} />
              <meshStandardMaterial color="#DC2626" roughness={0.62} />
            </mesh>
          </group>
        ))}

      {/* Warm Fairy-Light Micro Bulbs */}
      {animatedLights ? (
        <AnimatedTreeFairyLights bulbs={fairyBulbs} />
      ) : (
        fairyBulbs.map((b, idx) => (
          <mesh key={idx} position={b.pos} raycast={NO_RAYCAST}>
            <sphereGeometry args={[0.026, 6, 6]} />
            <meshStandardMaterial
              color="#FFFBEB"
              emissive="#FDE68A"
              emissiveIntensity={0.9}
              roughness={0.2}
            />
          </mesh>
        ))
      )}

      {/* Wrapped Christmas Gift Boxes Around the Tree Skirt */}
      {TREE_GIFT_SPECS.map((g, idx) => (
        <group key={idx} position={g.pos} rotation={[0, g.rotY, 0]}>
          <RoundedBox args={g.size} radius={0.015} castShadow receiveShadow>
            <meshStandardMaterial color={g.boxColor} roughness={0.5} />
          </RoundedBox>
          <mesh>
            <boxGeometry args={[0.042, g.size[1] + 0.006, g.size[2] + 0.006]} />
            <meshStandardMaterial color={g.ribbonColor} roughness={0.35} />
          </mesh>
          <mesh>
            <boxGeometry args={[g.size[0] + 0.006, g.size[1] + 0.006, 0.042]} />
            <meshStandardMaterial color={g.ribbonColor} roughness={0.35} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function BackWallHolidayGarland({ lightLevel }: { lightLevel: 0 | 1 | 2 | 3 }) {
  const spans = useMemo(
    () => [
      { startX: -7.5, endX: -1.15 },
      { startX: 1.15, endX: 7.5 },
    ],
    []
  );

  return (
    <group position={[0, 4.35, -5.54]}>
      {spans.map((span, sIdx) => {
        const segCount = lightLevel === 0 ? 5 : 9;
        return (
          <group key={sIdx}>
            {Array.from({ length: segCount }, (_, i) => {
              const t = i / (segCount - 1);
              const x = span.startX + t * (span.endX - span.startX);
              const sag = Math.sin(t * Math.PI) * 0.16;
              return (
                <group key={i} position={[x, -sag, 0]}>
                  <mesh>
                    <sphereGeometry args={[0.09, 8, 8]} />
                    <meshStandardMaterial color={i % 2 === 0 ? '#1B5E3A' : '#27794B'} roughness={0.82} />
                  </mesh>
                  {i % 2 === 1 && (
                    <mesh position={[0, -0.05, 0.06]}>
                      <sphereGeometry args={[0.032, 8, 6]} />
                      <meshStandardMaterial
                        color={i % 4 === 1 ? '#DC2626' : '#E5B95C'}
                        roughness={0.35}
                      />
                    </mesh>
                  )}
                </group>
              );
            })}
          </group>
        );
      })}
    </group>
  );
}

function StudioCandyCaneProp({ position, flip = false }: { position: [number, number, number]; flip?: boolean }) {
  return (
    <group position={position} rotation={[0, flip ? -0.35 : 0.35, 0]}>
      <mesh position={[0, 0.24, 0]} castShadow>
        <cylinderGeometry args={[0.028, 0.028, 0.46, 10]} />
        <meshStandardMaterial color="#FFFDF9" roughness={0.4} />
      </mesh>
      {[0.1, 0.2, 0.3, 0.4].map((sy, i) => (
        <mesh key={i} position={[0, sy, 0]}>
          <cylinderGeometry args={[0.031, 0.031, 0.038, 10]} />
          <meshStandardMaterial color="#DC2626" roughness={0.42} />
        </mesh>
      ))}
      <mesh position={[0.055, 0.46, 0]}>
        <torusGeometry args={[0.055, 0.028, 8, 12, Math.PI]} />
        <meshStandardMaterial color="#DC2626" roughness={0.42} />
      </mesh>
    </group>
  );
}

export const StudioChristmasDecor3D = memo(function StudioChristmasDecor3D() {
  const resolvedTier = useWorkshopStore((s) => s.resolvedGraphicsTier);
  const cfg = GRAPHICS_PRESETS[resolvedTier];
  const {
    studioLightLevel: lightLevel,
    enableRichShelfDecor: enableRichDecor,
    enableAnimatedLights: animatedLights,
  } = cfg;

  return (
    <group>
      {/* Grand Decorated Christmas Tree in the Bottom-Left Corner */}
      <StudioChristmasTree3D
        lightLevel={lightLevel}
        enableRichDecor={enableRichDecor}
        animatedLights={animatedLights}
      />

      {/* Back-Wall Festive Pine Garland Above the 4 Shelves */}
      <BackWallHolidayGarland lightLevel={lightLevel} />

      {/* Festive Wreaths on Left French Window & Right-Wall Mirrors */}
      <StudioWreath3D position={[-9.76, 2.85, 0.2]} rotation={[0, Math.PI / 2, 0]} scale={0.78} />
      <StudioWreath3D position={[9.76, 3.24, -1.7]} rotation={[0, -Math.PI / 2, 0]} scale={0.55} />
      <StudioWreath3D position={[9.76, 3.24, 2.2]} rotation={[0, -Math.PI / 2, 0]} scale={0.55} />

      {/* Rich Holiday Props (Reception Counter Mini Pine, Cozy Stockings & Entrance Candy Canes) */}
      {enableRichDecor && (
        <>
          {/* Mini Tabletop Christmas Tree on Back-Left Reception Counter */}
          <group position={[-7.72, 0.94, -4.28]}>
            <mesh position={[0, 0.04, 0]} castShadow>
              <cylinderGeometry args={[0.055, 0.045, 0.08, 10]} />
              <meshStandardMaterial color="#B91C1C" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.16, 0]} castShadow>
              <coneGeometry args={[0.11, 0.22, 12]} />
              <meshStandardMaterial color="#1B5E3A" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.26, 0]} castShadow>
              <coneGeometry args={[0.075, 0.16, 12]} />
              <meshStandardMaterial color="#27794B" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.36, 0]}>
              <octahedronGeometry args={[0.032, 0]} />
              <meshStandardMaterial
                color="#FEF08A"
                emissive="#F59E0B"
                emissiveIntensity={0.85}
                roughness={0.25}
              />
            </mesh>
          </group>

          {/* 3 Knitted Red & Cream Christmas Stockings along Left Wainscot Rail */}
          {[-1.5, -2.0, -2.5].map((sz, si) => (
            <group key={si} position={[-9.78, 1.08, sz]} rotation={[0, Math.PI / 2, 0]}>
              <RoundedBox args={[0.11, 0.055, 0.04]} radius={0.012} position={[0, 0.08, 0]}>
                <meshStandardMaterial color="#FFFDF9" roughness={0.9} />
              </RoundedBox>
              <RoundedBox args={[0.095, 0.16, 0.035]} radius={0.015} position={[0, -0.02, 0]}>
                <meshStandardMaterial color={si === 1 ? '#1B5E3A' : '#DC2626'} roughness={0.78} />
              </RoundedBox>
              <RoundedBox args={[0.14, 0.075, 0.035]} radius={0.02} position={[0.025, -0.09, 0]}>
                <meshStandardMaterial color={si === 1 ? '#1B5E3A' : '#DC2626'} roughness={0.78} />
              </RoundedBox>
            </group>
          ))}

          {/* Candy Canes Flanking Entrance Floor Lanterns */}
          <StudioCandyCaneProp position={[-2.58, 0, 5.95]} />
          <StudioCandyCaneProp position={[2.58, 0, 5.95]} flip />
        </>
      )}
    </group>
  );
});
