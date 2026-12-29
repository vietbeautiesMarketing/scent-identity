import { Html, RoundedBox, useTexture } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { memo, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { STUDIO_STOOLS, StudioStoolSpec } from '../../../state/motionBridge';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { GRAPHICS_PRESETS } from '../../../utils/graphicsQuality';
import { getPosterTexture } from '../../../utils/studioTextures';
import {
  CandleFlame3D,
  SoftLightWashPlane,
  VolumetricLightCone,
  WarmGlowHalo,
} from './StudioLightEffects';
import { getSeason, getTetStage } from '../../../engine/season';
import { useDayKey } from '../../../hooks/useSeason';
import { StudioChristmasDecor3D } from './StudioChristmasDecor3D';
import { StudioTetDecor3D } from './StudioTetDecor3D';

const NO_RAYCAST = () => null;
type LightLevel = 0 | 1 | 2 | 3;

function FramedPoster({
  variant,
  position,
  rotation = [0, 0, 0],
  lightLevel,
}: {
  variant: 'wheel' | 'botanical' | 'ritual';
  position: [number, number, number];
  rotation?: [number, number, number];
  lightLevel: LightLevel;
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
      {lightLevel >= 2 && (
        <SoftLightWashPlane
          position={[0, 0.2, 0.04]}
          size={[0.76, 0.72]}
          color="#FEF3C7"
          opacity={0.13}
        />
      )}
      {/* Brass Gallery Picture Light */}
      <group position={[0, 0.69, 0.1]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.022, 0.022, 0.42, 10]} />
          <meshStandardMaterial color="#E2BA5E" roughness={0.28} metalness={0.8} />
        </mesh>
        <mesh position={[0, 0, -0.06]}>
          <boxGeometry args={[0.05, 0.04, 0.12]} />
          <meshStandardMaterial color="#C89B42" roughness={0.35} metalness={0.75} />
        </mesh>
        <mesh position={[0, -0.015, 0]}>
          <boxGeometry args={[0.34, 0.015, 0.02]} />
          <meshBasicMaterial color="#FEF08A" />
        </mesh>
        {lightLevel >= 3 && (
          <VolumetricLightCone
            position={[0, -0.03, 0]}
            rotation={[0.22, 0, 0]}
            radius={0.44}
            height={0.85}
            color="#FFE6B8"
            opacity={0.12}
          />
        )}
      </group>
    </group>
  );
}

