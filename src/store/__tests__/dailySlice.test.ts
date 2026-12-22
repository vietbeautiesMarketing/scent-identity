import { beforeEach, describe, expect, it } from 'vitest';
import { createInitialAlbumProgress, NEW_CARD_XP } from '../../engine/zodiacAlbum';
import { useWorkshopStore } from '../useWorkshopStore';
import { createInitialStoryProgress } from '../../engine/storyEngine';
import { createInitialDailyProgress } from '../../engine/dailyStreak';
import { dailyChallengeId, getDailyKey, getDailyNow, getPrevDailyKey } from '../../engine/dailyOrder';
import { CRAFT_XP_PER_DAY, createInitialCheckinProgress } from '../../engine/checkin';

const store = () => useWorkshopStore.getState();
const todayId = () => dailyChallengeId(getDailyKey(getDailyNow()));

function craftOnce() {
  store().addNoteToTray('bergamot');
  store().addNoteToTray('white_tea');
  store().addNoteToTray('sandalwood');
  store().pourDrop('bergamot', 2);
  store().pourDrop('white_tea', 2);
  store().setNoteDrops('sandalwood', 2);
  store().completeDiffuserCreation();
}

describe('daily order wiring', () => {
  beforeEach(() => {
    useWorkshopStore.setState({
      albumProgress: createInitialAlbumProgress(),
      storyProgress: createInitialStoryProgress({ freePlay: true }),
      dailyProgress: createInitialDailyProgress(),
      // Crafting XP used up for today, so only daily-order XP moves the totals here.
      checkinProgress: {
        ...createInitialCheckinProgress(),
        xpCraftsByKey: { [getDailyKey(getDailyNow())]: CRAFT_XP_PER_DAY },
      },
      lastDailyResult: null,
      storyNotices: [],
      drops: [],
      gameMode: 'free',
      sceneArea: 'courtyard',
      isMissionPanelOpen: false,
    });
  });

  it('is locked until chapter 2 is done (unless free play)', () => {
    useWorkshopStore.setState({ storyProgress: createInitialStoryProgress({ freePlay: false }) });
    store().startDailyOrder();
    expect(store().gameMode).toBe('free');
    expect(store().storyNotices[store().storyNotices.length - 1]?.kind).toBe('lock');
  });

  it('takes today’s order and records the streak, XP and badge on craft', () => {
    store().startDailyOrder();
    expect(store().gameMode).toBe('challenge');
    expect(store().activeChallengeId).toBe(todayId());

    const xpBefore = store().storyProgress.xp;
    craftOnce();
    const result = store().lastDailyResult;
    expect(result?.isFirstToday).toBe(true);
    expect(result?.streak).toBe(1);
    expect(result?.xpGained).toBeGreaterThanOrEqual(30);
    expect(store().storyProgress.xp).toBe(xpBefore + (result?.xpGained ?? 0) + NEW_CARD_XP);
    expect(store().dailyProgress.unlockedCosmetics).toContain('badge_sprout');
    expect(store().latestCreatedDiffuser?.challengeId).toBe(todayId());
    expect(store().latestCreatedDiffuser?.creatorBadgeEmoji).toBe('🌱');

    // A retry the same day gives no extra XP and keeps the streak.
    const xpAfterFirst = store().storyProgress.xp;
    useWorkshopStore.setState({ gameMode: 'challenge', activeChallengeId: todayId() });
    craftOnce();
    expect(store().lastDailyResult?.isFirstToday).toBe(false);
    expect(store().storyProgress.xp).toBe(xpAfterFirst);
    expect(store().dailyProgress.streak).toBe(1);
  });

  it('continues a streak from yesterday and ignores stale orders', () => {
    const yesterday = getPrevDailyKey(getDailyKey(getDailyNow()));
    useWorkshopStore.setState({
      dailyProgress: { ...createInitialDailyProgress(), lastPlayedKey: yesterday, streak: 2, claimedMilestones: [1] },
    });
    // Yesterday's order submitted today does not count.
    useWorkshopStore.setState({ gameMode: 'challenge', activeChallengeId: dailyChallengeId(yesterday) });
    craftOnce();
    expect(store().lastDailyResult).toBeNull();
    expect(store().dailyProgress.streak).toBe(2);

    useWorkshopStore.setState({ gameMode: 'challenge', activeChallengeId: todayId() });
    craftOnce();
    expect(store().dailyProgress.streak).toBe(3);
    expect(store().lastDailyResult?.newlyUnlocked).toEqual(['collar_rose_gold']);
  });

  it('opens the orders tab from Hoàng', () => {
    store().openDailyOrderPanel();
    expect(store().isMissionPanelOpen).toBe(true);
    expect(store().missionPanelTab).toBe('orders');
    expect(store().activeChallengeId).toBe(todayId());
  });
});
