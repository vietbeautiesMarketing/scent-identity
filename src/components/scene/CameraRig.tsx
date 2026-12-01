import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { INTERIOR_SPAWN, motionBridge } from '../../state/motionBridge';
import { SceneArea, StationZone, useWorkshopStore } from '../../store/useWorkshopStore';

const ZONE_CAMERA: Record<
  StationZone,
  { pos: [number, number, number]; look: [number, number, number] }
> = {
  roam: { pos: [0, 9.6, 13.4], look: [0, 0.85, -0.4] },
  // Frame the shelf slightly left-of-center so the right-side ShelfBrowserDrawer never blocks bottles
  shelf: { pos: [1.5, 2.55, 3.35], look: [1.5, 1.45, -5.15] },
  // Frame the Reed Diffuser cleanly on the left-center beside the right-side CraftingBenchPanel
  bench: { pos: [0.5, 1.88, 1.25], look: [1.05, 1.15, -0.85] },
  // Frame the Showcase Table on the left-center beside the right-side ShowcaseSidebar
  showcase: { pos: [3.9, 2.55, 3.05], look: [7.0, 1.05, 0.45] },
};

// Chỉnh góc camera khu vực Garden tại ĐÂY (tự động áp dụng cả lúc chuyển cảnh lẫn khi di chuyển):
// - Muốn NGƯỚC LÊN: tăng lookY và/hoặc giảm camY (lookY > camY là ngẩng lên trời)
// - Muốn CÚI XUỐNG: giảm lookY và/hoặc tăng camY (lookY < camY là cúi xuống sân)
const COURTYARD_CAMERA = {
  camXFactor: 0.55,
  camY: 4.2,       // Độ cao camera
  camDist: 7.4,    // Khoảng cách lùi sau nhân vật (pz + camDist)
  lookXFactor: 0.35,
  lookY: 1.8,      // Độ cao điểm nhìn vào
  lookDist: 4.5,   // Khoảng cách nhìn về phía trước (pz - lookDist)
};

export function CameraRig() {
  const activeZone = useWorkshopStore((s) => s.activeZone);
  const gamePhase = useWorkshopStore((s) => s.gamePhase);
  const sceneArea = useWorkshopStore((s) => s.sceneArea);
  const { camera, gl } = useThree();

  const currentLook = useRef(new THREE.Vector3(0, 1.85, 5.4));
  const roamZoomRef = useRef(1.0);
  const prevAreaRef = useRef<SceneArea>(sceneArea);

  useEffect(() => {
    const dom = gl.domElement;
    const onWheel = (e: WheelEvent) => {
      const st = useWorkshopStore.getState();
      if (st.gamePhase !== 'playing' || st.activeZone !== 'roam') return;
      roamZoomRef.current = THREE.MathUtils.clamp(
        roamZoomRef.current + e.deltaY * 0.00055,
        0.78,
        1.22
      );
    };
    dom.addEventListener('wheel', onWheel, { passive: true });
    return () => dom.removeEventListener('wheel', onWheel);
  }, [gl]);

  useEffect(() => {
    if (prevAreaRef.current === sceneArea) return;
    prevAreaRef.current = sceneArea;

    if (sceneArea === 'interior') {
      const [px, , pz] = INTERIOR_SPAWN;
      const preset = ZONE_CAMERA.roam;
      roamZoomRef.current = 1.0;
      camera.position.set(px * 0.34, preset.pos[1], preset.pos[2] + pz * 0.22);
      currentLook.current.set(
        preset.look[0] + px * 0.25,
        preset.look[1],
        preset.look[2] + pz * 0.12
      );
      camera.lookAt(currentLook.current);
    } else if (useWorkshopStore.getState().gamePhase === 'playing') {
      const px = motionBridge.playerPos[0];
      const pz = motionBridge.playerPos[2];
      roamZoomRef.current = 1.0;
      camera.position.set(
        px * COURTYARD_CAMERA.camXFactor,
        COURTYARD_CAMERA.camY,
        pz + COURTYARD_CAMERA.camDist
      );
      currentLook.current.set(
        px * COURTYARD_CAMERA.lookXFactor,
        COURTYARD_CAMERA.lookY,
        pz - COURTYARD_CAMERA.lookDist
      );
      camera.lookAt(currentLook.current);
    } else {
      camera.position.set(0, 5.4, 19.0);
      currentLook.current.set(0, 1.85, 5.4);
      camera.lookAt(currentLook.current);
    }
  }, [sceneArea, camera]);

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta);

    if (gamePhase === 'title') {
      const t = state.clock.getElapsedTime();
      const targetPos = new THREE.Vector3(
        Math.sin(t * 0.16) * 4.2,
        5.4 + Math.sin(t * 0.24) * 0.24,
        19.0 + Math.cos(t * 0.14) * 0.65
      );
      const targetLook = new THREE.Vector3(0, 1.85, 5.4);
      camera.position.lerp(targetPos, 1 - Math.exp(-3.2 * dt));
      currentLook.current.lerp(targetLook, 1 - Math.exp(-3.5 * dt));
      camera.lookAt(currentLook.current);
      return;
    }

    if (sceneArea === 'courtyard') {
      const px = motionBridge.playerPos[0];
      const pz = motionBridge.playerPos[2];
      const zoom = roamZoomRef.current;
      const targetPos = new THREE.Vector3(
        px * COURTYARD_CAMERA.camXFactor,
        COURTYARD_CAMERA.camY * zoom,
        pz + COURTYARD_CAMERA.camDist * zoom
      );
      const targetLook = new THREE.Vector3(
        px * COURTYARD_CAMERA.lookXFactor,
        COURTYARD_CAMERA.lookY,
        pz - COURTYARD_CAMERA.lookDist
      );
      camera.position.lerp(targetPos, 1 - Math.exp(-5.5 * dt));
      currentLook.current.lerp(targetLook, 1 - Math.exp(-6.5 * dt));
      camera.lookAt(currentLook.current);
      return;
    }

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
