import { ContactShadows } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Suspense } from 'react';
import * as THREE from 'three';
import { CameraRig } from './CameraRig';
import { CityBackdrop3D } from './CityBackdrop3D';
import { WorkshopRoom } from './WorkshopRoom';

export function WorkshopCanvas() {
  return (
    <div className="fixed inset-0 w-full h-full">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 8.6, 10.6], fov: 40, near: 0.1, far: 95 }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
      >
        <color attach="background" args={['#FAF2E8']} />
        <fog attach="fog" args={['#FAF2E8', 24, 54]} />

        {/* Warm Sunlit Cozy Studio Lighting */}
        <ambientLight intensity={0.74} color="#FFF7ED" />
        <hemisphereLight args={['#FFFDF9', '#F5D0FE', 0.65]} />
        <directionalLight
          position={[-6, 10, 6]}
          intensity={1.32}
          color="#FFF3D6"
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-near={1}
          shadow-camera-far={26}
          shadow-camera-left={-9}
          shadow-camera-right={9}
          shadow-camera-top={9}
          shadow-camera-bottom={-9}
          shadow-bias={-0.0004}
        />
        <pointLight position={[0, 3.2, -2.5]} intensity={0.75} color="#FCE7F3" distance={10} />
        <pointLight position={[4.85, 2.8, 1.25]} intensity={0.65} color="#FEF3C7" distance={8} />

        <Suspense fallback={null}>
          <CameraRig />
          <CityBackdrop3D />
          <WorkshopRoom />
          <ContactShadows
            position={[0, 0.012, 0]}
            opacity={0.26}
            scale={17}
            blur={2.1}
            far={4}
            resolution={512}
            color="#3B2F4A"
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
