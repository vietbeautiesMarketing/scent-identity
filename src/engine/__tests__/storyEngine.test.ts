import { describe, expect, it } from 'vitest';
import { STORY_CHAPTERS, STORY_LEVELS, STORY_LEVEL_MAP, STORY_PAGES } from '../../data/story/chapters';
import { STORY_DIALOGUES } from '../../data/story/dialogues';
import type { CraftSummary, StoryEvent, StoryLevel, StoryProgress } from '../../data/story/types';
import { WORKSHOP_CHALLENGE_MAP } from '../../data/challenges';
import {
  applyStoryEvent,
  challengeStars,
  completeLevel,
  createInitialStoryProgress,
  getActiveLevel,
  getNpcBeat,
  getQuestMarkerNpc,
  getRankVi,
  getUnlockedFamilies,
  isAwaitingTurnIn,
  isInteractTargetActive,
  markIntroSeen,
  parseStoryProgress,
  shouldAutoStartIntro,
} from '../storyEngine';

const PERFECT_CRAFT: CraftSummary = {
  pyramidScore: 100,
  harmonyScore: 100,
  overallScore: 100,
  reedCount: 3,
  families: ['fresh', 'floral', 'woody', 'amber'],
  subfamilies: ['citrus', 'soft_floral', 'dry_wood'],
  zodiacMatchId: 'leo',
  challengeId: null,
  challengeScore: null,
};

/** Builds the event(s) that satisfy every objective of a level. */
function eventsFor(level: StoryLevel): StoryEvent[] {
  return level.objectives.flatMap((o): StoryEvent[] => {
    switch (o.type) {
      case 'talk':
        return [{ type: 'talk', npc: o.npc }];
      case 'interact':
        return [{ type: 'interact', target: o.target }];
      case 'mission':
        return [{ type: 'mission', missionId: o.missionId }];
      case 'craft':
        return [
          {
            type: 'craft',
            craft: { ...PERFECT_CRAFT, reedCount: o.reedCount ?? PERFECT_CRAFT.reedCount },
          },
        ];
      case 'challenge':
        return [
          {
            type: 'craft',
            craft: { ...PERFECT_CRAFT, challengeId: o.challengeId, challengeScore: 92 },
          },
        ];
      case 'discover_zodiac':
        return [{ type: 'discover_zodiac', zodiacId: 'leo' }];
      case 'like_showcase':
        return Array.from({ length: o.count }, () => ({ type: 'like_showcase' }) as StoryEvent);
      case 'enter_area':
        return [{ type: 'enter_area', area: o.area }];
      default:
        return [];
    }
  });
}

function playLevel(progress: StoryProgress): StoryProgress {
  const level = getActiveLevel(progress)!;
  let p = markIntroSeen(progress, level.id).progress;
  for (const event of eventsFor(level)) p = applyStoryEvent(p, event).progress;
  return completeLevel(p, level.id).progress;
}

