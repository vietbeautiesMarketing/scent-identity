import { RoundedBox, Sparkles } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

function DoorWing3D({
  side,
  paneMatRef,
}: {
  side: 'left' | 'right';
  paneMatRef: React.MutableRefObject<THREE.MeshStandardMaterial | null>;
}) {
  const isLeft = side === 'left';
  const offsetX = isLeft ? 0.52 : -0.52;
  const handleX = isLeft ? 0.92 : -0.92;

  return (
    <group position={[offsetX, 0, 0]}>
      {/* Main Walnut-Plum Door Leaf */}
      <RoundedBox args={[1.03, 2.58, 0.09]} radius={0.025} castShadow receiveShadow>
        <meshStandardMaterial color="#3B293E" roughness={0.48} metalness={0.08} />
      </RoundedBox>

      {/* Champagne-Gold Outer Molding */}
      <RoundedBox args={[0.92, 2.42, 0.105]} radius={0.02}>
        <meshStandardMaterial color="#E5B95C" roughness={0.28} metalness={0.78} />
      </RoundedBox>
      <RoundedBox args={[0.86, 2.34, 0.112]} radius={0.018}>
        <meshStandardMaterial color="#322236" roughness={0.5} />
      </RoundedBox>

      {/* Glowing Frosted Glass Upper Window Pane */}
      <mesh position={[0, 0.34, 0]}>
        <boxGeometry args={[0.66, 1.18, 0.12]} />
        <meshStandardMaterial
          ref={paneMatRef}
          color="#FFFBEB"
          emissive="#FDE68A"
          emissiveIntensity={1.2}
          roughness={0.18}
        />
      </mesh>

      {/* Lower Sculpted Brass-Trimmed Inset Panel */}
      <RoundedBox args={[0.66, 0.62, 0.12]} radius={0.02} position={[0, -0.68, 0]}>
        <meshStandardMaterial color="#4A354E" roughness={0.45} />
      </RoundedBox>

      {/* Brass Door Handle */}
      <group position={[handleX - offsetX, -0.04, 0.08]}>
        <mesh>
          <cylinderGeometry args={[0.028, 0.028, 0.24, 12]} />
          <meshStandardMaterial color="#FDE68A" roughness={0.22} metalness={0.85} />
        </mesh>
        <mesh position={[0, 0, 0.035]}>
          <sphereGeometry args={[0.034, 10, 10]} />
          <meshStandardMaterial color="#E5B95C" roughness={0.22} metalness={0.85} />
        </mesh>
      </group>
    </group>
  );
}

const GOD_RAY_SPECS: {
  pos: [number, number, number];
  rot: [number, number, number];
  rTop: number;
  rBot: number;
  len: number;
}[] = [
  { pos: [0, 1.32, 0.7], rot: [Math.PI / 2, 0, 0], rTop: 0.5, rBot: 2.35, len: 4.8 },
  { pos: [-0.45, 1.5, 0.65], rot: [Math.PI / 2 - 0.12, 0.18, 0], rTop: 0.32, rBot: 1.55, len: 4.4 },
  { pos: [0.45, 1.5, 0.65], rot: [Math.PI / 2 - 0.12, -0.18, 0], rTop: 0.32, rBot: 1.55, len: 4.4 },
  { pos: [-0.25, 0.95, 0.65], rot: [Math.PI / 2 + 0.1, 0.12, 0], rTop: 0.28, rBot: 1.4, len: 4.1 },
  { pos: [0.25, 0.95, 0.65], rot: [Math.PI / 2 + 0.1, -0.12, 0], rTop: 0.28, rBot: 1.4, len: 4.1 },
];

