import { Html, RoundedBox } from '@react-three/drei';
import { memo } from 'react';
import { SCENT_NOTES } from '../../../data/scentNotes';
import { MAIN_FAMILIES } from '../../../data/wheelConfig';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { GRAPHICS_PRESETS } from '../../../utils/graphicsQuality';
import { ScentNote } from '../../../types/fragrance';

function ShelfBottle3D({
  note,
  position,
  isSelected,
  isHighlighted,
  isHovered,
  usePhysicalGlass,
  onHover,
  onSelect,
}: {
  note: ScentNote;
  position: [number, number, number];
  isSelected: boolean;
  isHighlighted: boolean;
  isHovered: boolean;
  usePhysicalGlass: boolean;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
}) {
  const scale = isHovered ? 1.24 : isSelected ? 1.14 : 1;

  return (
    <group
      position={[position[0], position[1] + (isSelected ? 0.05 : 0), position[2]]}
      scale={scale}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover(note.id);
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
}

export const FragranceShelf3D = memo(function FragranceShelf3D() {
  const drops = useWorkshopStore((s) => s.drops);
  const selectedFamilyFilter = useWorkshopStore((s) => s.selectedFamilyFilter);
  const selectedSubfamilyFilter = useWorkshopStore((s) => s.selectedSubfamilyFilter);
  const selectedLayerFilter = useWorkshopStore((s) => s.selectedLayerFilter);
  const hoveredNoteId = useWorkshopStore((s) => s.hoveredNoteId);
  const setHoveredNoteId = useWorkshopStore((s) => s.setHoveredNoteId);
  const toggleNoteOnTray = useWorkshopStore((s) => s.toggleNoteOnTray);
  const activeZone = useWorkshopStore((s) => s.activeZone);
  const goToZone = useWorkshopStore((s) => s.goToZone);
  const resolvedTier = useWorkshopStore((s) => s.resolvedGraphicsTier);
  const usePhysicalGlass = GRAPHICS_PRESETS[resolvedTier].usePhysicalGlass;

  const selectedIds = new Set(drops.map((d) => d.noteId));

  return (
    <group position={[0, 0, -5.15]}>
      {MAIN_FAMILIES.map((family) => {
        const bayNotes = SCENT_NOTES.filter((n) => n.family === family.id);
        return (
          <group
            key={family.id}
            position={[family.shelfX, 0, 0]}
            onClick={(e) => {
              e.stopPropagation();
              goToZone('shelf');
            }}
          >
            {/* Pastel Arch Cabinet Backing + Semicircular Arch Dome + Warm Under-Shelf LEDs */}
            <RoundedBox args={[3.15, 2.7, 0.48]} radius={0.08} position={[0, 1.35, -0.25]} receiveShadow>
              <meshStandardMaterial color={family.pastelBgHex} roughness={0.85} />
            </RoundedBox>
            <mesh position={[0, 2.7, -0.25]} rotation={[Math.PI / 2, 0, 0]} receiveShadow>
              <cylinderGeometry args={[1.575, 1.575, 0.48, 28, 1, false, Math.PI / 2, Math.PI]} />
              <meshStandardMaterial color={family.pastelBgHex} roughness={0.85} />
            </mesh>

            {/* Lower White-and-Oak Drawer Cabinet under each Arch */}
            <RoundedBox args={[3.15, 0.48, 0.62]} radius={0.03} position={[0, 0.24, -0.04]} castShadow receiveShadow>
              <meshStandardMaterial color="#FAF3E9" roughness={0.78} />
            </RoundedBox>
            <RoundedBox args={[3.26, 0.08, 0.68]} radius={0.03} position={[0, 0.5, -0.04]} castShadow receiveShadow>
              <meshStandardMaterial color="#DFC3A2" roughness={0.72} />
            </RoundedBox>
            {[-0.75, 0.75].map((dx, i) => (
              <group key={i} position={[dx, 0.24, 0.28]}>
                <RoundedBox args={[1.34, 0.34, 0.03]} radius={0.015}>
                  <meshStandardMaterial color="#FFFDF9" roughness={0.75} />
                </RoundedBox>
                <mesh position={[0, 0, 0.025]}>
                  <sphereGeometry args={[0.035, 10, 8]} />
                  <meshStandardMaterial color="#E5B95C" roughness={0.3} metalness={0.65} />
                </mesh>
              </group>
            ))}

            {/* Hanging Brass Pendant Globe Lamp in front of Arch */}
            <group position={[0, 4.12, 0.55]}>
              <mesh position={[0, 0.32, 0]}>
                <cylinderGeometry args={[0.012, 0.012, 0.65, 8]} />
                <meshStandardMaterial color="#E5B95C" roughness={0.3} metalness={0.7} />
              </mesh>
              <mesh position={[0, 0, 0]}>
                <sphereGeometry args={[0.14, 14, 12]} />
                <meshStandardMaterial
                  color="#FFF9E6"
                  emissive="#FDE68A"
                  emissiveIntensity={0.85}
                  roughness={0.2}
                />
              </mesh>
            </group>

            {/* Two Oak Shelves + Warm LED Strip Accent inside each Arch */}
            <RoundedBox args={[2.9, 0.1, 0.56]} radius={0.03} position={[0, 0.92, -0.02]} castShadow receiveShadow>
              <meshStandardMaterial color="#E6CCA9" roughness={0.72} />
            </RoundedBox>
            <mesh position={[0, 0.86, 0.14]}>
              <boxGeometry args={[2.7, 0.02, 0.04]} />
              <meshBasicMaterial color="#FEF9C3" />
            </mesh>
            <RoundedBox args={[2.9, 0.1, 0.56]} radius={0.03} position={[0, 1.88, -0.02]} castShadow receiveShadow>
              <meshStandardMaterial color="#E6CCA9" roughness={0.72} />
            </RoundedBox>
            <mesh position={[0, 1.82, 0.14]}>
              <boxGeometry args={[2.7, 0.02, 0.04]} />
              <meshBasicMaterial color="#FEF9C3" />
            </mesh>

            {/* Mini Ceramic Bud Vase Accent at Shelf Side */}
            <mesh position={[1.22, 2.02, -0.08]} castShadow>
              <cylinderGeometry args={[0.045, 0.06, 0.16, 12]} />
              <meshStandardMaterial color="#FFFDF9" roughness={0.75} />
            </mesh>

            {/* Family Header Badge (hidden while shelf/bench modals are open) */}
            {activeZone === 'roam' && (
              <Html position={[0, 3.16, 0.05]} center zIndexRange={[5, 0]}>
                <button
                  type="button"
                  onClick={() => goToZone('shelf')}
                  className="whitespace-nowrap rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-extrabold text-studio-ink shadow-sm border border-stone-200/80 hover:scale-105 transition"
                >
                  {family.emoji} {family.labelVi} ({family.labelEn})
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
                  position={[bx, by, bz]}
                  isSelected={selectedIds.has(note.id)}
                  isHighlighted={matchesFilter}
                  isHovered={hoveredNoteId === note.id}
                  usePhysicalGlass={usePhysicalGlass}
                  onHover={setHoveredNoteId}
                  onSelect={(id) => {
                    goToZone('shelf');
                    toggleNoteOnTray(id);
                  }}
                />
              );
            })}
          </group>
        );
      })}
    </group>
  );
});
