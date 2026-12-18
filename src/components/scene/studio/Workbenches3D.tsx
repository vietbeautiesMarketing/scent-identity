import { Html, RoundedBox } from '@react-three/drei';
import { ThreeEvent } from '@react-three/fiber';
import { memo, useEffect, useMemo, useRef } from 'react';
import { SCENT_NOTE_MAP } from '../../../data/scentNotes';
import { blendColorsHex } from '../../../engine/fragranceEngine';
import { motionBridge } from '../../../state/motionBridge';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { getTerrazzoTexture } from '../../../utils/studioTextures';
import { ReedDiffuser3D } from './ReedDiffuser3D';

function TabletopProps({ liquidColorHex }: { liquidColorHex: string }) {
  return (
    <group>
      {/* Glass Mixing Beaker */}
      <group position={[-0.78, 0.84, 0.28]}>
        <mesh position={[0, 0.09, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.07, 0.18, 16]} />
          <meshPhysicalMaterial
            color="#FFFFFF"
            roughness={0.08}
            clearcoat={1}
            clearcoatRoughness={0.05}
            reflectivity={1}
            envMapIntensity={1.5}
            transparent
            opacity={0.38}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0, 0.05, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 0.08, 14]} />
          <meshPhysicalMaterial color={liquidColorHex} roughness={0.15} transparent opacity={0.85} />
        </mesh>
      </group>

      {/* Ceramic Cup with Spare Reed Sticks */}
      <group position={[0.76, 0.84, -0.24]}>
        <mesh position={[0, 0.075, 0]} castShadow>
          <cylinderGeometry args={[0.065, 0.055, 0.15, 14]} />
          <meshStandardMaterial color="#F3D5DE" roughness={0.75} />
        </mesh>
        {[-0.12, 0, 0.12].map((ang, i) => (
          <mesh key={i} position={[ang * 0.2, 0.2, 0]} rotation={[0.06 * (i - 1), 0, ang]} castShadow>
            <cylinderGeometry args={[0.007, 0.007, 0.34, 6]} />
            <meshStandardMaterial color={i === 1 ? '#262335' : '#D7B384'} roughness={0.7} />
          </mesh>
        ))}
      </group>

      {/* Open Pastel Recipe Notebook + Miyako Blotter Test Strips */}
      <group position={[-0.45, 0.848, 0.35]} rotation={[0, 0.24, 0]}>
        <RoundedBox args={[0.26, 0.018, 0.18]} radius={0.006} castShadow>
          <meshStandardMaterial color="#262033" roughness={0.75} />
        </RoundedBox>
        <mesh position={[0, 0.012, 0]}>
          <boxGeometry args={[0.23, 0.006, 0.15]} />
          <meshStandardMaterial color="#FFFDF9" roughness={0.9} />
        </mesh>
        {/* Minimalist Blotter Strip Fan & Tray */}
        <group position={[0.18, 0.01, -0.05]} rotation={[0, -0.25, 0]}>
          <RoundedBox args={[0.08, 0.025, 0.08]} radius={0.008} castShadow>
            <meshStandardMaterial color="#FB923C" roughness={0.5} />
          </RoundedBox>
          {[-0.22, 0, 0.22].map((ang, i) => (
            <mesh key={i} position={[i * 0.014 - 0.014, 0.07, 0]} rotation={[0.15, 0, ang]} castShadow>
              <boxGeometry args={[0.014, 0.13, 0.004]} />
              <meshStandardMaterial color="#FFFDF9" roughness={0.92} />
            </mesh>
          ))}
        </group>
      </group>

      {/* Open Miyako Home Sample Tester Case on Bench Right Front */}
      <group position={[0.68, 0.848, 0.26]} rotation={[0, -0.32, 0]}>
        <RoundedBox args={[0.28, 0.045, 0.18]} radius={0.01} position={[0, 0.022, 0]} castShadow>
          <meshStandardMaterial color="#1C1626" roughness={0.62} />
        </RoundedBox>
        <RoundedBox args={[0.282, 0.012, 0.182]} radius={0.004} position={[0, 0.042, 0]}>
          <meshStandardMaterial color="#FB923C" roughness={0.45} />
        </RoundedBox>
        {[-0.08, 0, 0.08].map((vx, i) => (
          <mesh key={i} position={[vx, 0.07, 0]} castShadow>
            <cylinderGeometry args={[0.018, 0.018, 0.065, 12]} />
            <meshStandardMaterial color={i === 1 ? liquidColorHex : '#FFFDF9'} roughness={0.2} transparent opacity={0.88} />
          </mesh>
        ))}
      </group>

      {/* Warm Amber Jar Candle at Back-Left of Main Bench */}
      <group position={[-0.78, 0.84, -0.32]}>
        <mesh position={[0, 0.055, 0]} castShadow>
          <cylinderGeometry args={[0.055, 0.052, 0.11, 14]} />
          <meshStandardMaterial color="#B45309" roughness={0.25} transparent opacity={0.82} />
        </mesh>
        <mesh position={[0, 0.125, 0]}>
          <sphereGeometry args={[0.022, 8, 8]} />
          <meshStandardMaterial color="#FEF08A" emissive="#FB923C" emissiveIntensity={1.6} />
        </mesh>
      </group>

      {/* Mini Ceramic Brass Mortar & Pestle on Back-Center-Right */}
      <group position={[0.42, 0.84, -0.34]}>
        <mesh position={[0, 0.042, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.042, 0.085, 14]} />
          <meshStandardMaterial color="#FAF3E9" roughness={0.7} />
        </mesh>
        <mesh position={[0.02, 0.085, 0]} rotation={[0.2, 0, -0.45]}>
          <cylinderGeometry args={[0.014, 0.01, 0.11, 8]} />
          <meshStandardMaterial color="#D6B08C" roughness={0.65} />
        </mesh>
      </group>
    </group>
  );
}

