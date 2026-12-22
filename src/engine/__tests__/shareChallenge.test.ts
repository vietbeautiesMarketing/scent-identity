import { describe, expect, it } from 'vitest';
import {
  buildChallengeUrl,
  decodeChallenge,
  encodeChallenge,
  formulaSimilarity,
  judgeChallenge,
  readChallengeFromSearch,
} from '../shareChallenge';
import { createDefaultDiffuserDesign, evaluateBlend } from '../fragranceEngine';

const drops = [
  { noteId: 'bergamot', drops: 2 },
  { noteId: 'french_lavender', drops: 3 },
  { noteId: 'cedarwood', drops: 3 },
];
const mine = {
  creatorName: 'Bé Bưởi 🌿',
  drops,
  design: { ...createDefaultDiffuserDesign(), customName: 'Sương Sớm', reedCount: 7 as const },
};
const b64 = (v: unknown) =>
  btoa(JSON.stringify(v)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

describe('share challenge links', () => {
  it('round-trips a free diffuser through a URL as a guessing game', () => {
    const url = buildChallengeUrl('https://studio.example/?room=abc#x', mine);
    expect(url).not.toContain('room');
    const ch = readChallengeFromSearch(new URL(url).search)!;
    expect(ch.kind).toBe('guess');
    expect(ch.from.creatorName).toBe('Bé Bưởi 🌿');
    expect(ch.from.design).toMatchObject({ customName: 'Sương Sớm', reedCount: 7 });
    expect(ch.from.drops).toEqual(drops);
  });

  it('recomputes the score to beat for an order', () => {
    const ch = decodeChallenge(encodeChallenge({ ...mine, challengeId: 'deep_focus_desk' }))!;
    expect(ch.kind).toBe('order');
    expect(ch.from.challengeScore).toBeGreaterThanOrEqual(40);
    const r = judgeChallenge(ch, { ...mine, evaluation: evaluateBlend(drops, mine.design) });
    expect(r).toMatchObject({ kind: 'order', outcome: 'tie', mine: ch.from.challengeScore });
  });

  it('ignores damaged, hostile or empty links', () => {
    const good = encodeChallenge(mine);
    const design = ['cube', 'oak', 'gilded', 5, 'none'];
    for (const bad of [
      null, '', 'x', good.slice(0, 20), '<script>', 'a'.repeat(5000),
      b64({ a: 1 }), b64([2, 'A', 'B', [['bergamot', 5]], design, '']),
      b64([1, 'A', 'B', [['nope', 5]], design, '']), b64([1, 'A', 'B', [['bergamot', 2]], design, '']),
      b64([1, 'A', 'B', null, design, '']),
    ]) {
      expect(decodeChallenge(bad)).toBeNull();
    }
    expect(decodeChallenge(b64([1, 'vcl', 'B', [['bergamot', 6]], design, '']))!.from.creatorName).not.toContain('vcl');
  });

  it('rates closeness: identical 100, same groups partly, unrelated near 0', () => {
    expect(formulaSimilarity(drops, drops)).toBe(100);
    expect(formulaSimilarity(drops, drops.slice(0, 2))).toBeLessThan(80);
    const far = [{ noteId: 'velvet_rose', drops: 6 }];
    expect(formulaSimilarity([{ noteId: 'bergamot', drops: 6 }], far)).toBe(0);
    const ch = decodeChallenge(encodeChallenge(mine))!;
    expect(judgeChallenge(ch, { ...mine, evaluation: ch.from.evaluation })).toMatchObject({ mine: 100, outcome: 'win' });
  });
});
