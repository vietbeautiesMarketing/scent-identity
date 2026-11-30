import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { motionBridge } from '../../state/motionBridge';
import { StationZone, useWorkshopStore } from '../../store/useWorkshopStore';

const ZONE_CAMERA: Record<
  StationZone,
  { pos: [number, number, number]; look: [number, number, number] }
> = {
  roam: { pos: [0, 8.6, 10.6], look: [0, 0.85, -0.35] },
  // Frame the shelf slightly left-of-center so the right-side ShelfBrowserDrawer never blocks bottles
  shelf: { pos: [1.5, 2.55, 4.6], look: [1.5, 1.45, -3.9] },
  // Frame the Reed Diffuser cleanly on the left-center beside the right-side CraftingBenchPanel
  bench: { pos: [-0.2, 1.88, 2.05], look: [0.35, 1.15, -0.05] },
  // Frame the Showcase Table on the left-center beside the right-side ShowcaseSidebar
  showcase: { pos: [2.4, 2.55, 3.85], look: [5.5, 1.05, 1.25] },
};

export function CameraRig() {
  const activeZone = useWorkshopStore((s) => s.activeZone);
  const { camera, gl } = useThree();

  const currentLook = useRef(new THREE.Vector3(0, 0.85, -0.35));
  const roamZoomRef = useRef(1.0);

  useEffect(() => {
    const dom = gl.domElement;
    const onWheel = (e: WheelEvent) => {
      if (useWorkshopStore.getState().activeZone !== 'roam') return;
      roamZoomRef.current = THREE.MathUtils.clamp(
        roamZoomRef.current + e.deltaY * 0.00055,
        0.78,
        1.22
      );
    };
    dom.addEventListener('wheel', onWheel, { passive: true });
    return () => dom.removeEventListener('wheel', onWheel);
  }, [gl]);

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);
    const preset = ZONE_CAMERA[activeZone];

    const targetPos = new THREE.Vector3(...preset.pos);
    const targetLook = new THREE.Vector3(...preset.look);

    if (activeZone === 'roam') {
      const px = motionBridge.playerPos[0];
      const pz = motionBridge.playerPos[2];
      targetPos.x = px * 0.34;
      targetPos.y *= roamZoomRef.current;
      targetPos.z = preset.pos[2] * roamZoomRef.current + pz * 0.22;
      targetLook.x += px * 0.25;
      targetLook.z += pz * 0.12;
    }

    camera.position.lerp(targetPos, 1 - Math.exp(-6.0 * dt));
    currentLook.current.lerp(targetLook, 1 - Math.exp(-7.0 * dt));
    camera.lookAt(currentLook.current);
  });

  return null;
}