function BotBenchProps({ seed = 0 }: { seed?: number }) {
  return (
    <group>
      {/* Open Formula Card + Gold Tray */}
      <group position={[-0.44, 0.798, 0.22]} rotation={[0, seed === 0 ? 0.2 : -0.18, 0]}>
        <RoundedBox args={[0.22, 0.014, 0.15]} radius={0.005} castShadow>
          <meshStandardMaterial color="#FFFDF9" roughness={0.85} />
        </RoundedBox>
        <mesh position={[0, 0.009, 0]}>
          <boxGeometry args={[0.16, 0.003, 0.02]} />
          <meshStandardMaterial color="#F97316" roughness={0.6} />
        </mesh>
      </group>
      {/* Two Sample Oil Bottles */}
      <mesh position={[0.42, 0.85, -0.2]} castShadow>
        <cylinderGeometry args={[0.036, 0.038, 0.11, 10]} />
        <meshStandardMaterial color={seed === 0 ? '#86EFAC' : '#FBCFE8'} roughness={0.3} />
      </mesh>
      <mesh position={[0.52, 0.84, -0.1]} castShadow>
        <cylinderGeometry args={[0.034, 0.036, 0.095, 10]} />
        <meshStandardMaterial color={seed === 0 ? '#FDE68A' : '#DDD6FE'} roughness={0.3} />
      </mesh>
      {/* Warm Tea-Light Candle */}
      <group position={[-0.45, 0.798, -0.02]}>
        <mesh position={[0, 0.03, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 0.06, 12]} />
          <meshStandardMaterial color="#1C1626" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.07, 0]}>
          <sphereGeometry args={[0.018, 8, 8]} />
          <meshStandardMaterial color="#FEF08A" emissive="#FB923C" emissiveIntensity={1.5} />
        </mesh>
      </group>
    </group>
  );
}

