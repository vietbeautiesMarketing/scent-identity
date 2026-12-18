import { useFrame } from '@react-three/fiber';
import { memo, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { STORY_INTERACT_SPOTS } from '../../data/story/interactSpots';
import type { InteractTarget, StoryNpcId } from '../../data/story/types';
import { getQuestMarkerNpc, isInteractTargetActive } from '../../engine/storyEngine';
import { motionBridge } from '../../state/motionBridge';
import { useWorkshopStore, type SceneArea } from '../../store/useWorkshopStore';

type MarkerKind = 'new' | 'turn_in' | 'talk';

/** Height of the marker above each NPC's feet: above their name label. */
const NPC_MARKER_Y: Record<StoryNpcId, number> = {
  chi_nha: 2.4,
  hoang: 2.4,
  momo: 1.45,
  chi_nhi: 2.3,
  bot: 1.3,
  guide: 2.6,
};

const MARKER_GLYPH: Record<MarkerKind, { glyph: string; fill: string }> = {
  new: { glyph: '!', fill: '#F97316' },
  turn_in: { glyph: '?', fill: '#16A34A' },
  talk: { glyph: '…', fill: '#0EA5E9' },
};

const textureCache = new Map<MarkerKind, THREE.CanvasTexture>();
function getMarkerTexture(kind: MarkerKind): THREE.CanvasTexture {
  const cached = textureCache.get(kind);
  if (cached) return cached;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const { glyph, fill } = MARKER_GLYPH[kind];
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2 - 6, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#FFFDF9';
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 76px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(glyph, size / 2, size / 2 + 4);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(kind, texture);
  return texture;
}

function npcPosition(npc: StoryNpcId, area: SceneArea): [number, number] | null {
  if (npc === 'guide') {
    return area === 'interior' ? [motionBridge.guidePos[0], motionBridge.guidePos[2]] : null;
  }
  if (area !== 'courtyard') return null;
  const m = motionBridge.courtyardMascots[npc];
  return m.active ? [m.x, m.z] : null;
}

/** Floating "!" / "?" / "…" over the NPC with the next story beat. One sprite, one draw call. */
const QuestMarker = memo(function QuestMarker({ area }: { area: SceneArea }) {
  const marker = useWorkshopStore((s) => {
    const m = getQuestMarkerNpc(s.storyProgress);
    return m ? `${m.npc}:${m.kind}` : null;
  });
  const spriteRef = useRef<THREE.Sprite>(null);
  const [npc, kind] = (marker?.split(':') ?? [null, null]) as [StoryNpcId | null, MarkerKind | null];
  const material = useMemo(
    () =>
      kind
        ? new THREE.SpriteMaterial({ map: getMarkerTexture(kind), depthWrite: false, transparent: true })
        : null,
    [kind]
  );

  useFrame((state) => {
    const sprite = spriteRef.current;
    if (!sprite || !npc) return;
    const st = useWorkshopStore.getState();
    const pos = npcPosition(npc, area);
    const hidden = !pos || st.activeStoryDialogue !== null;
    sprite.visible = !hidden;
    if (hidden || !pos) return;
    const t = state.clock.getElapsedTime();
    sprite.position.set(pos[0], NPC_MARKER_Y[npc] + Math.sin(t * 2.6) * 0.08, pos[1]);
    const pulse = 0.42 + Math.sin(t * 5.2) * 0.02;
    sprite.scale.set(pulse, pulse, 1);
  });

  if (!npc || !material) return null;
  return <sprite ref={spriteRef} material={material} renderOrder={20} visible={false} />;
});

/** Glowing ring over a live interact spot, plus the lost package itself. */
const InteractSpotMarker = memo(function InteractSpotMarker({ target }: { target: InteractTarget }) {
  const active = useWorkshopStore((s) => isInteractTargetActive(s.storyProgress, target));
  const ringRef = useRef<THREE.Mesh>(null);
  const packageRef = useRef<THREE.Group>(null);
  const spot = STORY_INTERACT_SPOTS[target];

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (ringRef.current) {
      const s = 1 + Math.sin(t * 3.2) * 0.08;
      ringRef.current.scale.set(s, s, 1);
      (ringRef.current.material as THREE.MeshBasicMaterial).opacity = 0.45 + Math.sin(t * 3.2) * 0.15;
    }
    if (packageRef.current) {
      packageRef.current.rotation.y = Math.sin(t * 1.4) * 0.25;
      packageRef.current.position.y = 0.18 + Math.max(0, Math.sin(t * 2.4)) * 0.05;
    }
  });

  if (!active) return null;
  return (
    <group position={[spot.x, 0, spot.z]}>
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]} renderOrder={5}>
        <ringGeometry args={[0.42, 0.56, 40]} />
        <meshBasicMaterial color="#FDBA74" transparent opacity={0.5} depthWrite={false} toneMapped={false} />
      </mesh>
      {target === 'lost_package' && (
        <group ref={packageRef} position={[0, 0.18, 0]}>
          {/* No castShadow: it bobs, and a moving caster would re-render the shadow map. */}
          <mesh>
            <boxGeometry args={[0.34, 0.3, 0.24]} />
            <meshStandardMaterial color="#F97316" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.002, 0]}>
            <boxGeometry args={[0.352, 0.06, 0.252]} />
            <meshStandardMaterial color="#FFF7ED" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.002, 0]}>
            <boxGeometry args={[0.06, 0.312, 0.252]} />
            <meshStandardMaterial color="#FFF7ED" roughness={0.6} />
          </mesh>
        </group>
      )}
    </group>
  );
});

/** Story markers that live in the 3D world: quest marker over NPCs, courtyard interact spots. */
export function StoryWorldMarkers3D({ area }: { area: SceneArea }) {
  return (
    <>
      <QuestMarker area={area} />
      {area === 'courtyard' && (
        <>
          <InteractSpotMarker target="koi_feed" />
          <InteractSpotMarker target="lost_package" />
        </>
      )}
    </>
  );
}
