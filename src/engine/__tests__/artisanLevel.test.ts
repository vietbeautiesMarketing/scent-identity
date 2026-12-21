import { describe, expect, it } from 'vitest';
import {
  ARTISAN_MAX_LEVEL,
  diffLevelUps,
  getArtisanLevel,
  getArtisanTitle,
  getLevelForStyle,
  getNextLevelReward,
  LEVEL_REWARDS,
  totalXpForLevel,
  xpToNextLevel,
} from '../artisanLevel';
import { STORY_LEVELS } from '../../data/story/chapters';
import { COLLAR_STYLE_OPTIONS, REED_STYLE_OPTIONS } from '../../data/diffuserStyles';

describe('artisan level curve', () => {
  it('starts at level 1 and crosses levels exactly at the threshold', () => {
    expect(getArtisanLevel(0)).toMatchObject({ level: 1, xpIntoLevel: 0, xpForNext: 60, isMax: false });
    expect(getArtisanLevel(59).level).toBe(1);
    expect(getArtisanLevel(60)).toMatchObject({ level: 2, xpIntoLevel: 0, xpForNext: 80 });
    expect(totalXpForLevel(10)).toBe(60 * 9 + 10 * 9 * 8);
    expect(getArtisanLevel(totalXpForLevel(10) - 1).level).toBe(9);
    expect(getArtisanLevel(totalXpForLevel(10)).level).toBe(10);
    expect(getArtisanLevel(-5).level).toBe(1);
    expect(getArtisanLevel(Number.NaN).level).toBe(1);
  });

  it('caps at level 50', () => {
    const max = getArtisanLevel(totalXpForLevel(ARTISAN_MAX_LEVEL) + 99999);
    expect(max).toMatchObject({ level: 50, isMax: true, progress01: 1, xpForNext: 0 });
    expect(xpToNextLevel(49)).toBe(60 + 20 * 48);
  });

  it('the whole story lands around level 13–14', () => {
    const storyXp = STORY_LEVELS.reduce((sum, l) => sum + l.rewards.xp + 40, 0);
    const level = getArtisanLevel(storyXp).level;
    expect(level).toBeGreaterThanOrEqual(12);
    expect(level).toBeLessThanOrEqual(15);
  });

  it('reports every level crossed at once, and none when XP goes down', () => {
    expect(diffLevelUps(0, totalXpForLevel(4))).toEqual([2, 3, 4]);
    expect(diffLevelUps(100, 100)).toEqual([]);
    expect(diffLevelUps(totalXpForLevel(5), 0)).toEqual([]);
  });

  it('titles and rewards are consistent', () => {
    expect(getArtisanTitle(1)).toBe('Học Việc');
    expect(getArtisanTitle(9)).toBe('Thợ Pha Tập Sự');
    expect(getArtisanTitle(10)).toBe('Thợ Hương');
    expect(getArtisanTitle(50)).toBe('Huyền Thoại Miyako');
    expect(getNextLevelReward(10)?.level).toBe(15);
    expect(getNextLevelReward(50)).toBeNull();
    const collarIds = new Set(COLLAR_STYLE_OPTIONS.map((o) => o.id));
    const reedIds = new Set(REED_STYLE_OPTIONS.map((o) => o.id));
    for (const r of LEVEL_REWARDS) {
      expect(r.level).toBeGreaterThanOrEqual(1);
      expect(r.level).toBeLessThanOrEqual(ARTISAN_MAX_LEVEL);
      if (r.collarStyle) expect(collarIds.has(r.collarStyle)).toBe(true);
      if (r.reedStyle) expect(reedIds.has(r.reedStyle)).toBe(true);
    }
    expect(getLevelForStyle({ collar: 'copper_patina' })).toBe(10);
    expect(getLevelForStyle({ reed: 'rosewood' })).toBe(20);
    expect(getLevelForStyle({ collar: 'oak' })).toBeNull();
  });
});
