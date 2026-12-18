import type { InteractTarget } from './types';

/** Courtyard spots the story asks the player to use (walk close, then press E). */
export const STORY_INTERACT_SPOTS: Record<
  InteractTarget,
  { x: number; z: number; radius: number; labelVi: string }
> = {
  // The wooden feeding deck on the pond's east rim, next to Chị Nhã.
  koi_feed: { x: -1.3, z: 8.45, radius: 1.35, labelVi: 'Cho cá Koi ăn' },
  // Tucked beside Mo Mo's nap spot by the studio door, clear of the door's own E zone.
  lost_package: { x: 2.25, z: 2.8, radius: 1.15, labelVi: 'Nhặt gói hàng' },
};

export function findNearbyStoryTarget(
  x: number,
  z: number,
  isActive: (target: InteractTarget) => boolean
): InteractTarget | null {
  let best: InteractTarget | null = null;
  let bestDist = Infinity;
  for (const target of Object.keys(STORY_INTERACT_SPOTS) as InteractTarget[]) {
    const spot = STORY_INTERACT_SPOTS[target];
    const d = Math.hypot(x - spot.x, z - spot.z);
    if (d <= spot.radius && d < bestDist && isActive(target)) {
      best = target;
      bestDist = d;
    }
  }
  return best;
}
