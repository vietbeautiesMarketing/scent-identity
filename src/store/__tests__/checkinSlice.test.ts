import { beforeEach, describe, expect, it } from 'vitest';
import { createInitialAlbumProgress, NEW_CARD_XP } from '../../engine/zodiacAlbum';
import { useWorkshopStore } from '../useWorkshopStore';
import { createInitialStoryProgress } from '../../engine/storyEngine';
import { createInitialDailyProgress } from '../../engine/dailyStreak';
import { CRAFT_XP, CRAFT_XP_PER_DAY, createInitialCheckinProgress } from '../../engine/checkin';
import { getDailyKey, getDailyNow, getPrevDailyKey } from '../../engine/dailyOrder';
import { totalXpForLevel } from '../../engine/artisanLevel';

const store = () => useWorkshopStore.getState();

function craftOnce() {
  store().addNoteToTray('bergamot');
  store().addNoteToTray('white_tea');
  store().addNoteToTray('sandalwood');
  store().pourDrop('bergamot', 2);
  store().pourDrop('white_tea', 2);
  store().setNoteDrops('sandalwood', 2);
  store().completeDiffuserCreation();
}

describe('check-in and artisan level wiring', () => {
  beforeEach(() => {
    useWorkshopStore.setState({
      albumProgress: createInitialAlbumProgress(),
      storyProgress: createInitialStoryProgress({ freePlay: true }),
      dailyProgress: createInitialDailyProgress(),
      checkinProgress: createInitialCheckinProgress(),
      isCheckinOpen: false,
      storyNotices: [],
      drops: [],
      gameMode: 'free',
      sceneArea: 'courtyard',
    });
  });

  it('claims today’s gift once, grants XP and announces the level-up', () => {
    useWorkshopStore.setState({
      storyProgress: { ...createInitialStoryProgress({ freePlay: true }), xp: totalXpForLevel(2) - 5 },
    });
    const reward = store().claimCheckin();
    expect(reward).toEqual({ day: 1, xp: 20 });
    expect(store().storyProgress.xp).toBe(totalXpForLevel(2) + 15);
    expect(store().checkinProgress.totalClaims).toBe(1);
    const titles = store().storyNotices.map((n) => n.title);
    expect(titles.some((t) => t.startsWith('Điểm danh ngày 1'))).toBe(true);
    expect(titles.some((t) => t.includes('Lên Cấp 2'))).toBe(true);

    expect(store().claimCheckin()).toBeNull();
    expect(store().checkinProgress.totalClaims).toBe(1);
  });

  it('unlocks the pearl collar on day 7', () => {
    const yesterday = getPrevDailyKey(getDailyKey(getDailyNow()));
    useWorkshopStore.setState({
      checkinProgress: { ...createInitialCheckinProgress(), lastClaimKey: yesterday, cycleDay: 6, totalClaims: 6 },
    });
    expect(store().claimCheckin()).toEqual({ day: 7, xp: 120, cosmetic: 'collar_pearl' });
    expect(store().checkinProgress.unlockedCosmetics).toContain('collar_pearl');
    expect(store().checkinProgress.cycles).toBe(1);
  });

  it('gives crafting XP for the first few bottles of the day and stamps the level', () => {
    const start = store().storyProgress.xp;
    for (let i = 0; i < CRAFT_XP_PER_DAY + 1; i += 1) craftOnce();
    expect(store().storyProgress.xp).toBe(start + CRAFT_XP * CRAFT_XP_PER_DAY + NEW_CARD_XP);
    expect(store().latestCreatedDiffuser?.creatorLevel).toBe(2);
  });

  it('a level-up from crafting mentions the unlocked collar', () => {
    useWorkshopStore.setState({
      storyProgress: { ...createInitialStoryProgress({ freePlay: true }), xp: totalXpForLevel(10) - 1 },
    });
    craftOnce();
    const notice = store().storyNotices.find((n) => n.title.includes('Lên Cấp 10'));
    expect(notice?.body).toContain('Đồng Rêu');
  });
});
