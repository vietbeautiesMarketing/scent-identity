import { describe, expect, it } from 'vitest';
import { shiftDailyKey } from '../dailyOrder';
import { createInitialAlbumProgress } from '../zodiacAlbum';
import { createInitialCheckinProgress } from '../checkin';
import { createInitialDailyProgress } from '../dailyStreak';
import { isStyleUnlocked } from '../cosmetics';
import {
  canClaimLixi,
  claimLixi,
  countLixi,
  createInitialTetProgress,
  getTetFortune,
  getTetProgressFor,
  getUnseenTetStage,
  markTetStageSeen,
  mergeTet,
  migrateTetProgress,
  type TetProgress,
} from '../tetEvent';

function collect(p: TetProgress, from: string, days: number, orders = false): TetProgress {
  let key = from;
  for (let i = 0; i < days; i += 1) {
    p = claimLixi(p, key, 'tree')?.progress ?? p;
    if (orders) p = claimLixi(p, key, 'order')?.progress ?? p;
    key = shiftDailyKey(key, 1);
  }
  return p;
}

describe('Tết lì xì', () => {
  it('gives one per source per day, only in season', () => {
    const start = createInitialTetProgress();
    expect(claimLixi(start, '20261228', 'tree')).toBeNull();
    expect(claimLixi(start, '20270221', 'order')).toBeNull();
    const one = claimLixi(start, '20261229', 'tree')!;
    expect(one.lixi).toBe(1);
    expect(claimLixi(one.progress, '20261229', 'tree')).toBeNull();
    const two = claimLixi(one.progress, '20261229', 'order')!;
    expect(two.lixi).toBe(2);
    expect(claimLixi(two.progress, '20261229', 'order')).toBeNull();
    expect(canClaimLixi(two.progress, '20261230', 'tree')).toBe(true);
  });

  it('does not pay again when the clock goes back', () => {
    const p = collect(createInitialTetProgress(), '20270110', 1);
    expect(claimLixi(p, '20270105', 'tree')).toBeNull();
    const nextYear = claimLixi(p, '20280120', 'tree')!.progress;
    expect(claimLixi(nextYear, '20270111', 'tree')).toBeNull();
  });

  it('unlocks at 3, 10 and 20, reachable even when starting on mùng 1', () => {
    expect(collect(createInitialTetProgress(), '20261229', 2).unlocked).toEqual([]);
    expect(collect(createInitialTetProgress(), '20261229', 3).unlocked).toEqual(['peach_reed']);
    expect(collect(createInitialTetProgress(), '20261229', 10).unlocked).toEqual(['peach_reed', 'lucky_red_collar']);
    const late = collect(createInitialTetProgress(), '20270206', 15, true);
    expect(countLixi(late)).toBe(30);
    expect(late.unlocked).toHaveLength(3);
    const ctx = {
      dailyProgress: createInitialDailyProgress(),
      checkinProgress: createInitialCheckinProgress(),
      albumProgress: createInitialAlbumProgress(),
      level: 1,
    };
    expect(isStyleUnlocked({ ...ctx, tetProgress: late }, { collar: 'lucky_red' })).toBe(true);
    expect(isStyleUnlocked({ ...ctx, tetProgress: createInitialTetProgress() }, { reed: 'peach_blossom' })).toBe(false);
    expect(isStyleUnlocked(ctx, { reed: 'peach_blossom' })).toBe(false);
  });

  it('starts counting afresh next year but keeps what was unlocked', () => {
    const p = collect(createInitialTetProgress(), '20261229', 5);
    expect(countLixi(getTetProgressFor(p, '20280120'))).toBe(0);
    const next = claimLixi(p, '20280120', 'tree')!;
    expect(next.lixi).toBe(1);
    expect(next.newlyUnlocked).toEqual([]);
    expect(next.progress.unlocked).toEqual(['peach_reed']);
  });

  it('announces each stage once', () => {
    let p = createInitialTetProgress();
    expect(getUnseenTetStage(p, '20261228')).toBeNull();
    expect(getUnseenTetStage(p, '20261229')).toBe(1);
    p = markTetStageSeen(p, '20261229');
    expect(getUnseenTetStage(p, '20270111')).toBeNull();
    expect(getUnseenTetStage(p, '20270130')).toBe(3);
  });

  it('merges two devices without losing or doubling a day', () => {
    const base = collect(createInitialTetProgress(), '20261229', 1);
    const a = collect(base, '20261230', 1);
    const b = claimLixi(claimLixi(base, '20261230', 'tree')!.progress, '20261230', 'order')!.progress;
    const m = mergeTet(a, b);
    expect(countLixi(m)).toBe(3);
    expect(m.unlocked).toEqual(['peach_reed']);
    expect(mergeTet(b, a)).toEqual(m);
    const later = claimLixi(a, '20280120', 'tree')!.progress;
    expect(mergeTet(b, later).year).toBe(2028);
    expect(mergeTet(b, createInitialTetProgress())).toEqual(b);
  });

  it('cleans up broken saves', () => {
    expect(migrateTetProgress('x')).toEqual(createInitialTetProgress());
    expect(
      migrateTetProgress({ year: 2027, picks: ['20261230', '20261230', 5, '20260505'], unlocked: ['peach_reed', 'nope'], seenStage: 9 })
    ).toEqual({ version: 1, year: 2027, picks: ['20261230'], orders: [], seenStage: 0, unlocked: ['peach_reed'] });
  });

  it('gives a stable fortune with an oil the player can use', () => {
    expect(getTetFortune('20261229')).toEqual(getTetFortune('20261229'));
    for (let i = 0, k = '20261229'; i < 54; i += 1, k = shiftDailyKey(k, 1)) {
      expect(getTetFortune(k, (f) => f === 'fresh').note.family).toBe('fresh');
    }
  });
});
