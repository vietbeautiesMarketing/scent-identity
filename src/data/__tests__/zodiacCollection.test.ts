import { describe, expect, it } from 'vitest';
import { SCENT_NOTE_MAP, SCENT_NOTES } from '../scentNotes';
import {
  getZodiacBadgesForNote,
  matchFormulaToZodiac,
  recommendZodiacForProfile,
  ZODIAC_COLLECTION,
  ZODIAC_PRODUCT_MAP,
} from '../zodiacCollection';

describe('Miyako Home 48-oil catalog & 12 Zodiac Sign Collection', () => {
  it('provides 48 essential oils with exactly 12 scents in each of the 4 main families', () => {
    expect(SCENT_NOTES).toHaveLength(48);
    expect(SCENT_NOTES.filter((n) => n.family === 'fresh')).toHaveLength(12);
    expect(SCENT_NOTES.filter((n) => n.family === 'floral')).toHaveLength(12);
    expect(SCENT_NOTES.filter((n) => n.family === 'amber')).toHaveLength(12);
    expect(SCENT_NOTES.filter((n) => n.family === 'woody')).toHaveLength(12);
  });

  it('defines all 12 authentic Zodiac products with 3-layer notes and valid studio note IDs', () => {
    expect(ZODIAC_COLLECTION).toHaveLength(12);

    const ids = new Set(ZODIAC_COLLECTION.map((z) => z.id));
    expect(ids.size).toBe(12);

    const urls = new Set(ZODIAC_COLLECTION.map((z) => z.sourceUrl));
    expect(urls.size).toBe(12);

    for (const zodiac of ZODIAC_COLLECTION) {
      expect(zodiac.sourceUrl).toMatch(/^https:\/\/vietbeauties\.vn\/san-pham\/tinh-dau-khuech-tan-miyako-/);
      expect(zodiac.recommendedDesign.botanicalAccent).toBe('none');
      expect(zodiac.authenticNotes.top.length).toBeGreaterThan(0);
      expect(zodiac.authenticNotes.heart.length).toBeGreaterThan(0);
      expect(zodiac.authenticNotes.base.length).toBeGreaterThan(0);
      expect(zodiac.storyVi.length).toBeGreaterThan(20);
      expect(zodiac.studioDrops).toHaveLength(3);
      for (const drop of zodiac.studioDrops) {
        expect(SCENT_NOTE_MAP[drop.noteId]).toBeDefined();
        expect(drop.drops).toBeGreaterThan(0);
      }
    }

    expect(ZODIAC_PRODUCT_MAP.pisces.authenticNotes.heart).toContain('Hoa oải hương');
    expect(ZODIAC_PRODUCT_MAP.libra.authenticNotes.top).toContain('Bạch đậu khấu');
    expect(getZodiacBadgesForNote('mandarin_tangerine').map((z) => z.id)).toEqual(
      expect.arrayContaining(['aries', 'leo'])
    );
  });

  it('personalizes recommendation for both partial Step-1 profiles and full profiles', () => {
    const partial = recommendZodiacForProfile({
      name: 'Khánh',
      gender: 'female',
      ageGroup: 'under_20',
      zodiacId: 'auto',
    });
    expect(partial.primary.id).toBeTruthy();
    expect(partial.alternatives).toHaveLength(2);

    const explicit = recommendZodiacForProfile({
      name: 'Minh Anh',
      gender: 'female',
      ageGroup: '20_28',
      style: 'romantic_floral',
      space: 'bedroom',
      zodiacId: 'leo',
    });
    expect(explicit.primary.id).toBe('leo');
    expect(explicit.personalizedStoryVi).toContain('Minh Anh');
    expect(explicit.personalizedStoryVi).toContain('Sư Tử');

    const freshDesk = recommendZodiacForProfile({
      name: 'Hoàng',
      gender: 'male',
      ageGroup: '29_38',
      style: 'fresh_minimal',
      space: 'desk',
      zodiacId: 'auto',
    });
    expect(['aquarius', 'virgo']).toContain(freshDesk.primary.id);
    expect(freshDesk.alternatives.some((z) => z.id === freshDesk.primary.id)).toBe(false);
  });

  it('matches crafted diffuser formulas to the closest Zodiac Sign product', () => {
    const piscesDrops = [
      { noteId: 'sicilian_lemon', drops: 2 },
      { noteId: 'french_lavender', drops: 3 },
      { noteId: 'cedarwood', drops: 3 },
    ];
    const match = matchFormulaToZodiac(piscesDrops, {
      cozy: 0.75,
      fresh: 0.55,
      focus: 0.65,
      romantic: 0.4,
      zen: 0.9,
      playful: 0.2,
    });
    expect(match.zodiac.id).toBe('pisces');
    expect(match.matchPct).toBeGreaterThanOrEqual(80);
    expect(match.matchPct).toBeLessThanOrEqual(99);
  });
});