function MiyakoBoutiqueSignboard({
  position,
  scale = 1,
  lightLevel,
}: {
  position: [number, number, number];
  scale?: number;
  lightLevel: LightLevel;
}) {
  const logoTex = useTexture('/miyako-signboard-logo.jpg');

  return (
    <group position={position} scale={scale}>
      {/* Warm Backlit Glow Disc */}
      <mesh position={[0, 0, -0.02]} raycast={NO_RAYCAST}>
        <circleGeometry args={[0.88, 36]} />
        <meshBasicMaterial
          color="#FDE68A"
          transparent
          opacity={lightLevel >= 2 ? 0.24 : 0.2}
          depthWrite={false}
        />
      </mesh>
      {lightLevel >= 2 && (
        <SoftLightWashPlane
          position={[0, 0, -0.025]}
          size={[2.3, 2.3]}
          color="#FFE4AA"
          opacity={0.22}
        />
      )}
      {/* Brushed Gold Outer Ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.76, 0.78, 0.07, 36]} />
        <meshStandardMaterial color="#DFB459" roughness={0.28} metalness={0.82} />
      </mesh>
      {/* Circular Cream Medallion Logo Face */}
      <mesh position={[0, 0, 0.038]}>
        <circleGeometry args={[0.7, 36]} />
        <meshStandardMaterial map={logoTex} roughness={0.45} />
      </mesh>
      {/* Flanking Eucalyptus & Flower Buds */}
      {[-0.88, 0.88].map((sx, idx) => (
        <group key={idx} position={[sx, -0.08, 0.02]} rotation={[0, 0, idx === 0 ? 0.35 : -0.35]}>
          {[0, 0.14, 0.28].map((ly, li) => (
            <mesh key={li} position={[0, ly, 0]} scale={[1.2, 0.8, 0.7]}>
              <sphereGeometry args={[0.065, 10, 8]} />
              <meshStandardMaterial color={li % 2 === 0 ? '#7EC497' : '#9EDBB3'} roughness={0.72} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function PendantLamp({
  position,
  lightLevel,
}: {
  position: [number, number, number];
  lightLevel: LightLevel;
}) {
  return (
    <group position={position}>
      {/* Ceiling Brass Rod */}
      <mesh position={[0, 0.78, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 1.56, 8]} />
        <meshStandardMaterial color="#D4A344" roughness={0.3} metalness={0.82} />
      </mesh>
      {/* Brass Cap & Cream Bell Shade */}
      <mesh position={[0, 0.07, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.08, 0.11, 14]} />
        <meshStandardMaterial color="#E2BA5E" roughness={0.28} metalness={0.82} />
      </mesh>
      <mesh position={[0, -0.06, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.27, 0.2, 20]} />
        <meshStandardMaterial color="#FFF7EC" roughness={0.55} />
      </mesh>
      <mesh position={[0, -0.155, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.26, 0.014, 8, 22]} />
        <meshStandardMaterial color="#E2BA5E" roughness={0.28} metalness={0.8} />
      </mesh>
      {/* Warm Frosted Filament Bulb */}
      <mesh position={[0, -0.15, 0]}>
        <sphereGeometry args={[0.085, 12, 10]} />
        <meshStandardMaterial
          color="#FFFBEB"
          emissive="#FDE68A"
          emissiveIntensity={lightLevel >= 2 ? 0.98 : 0.88}
          roughness={0.22}
        />
      </mesh>
      {lightLevel >= 2 && (
        <WarmGlowHalo
          position={[0, -0.16, 0]}
          radius={0.24}
          color="#FFE4AA"
          opacity={0.2}
        />
      )}
      {lightLevel >= 3 && (
        <VolumetricLightCone
          position={[0, -0.18, 0]}
          radius={0.82}
          height={2.1}
          color="#FFE6B8"
          opacity={0.15}
        />
      )}
    </group>
  );
}

function BoutiqueFloorLantern({
  position,
  scale = 1,
  lightLevel,
  usePhysicalGlass,
  animatedLights,
  phase = 0,
}: {
  position: [number, number, number];
  scale?: number;
  lightLevel: LightLevel;
  usePhysicalGlass: boolean;
  animatedLights: boolean;
  phase?: number;
}) {
  return (
    <group position={position} scale={scale}>
      {/* Oak & Brass Base Plinth */}
      <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.2, 0.23, 0.08, 16]} />
        <meshStandardMaterial color="#C89F72" roughness={0.72} />
      </mesh>
      {/* Glass Cylinder Enclosure */}
      <mesh position={[0, 0.42, 0]} castShadow>
        <cylinderGeometry args={[0.17, 0.18, 0.68, 16]} />
        {usePhysicalGlass ? (
          <meshPhysicalMaterial
            color="#FFF7E8"
            roughness={0.18}
            transparent
            opacity={0.42}
            clearcoat={0.8}
          />
        ) : (
          <meshStandardMaterial
            color="#FFF7E8"
            roughness={0.22}
            transparent
            opacity={0.36}
          />
        )}
      </mesh>
      <mesh position={[0, 0.78, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.19, 0.09, 16]} />
        <meshStandardMaterial color="#D9AE54" roughness={0.3} metalness={0.78} />
      </mesh>
      <mesh position={[0, 0.85, 0]}>
        <sphereGeometry args={[0.035, 10, 8]} />
        <meshStandardMaterial color="#E5B95C" roughness={0.28} metalness={0.82} />
      </mesh>
      {/* Inner Pillar Candle + Tiered Flame */}
      <mesh position={[0, 0.26, 0]}>
        <cylinderGeometry args={[0.065, 0.065, 0.34, 12]} />
        <meshStandardMaterial color="#FFFDF9" roughness={0.8} />
      </mesh>
      <CandleFlame3D
        position={[0, 0.47, 0]}
        scale={1.18}
        lightLevel={lightLevel}
        animated={animatedLights}
        phase={phase}
      />
      {lightLevel >= 2 && (
        <SoftLightWashPlane
          position={[0, 0.015, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          size={[1.45, 1.45]}
          color="#FFE0A6"
          opacity={0.24}
        />
      )}
    </group>
  );
}

function MiyakoGiftBoxStack({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} scale={scale}>
      {/* Bottom Dark Obsidian Box with Gold Ribbon */}
      <RoundedBox args={[0.32, 0.14, 0.26]} radius={0.015} position={[0, 0.07, 0]} castShadow>
        <meshStandardMaterial color="#1C1626" roughness={0.45} />
      </RoundedBox>
      <mesh position={[0, 0.07, 0]}>
        <boxGeometry args={[0.045, 0.144, 0.264]} />
        <meshStandardMaterial color="#E5B95C" roughness={0.28} metalness={0.75} />
      </mesh>
      {/* Top Warm Terracotta-Peach Box */}
      <RoundedBox
        args={[0.24, 0.11, 0.2]}
        radius={0.015}
        position={[0.02, 0.195, 0]}
        rotation={[0, 0.18, 0]}
        castShadow
      >
        <meshStandardMaterial color="#FB923C" roughness={0.55} />
      </RoundedBox>
      <mesh position={[0.02, 0.195, 0]} rotation={[0, 0.18, 0]}>
        <boxGeometry args={[0.036, 0.114, 0.204]} />
        <meshStandardMaterial color="#FFFDF9" roughness={0.65} />
      </mesh>
    </group>
  );
}

interface FestoonBulb {
  x: number;
  y: number;
  color: string;
}

function FestoonCordSegments({
  bulbs,
  zPos,
}: {
  bulbs: FestoonBulb[];
  zPos: number;
}) {
  const segments = useMemo(() => {
    const out: {
      pos: [number, number, number];
      len: number;
      rotZ: number;
    }[] = [];
    for (let i = 0; i < bulbs.length - 1; i++) {
      const a = bulbs[i];
      const b = bulbs[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      out.push({
        pos: [(a.x + b.x) / 2, (a.y + b.y) / 2 + 0.065, zPos],
        len: Math.hypot(dx, dy),
        rotZ: Math.atan2(dy, dx) + Math.PI / 2,
      });
    }
    return out;
  }, [bulbs, zPos]);

  return (
    <>
      {segments.map((seg, i) => (
        <mesh key={i} position={seg.pos} rotation={[0, 0, seg.rotZ]} raycast={NO_RAYCAST}>
          <cylinderGeometry args={[0.008, 0.008, seg.len, 6]} />
          <meshStandardMaterial color="#3A303D" roughness={0.75} />
        </mesh>
      ))}
    </>
  );
}

function AnimatedFestoonBulbs({
  bulbs,
  zPos,
  lightLevel,
  phaseOffset,
}: {
  bulbs: FestoonBulb[];
  zPos: number;
  lightLevel: LightLevel;
  phaseOffset: number;
}) {
  const matRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    for (let i = 0; i < matRefs.current.length; i++) {
      const mat = matRefs.current[i];
      if (!mat) continue;
      mat.emissiveIntensity = 0.9 + 0.16 * Math.sin(t * 2.1 + i * 0.72 + phaseOffset);
    }
  });

  return (
    <>
      {bulbs.map((bulb, idx) => (
        <group key={idx} position={[bulb.x, bulb.y, zPos]}>
          <mesh position={[0, 0.045, 0]}>
            <cylinderGeometry args={[0.016, 0.016, 0.04, 8]} />
            <meshStandardMaterial color="#272030" roughness={0.6} />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.052, 10, 8]} />
            <meshStandardMaterial
              ref={(el) => {
                matRefs.current[idx] = el;
              }}
              color={bulb.color}
              emissive={bulb.color}
              emissiveIntensity={0.95}
              roughness={0.22}
            />
          </mesh>
          {lightLevel >= 2 && (
            <WarmGlowHalo
              radius={0.13}
              color={bulb.color}
              opacity={0.18}
            />
          )}
        </group>
      ))}
    </>
  );
}

function FestoonStringLights({
  zPos,
  startX,
  endX,
  baseY,
  sagAmount = 0.28,
  bulbCount = 17,
  lightLevel,
  animatedLights,
  phaseOffset = 0,
}: {
  zPos: number;
  startX: number;
  endX: number;
  baseY: number;
  sagAmount?: number;
  bulbCount?: number;
  lightLevel: LightLevel;
  animatedLights: boolean;
  phaseOffset?: number;
}) {
  const bulbs = useMemo<FestoonBulb[]>(() => {
    return Array.from({ length: bulbCount }).map((_, i) => {
      const t = i / (bulbCount - 1);
      const x = startX + t * (endX - startX);
      const wave = Math.sin(t * Math.PI * 2);
      const y = baseY - Math.abs(wave) * sagAmount;
      return { x, y, color: i % 2 === 0 ? '#FEF08A' : '#FDBA74' };
    });
  }, [startX, endX, baseY, sagAmount, bulbCount]);

  return (
    <group>
      {lightLevel >= 1 && <FestoonCordSegments bulbs={bulbs} zPos={zPos} />}
      {animatedLights ? (
        <AnimatedFestoonBulbs
          bulbs={bulbs}
          zPos={zPos}
          lightLevel={lightLevel}
          phaseOffset={phaseOffset}
        />
      ) : (
        bulbs.map((bulb, idx) => (
          <group key={idx} position={[bulb.x, bulb.y, zPos]}>
            <mesh position={[0, 0.045, 0]}>
              <cylinderGeometry args={[0.016, 0.016, 0.04, 8]} />
              <meshStandardMaterial color="#272030" roughness={0.6} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.052, 10, 8]} />
              <meshStandardMaterial
                color={bulb.color}
                emissive={bulb.color}
                emissiveIntensity={0.95}
                roughness={0.22}
              />
            </mesh>
            {lightLevel >= 2 && (
              <WarmGlowHalo
                radius={0.13}
                color={bulb.color}
                opacity={0.18}
              />
            )}
          </group>
        ))
      )}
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
      {/* Fluted Ceramic Pot & Collar Rim */}
      <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.29, 0.2, 0.48, 18]} />
        <meshStandardMaterial color={potColor} roughness={0.72} />
      </mesh>
      <mesh position={[0, 0.46, 0]} castShadow>
        <cylinderGeometry args={[0.31, 0.29, 0.06, 18]} />
        <meshStandardMaterial color="#E7D8C5" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.485, 0]}>
        <cylinderGeometry args={[0.25, 0.25, 0.03, 14]} />
        <meshStandardMaterial color="#6B4C3B" roughness={0.95} />
      </mesh>
      {/* Forked Natural Trunk */}
      <mesh position={[0, 0.78, 0]} castShadow>
        <cylinderGeometry args={[0.042, 0.062, 0.65, 10]} />
        <meshStandardMaterial color="#8B6347" roughness={0.85} />
      </mesh>
      <mesh position={[-0.12, 0.96, 0.05]} rotation={[0.1, 0, 0.42]} castShadow>
        <cylinderGeometry args={[0.026, 0.036, 0.32, 8]} />
        <meshStandardMaterial color="#8B6347" roughness={0.85} />
      </mesh>
      <mesh position={[0.12, 0.98, -0.05]} rotation={[-0.1, 0, -0.38]} castShadow>
        <cylinderGeometry args={[0.026, 0.036, 0.32, 8]} />
        <meshStandardMaterial color="#8B6347" roughness={0.85} />
      </mesh>
      {/* Layered Olive / Citrus Canopy Clusters */}
      <mesh position={[0, 1.32, 0]} castShadow receiveShadow>
        <sphereGeometry args={[0.4, 16, 14]} />
        <meshStandardMaterial color="#7EC497" roughness={0.72} />
      </mesh>
      <mesh position={[-0.3, 1.12, 0.14]} castShadow receiveShadow>
        <sphereGeometry args={[0.27, 14, 12]} />
        <meshStandardMaterial color="#98DEB0" roughness={0.72} />
      </mesh>
      <mesh position={[0.3, 1.14, -0.1]} castShadow receiveShadow>
        <sphereGeometry args={[0.28, 14, 12]} />
        <meshStandardMaterial color="#6AB686" roughness={0.72} />
      </mesh>
      <mesh position={[0.08, 1.44, 0.2]} castShadow receiveShadow>
        <sphereGeometry args={[0.22, 12, 10]} />
        <meshStandardMaterial color="#A9E8BF" roughness={0.72} />
      </mesh>
      <mesh position={[-0.12, 1.24, -0.22]} castShadow receiveShadow>
        <sphereGeometry args={[0.24, 12, 10]} />
        <meshStandardMaterial color="#73BC8E" roughness={0.72} />
      </mesh>
      {/* Tiny Miyako Orange Citrus Fruits & Blossoms */}
      {[
        [-0.22, 1.16, 0.34],
        [0.24, 1.22, 0.16],
        [0.06, 1.46, 0.38],
      ].map((fp, i) => (
        <mesh key={i} position={fp as [number, number, number]}>
          <sphereGeometry args={[0.042, 8, 8]} />
          <meshStandardMaterial color={i === 1 ? '#FDE68A' : '#FB923C'} roughness={0.45} />
        </mesh>
      ))}
    </group>
  );
}

