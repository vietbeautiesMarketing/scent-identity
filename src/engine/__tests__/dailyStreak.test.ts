import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createInitialDailyProgress,
  DAILY_STORAGE_KEY,
  getDailyBadgeEmoji,
  getLiveStreak,
  getNextMilestone,
  loadDailyProgress,
  migrateDailyProgress,
  recordDailySubmission,
  saveDailyProgress,
} from '../dailyStreak';
import { createInitialCheckinProgress } from '../checkin';
import { isStyleUnlocked as isStyleUnlockedCtx } from '../cosmetics';

const isStyleUnlocked = (
  dailyProgress: ReturnType<typeof createInitialDailyProgress>,
  style: Parameters<typeof isStyleUnlockedCtx>[1]
) => isStyleUnlockedCtx({ dailyProgress, checkinProgress: createInitialCheckinProgress(), level: 1 }, style);
import { shiftDailyKey } from '../dailyOrder';

function playDays(start: string, days: number, score = 80) {
  let p = createInitialDailyProgress();
  const unlocked: string[] = [];
  let key = start;
  for (let i = 0; i < days; i += 1) {
    const r = recordDailySubmission(p, key, score);
    p = r.progress;
    unlocked.push(...r.newlyUnlocked);
    key = shiftDailyKey(key, 1);
  }
  return { p, unlocked, lastKey: shiftDailyKey(key, -1) };
}

describe('recordDailySubmission', () => {
  it('starts a streak and awards the first badge', () => {
    const r = recordDailySubmission(createInitialDailyProgress(), '20261219', 72);
    expect(r.isFirstToday).toBe(true);
    expect(r.progress.streak).toBe(1);
    expect(r.newlyUnlocked).toEqual(['badge_sprout']);
    expect(getDailyBadgeEmoji(r.progress)).toBe('🌱');
  });

  it('keeps the streak on same-day retries and only raises the best score', () => {
    let p = recordDailySubmission(createInitialDailyProgress(), '20261219', 72).progress;
    const retry = recordDailySubmission(p, '20261219', 90);
    expect(retry.isFirstToday).toBe(false);
    expect(retry.isNewBest).toBe(true);
    expect(retry.newlyUnlocked).toEqual([]);
    p = retry.progress;
    expect(p.streak).toBe(1);
    expect(p.totalDays).toBe(1);
    expect(p.bestScoreByKey['20261219']).toBe(90);
    expect(recordDailySubmission(p, '20261219', 60).progress.bestScoreByKey['20261219']).toBe(90);
  });

  it('grows on consecutive days and resets after a missed day', () => {
    const { p, unlocked, lastKey } = playDays('20261229', 7);
    expect(p.streak).toBe(7);
    expect(unlocked).toEqual([
      'badge_sprout',
      'collar_rose_gold',
      'reed_gilded',
      'collar_jade_celadon',
      'badge_fire',
    ]);
    expect(getDailyBadgeEmoji(p)).toBe('🔥');
    expect(isStyleUnlocked(p, { collar: 'rose_gold' })).toBe(true);
    expect(isStyleUnlocked(p, { collar: 'midnight_lacquer' })).toBe(false);
    expect(getNextMilestone(p)?.streak).toBe(14);

    const skipped = shiftDailyKey(lastKey, 2);
    expect(getLiveStreak(p, shiftDailyKey(lastKey, 1))).toBe(7);
    expect(getLiveStreak(p, skipped)).toBe(0);
    const after = recordDailySubmission(p, skipped, 70);
    expect(after.progress.streak).toBe(1);
    expect(after.progress.bestStreak).toBe(7);
    // Milestones are never awarded twice.
    expect(after.newlyUnlocked).toEqual([]);
  });

  it('keeps only 14 days of scores', () => {
    const { p } = playDays('20261201', 20);
    expect(Object.keys(p.bestScoreByKey)).toHaveLength(14);
    expect(p.bestScoreByKey['20261201']).toBeUndefined();
    expect(p.bestScoreByKey['20261220']).toBe(80);
  });

  it('default styles are always unlocked', () => {
    const p = createInitialDailyProgress();
    expect(isStyleUnlocked(p, { collar: 'champagne_gold' })).toBe(true);
    expect(isStyleUnlocked(p, { reed: 'natural_rattan' })).toBe(true);
    expect(isStyleUnlocked(p, { reed: 'gilded' })).toBe(false);
  });
});

describe('persistence', () => {
  beforeEach(() => {
    const mem = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => void mem.set(k, v),
      removeItem: (k: string) => void mem.delete(k),
      clear: () => mem.clear(),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('round-trips and survives corrupted storage', () => {
    const { p } = playDays('20261219', 3);
    saveDailyProgress(p);
    expect(loadDailyProgress()).toEqual(p);

    localStorage.setItem(DAILY_STORAGE_KEY, '{not json');
    expect(loadDailyProgress()).toEqual(createInitialDailyProgress());

    const migrated = migrateDailyProgress({
      streak: -4,
      lastPlayedKey: 'yesterday',
      bestScoreByKey: { '20261219': 140, bogus: 3 },
      unlockedCosmetics: ['collar_rose_gold', 'hacked', 'collar_rose_gold'],
    });
    expect(migrated.streak).toBe(0);
    expect(migrated.lastPlayedKey).toBeNull();
    expect(migrated.bestScoreByKey).toEqual({ '20261219': 100 });
    expect(migrated.unlockedCosmetics).toEqual(['collar_rose_gold']);
  });
});
