import { useFrame, useThree } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { StationZone, useWorkshopStore } from '../../store/useWorkshopStore';

const ZONE_CAMERA: Record<
  StationZone,
  { pos: [number, number, number]; look: [number, number, number] }
> = {
  roam: { pos: [0, 8.2, 10.2], look: [0, 0.9, -0.4] },
  shelf: { pos: [0, 2.35, 1.3], look: [0, 1.45, -3.8] },
  bench: { pos: [-1.45, 2.05, 2.25], look: [-0.25, 1.1, -0.05] },
  showcase: { pos: [1.9, 2.55, 3.6], look: [4.55, 1.05, 1.35] },
};

export function CameraRig() {
  const activeZone = useWorkshopStore((s) => s.activeZone);
  const playerPosition = useWorkshopStore((s) => s.playerPosition);
  const { camera } = useThree();

  const currentLook = useRef(new THREE.Vector3(0, 0.9, -0.4));

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);
    const preset = ZONE_CAMERA[activeZone];

    const targetPos = new THREE.Vector3(...preset.pos);
    const targetLook = new THREE.Vector3(...preset.look);

    // Subtle follow in roam mode while keeping the full studio diorama framed
    if (activeZone === 'roam') {
      targetPos.x += playerPosition[0] * 0.35;
      targetPos.z += playerPosition[2] * 0.22;
      targetLook.x += playerPosition[0] * 0.25;
    }

    camera.position.lerp(targetPos, 1 - Math.exp(-5.5 * dt));
    currentLook.current.lerp(targetLook, 1 - Math.exp(-6.5 * dt));
    camera.lookAt(currentLook.current);
  });

  return null;
}
