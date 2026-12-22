import { describe, expect, it } from 'vitest';
import { ZODIAC_COLLECTION } from '../../data/zodiacCollection';
import { createInitialCheckinProgress } from '../checkin';
import { getPlayerBadgeEmoji, isStyleUnlocked } from '../cosmetics';
import { createInitialDailyProgress } from '../dailyStreak';
import { createDefaultDiffuserDesign, evaluateBlend } from '../fragranceEngine';
import {
  ALBUM_SIZE,
  countAlbumCards,
  createInitialAlbumProgress,
  migrateAlbumProgress,
  recordAlbumCraft,
  type AlbumProgress,
} from '../zodiacAlbum';

const vibe = (drops: { noteId: string; drops: number }[], design = {}) =>
  evaluateBlend(drops, { ...createDefaultDiffuserDesign(), ...design }).vibeVector;

describe('zodiac album', () => {
  it('gives every sign three stars for its own recipe, and pays each card once', () => {
    let p: AlbumProgress = createInitialAlbumProgress();
    let xp = 0;
    for (const z of ZODIAC_COLLECTION) {
      const r = recordAlbumCraft(p, z.studioDrops, vibe(z.studioDrops, z.recommendedDesign))!;
      expect(r).toMatchObject({ zodiacId: z.id, stars: 3, isNewCard: true });
      p = r.progress;
      xp += r.xp;
      expect(recordAlbumCraft(p, z.studioDrops, vibe(z.studioDrops, z.recommendedDesign))).toBeNull();
    }
    expect(countAlbumCards(p)).toBe(ALBUM_SIZE);
    expect(xp).toBe(12 * 40 + 100);
  });

  it('adds stars without new-card XP when the match gets closer', () => {
    const z = ZODIAC_COLLECTION[0];
    const start: AlbumProgress = { version: 1, cards: { [z.id]: { stars: 1, bestPct: 80 } } };
    const r = recordAlbumCraft(start, z.studioDrops, vibe(z.studioDrops, z.recommendedDesign))!;
    expect(r).toMatchObject({ isNewCard: false, isMoreStars: true, xp: 0, milestone: null });
  });

  it('unlocks the reed at 8 cards, the collar and badge at 12', () => {
    const withCards = (n: number): AlbumProgress => ({
      version: 1,
      cards: Object.fromEntries(ZODIAC_COLLECTION.slice(0, n).map((z) => [z.id, { stars: 1, bestPct: 80 }])),
    });
    const ctx = (n: number) => ({
      dailyProgress: createInitialDailyProgress(),
      checkinProgress: createInitialCheckinProgress(),
      albumProgress: withCards(n),
      level: 1,
    });
    expect(isStyleUnlocked(ctx(7), { reed: 'starlight' })).toBe(false);
    expect(isStyleUnlocked(ctx(8), { reed: 'starlight' })).toBe(true);
    expect(isStyleUnlocked(ctx(11), { collar: 'zodiac_gold' })).toBe(false);
    expect(isStyleUnlocked(ctx(12), { collar: 'zodiac_gold' })).toBe(true);
    expect(getPlayerBadgeEmoji(ctx(11))).toBeNull();
    expect(getPlayerBadgeEmoji(ctx(12))).toBe('🌟');
  });

  it('drops unknown cards when loading', () => {
    expect(migrateAlbumProgress({ cards: { aries: { bestPct: 96 }, __proto__x: { bestPct: 90 }, leo: null } })).toEqual({
      version: 1,
      cards: { aries: { stars: 3, bestPct: 96 } },
    });
    expect(migrateAlbumProgress('x').cards).toEqual({});
  });
});