function DoorPortalScene() {
  const startTimeRef = useRef<number | null>(null);
  const leftPivotRef = useRef<THREE.Group>(null);
  const rightPivotRef = useRef<THREE.Group>(null);
  const leftPaneRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const rightPaneRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const portalLightRef = useRef<THREE.PointLight>(null);
  const seamMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const rayMatRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([]);

  useFrame(({ camera, clock }) => {
    if (startTimeRef.current === null) {
      startTimeRef.current = clock.elapsedTime;
    }
    const elapsed = clock.elapsedTime - startTimeRef.current;

    // 0.0 -> 0.30s: intense seam & pane glow; 0.30 -> 1.35s: doors swing wide + camera glides in
    const openT = THREE.MathUtils.clamp((elapsed - 0.28) / 1.05, 0, 1);
    const easedOpen = 1 - Math.pow(1 - openT, 3);
    const seamT = THREE.MathUtils.clamp(elapsed / 0.35, 0, 1);

    if (leftPivotRef.current) {
      leftPivotRef.current.rotation.y = -easedOpen * 1.62;
    }
    if (rightPivotRef.current) {
      rightPivotRef.current.rotation.y = easedOpen * 1.62;
    }

    const paneGlow = 1.2 + seamT * 2.2 + easedOpen * 4.5;
    if (leftPaneRef.current) leftPaneRef.current.emissiveIntensity = paneGlow;
    if (rightPaneRef.current) rightPaneRef.current.emissiveIntensity = paneGlow;

    if (portalLightRef.current) {
      portalLightRef.current.intensity = 4 + seamT * 6 + easedOpen * 24;
    }

    if (seamMatRef.current) {
      seamMatRef.current.opacity = Math.min(1, 0.35 + seamT * 0.65);
    }

    for (let i = 0; i < rayMatRefs.current.length; i += 1) {
      const mat = rayMatRefs.current[i];
      if (!mat) continue;
      mat.opacity = 0.04 + easedOpen * (i === 0 ? 0.42 : 0.26);
    }

    const camT = THREE.MathUtils.clamp(elapsed / 1.42, 0, 1);
    const easedCam = camT * camT * (3 - 2 * camT);
    camera.position.set(0, 1.34, THREE.MathUtils.lerp(5.2, 0.4, easedCam));
    camera.lookAt(0, 1.32, -2.5);
  });

  return (
    <>
      <color attach="background" args={['#1C1426']} />
      <ambientLight intensity={0.55} color="#FFEAD5" />
      <directionalLight position={[2.5, 4.5, 5]} intensity={1.3} color="#FFF3DF" />

      {/* Ornate Miyako Home Arched Wall Surround */}
      <group position={[0, 0, 0]}>
        {/* Left & Right Cream Plaster Wall Flanking Doorway */}
        <mesh position={[-3.1, 2.0, -0.05]} receiveShadow>
          <boxGeometry args={[4.0, 4.4, 0.3]} />
          <meshStandardMaterial color="#F7EBDD" roughness={0.86} />
        </mesh>
        <mesh position={[3.1, 2.0, -0.05]} receiveShadow>
          <boxGeometry args={[4.0, 4.4, 0.3]} />
          <meshStandardMaterial color="#F7EBDD" roughness={0.86} />
        </mesh>
        {/* Top Arch Header Wall */}
        <mesh position={[0, 3.45, -0.05]}>
          <boxGeometry args={[2.6, 1.5, 0.3]} />
          <meshStandardMaterial color="#F7EBDD" roughness={0.86} />
        </mesh>

        {/* Walnut-Gold Architectural Pilasters & Champagne Arch Rim */}
        {[-1.22, 1.22].map((px, idx) => (
          <RoundedBox key={idx} args={[0.26, 2.75, 0.38]} radius={0.03} position={[px, 1.375, 0.02]}>
            <meshStandardMaterial color="#DFC3A2" roughness={0.62} />
          </RoundedBox>
        ))}
        <RoundedBox args={[2.76, 0.22, 0.42]} radius={0.03} position={[0, 2.72, 0.04]}>
          <meshStandardMaterial color="#E5B95C" roughness={0.3} metalness={0.76} />
        </RoundedBox>
        <mesh position={[0, 2.72, 0.08]}>
          <torusGeometry args={[1.18, 0.055, 10, 32, Math.PI]} />
          <meshStandardMaterial color="#E5B95C" roughness={0.28} metalness={0.78} />
        </mesh>
        {/* Crest Emblem above Door */}
        <mesh position={[0, 3.22, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.34, 0.34, 0.06, 24]} />
          <meshStandardMaterial color="#E5B95C" roughness={0.28} metalness={0.78} />
        </mesh>
        <mesh position={[0, 3.22, 0.18]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.28, 0.28, 0.04, 24]} />
          <meshStandardMaterial color="#FFFDF9" roughness={0.75} />
        </mesh>

        {/* Studio Floor Threshold */}
        <mesh position={[0, 0.02, 2.4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[12, 8]} />
          <meshStandardMaterial color="#EAD6BE" roughness={0.72} />
        </mesh>

        {/* Blinding Radiant Portal Core behind the Double Doors */}
        <mesh position={[0, 1.35, -0.55]}>
          <planeGeometry args={[3.4, 3.4]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>
        <mesh position={[0, 1.32, -0.02]}>
          <planeGeometry args={[0.14, 2.55]} />
          <meshBasicMaterial
            ref={seamMatRef}
            color="#FFFBEB"
            transparent
            opacity={0.4}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>

        <pointLight
          ref={portalLightRef}
          position={[0, 1.35, -0.25]}
          color="#FFFBEB"
          intensity={5}
          distance={14}
        />

        {/* Volumetric Golden God-Ray Cones Pouring Forward */}
        {GOD_RAY_SPECS.map((ray, i) => (
          <mesh key={i} position={ray.pos} rotation={ray.rot}>
            <cylinderGeometry args={[ray.rTop, ray.rBot, ray.len, 24, 1, true]} />
            <meshBasicMaterial
              ref={(el) => {
                rayMatRefs.current[i] = el;
              }}
              color={i === 0 ? '#FFFBEB' : '#FDE68A'}
              transparent
              opacity={0.05}
              side={THREE.DoubleSide}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        ))}

        {/* Golden Sparkles Floating Out of the Doorway */}
        <Sparkles
          count={90}
          scale={[3.8, 2.8, 3.5]}
          position={[0, 1.4, 1.4]}
          size={4.2}
          speed={1.2}
          color="#FEF08A"
        />

        {/* Hinged Left & Right 3D Double Doors */}
        <group ref={leftPivotRef} position={[-1.06, 1.31, 0]}>
          <DoorWing3D side="left" paneMatRef={leftPaneRef} />
        </group>
        <group ref={rightPivotRef} position={[1.06, 1.31, 0]}>
          <DoorWing3D side="right" paneMatRef={rightPaneRef} />
        </group>
      </group>
    </>
  );
}

export function StudioDoorCinematic3D() {
  const flashRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLParagraphElement>(null);
  const [showCanvas, setShowCanvas] = useState(true);

  useEffect(() => {
    const startMs = performance.now();
    let canvasHidden = false;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsedSec = (now - startMs) / 1000;

      if (elapsedSec >= 1.5 && !canvasHidden) {
        canvasHidden = true;
        setShowCanvas(false);
      }

      if (flashRef.current) {
        let opacity = 0;
        if (elapsedSec < 0.35) {
          opacity = (elapsedSec / 0.35) * 0.08;
        } else if (elapsedSec < 1.35) {
          const p = (elapsedSec - 0.35) / 1.0;
          opacity = 0.08 + p * p * 0.92;
        } else if (elapsedSec < 1.6) {
          opacity = 1;
        } else {
          const fadeT = THREE.MathUtils.clamp((elapsedSec - 1.6) / 0.75, 0, 1);
          opacity = 1 - fadeT * fadeT;
        }
        flashRef.current.style.opacity = opacity.toFixed(3);
      }

      if (captionRef.current) {
        const capOpacity =
          elapsedSec < 1.55
            ? Math.min(1, elapsedSec / 0.3)
            : Math.max(0, 1 - (elapsedSec - 1.55) / 0.45);
        captionRef.current.style.opacity = capOpacity.toFixed(3);
      }

      if (elapsedSec < 2.4) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-auto fixed inset-0 z-[70] overflow-hidden flex items-center justify-center"
    >
      {showCanvas && (
        <div className="absolute inset-0 bg-[#1C1426]">
          <Canvas
            dpr={[1, 1.5]}
            camera={{ position: [0, 1.34, 5.2], fov: 42, near: 0.1, far: 40 }}
            gl={{
              antialias: true,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.25,
            }}
          >
            <DoorPortalScene />
          </Canvas>
        </div>
      )}

      {/* Blinding Screen-Space White-Gold Bloom Layer */}
      <div
        ref={flashRef}
        className="pointer-events-none absolute inset-0"
        style={{
          opacity: 0,
          background:
            'radial-gradient(circle at 50% 50%, #FFFFFF 0%, #FFFDF5 45%, #FEF3C7 80%, #FDE68A 100%)',
        }}
      />

      {/* Glowing Center Caption */}
      <p
        ref={captionRef}
        className="pointer-events-none relative z-10 rounded-full bg-white/85 px-5 py-2 text-xs sm:text-sm font-black uppercase tracking-wider text-[#9A3412] shadow-lg border border-amber-200"
      >
        ✨ Đang mở cánh cửa Miyako Home Studio...
      </p>
    </div>
  );
}