describe('story data', () => {
  it('has 5 chapters and 15 uniquely numbered levels', () => {
    expect(STORY_CHAPTERS).toHaveLength(5);
    expect(STORY_LEVELS).toHaveLength(15);
    expect(STORY_LEVELS.map((l) => l.number)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
  });

  it('references only dialogues and challenges that exist', () => {
    for (const level of STORY_LEVELS) {
      expect(STORY_DIALOGUES[level.introDialogueId], level.introDialogueId).toBeDefined();
      expect(STORY_DIALOGUES[level.outroDialogueId], level.outroDialogueId).toBeDefined();
      if (level.challengeId) expect(WORKSHOP_CHALLENGE_MAP[level.challengeId]).toBeDefined();
      for (const o of level.objectives) {
        if (o.type === 'challenge') expect(WORKSHOP_CHALLENGE_MAP[o.challengeId]).toBeDefined();
        if (o.type === 'talk') expect(STORY_DIALOGUES[o.dialogueId]).toBeDefined();
      }
    }
  });

  it('has dialogue graphs whose links all resolve', () => {
    for (const script of Object.values(STORY_DIALOGUES)) {
      expect(script.nodes[script.start], `${script.id} start`).toBeDefined();
      for (const [nodeId, node] of Object.entries(script.nodes)) {
        if (node.next) expect(script.nodes[node.next], `${script.id}.${nodeId}.next`).toBeDefined();
        for (const choice of node.choices ?? []) {
          if (choice.next) {
            expect(script.nodes[choice.next], `${script.id}.${nodeId} → ${choice.next}`).toBeDefined();
          }
        }
      }
    }
  });

  it('rewards every story page exactly once', () => {
    const pages = STORY_LEVELS.map((l) => l.rewards.page).filter(Boolean);
    expect([...pages].sort()).toEqual(STORY_PAGES.map((p) => p.number));
  });
});

describe('story engine', () => {
  it('ignores events until the intro has been seen', () => {
    const start = createInitialStoryProgress();
    const result = applyStoryEvent(start, { type: 'interact', target: 'koi_feed' });
    expect(result.completedObjectiveIds).toEqual([]);
    expect(isInteractTargetActive(start, 'koi_feed')).toBe(false);
    expect(shouldAutoStartIntro(start, 'courtyard')).toBe('c1_l1');
    expect(shouldAutoStartIntro(start, 'interior')).toBeNull();
  });

  it('runs a turn-in level: intro → objective → report back → next level', () => {
    let p = markIntroSeen(createInitialStoryProgress(), 'c1_l1').progress;
    expect(isInteractTargetActive(p, 'koi_feed')).toBe(true);
    expect(getNpcBeat(p, 'chi_nha')).toEqual({ kind: 'hint', levelId: 'c1_l1' });

    const step = applyStoryEvent(p, { type: 'interact', target: 'koi_feed' });
    expect(step.completedObjectiveIds).toEqual(['feed_koi']);
    expect(step.turnInNpc).toBe('chi_nha');
    expect(step.autoOutroLevelId).toBeNull();
    p = step.progress;
    expect(isAwaitingTurnIn(p)).toBe(true);
    expect(getQuestMarkerNpc(p)).toEqual({ npc: 'chi_nha', kind: 'turn_in' });
    expect(getNpcBeat(p, 'chi_nha')?.kind).toBe('outro');

    const done = completeLevel(p, 'c1_l1');
    expect(done.xpGained).toBe(50);
    expect(done.progress.activeLevelId).toBe('c1_l2');
    expect(getQuestMarkerNpc(done.progress)).toEqual({ npc: 'hoang', kind: 'new' });
  });

  it('auto-plays the outro for levels without a turn-in NPC', () => {
    let p = createInitialStoryProgress();
    p = playLevel(p);
    p = playLevel(p);
    expect(p.activeLevelId).toBe('c1_l3');
    p = markIntroSeen(p, 'c1_l3').progress;
    p = applyStoryEvent(p, { type: 'mission', missionId: 'pick_three_oils' }).progress;
    p = applyStoryEvent(p, { type: 'mission', missionId: 'pour_drops' }).progress;
    const last = applyStoryEvent(p, { type: 'mission', missionId: 'craft_first_diffuser' });
    expect(last.autoOutroLevelId).toBe('c1_l3');
  });

  it('credits tutorial missions finished before the intro', () => {
    let p = createInitialStoryProgress();
    p = playLevel(playLevel(p));
    const step = markIntroSeen(p, 'c1_l3', ['pick_three_oils', 'pour_drops']);
    expect(step.completedObjectiveIds).toEqual(['pick', 'pour']);
    expect(step.autoOutroLevelId).toBeNull();
  });

  it('checks craft requirements precisely', () => {
    let p = createInitialStoryProgress();
    for (let i = 0; i < 5; i += 1) p = playLevel(p);
    expect(p.activeLevelId).toBe('c2_l6');
    p = markIntroSeen(p, 'c2_l6').progress;
    const wrongReeds = applyStoryEvent(p, {
      type: 'craft',
      craft: { ...PERFECT_CRAFT, reedCount: 5 },
    });
    expect(wrongReeds.completedObjectiveIds).toEqual([]);
    const noWood = applyStoryEvent(p, {
      type: 'craft',
      craft: { ...PERFECT_CRAFT, families: ['fresh'] },
    });
    expect(noWood.completedObjectiveIds).toEqual([]);
    const ok = applyStoryEvent(p, { type: 'craft', craft: PERFECT_CRAFT });
    expect(ok.completedObjectiveIds).toEqual(['focus']);
  });

  it('scores orders with stars and bonus XP', () => {
    expect([59, 60, 76, 90].map(challengeStars)).toEqual([0, 1, 2, 3]);
    let p = createInitialStoryProgress();
    for (let i = 0; i < 6; i += 1) p = playLevel(p);
    expect(p.activeLevelId).toBe('c3_l7');
    p = markIntroSeen(p, 'c3_l7').progress;
    const low = applyStoryEvent(p, {
      type: 'craft',
      craft: { ...PERFECT_CRAFT, challengeId: 'sunday_matcha', challengeScore: 55 },
    });
    expect(low.completedObjectiveIds).toEqual([]);
    const wrongBrief = applyStoryEvent(p, {
      type: 'craft',
      craft: { ...PERFECT_CRAFT, challengeId: 'rainy_reading', challengeScore: 95 },
    });
    expect(wrongBrief.completedObjectiveIds).toEqual([]);
    const great = applyStoryEvent(p, {
      type: 'craft',
      craft: { ...PERFECT_CRAFT, challengeId: 'sunday_matcha', challengeScore: 93 },
    });
    expect(great.progress.levelStars.c3_l7).toBe(3);
    expect(completeLevel(great.progress, 'c3_l7').xpGained).toBe(120 + 40);
  });

  it('remembers the zodiac even before chapter 4 and uses it to match crafts', () => {
    let p = applyStoryEvent(createInitialStoryProgress(), {
      type: 'discover_zodiac',
      zodiacId: 'pisces',
    }).progress;
    expect(p.zodiacId).toBe('pisces');
    for (let i = 0; i < 9; i += 1) p = playLevel({ ...p, zodiacId: 'pisces' });
    expect(p.activeLevelId).toBe('c4_l10');
    // Already discovered → credited on intro.
    const intro = markIntroSeen(p, 'c4_l10');
    expect(intro.autoOutroLevelId).toBe('c4_l10');
    p = completeLevel(intro.progress, 'c4_l10').progress;
    p = markIntroSeen(p, 'c4_l11').progress;
    const other = applyStoryEvent(p, { type: 'craft', craft: { ...PERFECT_CRAFT, zodiacMatchId: 'leo' } });
    expect(other.completedObjectiveIds).toEqual([]);
    const own = applyStoryEvent(p, { type: 'craft', craft: { ...PERFECT_CRAFT, zodiacMatchId: 'pisces' } });
    expect(own.completedObjectiveIds).toEqual(['own_zodiac']);
  });

  it('counts likes towards a multi-step objective', () => {
    let p = createInitialStoryProgress();
    for (let i = 0; i < 11; i += 1) p = playLevel({ ...p, zodiacId: 'leo' });
    expect(p.activeLevelId).toBe('c4_l12');
    p = markIntroSeen(p, 'c4_l12').progress;
    const first = applyStoryEvent(p, { type: 'like_showcase' });
    expect(first.completedObjectiveIds).toEqual([]);
    expect(first.progress.objectiveCounts['c4_l12:likes']).toBe(1);
    const second = applyStoryEvent(first.progress, { type: 'like_showcase' });
    expect(second.turnInNpc).toBe('momo');
  });

  it('plays the whole story through, unlocking the shelf and ranks along the way', () => {
    let p = createInitialStoryProgress();
    expect(getUnlockedFamilies(p)).toEqual(['fresh']);
    expect(getRankVi(p)).toBe('Học Việc');
    const ranks: string[] = [];
    for (let i = 0; i < 15; i += 1) {
      p = playLevel({ ...p, zodiacId: 'leo' });
      ranks.push(getRankVi(p));
      if (i === 2) expect(getUnlockedFamilies(p)).toEqual(['fresh', 'floral', 'woody']);
      if (i === 5) expect(getUnlockedFamilies(p)).toHaveLength(4);
    }
    expect(p.activeLevelId).toBeNull();
    expect(p.completedLevelIds).toHaveLength(15);
    expect(p.pagesFound.sort()).toEqual([1, 2, 3, 4, 5]);
    expect(ranks[ranks.length - 1]).toBe('Nghệ Nhân Miyako');
    expect(getNpcBeat(p, 'guide')).toBeNull();
  });

  it('does not complete a level twice or out of order', () => {
    const p = markIntroSeen(createInitialStoryProgress(), 'c1_l1').progress;
    expect(completeLevel(p, 'c1_l1').xpGained).toBe(0); // objectives not done
    expect(completeLevel(p, 'c1_l2').xpGained).toBe(0); // not the active level
  });

  it('free play unlocks every family', () => {
    expect(getUnlockedFamilies(createInitialStoryProgress({ freePlay: true }))).toHaveLength(4);
  });
});

describe('story persistence', () => {
  it('round-trips through JSON', () => {
    let p = createInitialStoryProgress();
    p = playLevel(p);
    p = markIntroSeen(p, 'c1_l2').progress;
    expect(parseStoryProgress(JSON.stringify(p))).toEqual(p);
  });

  it('rejects garbage and wrong versions', () => {
    expect(parseStoryProgress(null)).toBeNull();
    expect(parseStoryProgress('not json')).toBeNull();
    expect(parseStoryProgress('{"version":2}')).toBeNull();
    expect(parseStoryProgress('[]')).toBeNull();
  });

  it('repairs inconsistent saves instead of trusting them', () => {
    const parsed = parseStoryProgress(
      JSON.stringify({
        version: 1,
        activeLevelId: 'c5_l15',
        completedLevelIds: ['c1_l1', 'bogus', 'c1_l2'],
        introSeenLevelIds: ['c1_l3', 42],
        objectiveCounts: { 'c1_l3:pick': 1, 'x:y': -3, 'a:b': 'nope' },
        levelStars: { c3_l7: 9 },
        xp: -50,
        pagesFound: [1, 99],
        zodiacId: 7,
        freePlay: 'yes',
      })
    )!;
    expect(parsed.activeLevelId).toBe('c1_l3');
    expect(parsed.completedLevelIds).toEqual(['c1_l1', 'c1_l2']);
    expect(parsed.introSeenLevelIds).toEqual(['c1_l3']);
    expect(parsed.objectiveCounts).toEqual({ 'c1_l3:pick': 1 });
    expect(parsed.levelStars).toEqual({ c3_l7: 3 });
    expect(parsed.xp).toBe(0);
    expect(parsed.pagesFound).toEqual([1]);
    expect(parsed.zodiacId).toBeNull();
    expect(parsed.freePlay).toBe(false);
    expect(STORY_LEVEL_MAP[parsed.activeLevelId!]).toBeDefined();
  });
});
