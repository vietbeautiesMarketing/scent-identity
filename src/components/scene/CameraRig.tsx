import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  adjustCameraYaw,
  adjustCameraZoom,
  getDefaultCameraZoom,
  INTERIOR_SPAWN,
  motionBridge,
  resetCameraControl,
} from '../../state/motionBridge';
import { selectTalkingNpc } from '../../store/storySlice';
import { SceneArea, StationZone, useWorkshopStore } from '../../store/useWorkshopStore';

/**
 * During dialogue the camera aims a little lower, which lifts the player and the NPC into the
 * upper half of the screen, clear of the dialogue box along the bottom.
 */
const DIALOGUE_LOOK_DROP = 1.1;

/** World XZ of the NPC the player is talking to (story beat or chit-chat), or null. */
function getDialogueFocus(sceneArea: SceneArea): [number, number] | null {
  const npc = selectTalkingNpc(useWorkshopStore.getState());
  if (!npc) return null;
  if (npc === 'guide') {
    return sceneArea === 'interior' ? [motionBridge.guidePos[0], motionBridge.guidePos[2]] : null;
  }
  if (sceneArea !== 'courtyard') return null;
  const m = motionBridge.courtyardMascots[npc];
  return m.active ? [m.x, m.z] : null;
}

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
  const targetPosRef = useRef(new THREE.Vector3());
  const targetLookRef = useRef(new THREE.Vector3());
  const currentZoomRef = useRef(getDefaultCameraZoom());
  const currentYawRef = useRef(0);
  const prevAreaRef = useRef<SceneArea>(sceneArea);

  useEffect(() => {
    resetCameraControl(getDefaultCameraZoom());
    currentZoomRef.current = motionBridge.cameraControl.zoom;
    currentYawRef.current = 0;
  }, []);

  useEffect(() => {
    const dom = gl.domElement;
    const target = dom.parentElement ?? dom;
    const onWheel = (e: WheelEvent) => {
      if (e.target !== dom) return;
      // Prevent R3F's internal onWheel handler from raycasting the entire scene on every wheel tick.
      e.stopImmediatePropagation();
      e.stopPropagation();
      const st = useWorkshopStore.getState();
      if (st.gamePhase !== 'playing' || st.activeZone !== 'roam') return;
      adjustCameraZoom(e.deltaY * 0.00055);
    };

    let lastPinchDist: number | null = null;
    let dragTouchId: number | null = null;
    let dragStartX = 0;
    let lastDragX = 0;
    let dragMoved = false;

    const getCanvasTouches = (touches: TouchList) =>
      Array.from(touches).filter((t) => t.target === dom);

    const getTouchDist = (a: Touch, b: Touch) =>
      Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);

    const onTouchStart = (e: TouchEvent) => {
      const st = useWorkshopStore.getState();
      if (st.gamePhase !== 'playing' || st.activeZone !== 'roam') {
        lastPinchDist = null;
        dragTouchId = null;
        return;
      }
      const domTouches = getCanvasTouches(e.touches);
      if (domTouches.length >= 2) {
        lastPinchDist = getTouchDist(domTouches[0], domTouches[1]);
        dragTouchId = null;
        dragMoved = false;
      } else if (domTouches.length === 1 && e.target === dom) {
        lastPinchDist = null;
        const t = domTouches[0];
        dragTouchId = t.identifier;
        dragStartX = t.clientX;
        lastDragX = t.clientX;
        dragMoved = false;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      const st = useWorkshopStore.getState();
      if (st.gamePhase !== 'playing' || st.activeZone !== 'roam') {
        lastPinchDist = null;
        dragTouchId = null;
        return;
      }

      const domTouches = getCanvasTouches(e.touches);
      if (domTouches.length >= 2) {
        dragTouchId = null;
        const dist = getTouchDist(domTouches[0], domTouches[1]);
        if (lastPinchDist !== null) {
          const deltaDist = dist - lastPinchDist;
          adjustCameraZoom(-deltaDist * 0.0028);
        }
        lastPinchDist = dist;
        return;
      }

      lastPinchDist = null;
      if (dragTouchId === null) return;

      const activeTouch = domTouches.find((t) => t.identifier === dragTouchId);
      if (!activeTouch) return;

      const totalDx = Math.abs(activeTouch.clientX - dragStartX);
      if (!dragMoved && totalDx > 6) {
        dragMoved = true;
      }
      if (dragMoved) {
        const dx = activeTouch.clientX - lastDragX;
        adjustCameraYaw(dx * 0.0055);
        motionBridge.cameraControl.lastCameraSwipeAt = performance.now();
      }
      lastDragX = activeTouch.clientX;
    };

    const onTouchEnd = (e: TouchEvent) => {
      const domTouches = getCanvasTouches(e.touches);
      if (domTouches.length < 2) {
        lastPinchDist = null;
      }
      if (
        dragTouchId !== null &&
        !domTouches.some((t) => t.identifier === dragTouchId)
      ) {
        if (dragMoved) {
          motionBridge.cameraControl.lastCameraSwipeAt = performance.now();
        }
        dragTouchId = null;
        dragMoved = false;
      }
    };

    target.addEventListener('wheel', onWheel, { capture: true, passive: true });
    target.addEventListener('touchstart', onTouchStart, { passive: true });
    target.addEventListener('touchmove', onTouchMove, { passive: true });
    target.addEventListener('touchend', onTouchEnd, { passive: true });
    target.addEventListener('touchcancel', onTouchEnd, { passive: true });
    return () => {
      target.removeEventListener('wheel', onWheel, { capture: true });
      target.removeEventListener('touchstart', onTouchStart);
      target.removeEventListener('touchmove', onTouchMove);
      target.removeEventListener('touchend', onTouchEnd);
      target.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [gl]);

  useEffect(() => {
    if (prevAreaRef.current === sceneArea) return;
    prevAreaRef.current = sceneArea;

    const defaultZoom = getDefaultCameraZoom();
    resetCameraControl(defaultZoom);
    currentZoomRef.current = defaultZoom;
    currentYawRef.current = 0;

    if (sceneArea === 'interior') {
      const [px, , pz] = INTERIOR_SPAWN;
      const preset = ZONE_CAMERA.roam;
      camera.position.set(
        px * 0.34,
        preset.pos[1] * defaultZoom,
        preset.pos[2] * defaultZoom + pz * 0.22
      );
      currentLook.current.set(
        preset.look[0] + px * 0.25,
        preset.look[1],
        preset.look[2] + pz * 0.12
      );
      camera.lookAt(currentLook.current);
    } else if (useWorkshopStore.getState().gamePhase === 'playing') {
      const px = motionBridge.playerPos[0];
      const pz = motionBridge.playerPos[2];
      camera.position.set(
        px * COURTYARD_CAMERA.camXFactor,
        COURTYARD_CAMERA.camY * defaultZoom,
        pz + COURTYARD_CAMERA.camDist * defaultZoom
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

    currentZoomRef.current = THREE.MathUtils.lerp(
      currentZoomRef.current,
      motionBridge.cameraControl.zoom,
      1 - Math.exp(-8.5 * dt)
    );
    currentYawRef.current = THREE.MathUtils.lerp(
      currentYawRef.current,
      motionBridge.cameraControl.yawOffset,
      1 - Math.exp(-7.5 * dt)
    );
    const zoom = currentZoomRef.current;
    const yaw = currentYawRef.current;
    const orbitVec = (pivotX: number, pivotZ: number, vec: THREE.Vector3) => {
      if (Math.abs(yaw) <= 0.0005) return;
      const dx = vec.x - pivotX;
      const dz = vec.z - pivotZ;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      vec.x = pivotX + dx * cosY + dz * sinY;
      vec.z = pivotZ - dx * sinY + dz * cosY;
    };

    if (gamePhase === 'title') {
      const t = state.clock.getElapsedTime();
      targetPosRef.current.set(
        Math.sin(t * 0.16) * 4.2,
        5.4 + Math.sin(t * 0.24) * 0.24,
        19.0 + Math.cos(t * 0.14) * 0.65
      );
      targetLookRef.current.set(0, 1.85, 5.4);
      camera.position.lerp(targetPosRef.current, 1 - Math.exp(-3.2 * dt));
      currentLook.current.lerp(targetLookRef.current, 1 - Math.exp(-3.5 * dt));
      camera.lookAt(currentLook.current);
      return;
    }

    // While talking to an NPC, frame the pair of them a little closer, so the conversation
    // stays in the 3D world rather than in a separate portrait.
    const focus = getDialogueFocus(sceneArea);
    const focusZoom = focus ? zoom * 0.8 : zoom;
    const playerX = motionBridge.playerPos[0];
    const playerZ = motionBridge.playerPos[2];
    const frameX = focus ? (playerX + focus[0]) / 2 : playerX;
    const frameZ = focus ? (playerZ + focus[1]) / 2 : playerZ;

    if (sceneArea === 'courtyard') {
      const px = frameX;
      const pz = frameZ;
      const py = motionBridge.playerJumpY;
      targetPosRef.current.set(
        px * COURTYARD_CAMERA.camXFactor,
        COURTYARD_CAMERA.camY * focusZoom + py * 0.1,
        pz + COURTYARD_CAMERA.camDist * focusZoom
      );
      targetLookRef.current.set(
        px * COURTYARD_CAMERA.lookXFactor,
        COURTYARD_CAMERA.lookY + py * 0.2 - (focus ? DIALOGUE_LOOK_DROP : 0),
        pz - COURTYARD_CAMERA.lookDist
      );
      orbitVec(px * 0.45, pz, targetPosRef.current);
      orbitVec(px * 0.45, pz, targetLookRef.current);
      camera.position.lerp(targetPosRef.current, 1 - Math.exp(-5.5 * dt));
      currentLook.current.lerp(targetLookRef.current, 1 - Math.exp(-6.5 * dt));
      camera.lookAt(currentLook.current);
      return;
    }

    const preset = ZONE_CAMERA[activeZone];

    targetPosRef.current.set(preset.pos[0], preset.pos[1], preset.pos[2]);
    targetLookRef.current.set(preset.look[0], preset.look[1], preset.look[2]);

    if (activeZone === 'roam') {
      const px = frameX;
      const pz = frameZ;
      const py = motionBridge.playerJumpY;
      targetPosRef.current.x = px * 0.34;
      targetPosRef.current.y = targetPosRef.current.y * focusZoom + py * 0.1;
      targetPosRef.current.z = preset.pos[2] * focusZoom + pz * 0.22;
      targetLookRef.current.x += px * 0.25;
      targetLookRef.current.y += py * 0.2 - (focus ? DIALOGUE_LOOK_DROP : 0);
      targetLookRef.current.z += pz * 0.12;
      orbitVec(px * 0.30, pz * 0.16, targetPosRef.current);
      orbitVec(px * 0.30, pz * 0.16, targetLookRef.current);
    }

    camera.position.lerp(targetPosRef.current, 1 - Math.exp(-6.0 * dt));
    currentLook.current.lerp(targetLookRef.current, 1 - Math.exp(-7.0 * dt));
    camera.lookAt(currentLook.current);
  });

  return null;
}