function WallMirrorAndSconces({
  position,
  lightLevel,
  usePhysicalGlass,
}: {
  position: [number, number, number];
  lightLevel: LightLevel;
  usePhysicalGlass: boolean;
}) {
  return (
    <group position={position} rotation={[0, -Math.PI / 2, 0]}>
      {/* Warm Oak Mirror Frame */}
      <RoundedBox args={[0.82, 1.12, 0.05]} radius={0.04} castShadow>
        <meshStandardMaterial color="#D6B08C" roughness={0.68} />
      </RoundedBox>
      {/* Mirror Surface */}
      <mesh position={[0, 0, 0.028]}>
        <planeGeometry args={[0.68, 0.98]} />
        {usePhysicalGlass ? (
          <meshPhysicalMaterial
            color="#EAF6FF"
            roughness={0.08}
            metalness={0.35}
            clearcoat={1}
            reflectivity={1}
          />
        ) : (
          <meshStandardMaterial color="#EAF6FF" roughness={0.14} metalness={0.35} />
        )}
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
              emissiveIntensity={lightLevel >= 2 ? 0.95 : 0.85}
              roughness={0.22}
            />
          </mesh>
          {lightLevel >= 2 && (
            <WarmGlowHalo
              position={[0, 0, 0.06]}
              radius={0.22}
              color="#FFE4AA"
              opacity={0.2}
            />
          )}
          {lightLevel >= 3 && (
            <VolumetricLightCone
              position={[0, -0.02, 0.06]}
              radius={0.38}
              height={0.95}
              color="#FFE6B8"
              opacity={0.12}
            />
          )}
        </group>
      ))}
      {/* Floating Oak Ledge Below Mirror with Brass Under-LED & Mini Diffusers */}
      <RoundedBox args={[0.92, 0.055, 0.24]} radius={0.015} position={[0, -0.72, 0.1]} castShadow>
        <meshStandardMaterial color="#DFC3A2" roughness={0.7} />
      </RoundedBox>
      {lightLevel >= 1 && (
        <mesh position={[0, -0.752, 0.12]}>
          <boxGeometry args={[0.74, 0.014, 0.025]} />
          <meshBasicMaterial color="#FEF9C3" />
        </mesh>
      )}
      {lightLevel >= 2 && (
        <SoftLightWashPlane
          position={[0, -0.88, 0.04]}
          size={[0.8, 0.28]}
          color="#FEF3C7"
          opacity={0.12}
        />
      )}
      <mesh position={[-0.22, -0.63, 0.12]} castShadow>
        <cylinderGeometry args={[0.042, 0.045, 0.12, 12]} />
        <meshStandardMaterial color="#FDBA74" roughness={0.35} />
      </mesh>
      <mesh position={[0.18, -0.64, 0.12]} castShadow>
        <cylinderGeometry args={[0.045, 0.05, 0.1, 12]} />
        <meshStandardMaterial color="#1C1626" roughness={0.3} />
      </mesh>
    </group>
  );
}

