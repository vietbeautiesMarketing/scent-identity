import { Html, RoundedBox } from '@react-three/drei';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useWorkshopStore } from '../../store/useWorkshopStore';
import { Avatar3D } from './Avatar3D';
import { FragranceShelf3D } from './FragranceShelf3D';
import { ShowcaseTable3D } from './ShowcaseTable3D';
import { Workbenches3D } from './Workbenches3D';

function PottedPlant({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.24, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.18, 0.48, 16]} />
        <meshStandardMaterial color="#E6CCB2" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.52, 0]} castShadow>
        <sphereGeometry args={[0.32, 14, 12]} />
        <meshStandardMaterial color="#86EFAC" roughness={0.7} />
      </mesh>
      <mesh position={[0.16, 0.68, 0.08]} castShadow>
        <sphereGeometry args={[0.22, 12, 10]} />
        <meshStandardMaterial color="#4ADE80" roughness={0.7} />
      </mesh>
      <mesh position={[-0.14, 0.65, -0.06]} castShadow>
        <sphereGeometry args={[0.2, 12, 10]} />
        <meshStandardMaterial color="#6EE7B7" roughness={0.7} />
      </mesh>
    </group>
  );
}

export function WorkshopRoom() {
  const playerName = useWorkshopStore((s) => s.playerName);
  const playerOutfitHex = useWorkshopStore((s) => s.playerOutfitHex);
  const playerAccessory = useWorkshopStore((s) => s.playerAccessory);
  const playerPosition = useWorkshopStore((s) => s.playerPosition);
  const playerTarget = useWorkshopStore((s) => s.playerTarget);
  const setPlayerPosition = useWorkshopStore((s) => s.setPlayerPosition);
  const setPlayerTarget = useWorkshopStore((s) => s.setPlayerTarget);
  const drops = useWorkshopStore((s) => s.drops);
  const bots = useWorkshopStore((s) => s.bots);
  const openShowcaseInspect = useWorkshopStore((s) => s.openShowcaseInspect);
  const activeZone = useWorkshopStore((s) => s.activeZone);

  const keysPressed = useRef<Record<string, boolean>>({});
  const playerPosRef = useRef(new THREE.Vector3(...playerPosition));
  const playerRotRef = useRef(0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement &&
        ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)
      ) {
        return;
      }
      keysPressed.current[e.key.toLowerCase()] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysPressed.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);
    const speed = 3.2;

    const k = keysPressed.current;
    let mx = 0;
    let mz = 0;
    if (k['w'] || k['arrowup']) mz -= 1;
    if (k['s'] || k['arrowdown']) mz += 1;
    if (k['a'] || k['arrowleft']) mx -= 1;
    if (k['d'] || k['arrowright']) mx += 1;

    if (mx !== 0 || mz !== 0) {
      const len = Math.hypot(mx, mz);
      mx /= len;
      mz /= len;
      const nx = THREE.MathUtils.clamp(playerPosRef.current.x + mx * speed * dt, -6.4, 6.2);
      const nz = THREE.MathUtils.clamp(playerPosRef.current.z + mz * speed * dt, -2.5, 3.6);
      playerPosRef.current.set(nx, 0, nz);
      playerRotRef.current = Math.atan2(mx, mz);
      setPlayerTarget([nx, 0, nz]);
      setPlayerPosition([nx, 0, nz]);
      return;
    }

    // Move toward click-to-walk target
    const targetVec = new THREE.Vector3(playerTarget[0], 0, playerTarget[2]);
    const diff = targetVec.clone().sub(playerPosRef.current);
    const dist = diff.length();
    if (dist > 0.08) {
      const step = Math.min(dist, speed * dt);
      diff.normalize();
      playerPosRef.current.addScaledVector(diff, step);
      playerRotRef.current = Math.atan2(diff.x, diff.z);
      setPlayerPosition([
        playerPosRef.current.x,
        0,
        playerPosRef.current.z,
      ]);
    }
  });

  const handleFloorClick = (e: ThreeEvent<MouseEvent>) => {
    if (activeZone !== 'roam') return;
    e.stopPropagation();
    const nx = THREE.MathUtils.clamp(e.point.x, -6.4, 6.2);
    const nz = THREE.MathUtils.clamp(e.point.z, -2.5, 3.6);
    setPlayerTarget([nx, 0, nz]);
  };

  return (
    <group>
      {/* Warm Cream Wood Studio Floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        receiveShadow
        onClick={handleFloorClick}
      >
        <planeGeometry args={[16, 10]} />
        <meshStandardMaterial color="#F7EFE4" roughness={0.85} />
      </mesh>

      {/* Soft Pastel Studio Rug */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.6, 0.008, 0.9]} receiveShadow onClick={handleFloorClick}>
        <circleGeometry args={[2.5, 48]} />
        <meshStandardMaterial color="#FCE7F3" roughness={0.95} />
      </mesh>

      {/* Click-to-walk Target Indicator */}
      {activeZone === 'roam' && (
        <mesh position={[playerTarget[0], 0.018, playerTarget[2]]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.16, 0.24, 24]} />
          <meshBasicMaterial color="#A78BFA" transparent opacity={0.55} />
        </mesh>
      )}

      {/* Back & Left Studio Walls */}
      <RoundedBox args={[16, 4.4, 0.28]} radius={0.04} position={[0, 2.2, -4.5]} receiveShadow>
        <meshStandardMaterial color="#FFFDF9" roughness={0.9} />
      </RoundedBox>
      <RoundedBox args={[0.28, 4.4, 10]} radius={0.04} position={[-7.85, 2.2, 0]} receiveShadow>
        <meshStandardMaterial color="#FAF3EA" roughness={0.9} />
      </RoundedBox>

      {/* Sunlit Arched Window on Left Wall */}
      <group position={[-7.68, 2.2, -0.8]}>
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[2.2, 2.2]} />
          <meshBasicMaterial color="#FFFBEB" />
        </mesh>
        {/* Warm Sunlight Patch on Floor */}
        <mesh position={[2.6, -2.18, 0.6]} rotation={[-Math.PI / 2, 0, 0.15]}>
          <planeGeometry args={[3.4, 2.4]} />
          <meshBasicMaterial color="#FEF9C3" transparent opacity={0.28} />
        </mesh>
      </group>

      {/* Studio Brand Neon-Pastel Header on Back Wall */}
      <Html position={[0, 3.88, -4.2]} center distanceFactor={14} zIndexRange={[2, 0]}>
        <div className="pointer-events-none whitespace-nowrap rounded-full bg-white/95 px-5 py-1.5 text-sm font-extrabold tracking-wide text-studio-ink shadow-md border border-pink-200/90">
          ✨ SCENT IDENTITY • REED DIFFUSER WORKSHOP
        </div>
      </Html>

      {/* Decorative Studio Plants */}
      <PottedPlant position={[-6.8, 0, -3.5]} scale={1.15} />
      <PottedPlant position={[6.7, 0, -3.4]} scale={1.0} />
      <PottedPlant position={[-6.7, 0, 3.2]} scale={0.95} />

      {/* 4-Bay Arched Fragrance Shelf */}
      <FragranceShelf3D />

      {/* Crafting Workbenches */}
      <Workbenches3D />

      {/* Community Showcase Table */}
      <ShowcaseTable3D />

      {/* Local Player Avatar */}
      <Avatar3D
        displayName={playerName}
        avatar={{
          skinHex: '#FDE4CF',
          outfitHex: playerOutfitHex,
          hairHex: '#2C253E',
          accessory: playerAccessory,
          badgeEmoji: '✨',
        }}
        position={playerPosition}
        targetPosition={playerTarget}
        rotationY={playerRotRef.current}
        heldNoteIds={drops.map((d) => d.noteId)}
        isLocalPlayer={true}
      />

      {/* 4 Autonomous Gen Z Bots */}
      {bots.map((bot) => (
        <Avatar3D
          key={bot.id}
          displayName={bot.displayName}
          avatar={bot.avatar}
          position={bot.position}
          targetPosition={bot.targetPosition}
          rotationY={bot.rotationY}
          heldNoteIds={bot.heldNoteIds}
          bubble={bot.bubble}
          onClick={() => {
            if (bot.latestDiffuserId) {
              openShowcaseInspect(bot.latestDiffuserId);
            }
          }}
        />
      ))}
    </group>
  );
}
