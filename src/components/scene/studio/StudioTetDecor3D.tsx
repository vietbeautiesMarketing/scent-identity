import { memo } from 'react';
import { soundEngine } from '../../../audio/soundEngine';
import type { TetStage } from '../../../engine/season';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { BlossomTree3D } from '../seasonal/BlossomTree3D';
import { BanhChung3D, FruitTray3D, RedLantern3D, Watermelon3D } from '../seasonal/TetProps3D';

/** Lanterns along the back wall, leaving the middle free like the Noel garland does. */
const WALL_LANTERNS = [-7.2, -5.7, -4.2, -2.7, 2.7, 4.2, 5.7, 7.2];

export const StudioTetDecor3D = memo(function StudioTetDecor3D({ stage }: { stage: TetStage }) {
  const tier = useWorkshopStore((s) => s.resolvedGraphicsTier);
  return (
    <group>
      {/* Grand apricot tree in the bottom-left corner (same footprint as the Noel tree) */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          soundEngine.playTetMelody();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <BlossomTree3D kind="mai" stage={stage} tier={tier} position={[-6.3, 0, 5.25]} scale={1.65} seed={41} />
      </group>

      {stage >= 2 &&
        WALL_LANTERNS.map((x, i) => (
          <RedLantern3D key={x} position={[x, i % 2 ? 4.12 : 4.26, -5.4]} scale={1.15} />
        ))}

      {stage >= 3 && (
        <>
          <BanhChung3D position={[-7.78, 0.94, -4.3]} rotationY={0.25} />
          <BanhChung3D position={[-7.77, 1.05, -4.29]} rotationY={-0.15} />
          <FruitTray3D position={[-8.28, 0.94, -4.18]} />
          <Watermelon3D position={[-5.72, 0, 5.72]} scale={1.1} />
          <Watermelon3D position={[-5.68, 0, 5.12]} scale={0.9} />
        </>
      )}
    </group>
  );
});
