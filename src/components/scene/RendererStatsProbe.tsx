import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import type * as THREE from 'three';

interface PerfSample {
  fps: number;
  avgFrameMs: number;
  worstFrameMs: number;
  drawCalls: number;
  triangles: number;
  programs: number;
  geometries: number;
  textures: number;
}

declare global {
  interface Window {
    __miyakoPerf?: {
      sample: (seconds?: number) => Promise<PerfSample>;
      info: () => { drawCalls: number; triangles: number; programs: number };
      scene: () => THREE.Scene;
      /** Synchronously renders one frame and returns the canvas pixels (dev QA only). */
      capture: () => Uint8ClampedArray;
    };
  }
}

/**
 * Dev-only probe exposing renderer stats on `window.__miyakoPerf` so perf can be
 * measured before/after optimisations without touching the rendered image.
 */
export function RendererStatsProbe() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const frameTimesRef = useRef<number[] | null>(null);
  const callsRef = useRef(0);
  const trisRef = useRef(0);

  // Default priority: a positive priority would take over R3F's render loop.
  // gl.info here reflects the previous frame's render, which is what we want.
  useFrame((_, delta) => {
    const bucket = frameTimesRef.current;
    if (!bucket) return;
    bucket.push(delta * 1000);
    callsRef.current += gl.info.render.calls;
    trisRef.current += gl.info.render.triangles;
  });

  useEffect(() => {
    window.__miyakoPerf = {
      scene: () => scene,
      capture: () => {
        gl.render(scene, camera);
        const ctx = gl.getContext();
        const w = ctx.drawingBufferWidth;
        const h = ctx.drawingBufferHeight;
        const px = new Uint8Array(w * h * 4);
        ctx.readPixels(0, 0, w, h, ctx.RGBA, ctx.UNSIGNED_BYTE, px);
        return new Uint8ClampedArray(px.buffer);
      },
      info: () => ({
        drawCalls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        programs: gl.info.programs?.length ?? 0,
      }),
      sample: (seconds = 5) =>
        new Promise<PerfSample>((resolve) => {
          frameTimesRef.current = [];
          callsRef.current = 0;
          trisRef.current = 0;
          window.setTimeout(() => {
            const times = frameTimesRef.current ?? [];
            frameTimesRef.current = null;
            const n = Math.max(1, times.length);
            const total = times.reduce((a, b) => a + b, 0);
            resolve({
              fps: Math.round((n / Math.max(0.001, total)) * 1000 * 10) / 10,
              avgFrameMs: Math.round((total / n) * 100) / 100,
              worstFrameMs: Math.round(Math.max(0, ...times) * 100) / 100,
              drawCalls: Math.round(callsRef.current / n),
              triangles: Math.round(trisRef.current / n),
              programs: gl.info.programs?.length ?? 0,
              geometries: gl.info.memory.geometries,
              textures: gl.info.memory.textures,
            });
          }, seconds * 1000);
        }),
    };
    return () => {
      delete window.__miyakoPerf;
    };
  }, [gl, scene, camera]);

  return null;
}
