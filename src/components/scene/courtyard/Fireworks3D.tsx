import { useFrame } from '@react-three/fiber';
import { memo, useEffect, useMemo } from 'react';
import * as THREE from 'three';

const BURSTS = 5;
const SPARKS = 44;
/** Each spark drags a short tail of fading points. */
const TAIL = 4;
const TAIL_SECONDS = 0.07;
const BURST_SECONDS = 2.4;
const PALETTE = ['#FFC93C', '#FF4D5E', '#FF7DAA', '#4CC9F0', '#B08CFF', '#FF8A3D', '#7CF29A'];
const POINTS_PER_BURST = SPARKS * TAIL;

const noRaycast = () => null;

interface Burst {
  age: number;
  wait: number;
  origin: THREE.Vector3;
  color: THREE.Color;
}

function makeSparkTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.95)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

/**
 * Fireworks above the garden; every burst lives in one Points object, so one draw call.
 * The camera looks slightly down and the roofs fill most of the sky, so they open in front of the
 * buildings, near the top of the view, instead of far behind the studio. Normal blending keeps the
 * colours strong against the pale walls.
 */
export const Fireworks3D = memo(function Fireworks3D() {
  const { geo, dirs, bursts } = useMemo(() => {
    const n = BURSTS * POINTS_PER_BURST;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 4), 4));
    const d = new Float32Array(SPARKS * 3);
    for (let i = 0; i < SPARKS; i++) {
      // Fibonacci sphere: an even, round shell of sparks, every fourth one slower.
      const y = 1 - (2 * (i + 0.5)) / SPARKS;
      const r = Math.sqrt(1 - y * y);
      const a = i * 2.39996;
      const speed = i % 4 === 0 ? 2.4 : 4;
      d[i * 3] = Math.cos(a) * r * speed;
      d[i * 3 + 1] = y * speed;
      d[i * 3 + 2] = Math.sin(a) * r * speed;
    }
    const list: Burst[] = Array.from({ length: BURSTS }, (_, i) => ({
      age: BURST_SECONDS,
      wait: i * 0.8,
      origin: new THREE.Vector3(),
      color: new THREE.Color(),
    }));
    return { geo: g, dirs: d, bursts: list };
  }, []);
  const map = useMemo(makeSparkTexture, []);
  useEffect(() => () => geo.dispose(), [geo]);
  useEffect(() => () => map.dispose(), [map]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const pos = geo.getAttribute('position') as THREE.BufferAttribute;
    const col = geo.getAttribute('color') as THREE.BufferAttribute;
    const p = pos.array as Float32Array;
    const c = col.array as Float32Array;
    bursts.forEach((b, bi) => {
      if (b.age >= BURST_SECONDS) {
        b.wait -= dt;
        if (b.wait > 0) return;
        b.age = 0;
        b.wait = 0.3 + Math.random() * 1.6;
        b.origin.set((Math.random() - 0.5) * 15, 5.2 + Math.random() * 1.3, 1.8 + Math.random() * 2);
        b.color.set(PALETTE[Math.floor(Math.random() * PALETTE.length)]);
      }
      b.age = Math.min(BURST_SECONDS, b.age + dt);
      const fade = Math.max(0, 1 - b.age / BURST_SECONDS) ** 0.5;
      for (let k = 0; k < TAIL; k++) {
        const t = Math.max(0, b.age - k * TAIL_SECONDS);
        // Sparks slow down with drag, then sink.
        const reach = (1 - Math.exp(-2.2 * t)) / 2.2;
        const alpha = fade * (1 - k / TAIL);
        for (let i = 0; i < SPARKS; i++) {
          const v = bi * POINTS_PER_BURST + k * SPARKS + i;
          p[v * 3] = b.origin.x + dirs[i * 3] * reach;
          p[v * 3 + 1] = b.origin.y + dirs[i * 3 + 1] * reach - 0.2 * t * t;
          p[v * 3 + 2] = b.origin.z + dirs[i * 3 + 2] * reach;
          const twinkle = b.age > 1.3 && (i + Math.floor(b.age * 12)) % 3 === 0 ? 0.3 : 1;
          c[v * 4] = b.color.r;
          c[v * 4 + 1] = b.color.g;
          c[v * 4 + 2] = b.color.b;
          c[v * 4 + 3] = alpha * twinkle;
        }
      }
    });
    pos.needsUpdate = true;
    col.needsUpdate = true;
  });

  return (
    <points geometry={geo} frustumCulled={false} raycast={noRaycast} renderOrder={15}>
      <pointsMaterial map={map} vertexColors size={0.32} sizeAttenuation transparent depthWrite={false} toneMapped={false} fog={false} />
    </points>
  );
});
