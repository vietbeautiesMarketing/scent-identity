import { describe, expect, it } from 'vitest';
import { getGiftScript, getHeartStory } from '../../data/story/friendship';
import { createDefaultDiffuserDesign, evaluateBlend } from '../fragranceEngine';
import { shiftDailyKey } from '../dailyOrder';
import {
  createInitialFriendsProgress,
  FRIEND_NPCS,
  getHearts,
  getPendingHeartStory,
  hasFriendsBadge,
  heartKey,
  markSeen,
  migrateFriendsProgress,
  recordGift,
  recordTalk,
  scoreGift,
  STORY_HEARTS,
} from '../friendship';

const DAY = '20261222';
const gift = (id: string, drops: { noteId: string; drops: number }[]) => ({
  id,
  drops,
  evaluation: evaluateBlend(drops, createDefaultDiffuserDesign()),
});
const floral = [{ noteId: 'french_lavender', drops: 3 }, { noteId: 'velvet_rose', drops: 3 }];
const woody = [{ noteId: 'cedarwood', drops: 3 }, { noteId: 'sandalwood', drops: 3 }];

describe('friendship', () => {
  it('counts one talk per day, and none when the clock goes back', () => {
    const a = recordTalk(createInitialFriendsProgress(), 'chi_nha', DAY)!;
    expect(a.points.chi_nha).toBe(10);
    expect(recordTalk(a, 'chi_nha', DAY)).toBeNull();
    expect(recordTalk(a, 'chi_nha', shiftDailyKey(DAY, -1))).toBeNull();
    expect(recordTalk(a, 'chi_nha', shiftDailyKey(DAY, 1))!.points.chi_nha).toBe(20);
    expect(recordTalk(a, 'momo', DAY)).not.toBeNull();
  });

  it('takes one gift per NPC per day and each diffuser once', () => {
    const a = recordGift(createInitialFriendsProgress(), 'chi_nha', DAY, gift('c_000001', floral))!;
    expect(a.points).toBeGreaterThanOrEqual(15);
    expect(a.points).toBeLessThanOrEqual(40);
    expect(recordGift(a.progress, 'chi_nha', DAY, gift('c_000002', floral))).toBeNull();
    expect(recordGift(a.progress, 'momo', DAY, gift('c_000001', floral))).toBeNull();
    expect(recordGift(a.progress, 'momo', DAY, gift('c_000002', floral))).not.toBeNull();
  });

  it('values gifts by taste', () => {
    const f = evaluateBlend(floral, createDefaultDiffuserDesign());
    const w = evaluateBlend(woody, createDefaultDiffuserDesign());
    expect(scoreGift('chi_nhi', floral, f)).toBeGreaterThan(scoreGift('chi_nhi', woody, w));
    expect(scoreGift('bot', woody, w)).toBeGreaterThan(scoreGift('bot', floral, f));
  });

  it('queues heart stories in order and gives the badge only when everyone is a friend', () => {
    let p = createInitialFriendsProgress();
    p.points.bot = 500;
    expect(getHearts(p, 'bot')).toBe(5);
    for (const h of STORY_HEARTS) {
      expect(getPendingHeartStory(p, 'bot')).toBe(h);
      p = markSeen(p, heartKey('bot', h));
    }
    expect(getPendingHeartStory(p, 'bot')).toBeNull();
    expect(hasFriendsBadge(p)).toBe(false);
    for (const n of FRIEND_NPCS) p.points[n] = 500;
    expect(hasFriendsBadge(p)).toBe(true);
  });

  it('has a complete, linked script for every NPC, heart and reaction', () => {
    for (const npc of FRIEND_NPCS) {
      for (const h of STORY_HEARTS) {
        const s = getHeartStory(npc, h)!;
        let id: string | undefined = s.start;
        let steps = 0;
        while (id) {
          expect(s.nodes[id].text.length).toBeGreaterThan(0);
          id = s.nodes[id].next;
          steps += 1;
        }
        expect(steps).toBe(Object.keys(s.nodes).length);
      }
      for (const r of ['love', 'like', 'ok'] as const) {
        expect(getGiftScript(npc, r, 'Bình $& A').nodes.n0.text).not.toContain('{gift}');
      }
    }
  });

  it('cleans stored data', () => {
    const p = migrateFriendsProgress({
      points: { momo: 9999, ghost: 5, bot: -3 },
      lastTalkKey: { momo: 'yesterday' },
      giftedIds: ['a', 1],
      seen: ['momo_h2', 'momo_h99'],
    });
    expect(p).toEqual({ version: 1, points: { momo: 500 }, lastTalkKey: {}, lastGiftKey: {}, giftedIds: ['a'], seen: ['momo_h2'] });
  });
});
