import { Html, RoundedBox } from '@react-three/drei';
import { SCENT_NOTE_MAP } from '../../data/scentNotes';
import { blendColorsHex } from '../../engine/fragranceEngine';
import { useWorkshopStore } from '../../store/useWorkshopStore';
import { ReedDiffuser3D } from './ReedDiffuser3D';

export function Workbenches3D() {
  const drops = useWorkshopStore((s) => s.drops);
  const design = useWorkshopStore((s) => s.design);
  const liveEvaluation = useWorkshopStore((s) => s.liveEvaluation);
  const bots = useWorkshopStore((s) => s.bots);
  const activeZone = useWorkshopStore((s) => s.activeZone);
  const goToZone = useWorkshopStore((s) => s.goToZone);

  const playerBenchPos: [number, number, number] = [-0.7, 0, -0.05];

  return (
    <group>
      {/* Main Local Player Reed Diffuser Workbench */}
      <group
        position={playerBenchPos}
        onClick={(e) => {
          e.stopPropagation();
          goToZone('bench');
        }}
      >
        {/* Warm Terrazzo Tabletop */}
        <RoundedBox args={[2.1, 0.12, 1.15]} radius={0.05} position={[0, 0.78, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#FAF3E9" roughness={0.55} />
        </RoundedBox>
        {/* Soft Oak Legs */}
        {[
          [-0.85, 0.39, -0.44],
          [0.85, 0.39, -0.44],
          [-0.85, 0.39, 0.44],
          [0.85, 0.39, 0.44],
        ].map((p, idx) => (
          <mesh key={idx} position={p as [number, number, number]} castShadow>
            <cylinderGeometry args={[0.055, 0.045, 0.78, 12]} />
            <meshStandardMaterial color="#D7B384" roughness={0.72} />
          </mesh>
        ))}

        {/* Wooden Tray Mat */}
        <RoundedBox args={[0.68, 0.03, 0.46]} radius={0.015} position={[0, 0.855, 0.02]} receiveShadow>
          <meshStandardMaterial color="#E6CCA9" roughness={0.75} />
        </RoundedBox>

        {/* Live Customizable 3D Reed Diffuser on Player's Bench */}
        <ReedDiffuser3D
          design={design}
          liquidColorHex={liveEvaluation.blendedColorHex}
          secondaryColorHex={liveEvaluation.secondaryColorHex}
          position={[0, 0.87, 0.02]}
          scale={1.35}
          showParticles={drops.length > 0}
        />

        {/* Selected Dropper Oil Bottles next to Diffuser */}
        {drops.slice(0, 4).map((drop, idx) => {
          const note = SCENT_NOTE_MAP[drop.noteId];
          if (!note) return null;
          const x = idx < 2 ? -0.58 - idx * 0.16 : 0.56 + (idx - 2) * 0.16;
          const z = idx % 2 === 0 ? -0.15 : 0.16;
          return (
            <group key={drop.noteId} position={[x, 0.85, z]}>
              <mesh position={[0, 0.09, 0]} castShadow>
                <cylinderGeometry args={[0.05, 0.052, 0.17, 14]} />
                <meshPhysicalMaterial color={note.colorHex} roughness={0.22} />
              </mesh>
              <mesh position={[0, 0.195, 0]}>
                <cylinderGeometry args={[0.022, 0.024, 0.05, 10]} />
                <meshStandardMaterial color="#1E1B2E" />
              </mesh>
            </group>
          );
        })}

        {activeZone !== 'bench' && (
          <Html position={[0, 1.58, 0]} center distanceFactor={11} zIndexRange={[5, 0]}>
            <button
              type="button"
              onClick={() => goToZone('bench')}
              className="whitespace-nowrap rounded-full bg-studio-ink/90 text-white px-3 py-1 text-[11px] font-bold shadow-md hover:bg-pink-500 transition"
            >
              🧪 Bàn Pha Chế Của Bạn
            </button>
          </Html>
        )}
      </group>

      {/* Secondary Bot Crafting Island (gives the room authentic workshop bustle) */}
      <group position={[-2.9, 0, 1.15]}>
        <RoundedBox args={[1.45, 0.1, 0.92]} radius={0.04} position={[0, 0.74, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#F5EDE0" roughness={0.62} />
        </RoundedBox>
        {[
          [-0.58, 0.37, -0.34],
          [0.58, 0.37, -0.34],
          [-0.58, 0.37, 0.34],
          [0.58, 0.37, 0.34],
        ].map((p, idx) => (
          <mesh key={idx} position={p as [number, number, number]} castShadow>
            <cylinderGeometry args={[0.045, 0.04, 0.74, 10]} />
            <meshStandardMaterial color="#D7B384" roughness={0.75} />
          </mesh>
        ))}
        {bots[0] && (
          <ReedDiffuser3D
            design={bots[0].activeDesign}
            liquidColorHex={
              blendColorsHex(bots[0].heldNoteIds.map((id) => ({ noteId: id, drops: 2 }))).primary
            }
            position={[0, 0.8, 0]}
            scale={1.05}
            showParticles={bots[0].activity === 'crafting_diffuser'}
          />
        )}
      </group>

      <group position={[1.55, 0, 1.45]}>
        <RoundedBox args={[1.45, 0.1, 0.92]} radius={0.04} position={[0, 0.74, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#F5EDE0" roughness={0.62} />
        </RoundedBox>
        {[
          [-0.58, 0.37, -0.34],
          [0.58, 0.37, -0.34],
          [-0.58, 0.37, 0.34],
          [0.58, 0.37, 0.34],
        ].map((p, idx) => (
          <mesh key={idx} position={p as [number, number, number]} castShadow>
            <cylinderGeometry args={[0.045, 0.04, 0.74, 10]} />
            <meshStandardMaterial color="#D7B384" roughness={0.75} />
          </mesh>
        ))}
        {bots[1] && (
          <ReedDiffuser3D
            design={bots[1].activeDesign}
            liquidColorHex={
              blendColorsHex(bots[1].heldNoteIds.map((id) => ({ noteId: id, drops: 2 }))).primary
            }
            position={[0, 0.8, 0]}
            scale={1.05}
            showParticles={bots[1].activity === 'crafting_diffuser'}
          />
        )}
      </group>
    </group>
  );
}
