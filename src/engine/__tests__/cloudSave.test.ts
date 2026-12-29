import { createInitialTetProgress } from '../tetEvent';
import { describe, expect, it } from 'vitest';
import {
  buildCloudPayload,
  mergeCheckin,
  mergeCloudPayload,
  mergeDaily,
  mergeStory,
  parseCloudPayload,
  type CloudPayload,
} from '../cloudSave';
import { canClaimToday, claimCheckin, createInitialCheckinProgress } from '../checkin';
import { createInitialDailyProgress, recordDailySubmission } from '../dailyStreak';
import { createInitialFriendsProgress } from '../friendship';
import { createInitialAlbumProgress } from '../zodiacAlbum';
import { createInitialStoryProgress } from '../storyEngine';
import { STORY_LEVELS } from '../../data/story/chapters';
import { shiftDailyKey } from '../dailyOrder';
import type { StoryProgress } from '../../data/story/types';

const DAY = '20261210';

function storyWithLevels(n: number, xp: number): StoryProgress {
  const completedLevelIds = STORY_LEVELS.slice(0, n).map((l) => l.id);
  return {
    ...createInitialStoryProgress(),
    completedLevelIds,
    activeLevelId: STORY_LEVELS[n]?.id ?? null,
    xp,
  };
}

function payload(over: Partial<CloudPayload> = {}): CloudPayload {
  return {
    ...buildCloudPayload({
      storyProgress: createInitialStoryProgress(),
      dailyProgress: createInitialDailyProgress(),
      checkinProgress: createInitialCheckinProgress(),
      albumProgress: createInitialAlbumProgress(),
      tetProgress: createInitialTetProgress(),
      friendsProgress: createInitialFriendsProgress(),
      playerName: 'Lan',
    }),
    ...over,
  };
}

describe('cloud save merge', () => {
  it('reads saves made before the album and friendships existed', () => {
    const old = JSON.parse(JSON.stringify(payload())) as Record<string, unknown>;
    delete old.album;
    delete old.tet;
    delete old.friends;
    const parsed = parseCloudPayload(old)!;
    expect(parsed.album.cards).toEqual({});
    expect(parsed.tet).toEqual(createInitialTetProgress());
    expect(parsed.friends.points).toEqual({});
  });

  it('merges cards and friendships by maximum, in either order', () => {
    const a = payload({
      album: { version: 1, cards: { aries: { stars: 3, bestPct: 97 }, leo: { stars: 1, bestPct: 80 } } },
      friends: { ...createInitialFriendsProgress(), points: { momo: 130 }, lastGiftKey: { momo: '20261210' }, giftedIds: ['c_aaaaaa'], seen: ['momo_h2'] },
    });
    const b = payload({
      album: { version: 1, cards: { aries: { stars: 1, bestPct: 82 }, virgo: { stars: 2, bestPct: 90 } } },
      friends: { ...createInitialFriendsProgress(), points: { momo: 60, bot: 20 }, lastGiftKey: { momo: '20261212' }, giftedIds: ['c_bbbbbb'], seen: [] },
    });
    const m = mergeCloudPayload(a, b);
    expect(m.album.cards).toEqual({ aries: { stars: 3, bestPct: 97 }, leo: { stars: 1, bestPct: 80 }, virgo: { stars: 2, bestPct: 90 } });
    expect(m.friends.points).toEqual({ momo: 130, bot: 20 });
    expect(m.friends.lastGiftKey.momo).toBe('20261212');
    expect(m.friends.giftedIds.sort()).toEqual(['c_aaaaaa', 'c_bbbbbb']);
    expect(m.friends.seen).toEqual(['momo_h2']);
    expect(mergeCloudPayload(b, a).album).toEqual(m.album);
  });

  it('keeps the story run that got further, without dropping XP or pages', () => {
    const phone = { ...storyWithLevels(3, 200), pagesFound: [1], levelStars: { c1_l1: 3 } } as StoryProgress;
    const laptop = { ...storyWithLevels(1, 900), pagesFound: [2], levelStars: { c1_l1: 1 } } as StoryProgress;
    const merged = mergeStory(laptop, phone);
    expect(merged.completedLevelIds).toHaveLength(3);
    expect(merged.completedLevelIds).toEqual(phone.completedLevelIds);
    expect(merged.activeLevelId).toBe(phone.activeLevelId);
    expect(merged.xp).toBe(900);
    expect(merged.pagesFound).toEqual([1, 2]);
    expect(merged.levelStars.c1_l1).toBe(3);
    expect(mergeStory(phone, laptop)).toEqual(merged);
  });

  it('takes the streak from the device that played last and keeps records', () => {
    let a = createInitialDailyProgress();
    for (let i = 0; i < 5; i += 1) a = recordDailySubmission(a, shiftDailyKey(DAY, i), 70).progress;
    let b = createInitialDailyProgress();
    b = recordDailySubmission(b, shiftDailyKey(DAY, 7), 95).progress;
    const merged = mergeDaily(a, b);
    expect(merged.lastPlayedKey).toBe(shiftDailyKey(DAY, 7));
    expect(merged.streak).toBe(1);
    expect(merged.bestStreak).toBe(5);
    expect(merged.totalDays).toBe(5);
    expect(merged.unlockedCosmetics).toEqual(expect.arrayContaining(a.unlockedCosmetics));
    expect(merged.bestScoreByKey[shiftDailyKey(DAY, 7)]).toBe(95);
  });

  it('never lets a check-in gift be claimed twice across devices', () => {
    const fresh = createInitialCheckinProgress();
    const claimedHere = claimCheckin(fresh, DAY)!.progress;
    // Other device has not claimed today yet; after merging, today is already taken.
    const merged = mergeCheckin(fresh, claimedHere);
    expect(canClaimToday(merged, DAY)).toBe(false);
    expect(merged.totalClaims).toBe(1);
    // Merging again (signing in twice) changes nothing.
    expect(mergeCheckin(merged, claimedHere)).toEqual(merged);
  });

  it('is idempotent and order-independent on whole payloads', () => {
    const local = payload({
      story: storyWithLevels(2, 300),
      checkin: claimCheckin(createInitialCheckinProgress(), DAY)!.progress,
    });
    const remote = payload({
      story: storyWithLevels(4, 250),
      daily: recordDailySubmission(createInitialDailyProgress(), DAY, 80).progress,
      playerName: 'Lan (cloud)',
    });
    const once = mergeCloudPayload(local, remote);
    expect(mergeCloudPayload(once, remote)).toEqual(once);
    expect(mergeCloudPayload(once, once)).toEqual(once);
    expect(once.story.completedLevelIds.length).toBe(4);
    expect(once.story.xp).toBe(300);
    expect(once.daily.streak).toBe(1);
    expect(once.checkin.totalClaims).toBe(1);
    expect(once.playerName).toBe('Lan');
    expect(mergeCloudPayload(local, null)).toBe(local);
  });

  it('reads server payloads safely', () => {
    const p = payload({ story: storyWithLevels(1, 50) });
    expect(parseCloudPayload(JSON.parse(JSON.stringify(p)))).toEqual(p);
    expect(parseCloudPayload(null)).toBeNull();
    expect(parseCloudPayload({ version: 2, story: p.story })).toBeNull();
    expect(parseCloudPayload({ version: 1, story: 'nope' })).toBeNull();
    const broken = parseCloudPayload({ version: 1, story: p.story, daily: 'x', checkin: 42, playerName: 7 });
    expect(broken?.daily).toEqual(createInitialDailyProgress());
    expect(broken?.checkin).toEqual(createInitialCheckinProgress());
    expect(broken?.playerName).toBeNull();
  });
});
