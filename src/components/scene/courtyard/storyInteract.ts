import type { InteractTarget } from '../../../data/story/types';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { requestPlayerKoiFeed } from './CourtyardKoiPond3D';

/** One entry point for the E key, the on-screen keycap and the mobile action button. */
export function triggerStoryInteract(target: InteractTarget) {
  if (target === 'koi_feed') requestPlayerKoiFeed();
  useWorkshopStore.getState().interactStoryTarget(target);
}
