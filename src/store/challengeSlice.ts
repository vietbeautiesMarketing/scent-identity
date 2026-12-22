import { soundEngine } from '../audio/soundEngine';
import {
  CHALLENGE_PARAM,
  judgeChallenge,
  type FriendChallenge,
  type FriendChallengeResult,
} from '../engine/shareChallenge';
import type { CraftedDiffuser } from '../types/fragrance';
import { trackEvent } from '../utils/analytics';
import type { GameMode, WorkshopState } from './useWorkshopStore';

/** waiting → offer → active → judged → result. `waiting` and `judged` wait for a quiet moment. */
export type FriendChallengePhase = 'waiting' | 'offer' | 'active' | 'judged' | 'result';

export interface ChallengeSliceState {
  friendChallenge: FriendChallenge | null;
  friendChallengePhase: FriendChallengePhase | null;
  friendChallengeResult: FriendChallengeResult | null;
  /** Shows a waiting offer or result; returns true if it took the screen. */
  pumpFriendChallenge: () => boolean;
  acceptFriendChallenge: () => void;
  /** Leaves the challenge at any point (declined, given up or result read). */
  endFriendChallenge: () => void;
  retryFriendChallenge: () => void;
  /** Scores the finished diffuser against the friend's. */
  judgeFriendChallenge: (mine: Pick<CraftedDiffuser, 'drops' | 'design' | 'evaluation'>) => void;
}

type SetFn = (partial: Partial<WorkshopState>) => void;
type GetFn = () => WorkshopState;

/** Once answered, the link must not offer the same challenge again on reload. */
function dropChallengeParam(): void {
  if (typeof window === 'undefined' || !window.history?.replaceState) return;
  const url = new URL(window.location.href);
  if (!url.searchParams.has(CHALLENGE_PARAM)) return;
  url.searchParams.delete(CHALLENGE_PARAM);
  window.history.replaceState(null, '', url.toString());
}

export function createChallengeSlice(
  set: SetFn,
  get: GetFn,
  incoming: FriendChallenge | null
): ChallengeSliceState {
  let before: { gameMode: GameMode; activeChallengeId: string } | null = null;

  const start = () => {
    const ch = get().friendChallenge;
    if (!ch) return;
    before ??= { gameMode: get().gameMode, activeChallengeId: get().activeChallengeId };
    set({
      friendChallengePhase: 'active',
      friendChallengeResult: null,
      ...(ch.challenge
        ? { gameMode: 'challenge' as const, activeChallengeId: ch.challenge.id }
        : { gameMode: 'free' as const }),
    });
    if (get().sceneArea === 'interior') {
      get().goToZone('shelf');
    } else {
      soundEngine.playUiClick();
      get().pushStoryNotice({
        kind: 'info',
        title: `Đã nhận thách của ${ch.from.creatorName}`,
        body: 'Vào Studio, chọn 3 lọ ở Kệ Tinh Dầu rồi pha ở Bàn Pha Chế.',
      });
    }
  };

  return {
    friendChallenge: incoming,
    friendChallengePhase: incoming ? 'waiting' : null,
    friendChallengeResult: null,

    pumpFriendChallenge: () => {
      const phase = get().friendChallengePhase;
      if (phase === 'waiting') {
        set({ friendChallengePhase: 'offer' });
        trackEvent('friend_challenge_open', { kind: get().friendChallenge?.kind });
        return true;
      }
      if (phase === 'judged') {
        set({ friendChallengePhase: 'result' });
        if (get().friendChallengeResult?.outcome === 'win') soundEngine.playSuccessFanfare();
        else soundEngine.playChatPop();
        return true;
      }
      return false;
    },

    acceptFriendChallenge: () => {
      dropChallengeParam();
      start();
    },

    retryFriendChallenge: start,

    endFriendChallenge: () => {
      dropChallengeParam();
      soundEngine.playUiClick();
      set({
        friendChallenge: null,
        friendChallengePhase: null,
        friendChallengeResult: null,
        ...(before ?? {}),
      });
      before = null;
    },

    judgeFriendChallenge: (mine) => {
      const ch = get().friendChallenge;
      if (!ch || get().friendChallengePhase !== 'active') return;
      set({ friendChallengeResult: judgeChallenge(ch, mine), friendChallengePhase: 'judged' });
    },
  };
}
