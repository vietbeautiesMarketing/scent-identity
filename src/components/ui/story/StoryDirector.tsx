import { useEffect } from 'react';
import { hasPendingStoryBeat, isStoryBlocked } from '../../../store/storySlice';
import { useWorkshopStore } from '../../../store/useWorkshopStore';

/** Delay after the screen frees up, so a beat never pops the instant another panel closes. */
const SETTLE_MS = 650;

/**
 * Starts story beats on its own: chapter title cards, outros that finish by themselves, and
 * intros that begin when the player arrives in an area. Waits until nothing else is on screen.
 */
export function StoryDirector() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const cancel = () => {
      if (timer) clearTimeout(timer);
      timer = null;
    };
    const check = () => {
      const st = useWorkshopStore.getState();
      if (isStoryBlocked(st) || !hasPendingStoryBeat(st)) {
        cancel();
        return;
      }
      if (timer) return;
      timer = setTimeout(() => {
        timer = null;
        useWorkshopStore.getState().pumpStoryDirector();
      }, SETTLE_MS);
    };
    const unsubscribe = useWorkshopStore.subscribe(check);
    check();
    return () => {
      unsubscribe();
      cancel();
    };
  }, []);

  return null;
}