function Workbenches3DImpl() {
  const drops = useWorkshopStore((s) => s.drops);
  const design = useWorkshopStore((s) => s.design);
  const liveEvaluation = useWorkshopStore((s) => s.liveEvaluation);
  const bots = useWorkshopStore((s) => s.bots);
  const activeZone = useWorkshopStore((s) => s.activeZone);
  const nearbyZone = useWorkshopStore((s) => s.nearbyZone);
  const goToZone = useWorkshopStore((s) => s.goToZone);

  const terrazzoTex = useMemo(() => getTerrazzoTexture(), []);
  const playerBenchPos: [number, number, number] = [0, 0, -0.85];
  const dragRef = useRef<{ active: boolean; lastX: number }>({ active: false, lastX: 0 });

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (!dragRef.current.active) return;
      const dx = e.clientX - dragRef.current.lastX;
      dragRef.current.lastX = e.clientX;
      motionBridge.benchSpinY += dx * 0.015;
    };
    const onPointerUp = () => {
      if (dragRef.current.active) {
        dragRef.current.active = false;
        document.body.style.cursor = 'auto';
      }
    };
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  const handleBenchPointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (activeZone !== 'bench') return;
    e.stopPropagation();
    dragRef.current = { active: true, lastX: e.clientX };
    document.body.style.cursor = 'grabbing';
  };

  return (
    <group>
      {/* Main Local Player Reed Diffuser Workbench */}
      <group
        position={playerBenchPos}
        onPointerDown={handleBenchPointerDown}
        onClick={(e) => {
          if (activeZone !== 'bench') {
            e.stopPropagation();
            goToZone('bench');
          }
        }}
      >
        {/* Luxury Smoked Walnut-Plum Tabletop + Champagne-Gold Rim */}
        <RoundedBox args={[2.1, 0.12, 1.15]} radius={0.05} position={[0, 0.78, 0]} castShadow receiveShadow>
          <meshStandardMaterial
            map={terrazzoTex ?? undefined}
            color="#4A3A54"
            roughness={0.38}
            metalness={0.08}
          />
        </RoundedBox>
        <RoundedBox args={[2.14, 0.032, 1.19]} radius={0.015} position={[0, 0.725, 0]} castShadow>
          <meshStandardMaterial color="#E5B95C" roughness={0.28} metalness={0.78} />
        </RoundedBox>
        {/* Deep Espresso-Walnut Legs + Brass Foot Ferrules */}
        {[
          [-0.85, 0.39, -0.44],
          [0.85, 0.39, -0.44],
          [-0.85, 0.39, 0.44],
          [0.85, 0.39, 0.44],
        ].map((p, idx) => (
          <group key={idx}>
            <mesh position={p as [number, number, number]} castShadow>
              <cylinderGeometry args={[0.055, 0.045, 0.78, 12]} />
              <meshStandardMaterial color="#2D2136" roughness={0.55} />
            </mesh>
            <mesh position={[p[0], 0.06, p[2]]} castShadow>
              <cylinderGeometry args={[0.049, 0.047, 0.12, 12]} />
              <meshStandardMaterial color="#E5B95C" roughness={0.28} metalness={0.78} />
            </mesh>
          </group>
        ))}

        {/* Warm Apricot-Gold Tray Mat */}
        <RoundedBox args={[0.68, 0.03, 0.46]} radius={0.015} position={[0, 0.855, 0.02]} receiveShadow>
          <meshStandardMaterial color="#F6C58F" roughness={0.62} />
        </RoundedBox>

        {/* Tabletop Workshop Props */}
        <TabletopProps liquidColorHex={liveEvaluation.blendedColorHex} />

        {/* Live Customizable 3D Reed Diffuser on Player's Bench */}
        <ReedDiffuser3D
          design={design}
          liquidColorHex={liveEvaluation.blendedColorHex}
          secondaryColorHex={liveEvaluation.secondaryColorHex}
          position={[0, 0.87, 0.02]}
          scale={1.35}
          showParticles={drops.length > 0}
          useBenchSpin={activeZone === 'bench'}
          onPointerOver={() => {
            if (activeZone === 'bench') document.body.style.cursor = 'grab';
          }}
          onPointerOut={() => {
            if (!dragRef.current.active) document.body.style.cursor = 'auto';
          }}
        />

        {/* Selected Dropper Oil Bottles next to Diffuser */}
        {drops.slice(0, 3).map((drop, idx) => {
          const note = SCENT_NOTE_MAP[drop.noteId];
          if (!note) return null;
          const x = idx === 0 ? -0.58 : idx === 1 ? -0.74 : 0.58;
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

        {activeZone === 'roam' && nearbyZone === 'bench' && (
          <Html position={[0, 1.58, 0]} center zIndexRange={[5, 0]}>
            <button
              type="button"
              onClick={() => goToZone('bench')}
              className="whitespace-nowrap rounded-full bg-studio-ink/90 text-white px-3 py-1 text-[11px] font-bold shadow-md hover:bg-pink-500 transition"
            >
              Bàn Pha Chế Của Bạn
            </button>
          </Html>
        )}
      </group>

      {/* Bot Crafting Island 1 (aligned with padded OBSTACLES bot_bench_1 at [-4.4, -0.55]) */}
      <group position={[-4.4, 0, -0.55]}>
        <RoundedBox args={[1.45, 0.1, 0.92]} radius={0.04} position={[0, 0.74, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={terrazzoTex ?? undefined} color="#FAF3E9" roughness={0.55} />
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
        {/* Small ceramic reed holder + artisan props */}
        <mesh position={[-0.48, 0.85, -0.22]} castShadow>
          <cylinderGeometry args={[0.05, 0.045, 0.12, 12]} />
          <meshStandardMaterial color="#DCFCE7" roughness={0.75} />
        </mesh>
        <BotBenchProps seed={0} />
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

      {/* Bot Crafting Island 2 (aligned with padded OBSTACLES bot_bench_2 at [2.75, -0.1]) */}
      <group position={[2.75, 0, -0.1]}>
        <RoundedBox args={[1.45, 0.1, 0.92]} radius={0.04} position={[0, 0.74, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={terrazzoTex ?? undefined} color="#FAF3E9" roughness={0.55} />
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
        <mesh position={[0.46, 0.85, 0.2]} castShadow>
          <cylinderGeometry args={[0.05, 0.045, 0.12, 12]} />
          <meshStandardMaterial color="#EDE9FE" roughness={0.75} />
        </mesh>
        <BotBenchProps seed={1} />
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

// Memoised: re-renders only from its own store subscriptions, not when the room does.
export const Workbenches3D = memo(Workbenches3DImpl);
