import type { StoryNpcId } from '../../../data/story/types';
import { getHeartProgress, MAX_HEARTS } from '../../../engine/friendship';
import { useWorkshopStore } from '../../../store/useWorkshopStore';

/** Friendship hearts with an NPC, plus points to the next one. */
export function HeartRow({ npc, withPoints = true }: { npc: StoryNpcId; withPoints?: boolean }) {
  const friends = useWorkshopStore((s) => s.friendsProgress);
  const { hearts, into, need } = getHeartProgress(friends, npc);
  return (
    <span
      className="inline-flex items-center gap-1.5 normal-case tracking-normal"
      aria-label={`Thân thiết ${hearts} trên ${MAX_HEARTS} tim`}
    >
      <span aria-hidden="true" className="text-[13px] leading-none text-rose-500">
        {'♥'.repeat(hearts)}
        <span className="text-stone-300">{'♥'.repeat(MAX_HEARTS - hearts)}</span>
      </span>
      {withPoints && need > 0 && (
        <span className="text-[10.5px] font-bold text-stone-500">
          {into}/{need}
        </span>
      )}
    </span>
  );
}
