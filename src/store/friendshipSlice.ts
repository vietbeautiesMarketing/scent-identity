import { soundEngine } from '../audio/soundEngine';
import { getGiftScript } from '../data/story/friendship';
import { SPEAKER_META, type StoryNpcId } from '../data/story/types';
import { getDailyKey, getDailyNow } from '../engine/dailyOrder';
import { evaluateBlend } from '../engine/fragranceEngine';
import {
  FRIENDS_BADGE_EMOJI,
  getHearts,
  getPendingHeartStory,
  giftReaction,
  hasFriendsBadge,
  HEART3_XP,
  heartKey,
  markSeen,
  recordGift,
  recordTalk,
  type FriendsProgress,
} from '../engine/friendship';
import { MAX_MY_CREATIONS, type MyCreation } from '../services/creationsLocal';
import type { CraftedDiffuser } from '../types/fragrance';
import type { WorkshopState } from './useWorkshopStore';

export interface FriendshipSliceState {
  friendsProgress: FriendsProgress;
  /** Your own latest diffusers, newest first; these can be given as gifts. */
  myCreations: MyCreation[];
  /** NPC the gift picker is open for. */
  giftNpc: StoryNpcId | null;
  rememberMyCreation: (d: CraftedDiffuser) => void;
  /** Counts today's first talk with this NPC. */
  recordFriendTalk: (npc: StoryNpcId) => void;
  openGiftPicker: (npc: StoryNpcId) => void;
  closeGiftPicker: () => void;
  /** Gives one of your diffusers; returns the friendship points, or null if not allowed. */
  giveGift: (creationId: string) => number | null;
}

type SetFn = (partial: Partial<WorkshopState>) => void;
type GetFn = () => WorkshopState;

export function createFriendshipSlice(
  set: SetFn,
  get: GetFn,
  initial: { friends: FriendsProgress; creations: MyCreation[] }
): FriendshipSliceState {
  /** Stores new progress and announces any heart it filled. */
  const commit = (npc: StoryNpcId, next: FriendsProgress) => {
    const prev = get().friendsProgress;
    const before = getHearts(prev, npc);
    const after = getHearts(next, npc);
    const paysHeart3 = after >= 3 && !next.seen.includes(heartKey(npc, 3));
    const progress = paysHeart3 ? markSeen(next, heartKey(npc, 3)) : next;
    set({ friendsProgress: progress });

    if (after > before) {
      const name = SPEAKER_META[npc].nameVi;
      get().pushStoryNotice({
        kind: 'level',
        title: `${'❤️'.repeat(after)} Thân hơn với ${name}`,
        body: getPendingHeartStory(progress, npc)
          ? `${name} có chuyện muốn kể. Nói chuyện lần nữa nhé.`
          : undefined,
      });
    }
    if (paysHeart3) {
      get().pushStoryNotice({
        kind: 'level',
        title: `Quà từ ${SPEAKER_META[npc].nameVi}: +${HEART3_XP} XP`,
      });
      get().grantStoryXp(HEART3_XP);
    }
    if (hasFriendsBadge(progress) && !hasFriendsBadge(prev)) {
      get().pushStoryNotice({
        kind: 'rank',
        title: `Mở khóa ${FRIENDS_BADGE_EMOJI} Huy hiệu Người Nhà Miyako`,
        body: 'Bạn đã thân thiết với cả 6 người trong Studio.',
      });
    }
  };

  return {
    friendsProgress: initial.friends,
    myCreations: initial.creations,
    giftNpc: null,

    rememberMyCreation: (d) =>
      set({
        myCreations: [
          { id: d.id, name: d.design.customName, drops: d.drops, design: d.design, createdAt: d.createdAt },
          ...get().myCreations,
        ].slice(0, MAX_MY_CREATIONS),
      }),

    recordFriendTalk: (npc) => {
      const next = recordTalk(get().friendsProgress, npc, getDailyKey(getDailyNow()));
      if (next) commit(npc, next);
    },

    openGiftPicker: (npc) => {
      soundEngine.playUiClick();
      set({ giftNpc: npc, isGuideDialogueOpen: false, activeCourtyardMascotDialogue: null });
    },

    closeGiftPicker: () => set({ giftNpc: null }),

    giveGift: (creationId) => {
      const npc = get().giftNpc;
      const item = get().myCreations.find((c) => c.id === creationId);
      if (!npc || !item) return null;
      const r = recordGift(get().friendsProgress, npc, getDailyKey(getDailyNow()), {
        id: item.id,
        drops: item.drops,
        evaluation: evaluateBlend(item.drops, item.design),
      });
      if (!r) return null;
      soundEngine.playGiftOpen();
      set({ giftNpc: null });
      get().pushStoryNotice({
        kind: 'info',
        title: `Đã tặng "${item.name}" · +${r.points} thân thiết`,
      });
      commit(npc, r.progress);
      get().playNpcScript(getGiftScript(npc, giftReaction(r.points), item.name), { kind: 'gift', npc }, npc);
      return r.points;
    },
  };
}
