import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  canClaimToday,
  CHECKIN_STORAGE_KEY,
  claimCheckin,
  CRAFT_XP,
  CRAFT_XP_PER_DAY,
  createInitialCheckinProgress,
  getCheckinCalendarView,
  getCraftXpLeftToday,
  loadCheckinProgress,
  migrateCheckinProgress,
  recordCraftXp,
  saveCheckinProgress,
  type CheckinProgress,
} from '../checkin';
import { shiftDailyKey } from '../dailyOrder';
import { createInitialDailyProgress } from '../dailyStreak';
import { getPlayerBadgeEmoji, getStyleUnlock, isStyleUnlocked } from '../cosmetics';

const START = '20261201';

function claimDays(days: number[], p: CheckinProgress = createInitialCheckinProgress()) {
  const rewards = [];
  for (const offset of days) {
    const r = claimCheckin(p, shiftDailyKey(START, offset));
    if (!r) throw new Error(`claim failed on day ${offset}`);
    p = r.progress;
    rewards.push(r);
  }
  return { p, rewards };
}

describe('daily check-in', () => {
  it('claims once per day', () => {
    const { p } = claimDays([0]);
    expect(p).toMatchObject({ cycleDay: 1, totalClaims: 1, lastClaimKey: START });
    expect(canClaimToday(p, START)).toBe(false);
    expect(claimCheckin(p, START)).toBeNull();
    expect(canClaimToday(p, shiftDailyKey(START, 1))).toBe(true);
  });

  it('missing days never resets the calendar', () => {
    const { p, rewards } = claimDays([0, 3, 10]);
    expect(p.cycleDay).toBe(3);
    expect(rewards.map((r) => r.reward.xp)).toEqual([20, 30, 40]);
  });

  it('wraps after day 7 with a different big gift each cycle', () => {
    const { p, rewards } = claimDays(Array.from({ length: 21 }, (_, i) => i));
    expect(rewards[6].reward).toMatchObject({ day: 7, xp: 120, cosmetic: 'collar_pearl' });
    expect(rewards[7].reward.day).toBe(1);
    expect(rewards[13].reward).toMatchObject({ day: 7, cosmetic: 'reed_lavender' });
    expect(rewards[20].reward).toEqual({ day: 7, xp: 150 });
    expect(p.cycles).toBe(3);
  });

  it('unlocks the 15- and 30-day badges', () => {
    const fifteen = claimDays(Array.from({ length: 15 }, (_, i) => i));
    expect(fifteen.rewards[14].newlyUnlocked).toEqual(['badge_regular']);
    const thirty = claimDays(Array.from({ length: 15 }, (_, i) => i + 15), fifteen.p);
    expect(thirty.p.unlockedCosmetics).toEqual(
      expect.arrayContaining(['collar_pearl', 'reed_lavender', 'badge_regular', 'badge_loyal'])
    );
    const badges = { dailyProgress: createInitialDailyProgress(), checkinProgress: thirty.p };
    expect(getPlayerBadgeEmoji(badges)).toBe('💎');
    expect(getPlayerBadgeEmoji({ ...badges, checkinProgress: fifteen.p })).toBe('🎁');
    expect(
      getPlayerBadgeEmoji({
        dailyProgress: { ...createInitialDailyProgress(), unlockedCosmetics: ['badge_crown'] },
        checkinProgress: thirty.p,
      })
    ).toBe('👑');
  });

  it('ignores a clock moved backwards', () => {
    const { p } = claimDays([5]);
    expect(canClaimToday(p, shiftDailyKey(START, 2))).toBe(false);
    expect(claimCheckin(p, shiftDailyKey(START, 2))).toBeNull();
  });

  it('shows the finished cycle on its last day, then a fresh one', () => {
    const { p } = claimDays([0, 1, 2, 3, 4, 5, 6]);
    expect(getCheckinCalendarView(p, shiftDailyKey(START, 6))).toEqual({
      cycleIndex: 0,
      claimedDays: 7,
      todayDay: null,
    });
    expect(getCheckinCalendarView(p, shiftDailyKey(START, 7))).toEqual({
      cycleIndex: 1,
      claimedDays: 0,
      todayDay: 1,
    });
  });

  it('caps crafting XP per day', () => {
    let p = createInitialCheckinProgress();
    const xps: number[] = [];
    for (let i = 0; i < CRAFT_XP_PER_DAY + 2; i += 1) {
      const r = recordCraftXp(p, START);
      p = r.progress;
      xps.push(r.xp);
    }
    expect(xps.filter((x) => x === CRAFT_XP)).toHaveLength(CRAFT_XP_PER_DAY);
    expect(getCraftXpLeftToday(p, START)).toBe(0);
    expect(recordCraftXp(p, shiftDailyKey(START, 1)).xp).toBe(CRAFT_XP);
  });

  it('unlocks styles from streaks, levels and check-ins', () => {
    const ctx = {
      dailyProgress: createInitialDailyProgress(),
      checkinProgress: createInitialCheckinProgress(),
      level: 1,
    };
    expect(getStyleUnlock({ collar: 'pearl' })?.kind).toBe('checkin');
    expect(getStyleUnlock({ collar: 'copper_patina' })).toEqual({ kind: 'level', level: 10 });
    expect(getStyleUnlock({ collar: 'rose_gold' })?.kind).toBe('streak');
    expect(isStyleUnlocked(ctx, { collar: 'pearl' })).toBe(false);
    expect(isStyleUnlocked(ctx, { collar: 'copper_patina' })).toBe(false);
    expect(isStyleUnlocked({ ...ctx, level: 10 }, { collar: 'copper_patina' })).toBe(true);
    expect(isStyleUnlocked({ ...ctx, level: 29 }, { collar: 'obsidian_gold' })).toBe(false);
    expect(
      isStyleUnlocked(
        { ...ctx, checkinProgress: { ...ctx.checkinProgress, unlockedCosmetics: ['collar_pearl'] } },
        { collar: 'pearl' }
      )
    ).toBe(true);
    expect(isStyleUnlocked(ctx, { reed: 'black_fiber' })).toBe(true);
  });
});

describe('check-in persistence', () => {
  let mem: Record<string, string>;
  beforeEach(() => {
    mem = {};
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => (k in mem ? mem[k] : null),
      setItem: (k: string, v: string) => {
        mem[k] = v;
      },
      removeItem: (k: string) => {
        delete mem[k];
      },
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('round-trips and survives broken data', () => {
    const { p } = claimDays([0, 1]);
    saveCheckinProgress(p);
    expect(loadCheckinProgress()).toEqual(p);

    mem[CHECKIN_STORAGE_KEY] = '{not json';
    expect(loadCheckinProgress()).toEqual(createInitialCheckinProgress());

    const fixed = migrateCheckinProgress({
      lastClaimKey: 'yesterday',
      cycleDay: 99,
      totalClaims: -3,
      unlockedCosmetics: ['collar_pearl', 'hack', 'collar_pearl'],
      xpCraftsByKey: { [START]: 50, bogus: 1 },
    });
    expect(fixed).toMatchObject({
      lastClaimKey: null,
      cycleDay: 7,
      totalClaims: 0,
      unlockedCosmetics: ['collar_pearl'],
      xpCraftsByKey: { [START]: CRAFT_XP_PER_DAY },
    });
  });
});
