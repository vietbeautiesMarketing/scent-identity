import { describe, expect, it } from 'vitest';
import { WORKSHOP_CHALLENGES } from '../../data/challenges';
import {
  analyzeHarmony,
  analyzePyramid,
  blendColorsHex,
  createDefaultDiffuserDesign,
  evaluateBlend,
  scoreChallengeSubmission,
  wheelDistance,
} from '../fragranceEngine';

describe('fragranceEngine', () => {
  it('computes circular shortest wheel distance on 12 segments', () => {
    expect(wheelDistance(0, 0)).toBe(0);
    expect(wheelDistance(0, 11)).toBe(1);
    expect(wheelDistance(11, 0)).toBe(1);
    expect(wheelDistance(2, 8)).toBe(6);
    expect(wheelDistance(1, 10)).toBe(3);
  });

  it('classifies analogous, complementary, and triadic harmonies accurately', () => {
    const analogous = analyzeHarmony([
      { noteId: 'bergamot', drops: 2 }, // citrus (0)
      { noteId: 'white_tea', drops: 3 }, // green (1)
      { noteId: 'petrichor', drops: 2 }, // aquatic (2)
    ]);
    expect(analogous.harmonyType).toBe('analogous');
    expect(analogous.harmonyScore).toBeGreaterThanOrEqual(90);

    const complementary = analyzeHarmony([
      { noteId: 'bergamot', drops: 2 }, // citrus (0)
      { noteId: 'cardamom', drops: 2 }, // spicy_amber (6)
    ]);
    expect(complementary.harmonyType).toBe('complementary');

    const triadic = analyzeHarmony([
      { noteId: 'bergamot', drops: 2 }, // segment 0
      { noteId: 'french_lavender', drops: 2 }, // segment 4
      { noteId: 'golden_amber', drops: 3 }, // segment 8
    ]);
    expect(triadic.harmonyType).toBe('triadic');
    expect(triadic.harmonyScore).toBeGreaterThanOrEqual(90);
  });

  it('warns when base note is missing in pyramid analysis', () => {
    const noBase = analyzePyramid([
      { noteId: 'bergamot', drops: 3 },
      { noteId: 'peony', drops: 3 },
    ]);
    expect(noBase.basePct).toBe(0);
    expect(noBase.perfumerTipVi).toContain('Thiếu tầng Cuối');

    const balanced = analyzePyramid([
      { noteId: 'bergamot', drops: 2 },
      { noteId: 'white_tea', drops: 3 },
      { noteId: 'sandalwood', drops: 4 },
    ]);
    expect(balanced.topPct).toBeGreaterThan(0);
    expect(balanced.heartPct).toBeGreaterThan(0);
    expect(balanced.basePct).toBeGreaterThan(0);
    expect(balanced.pyramidScore).toBeGreaterThanOrEqual(90);
  });

  it('evaluates blend, blends oil colors, and scores theme challenge', () => {
    const design = createDefaultDiffuserDesign();
    design.reedCount = 5;

    const drops = [
      { noteId: 'petrichor', drops: 2 },
      { noteId: 'old_books', drops: 3 },
      { noteId: 'cedarwood', drops: 3 },
    ];

    const colors = blendColorsHex(drops);
    expect(colors.primary).toMatch(/^#[0-9a-f]{6}$/i);

    const evaluation = evaluateBlend(drops, design);
    expect(evaluation.overallScore).toBeGreaterThan(75);
    expect(evaluation.archetype.id).toBeTruthy();

    const rainyChallenge = WORKSHOP_CHALLENGES[0];
    const result = scoreChallengeSubmission(evaluation, drops, design, rainyChallenge);
    expect(result.score).toBeGreaterThanOrEqual(75);
    expect(result.score).toBeLessThanOrEqual(100);
  });
});

describe('challenge twists', () => {
  const drops = [
    { noteId: 'bergamot', drops: 3 },
    { noteId: 'white_tea', drops: 2 },
  ];
  const design = { ...createDefaultDiffuserDesign(), reedCount: 5 as const };
  const evaluation = evaluateBlend(drops, design);
  const base = WORKSHOP_CHALLENGES[1];

  it('leaves challenges without a twist unchanged', () => {
    const r = scoreChallengeSubmission(evaluation, drops, design, base);
    expect(r.twistMet).toBeNull();
  });

  it('adds a bonus when met and a penalty when missed', () => {
    const plain = scoreChallengeSubmission(evaluation, drops, design, base).score;
    const met = scoreChallengeSubmission(evaluation, drops, design, {
      ...base,
      twist: { type: 'max_notes', max: 3 },
    });
    const missed = scoreChallengeSubmission(evaluation, drops, design, {
      ...base,
      twist: { type: 'must_family', family: 'amber' },
    });
    expect(met.twistMet).toBe(true);
    expect(missed.twistMet).toBe(false);
    expect(met.score).toBeGreaterThanOrEqual(plain);
    expect(missed.score).toBeLessThan(plain);
    expect(missed.feedbackVi).toContain('Chưa đạt yêu cầu đặc biệt');
  });
});

