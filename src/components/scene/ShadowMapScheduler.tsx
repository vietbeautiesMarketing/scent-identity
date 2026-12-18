import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import type * as THREE from 'three';

declare global {
  interface Window {
    __miyakoShadowUpdates?: number;
  }
}

/**
 * Renders the shadow map only when something that casts a shadow actually changed.
 *
 * Most shadow casters in the studio and courtyard are static decor, yet three.js redraws
 * the whole shadow map (hundreds of draw calls at up to 4096²) every frame by default.
 * Each frame we fingerprint the visible shadow casters (world matrix, geometry, instance
 * buffers) and only flag `shadowMap.needsUpdate` when the fingerprint moves. The picture is
 * identical; a caster that starts moving is at most one frame behind, which is invisible.
 */
export function ShadowMapScheduler({ enabled }: { enabled: boolean }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const lastHashRef = useRef<number>(Number.NaN);
  const settleFramesRef = useRef(0);

  useEffect(() => {
    if (!enabled) {
      gl.shadowMap.autoUpdate = true;
      return;
    }
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    lastHashRef.current = Number.NaN;
    settleFramesRef.current = 2;
    return () => {
      gl.shadowMap.autoUpdate = true;
      gl.shadowMap.needsUpdate = true;
    };
  }, [gl, enabled]);

  useFrame(() => {
    if (!enabled) return;

    let hash = 0;
    let count = 0;
    scene.traverseVisible((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) {
        // Lights moving/re-aiming also invalidate the map.
        if ((obj as THREE.DirectionalLight).isDirectionalLight && obj.castShadow) {
          const e = obj.matrixWorld.elements;
          hash += (e[12] * 0.71 + e[13] * 1.37 + e[14] * 2.03) * 7919;
        }
        return;
      }
      if (!mesh.castShadow) return;
      count += 1;
      const e = mesh.matrixWorld.elements;
      const weight = (count % 251) + 1;
      hash +=
        (e[0] * 0.91 +
          e[1] * 1.13 +
          e[2] * 1.29 +
          e[5] * 1.47 +
          e[6] * 1.61 +
          e[8] * 1.79 +
          e[10] * 1.97 +
          e[12] * 2.11 +
          e[13] * 2.33 +
          e[14] * 2.57 +
          mesh.geometry.id * 0.013) *
        weight;
      const inst = mesh as unknown as THREE.InstancedMesh;
      if (inst.isInstancedMesh) {
        hash += (inst.instanceMatrix.version + inst.count) * 3.7 * weight;
      }
    });
    hash += count * 104729;

    if (hash !== lastHashRef.current) {
      lastHashRef.current = hash;
      // Matrices read here come from the previous render, so keep updating one extra frame
      // after the last change to catch the final resting pose.
      settleFramesRef.current = 2;
    }

    if (settleFramesRef.current > 0) {
      settleFramesRef.current -= 1;
      gl.shadowMap.needsUpdate = true;
      if (import.meta.env.DEV) {
        window.__miyakoShadowUpdates = (window.__miyakoShadowUpdates ?? 0) + 1;
      }
    }
  });

  return null;
}
