import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createInitialFriendsProgress } from '../../engine/friendship';
import { decodeChallenge, encodeChallenge } from '../../engine/shareChallenge';
import { createInitialStoryProgress } from '../../engine/storyEngine';
import { createInitialAlbumProgress } from '../../engine/zodiacAlbum';
import { createDefaultDiffuserDesign } from '../../engine/fragranceEngine';
import { isStoryBlocked } from '../storySlice';
import { useWorkshopStore } from '../useWorkshopStore';

const store = () => useWorkshopStore.getState();
const aries = [
  { noteId: 'mandarin_tangerine', drops: 2 },
  { noteId: 'velvet_rose', drops: 3 },
  { noteId: 'sandalwood', drops: 3 },
];
const craft = (drops = aries) => {
  useWorkshopStore.setState({ drops, design: { ...createDefaultDiffuserDesign(), reedCount: 7 } });
  store().completeDiffuserCreation();
};
const settle = () => useWorkshopStore.setState({ isVoucherPopupOpen: false, isIdentityModalOpen: false });

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}')));
  useWorkshopStore.setState({
    gamePhase: 'playing',
    sceneArea: 'interior',
    activeZone: 'roam',
    storyProgress: createInitialStoryProgress({ freePlay: true }),
    friendsProgress: createInitialFriendsProgress(),
    albumProgress: createInitialAlbumProgress(),
    myCreations: [],
    giftNpc: null,
    storyNotices: [],
    storyDialogueQueue: [],
    activeStoryDialogue: null,
    friendChallenge: null,
    friendChallengePhase: null,
    friendChallengeResult: null,
    gameMode: 'free',
  });
  settle();
});

describe('album, gifts and friend challenges through the store', () => {
  it('crafting opens an album card and leaves a bottle to give away', () => {
    craft();
    expect(store().albumProgress.cards.aries?.stars).toBe(3);
    expect(store().myCreations).toHaveLength(1);
    settle();

    store().openGiftPicker('momo');
    const id = store().myCreations[0].id;
    expect(store().giveGift(id)).toBeGreaterThanOrEqual(15);
    expect(store().giftNpc).toBeNull();
    expect(store().activeStoryDialogue?.beat).toEqual({ kind: 'gift', npc: 'momo' });
    store().closeStoryDialogue();

    craft();
    store().openGiftPicker('momo');
    expect(store().giveGift(store().myCreations[0].id)).toBeNull();
  });

  it('tells a heart story once, after the main story, and pays heart 3 once', () => {
    useWorkshopStore.setState({
      friendsProgress: { ...createInitialFriendsProgress(), points: { chi_nha: 215 }, seen: [] },
    });
    // Level 1 still belongs to Chị Nhã: her story beat comes first.
    store().talkToStoryNpc('chi_nha');
    expect(store().activeStoryDialogue?.beat.kind).toBe('intro');
    expect(store().storyProgress.xp).toBe(100);
    store().closeStoryDialogue();
    store().talkToStoryNpc('chi_nha');
    expect(store().activeStoryDialogue?.beat).toEqual({ kind: 'friendship', npc: 'chi_nha', heart: 2 });
    store().closeStoryDialogue();
    store().talkToStoryNpc('chi_nha');
    expect(store().activeStoryDialogue?.beat.kind).toBe('hint');
    expect(store().storyProgress.xp).toBe(100);
  });

  it('runs a friend order: no leaderboard entry, unlocked shelf, result after the popups', () => {
    const from = { creatorName: 'An', drops: aries, design: createDefaultDiffuserDesign(), challengeId: 'deep_focus_desk' };
    useWorkshopStore.setState({
      storyProgress: createInitialStoryProgress({ freePlay: false }),
      friendChallenge: decodeChallenge(encodeChallenge(from)),
      friendChallengePhase: 'waiting',
    });
    expect(store().checkFamilyUnlocked('woody')).toBe(false);
    store().pumpStoryDirector();
    expect(store().friendChallengePhase).toBe('offer');
    expect(isStoryBlocked(store())).toBe(true);

    store().acceptFriendChallenge();
    expect(store()).toMatchObject({ friendChallengePhase: 'active', gameMode: 'challenge', activeChallengeId: 'deep_focus_desk' });
    expect(store().checkFamilyUnlocked('woody')).toBe(true);

    craft();
    expect(store().latestCreatedDiffuser?.challengeId).toBeUndefined();
    expect(store().friendChallengePhase).toBe('judged');
    store().pumpStoryDirector();
    expect(store().friendChallengePhase).toBe('judged'); // voucher popup still open
    settle();
    store().pumpStoryDirector();
    expect(store().friendChallengePhase).toBe('result');
    expect(store().friendChallengeResult?.kind).toBe('order');

    store().endFriendChallenge();
    expect(store()).toMatchObject({ friendChallenge: null, friendChallengePhase: null, gameMode: 'free' });
  });
});
