import { describe, expect, it } from 'vitest';
import { getChallengeById } from '../../data/challenges';
import { SCENT_NOTES } from '../../data/scentNotes';
import { DAILY_VIBE_PROFILES, TET_SPACE_TEMPLATES } from '../../data/dailyOrderPools';
import { WHEEL_SUBFAMILY_MAP } from '../../data/wheelConfig';
import { FormulaDrop, VibeKey } from '../../types/fragrance';
import {
  dailyChallengeId,
  describeTwistVi,
  generateDailyChallenge,
  getDailyKey,
  getPrevDailyKey,
  isTwistSatisfied,
  msUntilNextDaily,
  parseDailyChallengeId,
  shiftDailyKey,
} from '../dailyOrder';

const VIBES: VibeKey[] = ['cozy', 'fresh', 'focus', 'romantic', 'zen', 'playful'];

describe('daily keys (Vietnam time)', () => {
  it('rolls over at midnight UTC+7', () => {
    // 2026-12-18 16:59 UTC = 23:59 VN on the 18th; 17:00 UTC = 00:00 VN on the 19th.
    expect(getDailyKey(Date.UTC(2026, 11, 18, 16, 59))).toBe('20261218');
    expect(getDailyKey(Date.UTC(2026, 11, 18, 17, 0))).toBe('20261219');
    expect(msUntilNextDaily(Date.UTC(2026, 11, 18, 16, 59))).toBe(60_000);
  });

  it('shifts keys across month and year boundaries', () => {
    expect(getPrevDailyKey('20270101')).toBe('20261231');
    expect(shiftDailyKey('20240228', 1)).toBe('20240229');
    expect(shiftDailyKey('20261231', 1)).toBe('20270101');
  });

  it('round-trips challenge ids', () => {
    expect(parseDailyChallengeId(dailyChallengeId('20261219'))).toBe('20261219');
    expect(parseDailyChallengeId('rainy_reading')).toBeNull();
    expect(parseDailyChallengeId('daily_abc')).toBeNull();
  });
});

describe('generateDailyChallenge', () => {
  it('is deterministic and resolvable by id', () => {
    const a = generateDailyChallenge('20261219');
    const b = generateDailyChallenge('20261219');
    expect(b).toEqual(a);
    expect(getChallengeById('daily_20261219')).toEqual(a);
    expect(getChallengeById('rainy_reading')?.id).toBe('rainy_reading');
  });

  it('produces valid, varied orders for a whole year', () => {
    const signatures = new Set<string>();
    let twistCount = 0;
    let key = '20270101';
    for (let i = 0; i < 365; i += 1) {
      const ch = generateDailyChallenge(key);
      expect(ch.id).toBe(`daily_${key}`);
      expect([3, 5, 7]).toContain(ch.idealReedCount);
      const vibeKeys = Object.keys(ch.targetVibes);
      expect(vibeKeys.length).toBeGreaterThanOrEqual(2);
      for (const v of vibeKeys) expect(VIBES).toContain(v);
      for (const w of Object.values(ch.targetVibes)) {
        expect(w).toBeGreaterThan(0);
        expect(w).toBeLessThanOrEqual(1);
      }
      expect(ch.bonusSubfamilies.length).toBeGreaterThanOrEqual(3);
      for (const s of ch.bonusSubfamilies) expect(WHEEL_SUBFAMILY_MAP[s]).toBeDefined();
      expect(ch.promptVi).not.toContain('{vibe}');

      if (ch.twist) {
        twistCount += 1;
        expect(describeTwistVi(ch.twist).length).toBeGreaterThan(5);
        if (ch.twist.type === 'exclude_subfamily') {
          expect(ch.bonusSubfamilies).not.toContain(ch.twist.subfamily);
        }
        // Feasible: a one-note formula from the bonus list (plus the required family) satisfies it.
        const bonusNote = SCENT_NOTES.find((n) => n.subfamily === ch.bonusSubfamilies[0])!;
        const drops: FormulaDrop[] = [{ noteId: bonusNote.id, drops: 3 }];
        if (ch.twist.type === 'must_family') {
          const fam = SCENT_NOTES.find((n) => n.family === (ch.twist as { family: string }).family)!;
          drops.push({ noteId: fam.id, drops: 2 });
        }
        expect(isTwistSatisfied(ch.twist, drops)).toBe(true);
      }
      signatures.add(`${ch.titleVi}|${ch.idealReedCount}|${JSON.stringify(ch.twist)}|${ch.bonusSubfamilies.join()}`);
      key = shiftDailyKey(key, 1);
    }
    expect(signatures.size).toBeGreaterThan(150);
    expect(twistCount).toBeGreaterThan(200);
    expect(twistCount).toBeLessThan(330);
  });

  it('checks each twist type', () => {
    const drops: FormulaDrop[] = [
      { noteId: 'bergamot', drops: 2 },
      { noteId: 'yuzu', drops: 2 },
      { noteId: 'white_tea', drops: 1 },
      { noteId: 'sandalwood', drops: 1 },
    ];
    expect(isTwistSatisfied({ type: 'max_notes', max: 3 }, drops)).toBe(false);
    expect(isTwistSatisfied({ type: 'max_notes', max: 3 }, drops.slice(0, 3))).toBe(true);
    expect(isTwistSatisfied({ type: 'must_family', family: 'woody' }, drops)).toBe(true);
    expect(isTwistSatisfied({ type: 'must_family', family: 'amber' }, drops)).toBe(false);
    expect(isTwistSatisfied({ type: 'exclude_subfamily', subfamily: 'citrus' }, drops)).toBe(false);
    expect(isTwistSatisfied({ type: 'exclude_subfamily', subfamily: 'gourmand' }, drops)).toBe(true);
    expect(isTwistSatisfied({ type: 'max_notes', max: 3 }, [])).toBe(false);
  });
});

describe('Tết orders', () => {
  it('come from the Tết customers only from stage 2 to the end of the season', () => {
    const tet = new Set(TET_SPACE_TEMPLATES.map((t) => t.titleVi));
    const isTet = (key: string) => tet.has(generateDailyChallenge(key).titleVi);
    for (const k of ['20261229', '20270111', '20270221', '20270601']) expect(isTet(k)).toBe(false);
    for (let k = '20270112'; k <= '20270220'; k = shiftDailyKey(k, 1)) expect(isTet(k)).toBe(true);
  });

  it('only use vibe profiles that exist', () => {
    const ids = new Set(DAILY_VIBE_PROFILES.map((p) => p.id));
    for (const t of TET_SPACE_TEMPLATES) for (const id of t.profileIds) expect(ids.has(id)).toBe(true);
  });
});
