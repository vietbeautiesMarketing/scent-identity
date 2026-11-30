import { Html, RoundedBox } from '@react-three/drei';
import { useWorkshopStore } from '../../store/useWorkshopStore';
import { ReedDiffuser3D } from './ReedDiffuser3D';

export function ShowcaseTable3D() {
  const showcaseItems = useWorkshopStore((s) => s.showcaseItems);
  const openShowcaseInspect = useWorkshopStore((s) => s.openShowcaseInspect);
  const goToZone = useWorkshopStore((s) => s.goToZone);

  const visibleItems = showcaseItems.slice(0, 6);

  return (
    <group position={[4.55, 0, 1.35]}>
      {/* Community Showcase Oak Table */}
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
        <meshStandardMaterial color="#F3E6D3" roughness={0.6} />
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

      {/* Center Display Riser */}
      <RoundedBox args={[0.75, 0.1, 1.9]} radius={0.03} position={[0.12, 0.9, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#E5C8A3" roughness={0.7} />
      </RoundedBox>

      <Html position={[0, 1.95, -1.2]} center distanceFactor={11} zIndexRange={[5, 0]}>
        <button
          type="button"
          onClick={() => goToZone('showcase')}
          className="whitespace-nowrap rounded-full bg-white/95 px-3 py-1 text-xs font-extrabold text-studio-ink shadow-md border border-pink-200 hover:scale-105 transition"
        >
          ✨ Bàn Trưng Bày Chung ({showcaseItems.length})
        </button>
      </Html>

      {/* Placed Reed Diffusers (clickable to sniff & inspect) */}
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
            showParticles={idx < 3}
            showLabelOverlay={true}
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
