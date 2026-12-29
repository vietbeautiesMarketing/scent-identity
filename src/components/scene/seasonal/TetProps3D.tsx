import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

/** Red silk lantern. Every part is static, so StaticInstancer batches a row into a few draws. */
export function RedLantern3D({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.27, 0]}>
        <cylinderGeometry args={[0.006, 0.006, 0.22, 4]} />
        <meshStandardMaterial color="#8A5A2B" roughness={0.8} />
      </mesh>
      <mesh scale={[1, 0.86, 1]}>
        <sphereGeometry args={[0.18, 16, 12]} />
        <meshStandardMaterial color="#E11D1D" emissive="#C81E1E" emissiveIntensity={0.55} roughness={0.55} />
      </mesh>
      {[0.15, -0.15].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[0.085, 0.085, 0.035, 12]} />
          <meshStandardMaterial color="#E5B95C" roughness={0.32} metalness={0.7} />
        </mesh>
      ))}
      <mesh position={[0, -0.26, 0]}>
        <cylinderGeometry args={[0.012, 0.032, 0.19, 6]} />
        <meshStandardMaterial color="#F2B632" roughness={0.75} />
      </mesh>
    </group>
  );
}

/** Red paper scroll with one word per line, gold on red. */
export function CoupletScroll3D({
  text,
  position,
  scale = 1,
}: {
  text: string;
  position: [number, number, number];
  scale?: number;
}) {
  const texture = useMemo(() => {
    const words = text.split(' ');
    const canvas = document.createElement('canvas');
    canvas.width = 160;
    canvas.height = 800;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#B91C1C';
    ctx.fillRect(0, 0, 160, 800);
    ctx.strokeStyle = '#F2C75C';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, 140, 780);
    ctx.fillStyle = '#FFE08A';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 50px Georgia, "Times New Roman", serif';
    const step = 740 / words.length;
    words.forEach((w, i) => ctx.fillText(w, 80, 30 + step * (i + 0.5), 130));
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [text]);
  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <group position={position} scale={scale}>
      <mesh>
        <boxGeometry args={[0.36, 1.8, 0.02]} />
        <meshStandardMaterial map={texture} roughness={0.8} />
      </mesh>
      {[0.92, -0.92].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.028, 0.028, 0.46, 8]} />
          <meshStandardMaterial color="#E5B95C" roughness={0.32} metalness={0.7} />
        </mesh>
      ))}
    </group>
  );
}

/** Red envelope hanging from a branch; local +Z faces out. */
export function LixiEnvelope3D({
  position,
  rotation,
}: {
  position: [number, number, number];
  rotation: [number, number, number];
}) {
  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <boxGeometry args={[0.1, 0.16, 0.012]} />
        <meshStandardMaterial color="#E11D1D" emissive="#B91C1C" emissiveIntensity={0.35} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.01, 0.008]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.04, 0.04, 0.006]} />
        <meshStandardMaterial color="#FFD45E" roughness={0.35} metalness={0.5} />
      </mesh>
    </group>
  );
}

/** Square bánh chưng wrapped in dong leaves and tied with bamboo strings. */
export function BanhChung3D({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.055, 0]} castShadow>
        <boxGeometry args={[0.27, 0.11, 0.27]} />
        <meshStandardMaterial color="#4C7A34" roughness={0.75} />
      </mesh>
      {[-0.055, 0.055].map((o) => (
        <group key={o}>
          <mesh position={[o, 0.055, 0]}>
            <boxGeometry args={[0.012, 0.118, 0.278]} />
            <meshStandardMaterial color="#E9D9A0" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.055, o]} rotation={[0, Math.PI / 2, 0]}>
            <boxGeometry args={[0.012, 0.118, 0.278]} />
            <meshStandardMaterial color="#E9D9A0" roughness={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Five-fruit tray: bananas, pomelo, mandarins, dragon fruit and kumquats. */
export function FruitTray3D({ position }: { position: [number, number, number] }) {
  const ball = (p: [number, number, number], r: number, color: string, key: string) => (
    <mesh key={key} position={p} castShadow>
      <sphereGeometry args={[r, 14, 12]} />
      <meshStandardMaterial color={color} roughness={0.55} />
    </mesh>
  );
  return (
    <group position={position}>
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.1, 0.13, 0.06, 16]} />
        <meshStandardMaterial color="#B91C1C" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.075, 0]}>
        <cylinderGeometry args={[0.25, 0.18, 0.035, 20]} />
        <meshStandardMaterial color="#E5B95C" roughness={0.32} metalness={0.7} />
      </mesh>
      {[-0.5, -0.25, 0, 0.25, 0.5].map((a) => (
        <mesh key={a} position={[a * 0.22, 0.24, -0.06]} rotation={[0.35, a, Math.PI + 0.5 - a]} castShadow>
          <torusGeometry args={[0.13, 0.026, 6, 10, 1.9]} />
          <meshStandardMaterial color="#8DB33A" roughness={0.65} />
        </mesh>
      ))}
      {ball([0, 0.2, 0.03], 0.1, '#D6D94C', 'pomelo')}
      {ball([-0.14, 0.145, 0.08], 0.058, '#F97316', 'm1')}
      {ball([0.13, 0.145, 0.1], 0.058, '#F97316', 'm2')}
      {ball([0.01, 0.13, 0.17], 0.045, '#FBBF24', 'k1')}
      <mesh position={[0.17, 0.165, -0.03]} rotation={[0, 0, 0.5]} scale={[1, 1.3, 1]} castShadow>
        <sphereGeometry args={[0.062, 12, 10]} />
        <meshStandardMaterial color="#E0457B" roughness={0.5} />
      </mesh>
    </group>
  );
}

export function Watermelon3D({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.2, 0]} scale={[1, 0.92, 1]} castShadow>
        <sphereGeometry args={[0.21, 18, 14]} />
        <meshStandardMaterial color="#2F6B34" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.21, 0.206]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.13, 0.13, 0.012]} />
        <meshStandardMaterial color="#DC2626" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.21, 0.212]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.055, 0.055, 0.012]} />
        <meshStandardMaterial color="#FFD45E" roughness={0.4} metalness={0.4} />
      </mesh>
    </group>
  );
}