export const StudioDecor3D = memo(function StudioDecor3D() {
  const dayKey = useDayKey();
  const season = getSeason(dayKey);
  const resolvedTier = useWorkshopStore((s) => s.resolvedGraphicsTier);
  const cfg = GRAPHICS_PRESETS[resolvedTier];
  const {
    studioLightLevel: lightLevel,
    usePhysicalGlass,
    enableRichShelfDecor: enableRichDecor,
    enableAnimatedLights: animatedLights,
  } = cfg;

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
      {/* Back-Wall Circular Miyako Home Signboard Centered Above Shelves (clear of top beam) */}
      <MiyakoBoutiqueSignboard position={[0, 3.88, -5.54]} scale={0.84} lightLevel={lightLevel} />

      {/* Draped Festoon String-Light Garlands (split on back wall so wires frame the logo cleanly) */}
      <FestoonStringLights
        zPos={-5.35}
        startX={-7.8}
        endX={-1.15}
        baseY={4.25}
        sagAmount={0.22}
        bulbCount={lightLevel === 0 ? 5 : 8}
        lightLevel={lightLevel}
        animatedLights={animatedLights}
        phaseOffset={0}
      />
      <FestoonStringLights
        zPos={-5.35}
        startX={1.15}
        endX={7.8}
        baseY={4.25}
        sagAmount={0.22}
        bulbCount={lightLevel === 0 ? 5 : 8}
        lightLevel={lightLevel}
        animatedLights={animatedLights}
        phaseOffset={0.8}
      />
      {lightLevel >= 1 && (
        <FestoonStringLights
          zPos={1.8}
          startX={-8.8}
          endX={8.8}
          baseY={4.45}
          sagAmount={0.36}
          bulbCount={17}
          lightLevel={lightLevel}
          animatedLights={animatedLights}
          phaseOffset={1.6}
        />
      )}

      {/* Brass & Frost-Cream Pendant Lamps Above Crafting Workbenches */}
      <PendantLamp position={[0, 3.32, -0.85]} lightLevel={lightLevel} />
      <PendantLamp position={[-4.4, 3.32, -0.55]} lightLevel={lightLevel} />
      <PendantLamp position={[2.75, 3.32, -0.1]} lightLevel={lightLevel} />

      {/* Warm Oak Baseboard & Wainscot Chair Rail along Back, Left & Right Walls */}
      <mesh position={[0, 0.08, -5.64]} receiveShadow>
        <boxGeometry args={[19.8, 0.16, 0.06]} />
        <meshStandardMaterial color="#D6B08C" roughness={0.75} />
      </mesh>
      <mesh position={[-9.85, 0.08, 1.0]} receiveShadow>
        <boxGeometry args={[0.06, 0.16, 13.6]} />
        <meshStandardMaterial color="#D6B08C" roughness={0.75} />
      </mesh>
      <mesh position={[-9.85, 1.25, 1.0]} receiveShadow>
        <boxGeometry args={[0.08, 0.08, 13.6]} />
        <meshStandardMaterial color="#D6B08C" roughness={0.72} />
      </mesh>
      {leftWallSlats.map((sz, i) => (
        <mesh key={`lslat_${i}`} position={[-9.84, 0.66, sz]} receiveShadow>
          <boxGeometry args={[0.03, 1.12, 0.06]} />
          <meshStandardMaterial color="#E6DACB" roughness={0.85} />
        </mesh>
      ))}

      <mesh position={[9.85, 0.08, 1.0]} receiveShadow>
        <boxGeometry args={[0.06, 0.16, 13.6]} />
        <meshStandardMaterial color="#D6B08C" roughness={0.75} />
      </mesh>
      <mesh position={[9.85, 1.25, 1.0]} receiveShadow>
        <boxGeometry args={[0.08, 0.08, 13.6]} />
        <meshStandardMaterial color="#D6B08C" roughness={0.72} />
      </mesh>
      {rightWallSlats.map((sz, i) => (
        <mesh key={`rslat_${i}`} position={[9.84, 0.66, sz]} receiveShadow>
          <boxGeometry args={[0.03, 1.12, 0.06]} />
          <meshStandardMaterial color="#E6DACB" roughness={0.85} />
        </mesh>
      ))}

      {/* Sunlit Arched French Window on Left Wall with Sheer Curtains, Herb Sill & Trailing Ivy */}
      <group position={[-9.84, 2.2, 0.2]}>
        {/* Outer Warm Oak Frame */}
        <mesh rotation={[0, Math.PI / 2, 0]} position={[0, 0, 0]}>
          <planeGeometry args={[2.18, 2.15]} />
          <meshStandardMaterial color="#D6B08C" roughness={0.7} />
        </mesh>
        <mesh rotation={[0, Math.PI / 2, 0]} position={[0.005, 1.06, 0]}>
          <circleGeometry args={[1.09, 28, 0, Math.PI]} />
          <meshStandardMaterial color="#D6B08C" roughness={0.7} />
        </mesh>
        {/* Glossy Sunlit Glass Panes */}
        <mesh rotation={[0, Math.PI / 2, 0]} position={[0.02, 0, 0]}>
          <planeGeometry args={[1.86, 1.9]} />
          {usePhysicalGlass ? (
            <meshPhysicalMaterial
              color="#E0F2FE"
              roughness={0.08}
              metalness={0.18}
              clearcoat={1}
              emissive="#FEF3C7"
              emissiveIntensity={0.45}
            />
          ) : (
            <meshStandardMaterial
              color="#E0F2FE"
              roughness={0.14}
              metalness={0.16}
              emissive="#FEF3C7"
              emissiveIntensity={0.45}
            />
          )}
        </mesh>
        <mesh rotation={[0, Math.PI / 2, 0]} position={[0.02, 0.94, 0]}>
          <circleGeometry args={[0.93, 28, 0, Math.PI]} />
          {usePhysicalGlass ? (
            <meshPhysicalMaterial
              color="#BAE6FD"
              roughness={0.08}
              metalness={0.18}
              clearcoat={1}
              emissive="#FEF3C7"
              emissiveIntensity={0.42}
            />
          ) : (
            <meshStandardMaterial
              color="#BAE6FD"
              roughness={0.14}
              metalness={0.16}
              emissive="#FEF3C7"
              emissiveIntensity={0.42}
            />
          )}
        </mesh>
        {/* Crisp White Cross Mullions */}
        <mesh position={[0.035, 0.42, 0]}>
          <boxGeometry args={[0.04, 2.74, 0.07]} />
          <meshStandardMaterial color="#FFFDF9" roughness={0.65} />
        </mesh>
        <mesh position={[0.035, 0.12, 0]}>
          <boxGeometry args={[0.04, 0.07, 1.88]} />
          <meshStandardMaterial color="#FFFDF9" roughness={0.65} />
        </mesh>
        {/* Draped Cream Sheer Curtains Flanking Window */}
        {[-1.12, 1.12].map((cz, ci) => (
          <group key={ci} position={[0.1, 0.15, cz]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.14, 0.19, 2.55, 12]} />
              <meshStandardMaterial color="#FFF4E6" roughness={0.92} transparent opacity={0.92} />
            </mesh>
            <mesh position={[0, -0.3, ci === 0 ? -0.05 : 0.05]}>
              <cylinderGeometry args={[0.11, 0.11, 0.08, 10]} />
              <meshStandardMaterial color="#E5B95C" roughness={0.35} metalness={0.65} />
            </mesh>
          </group>
        ))}
        {/* Oak Window Sill with 3 Mini Herb Pots */}
        <RoundedBox args={[0.24, 0.07, 2.36]} radius={0.02} position={[0.11, -1.04, 0]} castShadow>
          <meshStandardMaterial color="#DFC3A2" roughness={0.7} />
        </RoundedBox>
        {[-0.58, 0, 0.58].map((pz, pi) => (
          <group key={pi} position={[0.12, -0.92, pz]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.075, 0.058, 0.14, 10]} />
              <meshStandardMaterial color={pi === 1 ? '#FB923C' : '#FAF6F0'} roughness={0.78} />
            </mesh>
            <mesh position={[0, 0.11, 0]} castShadow>
              <sphereGeometry args={[0.09, 10, 8]} />
              <meshStandardMaterial color={pi % 2 === 0 ? '#78B986' : '#96CFA2'} roughness={0.75} />
            </mesh>
          </group>
        ))}
        {/* Hanging Sage Greenery Garlands */}
        {[-0.95, 0.95].map((gz, sideIdx) => (
          <group key={sideIdx} position={[0.12, 0.85, gz]}>
            {[0, -0.18, -0.36, -0.54, -0.72].map((gy, dotIdx) => (
              <mesh key={dotIdx} position={[0, gy, 0]} castShadow>
                <sphereGeometry args={[0.085, 10, 8]} />
                <meshStandardMaterial color={dotIdx % 2 === 0 ? '#78B986' : '#96CFA2'} roughness={0.8} />
              </mesh>
            ))}
          </group>
        ))}
        {/* Diagonal Sunbeam Shafts streaming in on High & Ultra */}
        {lightLevel >= 3 && (
          <>
            <SoftLightWashPlane
              variant="sunbeam"
              position={[1.75, -0.62, -0.38]}
              rotation={[0, 0, 0.68]}
              size={[1.45, 3.6]}
              color="#FFECC2"
              opacity={0.11}
            />
            <SoftLightWashPlane
              variant="sunbeam"
              position={[1.75, -0.62, 0.42]}
              rotation={[0, 0, 0.68]}
              size={[1.45, 3.6]}
              color="#FFECC2"
              opacity={0.1}
            />
          </>
        )}
        {/* Warm Multi-Layer Sunlight Pool on Floor */}
        <SoftLightWashPlane
          position={[3.1, -2.18, 0]}
          rotation={[-Math.PI / 2, 0, 0.08]}
          size={[4.8, 2.8]}
          color="#FFF2CC"
          opacity={0.2}
        />
        <SoftLightWashPlane
          position={[2.3, -2.178, 0]}
          rotation={[-Math.PI / 2, 0, 0.08]}
          size={[2.8, 1.9]}
          color="#FFF7DC"
          opacity={0.14}
        />
      </group>

      {/* Left-Wall Framed Illustrated Posters with Brass Gallery Lights */}
      <FramedPoster
        variant="wheel"
        position={[-9.82, 2.55, -2.4]}
        rotation={[0, Math.PI / 2, 0]}
        lightLevel={lightLevel}
      />
      <FramedPoster
        variant="botanical"
        position={[-9.82, 2.55, 2.7]}
        rotation={[0, Math.PI / 2, 0]}
        lightLevel={lightLevel}
      />
      <FramedPoster
        variant="ritual"
        position={[-9.82, 2.55, 4.35]}
        rotation={[0, Math.PI / 2, 0]}
        lightLevel={lightLevel}
      />

      {/* Back-Left Fluted Cream-Oak Reception Counter ([-8.3, 0, -4.05]) */}
      <group position={[-8.3, 0, -4.05]}>
        <RoundedBox args={[1.65, 0.88, 0.82]} radius={0.04} position={[0, 0.44, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#FAF3E9" roughness={0.78} />
        </RoundedBox>
        <RoundedBox args={[1.76, 0.08, 0.92]} radius={0.03} position={[0, 0.9, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#DFC3A2" roughness={0.72} />
        </RoundedBox>
        {/* Oak Plinth Base & Brass Corner Accent Trim */}
        {lightLevel >= 1 && (
          <>
            <RoundedBox args={[1.69, 0.1, 0.86]} radius={0.02} position={[0, 0.05, 0]} receiveShadow>
              <meshStandardMaterial color="#D6B08C" roughness={0.74} />
            </RoundedBox>
            {[-0.81, 0.81].map((cx, ci) => (
              <mesh key={ci} position={[cx, 0.48, 0.41]}>
                <boxGeometry args={[0.026, 0.74, 0.026]} />
                <meshStandardMaterial color="#E2BA5E" roughness={0.3} metalness={0.75} />
              </mesh>
            ))}
          </>
        )}
        {/* Under-Counter Warm LED Toe-Kick Glow */}
        {lightLevel >= 2 && (
          <>
            <mesh position={[0, 0.024, 0.435]} raycast={NO_RAYCAST}>
              <boxGeometry args={[1.5, 0.016, 0.02]} />
              <meshBasicMaterial color="#FEF08A" />
            </mesh>
            <SoftLightWashPlane
              position={[0, 0.016, 0.56]}
              rotation={[-Math.PI / 2, 0, 0]}
              size={[1.55, 0.34]}
              color="#FDE68A"
              opacity={0.14}
            />
          </>
        )}
        {/* Vertical Fluted Slats */}
        {[-0.66, -0.44, -0.22, 0, 0.22, 0.44, 0.66].map((fx, i) => (
          <mesh key={i} position={[fx, 0.44, 0.415]}>
            <boxGeometry args={[0.05, 0.72, 0.03]} />
            <meshStandardMaterial color="#E8DCCD" roughness={0.8} />
          </mesh>
        ))}
        {/* Brass Plaque */}
        <mesh position={[0, 0.65, 0.43]}>
          <boxGeometry args={[0.36, 0.1, 0.02]} />
          <meshStandardMaterial color="#E5B95C" roughness={0.32} metalness={0.65} />
        </mesh>
        {/* Warm Glowing Table Lamp on Counter Left */}
        <group position={[-0.56, 0.94, -0.15]}>
          <mesh position={[0, 0.1, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.09, 0.2, 12]} />
            <meshStandardMaterial color="#F3D5DE" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.28, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.18, 0.18, 16]} />
            <meshStandardMaterial
              color="#FFFBEB"
              emissive="#FDE68A"
              emissiveIntensity={lightLevel >= 2 ? 0.85 : 0.65}
              roughness={0.4}
            />
          </mesh>
          {lightLevel >= 2 && (
            <WarmGlowHalo
              position={[0, 0.24, 0]}
              radius={0.24}
              color="#FFE4AA"
              opacity={0.2}
            />
          )}
          {lightLevel >= 3 && (
            <VolumetricLightCone
              position={[0, 0.2, 0]}
              radius={0.5}
              height={0.88}
              color="#FFE6B8"
              opacity={0.12}
            />
          )}
        </group>
        {/* Stacked Miyako Gift Boxes on Counter Center */}
        <MiyakoGiftBoxStack position={[0.06, 0.94, 0.02]} scale={0.85} />
        {/* Counter Extra Diffuser & Brass Menu Stand */}
        {enableRichDecor && (
          <>
            <group position={[0.34, 0.94, 0.22]}>
              <mesh position={[0, 0.06, 0]} castShadow>
                <cylinderGeometry args={[0.042, 0.048, 0.12, 10]} />
                <meshStandardMaterial color="#A7F3D0" roughness={0.55} />
              </mesh>
              {[-0.12, 0, 0.12].map((ang, ri) => (
                <mesh key={ri} position={[ang * 0.05, 0.18, 0]} rotation={[0, 0, ang]}>
                  <cylinderGeometry args={[0.005, 0.006, 0.16, 6]} />
                  <meshStandardMaterial color="#3F322A" roughness={0.85} />
                </mesh>
              ))}
            </group>
            <group position={[-0.28, 0.94, 0.25]}>
              <mesh position={[0, 0.015, 0]} castShadow>
                <boxGeometry args={[0.14, 0.025, 0.07]} />
                <meshStandardMaterial color="#E2BA5E" roughness={0.3} metalness={0.75} />
              </mesh>
              <mesh position={[0, 0.09, -0.008]} rotation={[-0.18, 0, 0]}>
                <boxGeometry args={[0.12, 0.14, 0.012]} />
                <meshStandardMaterial color="#FFFDF9" roughness={0.8} />
              </mesh>
            </group>
          </>
        )}
        {/* Scented Candle Jar & Tray on Counter Right */}
        <group position={[0.56, 0.94, 0.1]}>
          <mesh position={[0, 0.05, 0]} castShadow>
            <cylinderGeometry args={[0.055, 0.055, 0.1, 12]} />
            <meshStandardMaterial color="#1C1626" roughness={0.35} />
          </mesh>
          <CandleFlame3D
            position={[0, 0.12, 0]}
            scale={0.8}
            lightLevel={lightLevel}
            animated={animatedLights}
            phase={2.2}
          />
        </group>
      </group>

      {/* Front-Left Cozy Lounge Bench, Floor Lamp & Side Table */}
      <group position={[-9.25, 0, 3.2]}>
        <RoundedBox args={[0.78, 0.42, 1.55]} radius={0.04} position={[0, 0.21, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#DFC3A2" roughness={0.75} />
        </RoundedBox>
        <RoundedBox args={[0.72, 0.14, 1.48]} radius={0.05} position={[0, 0.47, 0]} castShadow>
          <meshStandardMaterial color="#FDBA74" roughness={0.85} />
        </RoundedBox>
        <RoundedBox args={[0.22, 0.32, 0.32]} radius={0.06} position={[-0.14, 0.65, -0.42]} rotation={[0, 0, -0.18]} castShadow>
          <meshStandardMaterial color="#FFFDF9" roughness={0.85} />
        </RoundedBox>
        <RoundedBox args={[0.22, 0.3, 0.3]} radius={0.06} position={[-0.12, 0.64, 0.42]} rotation={[0, 0, -0.22]} castShadow>
          <meshStandardMaterial color="#FBCFE8" roughness={0.85} />
        </RoundedBox>
      </group>
      {/* Left Brass Arch Floor Lamp */}
      <group position={[-9.2, 0, 1.85]}>
        <mesh position={[0, 0.03, 0]} receiveShadow>
          <cylinderGeometry args={[0.22, 0.24, 0.06, 14]} />
          <meshStandardMaterial color="#D4A344" roughness={0.35} metalness={0.75} />
        </mesh>
        <mesh position={[0, 0.95, 0]} castShadow>
          <cylinderGeometry args={[0.024, 0.028, 1.85, 8]} />
          <meshStandardMaterial color="#D4A344" roughness={0.35} metalness={0.75} />
        </mesh>
        <mesh position={[0.12, 1.82, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.24, 0.22, 16]} />
          <meshStandardMaterial
            color="#FFF9E6"
            emissive="#FDE68A"
            emissiveIntensity={lightLevel >= 2 ? 0.95 : 0.75}
            roughness={0.4}
          />
        </mesh>
        {lightLevel >= 2 && (
          <WarmGlowHalo
            position={[0.12, 1.72, 0]}
            radius={0.26}
            color="#FFE4AA"
            opacity={0.2}
          />
        )}
        {lightLevel >= 3 && (
          <VolumetricLightCone
            position={[0.12, 1.72, 0]}
            radius={0.72}
            height={1.55}
            color="#FFE6B8"
            opacity={0.13}
          />
        )}
      </group>
      {/* Left Side Table */}
      <group position={[-9.1, 0, 4.45]}>
        <mesh position={[0, 0.28, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.05, 0.56, 10]} />
          <meshStandardMaterial color="#D6B08C" roughness={0.72} />
        </mesh>
        <mesh position={[0, 0.57, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.32, 0.3, 0.05, 18]} />
          <meshStandardMaterial color="#FAF3E9" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.65, 0]} castShadow>
          <cylinderGeometry args={[0.055, 0.055, 0.1, 12]} />
          <meshStandardMaterial color="#F97316" roughness={0.4} />
        </mesh>
      </group>

      {/* Right-Wall Tall Crowned Cream-Oak Display Cabinet Populated with Miyako Goods ([9.35, 0, 0.4]) */}
      <group position={[9.35, 0, 0.4]}>
        <RoundedBox args={[0.72, 2.45, 1.62]} radius={0.06} position={[0, 1.22, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#DFC3A2" roughness={0.75} />
        </RoundedBox>
        <mesh position={[-0.32, 1.35, 0]} receiveShadow>
          <boxGeometry args={[0.12, 1.9, 1.34]} />
          <meshStandardMaterial color="#FAF3E9" roughness={0.85} />
        </mesh>

        {/* Crown Pediment, Arched Trim & Brass Side Pilasters */}
        {lightLevel >= 1 && (
          <>
            <RoundedBox args={[0.8, 0.09, 1.72]} radius={0.025} position={[-0.02, 2.48, 0]} castShadow>
              <meshStandardMaterial color="#D6B08C" roughness={0.7} />
            </RoundedBox>
            <mesh position={[-0.36, 2.45, 0]}>
              <boxGeometry args={[0.04, 0.04, 1.56]} />
              <meshStandardMaterial color="#E2BA5E" roughness={0.3} metalness={0.78} />
            </mesh>
            {[-0.72, 0.72].map((pz, pi) => (
              <mesh key={pi} position={[-0.36, 1.26, pz]}>
                <boxGeometry args={[0.032, 2.34, 0.045]} />
                <meshStandardMaterial color="#E2BA5E" roughness={0.3} metalness={0.75} />
              </mesh>
            ))}
            {/* Top Interior Brass Downlight Bezel */}
            <mesh position={[-0.22, 2.34, 0]}>
              <boxGeometry args={[0.1, 0.02, 1.18]} />
              <meshStandardMaterial color="#E2BA5E" roughness={0.3} metalness={0.78} />
            </mesh>
            <mesh position={[-0.22, 2.326, 0]}>
              <boxGeometry args={[0.06, 0.014, 1.1]} />
              <meshBasicMaterial color="#FEF9C3" />
            </mesh>
          </>
        )}

        {/* 3 Oak Display Shelves + Under-Shelf Warm LED Strips & Brass Gallery Rails */}
        {[0.8, 1.4, 2.0].map((sy, idx) => (
          <group key={idx}>
            <mesh position={[-0.24, sy, 0]} castShadow>
              <boxGeometry args={[0.42, 0.06, 1.36]} />
              <meshStandardMaterial color="#D6B08C" roughness={0.7} />
            </mesh>
            {lightLevel >= 1 && (
              <mesh position={[-0.26, sy - 0.036, 0]}>
                <boxGeometry args={[0.05, 0.016, 1.24]} />
                <meshBasicMaterial color="#FEF9C3" />
              </mesh>
            )}
            {enableRichDecor && (
              <>
                <mesh position={[-0.43, sy + 0.065, 0]}>
                  <boxGeometry args={[0.012, 0.014, 1.32]} />
                  <meshStandardMaterial color="#E2BA5E" roughness={0.28} metalness={0.78} />
                </mesh>
                {[-0.58, 0, 0.58].map((rz, ri) => (
                  <mesh key={ri} position={[-0.43, sy + 0.045, rz]}>
                    <cylinderGeometry args={[0.008, 0.008, 0.04, 6]} />
                    <meshStandardMaterial color="#C89B42" roughness={0.3} metalness={0.75} />
                  </mesh>
                ))}
              </>
            )}
          </group>
        ))}

        {/* Interior Back-Panel Warm Light Wash & Toe-Kick Glow */}
        {lightLevel >= 2 && (
          <>
            <SoftLightWashPlane
              position={[-0.255, 1.4, 0]}
              rotation={[0, -Math.PI / 2, 0]}
              size={[1.28, 1.82]}
              color="#FEF3C7"
              opacity={0.14}
            />
            <mesh position={[-0.365, 0.022, 0]} raycast={NO_RAYCAST}>
              <boxGeometry args={[0.02, 0.018, 1.44]} />
              <meshBasicMaterial color="#FEF08A" />
            </mesh>
            <SoftLightWashPlane
              position={[-0.52, 0.015, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              size={[0.36, 1.5]}
              color="#FDE68A"
              opacity={0.14}
            />
          </>
        )}
        {lightLevel >= 3 && (
          <VolumetricLightCone
            position={[-0.2, 2.3, 0]}
            radius={0.5}
            height={1.35}
            color="#FFE6B8"
            opacity={0.14}
          />
        )}

        {/* Top Shelf (y=2.03): Botanical Vase, Art Books & Stacked Gift Box */}
        <group position={[-0.22, 2.03, -0.4]}>
          <mesh position={[0, 0.1, 0]} castShadow>
            <cylinderGeometry args={[0.065, 0.085, 0.2, 12]} />
            <meshStandardMaterial color="#86EFAC" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.24, 0]}>
            <sphereGeometry args={[0.1, 10, 8]} />
            <meshStandardMaterial color="#7EC497" roughness={0.72} />
          </mesh>
        </group>
        {enableRichDecor && (
          <group position={[-0.22, 2.03, 0.0]}>
            <RoundedBox args={[0.24, 0.045, 0.32]} radius={0.01} position={[0, 0.022, 0]} castShadow>
              <meshStandardMaterial color="#FAF3E9" roughness={0.75} />
            </RoundedBox>
            <RoundedBox
              args={[0.2, 0.04, 0.26]}
              radius={0.01}
              position={[0, 0.065, 0]}
              rotation={[0, 0.14, 0]}
              castShadow
            >
              <meshStandardMaterial color="#FBCFE8" roughness={0.72} />
            </RoundedBox>
            <mesh position={[0, 0.1, 0]} castShadow>
              <cylinderGeometry args={[0.055, 0.05, 0.02, 12]} />
              <meshStandardMaterial color="#E2BA5E" roughness={0.28} metalness={0.78} />
            </mesh>
          </group>
        )}
        <MiyakoGiftBoxStack position={[-0.22, 2.03, 0.38]} scale={0.72} />

        {/* Middle Shelf (y=1.43): 4 Apothecary Bottles, Reed Diffuser Sticks & Mini Amber Candle */}
        {[-0.44, -0.18, 0.08, 0.34].map((bz, bi) => (
          <group key={bi} position={[-0.22, 1.43, bz]}>
            <mesh position={[0, 0.11, 0]} castShadow>
              <cylinderGeometry args={[0.055, 0.06, 0.22, 12]} />
              <meshStandardMaterial
                color={bi % 2 === 0 ? '#1C1626' : '#FDBA74'}
                roughness={0.25}
              />
            </mesh>
            <mesh position={[0, 0.24, 0]}>
              <cylinderGeometry args={[0.028, 0.032, 0.05, 10]} />
              <meshStandardMaterial color="#E2BA5E" roughness={0.3} metalness={0.8} />
            </mesh>
            {enableRichDecor &&
              bi === 1 &&
              [-0.14, 0, 0.14].map((ang, ri) => (
                <mesh key={ri} position={[0, 0.33, ang * 0.08]} rotation={[ang, 0, 0]}>
                  <cylinderGeometry args={[0.005, 0.006, 0.2, 6]} />
                  <meshStandardMaterial color="#3F322A" roughness={0.85} />
                </mesh>
              ))}
          </group>
        ))}
        {enableRichDecor && (
          <group position={[-0.22, 1.43, 0.54]}>
            <mesh position={[0, 0.05, 0]} castShadow>
              <cylinderGeometry args={[0.044, 0.042, 0.1, 10]} />
              <meshStandardMaterial color="#FB923C" roughness={0.35} />
            </mesh>
            <CandleFlame3D
              position={[0, 0.12, 0]}
              scale={0.72}
              lightLevel={lightLevel}
              animated={animatedLights}
              phase={3.1}
            />
          </group>
        )}

        {/* Bottom Shelf (y=0.83): Ceramic Diffuser Jars & Woven Basket */}
        <mesh position={[-0.22, 0.94, -0.34]} castShadow>
          <cylinderGeometry args={[0.14, 0.11, 0.18, 14]} />
          <meshStandardMaterial color="#D7B384" roughness={0.88} />
        </mesh>
        <MiyakoGiftBoxStack position={[-0.22, 0.83, 0.22]} scale={0.8} />

        {/* Cabinet Roof (y=2.52): Trailing Ivy Plant & Sculptural Ceramic Vessel */}
        {enableRichDecor && (
          <>
            <group position={[-0.18, 2.52, 0.48]}>
              <mesh position={[0, 0.09, 0]} castShadow>
                <cylinderGeometry args={[0.11, 0.085, 0.18, 12]} />
                <meshStandardMaterial color="#FAF3E9" roughness={0.76} />
              </mesh>
              <mesh position={[0, 0.21, 0]}>
                <sphereGeometry args={[0.12, 10, 8]} />
                <meshStandardMaterial color="#7EC497" roughness={0.74} />
              </mesh>
              {[0, -0.14, -0.28, -0.42].map((vy, vi) => (
                <mesh key={vi} position={[-0.14 - vi * 0.01, 0.16 + vy, 0.05]}>
                  <sphereGeometry args={[0.052, 8, 8]} />
                  <meshStandardMaterial
                    color={vi % 2 === 0 ? '#78B986' : '#9EDBB3'}
                    roughness={0.78}
                  />
                </mesh>
              ))}
            </group>
            <group position={[-0.16, 2.52, -0.44]}>
              <mesh position={[0, 0.13, 0]} castShadow>
                <cylinderGeometry args={[0.065, 0.095, 0.26, 12]} />
                <meshStandardMaterial color="#D6B08C" roughness={0.68} />
              </mesh>
              <mesh position={[0, 0.26, 0]}>
                <cylinderGeometry args={[0.042, 0.065, 0.05, 12]} />
                <meshStandardMaterial color="#E2BA5E" roughness={0.3} metalness={0.75} />
              </mesh>
            </group>
          </>
        )}
      </group>

      {/* Right-Wall Mirrors, Oak Ledges & Glowing Globe Wall Sconces */}
      <WallMirrorAndSconces
        position={[9.82, 2.5, -1.7]}
        lightLevel={lightLevel}
        usePhysicalGlass={usePhysicalGlass}
      />
      <WallMirrorAndSconces
        position={[9.82, 2.5, 2.2]}
        lightLevel={lightLevel}
        usePhysicalGlass={usePhysicalGlass}
      />

      {/* Right-Wall Cozy Lounge Bench, Woven Reed Basket & Floor Lantern */}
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
        <RoundedBox args={[0.2, 0.3, 0.3]} radius={0.06} position={[0.14, 0.64, 0.48]} rotation={[0, 0, 0.18]} castShadow>
          <meshStandardMaterial color="#DDD6FE" roughness={0.85} />
        </RoundedBox>
        {/* Folded Throw Blanket */}
        <RoundedBox args={[0.56, 0.06, 0.42]} radius={0.02} position={[-0.04, 0.56, 0]} castShadow>
          <meshStandardMaterial color="#FFFDF9" roughness={0.92} />
        </RoundedBox>
      </group>
      {/* Woven Basket with Tall Pampas Reeds next to Right Bench */}
      <group position={[9.15, 0, 2.65]}>
        <mesh position={[0, 0.22, 0]} castShadow>
          <cylinderGeometry args={[0.22, 0.17, 0.44, 14]} />
          <meshStandardMaterial color="#D7B384" roughness={0.88} />
        </mesh>
        {[-0.12, 0, 0.12].map((ang, ri) => (
          <group key={ri} rotation={[ang, 0, ang * 0.7]}>
            <mesh position={[0, 0.65, 0]}>
              <cylinderGeometry args={[0.012, 0.014, 0.72, 6]} />
              <meshStandardMaterial color="#C8A273" roughness={0.85} />
            </mesh>
            <mesh position={[0, 1.02, 0]} scale={[0.9, 2.2, 0.9]}>
              <sphereGeometry args={[0.048, 8, 8]} />
              <meshStandardMaterial color="#FEF3C7" roughness={0.95} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Entrance Foreground Boutique Lanterns, Welcome Easel & Floral Basket (flanking z=5.95 safely) */}
      <BoutiqueFloorLantern
        position={[-2.15, 0, 5.95]}
        scale={0.95}
        lightLevel={lightLevel}
        usePhysicalGlass={usePhysicalGlass}
        animatedLights={animatedLights}
        phase={0.4}
      />
      <BoutiqueFloorLantern
        position={[2.15, 0, 5.95]}
        scale={0.95}
        lightLevel={lightLevel}
        usePhysicalGlass={usePhysicalGlass}
        animatedLights={animatedLights}
        phase={1.9}
      />
      {/* Mini Welcome A-Frame Easel */}
      <group position={[-3.05, 0, 5.85]} rotation={[0, 0.35, 0]}>
        <RoundedBox args={[0.55, 0.85, 0.05]} radius={0.015} position={[0, 0.46, 0.06]} rotation={[-0.18, 0, 0]} castShadow>
          <meshStandardMaterial color="#D6B08C" roughness={0.72} />
        </RoundedBox>
        <RoundedBox args={[0.55, 0.85, 0.05]} radius={0.015} position={[0, 0.46, -0.14]} rotation={[0.18, 0, 0]} castShadow>
          <meshStandardMaterial color="#C89F72" roughness={0.75} />
        </RoundedBox>
        <mesh position={[0, 0.54, 0.088]} rotation={[-0.18, 0, 0]}>
          <planeGeometry args={[0.42, 0.56]} />
          <meshStandardMaterial color="#1C1626" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.62, 0.09]} rotation={[-0.18, 0, 0]}>
          <circleGeometry args={[0.085, 16]} />
          <meshStandardMaterial color="#FB923C" roughness={0.5} />
        </mesh>
      </group>
      {/* Front-Right Decorative Gift & Floral Basket */}
      <group position={[3.05, 0, 5.85]}>
        <mesh position={[0, 0.18, 0]} castShadow>
          <cylinderGeometry args={[0.25, 0.19, 0.36, 14]} />
          <meshStandardMaterial color="#D7B384" roughness={0.88} />
        </mesh>
        <mesh position={[-0.06, 0.42, 0.04]}>
          <sphereGeometry args={[0.11, 10, 8]} />
          <meshStandardMaterial color="#86EFAC" roughness={0.75} />
        </mesh>
        <mesh position={[0.08, 0.44, -0.04]}>
          <sphereGeometry args={[0.09, 10, 8]} />
          <meshStandardMaterial color="#FBCFE8" roughness={0.75} />
        </mesh>
      </group>

      {/* Sittable Cushioned Oak Stools tucked at Workbenches */}
      {STUDIO_STOOLS.map((stool) => (
        <CushionedStool key={stool.id} stool={stool} />
      ))}

      {/* 3 Sculptural Layered Olive/Citrus Trees in Remaining Corners (Front-Left changes with the season) */}
      <LushBotanicalPlant position={[-8.9, 0, -4.85]} scale={1.15} potColor="#FAF6F0" />
      <LushBotanicalPlant position={[8.65, 0, -4.6]} scale={1.1} potColor="#FAF6F0" />
      <LushBotanicalPlant position={[8.55, 0, 5.45]} scale={1.12} potColor="#FAF6F0" />

      {/* Seasonal decor. The bottom-left corner always holds something: it has a collider. */}
      {season === 'christmas' && <StudioChristmasDecor3D />}
      {season === 'tet' && <StudioTetDecor3D stage={getTetStage(dayKey)} />}
      {season === 'none' && <LushBotanicalPlant position={[-6.3, 0, 5.25]} scale={1.5} potColor="#FAF6F0" />}
    </group>
  );
});
