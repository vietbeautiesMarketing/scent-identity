import { Html, RoundedBox } from '@react-three/drei';
import { memo, useMemo, useState } from 'react';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { GRAPHICS_PRESETS } from '../../../utils/graphicsQuality';
import { getTerrazzoTexture } from '../../../utils/studioTextures';
import { ReedDiffuser3D } from './ReedDiffuser3D';

function ShowcaseTable3DImpl() {
  const showcaseItems = useWorkshopStore((s) => s.showcaseItems);
  const openShowcaseInspect = useWorkshopStore((s) => s.openShowcaseInspect);
  const activeZone = useWorkshopStore((s) => s.activeZone);
  const nearbyZone = useWorkshopStore((s) => s.nearbyZone);
  const goToZone = useWorkshopStore((s) => s.goToZone);
  const resolvedTier = useWorkshopStore((s) => s.resolvedGraphicsTier);
  const enableAmbientParticles = GRAPHICS_PRESETS[resolvedTier].enableAmbientParticles;

  const [hoveredItemId, setHoveredItemId] = useState<string | null>(null);
  const terrazzoTex = useMemo(() => getTerrazzoTexture(), []);

  const visibleItems = showcaseItems.slice(0, 6);

  return (
    <group position={[6.35, 0, 0.45]}>
      {/* Community Showcase Terrazzo-Topped Oak Table */}
      <RoundedBox
        args={[1.7, 0.14, 2.75]}
        radius={0.06}
        position={[0, 0.78, 0]}
        castShadow
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          goToZone('showcase');
        }}
      >
        <meshStandardMaterial map={terrazzoTex ?? undefined} color="#FAF3E9" roughness={0.52} />
      </RoundedBox>

      {/* Table Legs */}
      {[
        [-0.65, 0.39, -1.1],
        [0.65, 0.39, -1.1],
        [-0.65, 0.39, 1.1],
        [0.65, 0.39, 1.1],
      ].map((p, idx) => (
        <mesh key={idx} position={p as [number, number, number]} castShadow>
          <cylinderGeometry args={[0.055, 0.045, 0.78, 12]} />
          <meshStandardMaterial color="#CEAA7E" roughness={0.72} />
        </mesh>
      ))}

      {/* Center Display Riser + Botanical Ceramic Accent Vase + Brass Nameplate & Candles */}
      <RoundedBox args={[0.75, 0.1, 1.9]} radius={0.03} position={[0.12, 0.9, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#E5C8A3" roughness={0.7} />
      </RoundedBox>
      {/* Angled Brass Gallery Placard */}
      <RoundedBox
        args={[0.16, 0.08, 0.28]}
        radius={0.01}
        position={[-0.36, 0.89, 1.12]}
        rotation={[0, 0, -0.35]}
        castShadow
      >
        <meshStandardMaterial color="#E2BA5E" roughness={0.28} metalness={0.8} />
      </RoundedBox>
      {/* Warm Glowing Tea-Light Candles Flanking Display */}
      {[-1.18, 1.18].map((cz, ci) => (
        <group key={ci} position={[0.45, 0.85, cz]}>
          <mesh position={[0, 0.035, 0]} castShadow>
            <cylinderGeometry args={[0.045, 0.045, 0.07, 12]} />
            <meshStandardMaterial color="#B45309" roughness={0.25} transparent opacity={0.85} />
          </mesh>
          <mesh position={[0, 0.085, 0]}>
            <sphereGeometry args={[0.02, 8, 8]} />
            <meshStandardMaterial color="#FEF08A" emissive="#FB923C" emissiveIntensity={1.6} />
          </mesh>
        </group>
      ))}
      <group position={[-0.48, 0.85, -1.12]}>
        <mesh position={[0, 0.11, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.1, 0.22, 14]} />
          <meshStandardMaterial color="#FCE7F3" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.25, 0]}>
          <sphereGeometry args={[0.09, 10, 8]} />
          <meshStandardMaterial color="#86EFAC" roughness={0.7} />
        </mesh>
        <mesh position={[0.06, 0.31, 0.03]}>
          <sphereGeometry args={[0.065, 8, 8]} />
          <meshStandardMaterial color="#FBCFE8" roughness={0.7} />
        </mesh>
      </group>

      {activeZone === 'roam' && nearbyZone === 'showcase' && (
        <Html position={[0, 1.95, -1.2]} center zIndexRange={[5, 0]}>
          <button
            type="button"
            onClick={() => goToZone('showcase')}
            className="whitespace-nowrap rounded-full bg-white/95 px-3 py-1 text-xs font-extrabold text-studio-ink shadow-md border border-pink-200 hover:scale-105 transition"
          >
            Bàn Trưng Bày Chung ({showcaseItems.length})
          </button>
        </Html>
      )}

      {/* Placed Reed Diffusers (hover shows clean name pill; click opens Sniff/Inspect modal) */}
      {visibleItems.map((item, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const x = col === 0 ? -0.34 : 0.24;
        const y = col === 0 ? 0.85 : 0.95;
        const z = (row - 1) * 0.78;

        return (
          <ReedDiffuser3D
            key={item.id}
            design={item.design}
            liquidColorHex={item.evaluation.blendedColorHex}
            secondaryColorHex={item.evaluation.secondaryColorHex}
            position={[x, y, z]}
            scale={0.88}
            showParticles={enableAmbientParticles && idx < 3}
            showLabelOverlay={hoveredItemId === item.id}
            onPointerOver={() => {
              setHoveredItemId(item.id);
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              setHoveredItemId((curr) => (curr === item.id ? null : curr));
              document.body.style.cursor = 'auto';
            }}
            onClick={() => {
              goToZone('showcase');
              openShowcaseInspect(item.id);
            }}
          />
        );
      })}
    </group>
  );
}

// Memoised: re-renders only from its own store subscriptions, not when the room does.
export const ShowcaseTable3D = memo(ShowcaseTable3DImpl);
