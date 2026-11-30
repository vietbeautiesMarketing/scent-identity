import { Canvas } from '@react-three/fiber';
import { Suspense } from 'react';
import { CameraRig } from './CameraRig';
import { WorkshopRoom } from './WorkshopRoom';

export function WorkshopCanvas() {
  return (
    <div className="fixed inset-0 w-full h-full">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 8.2, 10.2], fov: 40, near: 0.1, far: 60 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={['#FBF5EC']} />
        <fog attach="fog" args={['#FBF5EC', 18, 34]} />

        {/* Warm Sunlit Cozy Studio Lighting */}
        <ambientLight intensity={0.78} color="#FFF7ED" />
        <hemisphereLight args={['#FFFDF9', '#F5D0FE', 0.65]} />
        <directionalLight
          position={[-6, 10, 6]}
          intensity={1.25}
          color="#FFF3D6"
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-near={1}
          shadow-camera-far={26}
          shadow-camera-left={-9}
          shadow-camera-right={9}
          shadow-camera-top={9}
          shadow-camera-bottom={-9}
          shadow-bias={-0.0005}
        />
        <pointLight position={[0, 3.2, -2.5]} intensity={0.7} color="#FCE7F3" distance={10} />
        <pointLight position={[4.5, 2.8, 1.4]} intensity={0.65} color="#FEF3C7" distance={8} />

        <Suspense fallback={null}>
          <CameraRig />
          <WorkshopRoom />
        </Suspense>
      </Canvas>
    </div>
  );
}
