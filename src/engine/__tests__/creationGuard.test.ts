import { describe, expect, it } from 'vitest';
import { normalizeCreation } from '../creationGuard';

const good = {
  id: 'c_0123456789',
  creatorId: 'local_player',
  creatorName: 'An',
  createdAt: 1000,
  drops: [{ noteId: 'bergamot', drops: 2 }, { noteId: 'cedarwood', drops: 3 }],
  design: { vesselShape: 'cube', reedCount: 7, customName: 'Gió Sớm' },
  likes: 4,
  likedByLocal: true,
};

describe('normalizeCreation', () => {
  it('keeps the formula and rebuilds everything derived', () => {
    const c = normalizeCreation({ ...good, evaluation: { blendedColorHex: 'javascript:x' } }, 5000)!;
    expect(c.evaluation.blendedColorHex).toMatch(/^#[0-9a-f]{6}$/i);
    expect(c.evaluation.archetype.titleVi).toBeTruthy();
    expect(c.design).toMatchObject({ vesselShape: 'cube', reedCount: 7, customName: 'Gió Sớm' });
    expect(c).toMatchObject({ creatorKind: 'remote', likedByLocal: false, likes: 4 });
    expect(c.creatorId).not.toBe('local_player');
  });

  it('rejects anything that could not be drawn', () => {
    for (const bad of [undefined, null, 'x', [], {}, { ...good, id: '' }, { ...good, drops: 'no' }, { ...good, drops: [] },
      { ...good, drops: [{ noteId: '__proto__', drops: 2 }] }, { ...good, drops: [{ noteId: 'bergamot', drops: NaN }] }]) {
      expect(normalizeCreation(bad)).toBeNull();
    }
  });

  it('clamps odd values and falls back to safe defaults', () => {
    const c = normalizeCreation(
      { ...good, createdAt: 9e15, drops: [{ noteId: 'bergamot', drops: 900 }], design: null, creatorLevel: 999, challengeId: 'nope', challengeScore: 100 },
      5000
    )!;
    expect(c.createdAt).toBe(5000);
    expect(c.drops).toEqual([{ noteId: 'bergamot', drops: 6 }]);
    expect(c.design.customName).toBe(c.evaluation.archetype.titleVi);
    expect(c.creatorLevel).toBe(50);
    expect(c.challengeId).toBeUndefined();
    expect(c.challengeScore).toBeUndefined();
  });
});
