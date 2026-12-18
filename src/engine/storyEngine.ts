import {
  FINAL_RANK_VI,
  LEVEL_CHAPTER_ID,
  STORY_CHAPTER_MAP,
  STORY_CHAPTERS,
  STORY_LEVEL_MAP,
  STORY_LEVELS,
} from '../data/story/chapters';
import type {
  ChapterId,
  CraftSummary,
  LevelId,
  StoryArea,
  StoryChapter,
  StoryEvent,
  StoryLevel,
  StoryNpcId,
  StoryObjective,
  StoryProgress,
} from '../data/story/types';
import type { MissionId } from '../data/missions';
import type { MainFamily } from '../types/fragrance';

export const STORY_STORAGE_KEY = 'miyako_story_progress_v1';

// ---------------------------------------------------------------- creation & lookup

export function createInitialStoryProgress(options: { freePlay?: boolean } = {}): StoryProgress {
  return {
    version: 1,
    activeLevelId: STORY_LEVELS[0].id,
    completedLevelIds: [],
    introSeenLevelIds: [],
    objectiveCounts: {},
    levelStars: {},
    flags: {},
    xp: 0,
    pagesFound: [],
    zodiacId: null,
    freePlay: options.freePlay ?? false,
  };
}

export function getActiveLevel(progress: StoryProgress): StoryLevel | null {
  return progress.activeLevelId ? STORY_LEVEL_MAP[progress.activeLevelId] ?? null : null;
}

export function getActiveChapter(progress: StoryProgress): StoryChapter {
  const level = getActiveLevel(progress);
  if (level) return STORY_CHAPTER_MAP[LEVEL_CHAPTER_ID[level.id]];
  return STORY_CHAPTERS[STORY_CHAPTERS.length - 1];
}

export function isStoryComplete(progress: StoryProgress): boolean {
  return progress.activeLevelId === null;
}

export function getRankVi(progress: StoryProgress): string {
  return isStoryComplete(progress) ? FINAL_RANK_VI : getActiveChapter(progress).rankVi;
}

/** 1-based level number the player is on (16 once everything is done). */
export function getPlayerLevelNumber(progress: StoryProgress): number {
  return progress.completedLevelIds.length + 1;
}

export function hasSeenIntro(progress: StoryProgress, levelId: LevelId): boolean {
  return progress.introSeenLevelIds.includes(levelId);
}

// ---------------------------------------------------------------- objectives

function objectiveKey(levelId: LevelId, objectiveId: string): string {
  return `${levelId}:${objectiveId}`;
}

export function objectiveTarget(objective: StoryObjective): number {
  return objective.type === 'like_showcase' ? objective.count : 1;
}

export interface ObjectiveStatus {
  objective: StoryObjective;
  count: number;
  target: number;
  done: boolean;
}

export function getObjectiveStatuses(progress: StoryProgress, level: StoryLevel): ObjectiveStatus[] {
  return level.objectives.map((objective) => {
    const target = objectiveTarget(objective);
    const count = Math.min(target, progress.objectiveCounts[objectiveKey(level.id, objective.id)] ?? 0);
    return { objective, count, target, done: count >= target };
  });
}

export function areObjectivesDone(progress: StoryProgress, level: StoryLevel): boolean {
  return getObjectiveStatuses(progress, level).every((s) => s.done);
}

/** Objectives done and the level is waiting for the player to report to its turn-in NPC. */
export function isAwaitingTurnIn(progress: StoryProgress): boolean {
  const level = getActiveLevel(progress);
  return Boolean(
    level &&
      level.turnInNpc &&
      hasSeenIntro(progress, level.id) &&
      areObjectivesDone(progress, level)
  );
}

export function challengeStars(score: number): number {
  if (score >= 90) return 3;
  if (score >= 76) return 2;
  if (score >= 60) return 1;
  return 0;
}

export function craftMeetsObjective(
  craft: CraftSummary,
  objective: Extract<StoryObjective, { type: 'craft' }>,
  zodiacId: string | null
): boolean {
  if (objective.minPyramid !== undefined && craft.pyramidScore < objective.minPyramid) return false;
  if (objective.minHarmony !== undefined && craft.harmonyScore < objective.minHarmony) return false;
  if (objective.minOverall !== undefined && craft.overallScore < objective.minOverall) return false;
  if (objective.reedCount !== undefined && craft.reedCount !== objective.reedCount) return false;
  if (objective.requireFamilies?.some((f) => !craft.families.includes(f))) return false;
  if (objective.anySubfamily && !objective.anySubfamily.some((s) => craft.subfamilies.includes(s))) {
    return false;
  }
  if (objective.matchOwnZodiac && (!zodiacId || craft.zodiacMatchId !== zodiacId)) return false;
  return true;
}

function eventMatchesObjective(
  event: StoryEvent,
  objective: StoryObjective,
  progress: StoryProgress
): boolean {
  switch (objective.type) {
    case 'talk':
      return event.type === 'talk' && event.npc === objective.npc;
    case 'interact':
      return event.type === 'interact' && event.target === objective.target;
    case 'mission':
      return event.type === 'mission' && event.missionId === objective.missionId;
    case 'craft':
      return (
        event.type === 'craft' && craftMeetsObjective(event.craft, objective, progress.zodiacId)
      );
    case 'challenge':
      return (
        event.type === 'craft' &&
        event.craft.challengeId === objective.challengeId &&
        (event.craft.challengeScore ?? 0) >= objective.minScore
      );
    case 'discover_zodiac':
      return event.type === 'discover_zodiac';
    case 'like_showcase':
      return event.type === 'like_showcase';
    case 'enter_area':
      return event.type === 'enter_area' && event.area === objective.area;
    default:
      return false;
  }
}

// ---------------------------------------------------------------- reducers

export interface StoryStepResult {
  progress: StoryProgress;
  /** Objectives that became complete with this step. */
  completedObjectiveIds: string[];
  /** All objectives done; the outro should play now (no turn-in NPC). */
  autoOutroLevelId: LevelId | null;
  /** All objectives done; the player must go back to this NPC. */
  turnInNpc: StoryNpcId | null;
}

function emptyResult(progress: StoryProgress): StoryStepResult {
  return { progress, completedObjectiveIds: [], autoOutroLevelId: null, turnInNpc: null };
}

/**
 * Feeds a gameplay event into the active level. Events only count once the level's
 * intro has been seen, so the story never races ahead of its own dialogue. The one
 * piece of state tracked regardless is the player's zodiac (used later in chapter 4).
 */
export function applyStoryEvent(progress: StoryProgress, event: StoryEvent): StoryStepResult {
  let next = progress;
  if (event.type === 'discover_zodiac' && progress.zodiacId !== event.zodiacId) {
    next = { ...progress, zodiacId: event.zodiacId };
  }

  const level = getActiveLevel(next);
  if (!level || !hasSeenIntro(next, level.id)) return emptyResult(next);

  const before = getObjectiveStatuses(next, level);
  if (before.every((s) => s.done)) return emptyResult(next);

  const counts = { ...next.objectiveCounts };
  const completed: string[] = [];
  let changed = false;
  let stars = next.levelStars[level.id] ?? 0;

  for (const status of before) {
    if (status.done) continue;
    if (!eventMatchesObjective(event, status.objective, next)) continue;
    const key = objectiveKey(level.id, status.objective.id);
    counts[key] = Math.min(status.target, (counts[key] ?? 0) + 1);
    changed = true;
    if (counts[key] >= status.target) completed.push(status.objective.id);
    if (status.objective.type === 'challenge' && event.type === 'craft') {
      stars = Math.max(stars, challengeStars(event.craft.challengeScore ?? 0));
    }
  }

  if (!changed) return emptyResult(next);

  const updated: StoryProgress = {
    ...next,
    objectiveCounts: counts,
    levelStars: stars > 0 ? { ...next.levelStars, [level.id]: stars } : next.levelStars,
  };
  const allDone = areObjectivesDone(updated, level);

  return {
    progress: updated,
    completedObjectiveIds: completed,
    autoOutroLevelId: allDone && !level.turnInNpc ? level.id : null,
    turnInNpc: allDone && level.turnInNpc ? level.turnInNpc : null,
  };
}

/**
 * Marks the intro as seen. Tutorial missions the player already finished before talking
 * (e.g. they ran to the shelf first) are credited straight away.
 */
export function markIntroSeen(
  progress: StoryProgress,
  levelId: LevelId,
  alreadyCompletedMissions: readonly MissionId[] = []
): StoryStepResult {
  if (progress.activeLevelId !== levelId || hasSeenIntro(progress, levelId)) {
    return emptyResult(progress);
  }
  let next: StoryProgress = {
    ...progress,
    introSeenLevelIds: [...progress.introSeenLevelIds, levelId],
  };
  const level = STORY_LEVEL_MAP[levelId];
  const completed: string[] = [];
  for (const objective of level.objectives) {
    if (objective.type === 'mission' && alreadyCompletedMissions.includes(objective.missionId)) {
      next = {
        ...next,
        objectiveCounts: { ...next.objectiveCounts, [objectiveKey(levelId, objective.id)]: 1 },
      };
      completed.push(objective.id);
    }
    if (objective.type === 'discover_zodiac' && next.zodiacId) {
      next = {
        ...next,
        objectiveCounts: { ...next.objectiveCounts, [objectiveKey(levelId, objective.id)]: 1 },
      };
      completed.push(objective.id);
    }
  }
  const allDone = areObjectivesDone(next, level);
  return {
    progress: next,
    completedObjectiveIds: completed,
    autoOutroLevelId: allDone && !level.turnInNpc ? level.id : null,
    turnInNpc: allDone && level.turnInNpc ? level.turnInNpc : null,
  };
}

export interface LevelCompletion {
  progress: StoryProgress;
  xpGained: number;
  pageFound: number | null;
  /** Set when this level closed its chapter. */
  chapterCompleted: ChapterId | null;
  /** Set when the next level starts a new chapter. */
  chapterStarted: ChapterId | null;
  storyCompleted: boolean;
}

/** Grants rewards and advances to the next level. Call after the outro finished. */
export function completeLevel(progress: StoryProgress, levelId: LevelId): LevelCompletion {
  const level = STORY_LEVEL_MAP[levelId];
  if (
    !level ||
    progress.activeLevelId !== levelId ||
    !hasSeenIntro(progress, levelId) ||
    !areObjectivesDone(progress, level)
  ) {
    return {
      progress,
      xpGained: 0,
      pageFound: null,
      chapterCompleted: null,
      chapterStarted: null,
      storyCompleted: false,
    };
  }

  const stars = progress.levelStars[levelId] ?? 0;
  const xpGained = level.rewards.xp + Math.max(0, stars - 1) * 20;
  const pageFound =
    level.rewards.page && !progress.pagesFound.includes(level.rewards.page)
      ? level.rewards.page
      : null;

  const index = STORY_LEVELS.findIndex((l) => l.id === levelId);
  const nextLevel = STORY_LEVELS[index + 1] ?? null;
  const chapterId = LEVEL_CHAPTER_ID[levelId];
  const nextChapterId = nextLevel ? LEVEL_CHAPTER_ID[nextLevel.id] : null;

  return {
    progress: {
      ...progress,
      activeLevelId: nextLevel?.id ?? null,
      completedLevelIds: [...progress.completedLevelIds, levelId],
      xp: progress.xp + xpGained,
      pagesFound: pageFound ? [...progress.pagesFound, pageFound] : progress.pagesFound,
    },
    xpGained,
    pageFound,
    chapterCompleted: nextChapterId !== chapterId ? chapterId : null,
    chapterStarted: nextChapterId && nextChapterId !== chapterId ? nextChapterId : null,
    storyCompleted: nextLevel === null,
  };
}

// ---------------------------------------------------------------- NPC beats

export type NpcBeat =
  | { kind: 'intro'; levelId: LevelId; dialogueId: string }
  | { kind: 'outro'; levelId: LevelId; dialogueId: string }
  | { kind: 'objective_talk'; levelId: LevelId; dialogueId: string; objectiveId: string }
  | { kind: 'hint'; levelId: LevelId };

/** What the story wants this NPC to say right now, or null to fall back to chit-chat. */
export function getNpcBeat(progress: StoryProgress, npc: StoryNpcId): NpcBeat | null {
  const level = getActiveLevel(progress);
  if (!level) return null;

  if (!hasSeenIntro(progress, level.id)) {
    return level.npc === npc
      ? { kind: 'intro', levelId: level.id, dialogueId: level.introDialogueId }
      : null;
  }

  const statuses = getObjectiveStatuses(progress, level);
  if (statuses.every((s) => s.done)) {
    return level.turnInNpc === npc
      ? { kind: 'outro', levelId: level.id, dialogueId: level.outroDialogueId }
      : null;
  }

  for (const s of statuses) {
    if (!s.done && s.objective.type === 'talk' && s.objective.npc === npc) {
      return {
        kind: 'objective_talk',
        levelId: level.id,
        dialogueId: s.objective.dialogueId,
        objectiveId: s.objective.id,
      };
    }
  }

  if (level.npc === npc || level.turnInNpc === npc) return { kind: 'hint', levelId: level.id };
  return null;
}

/** NPC that should wear the quest marker, if any. */
export function getQuestMarkerNpc(progress: StoryProgress): { npc: StoryNpcId; kind: 'new' | 'turn_in' | 'talk' } | null {
  const level = getActiveLevel(progress);
  if (!level) return null;
  if (!hasSeenIntro(progress, level.id)) return { npc: level.npc, kind: 'new' };
  const statuses = getObjectiveStatuses(progress, level);
  if (statuses.every((s) => s.done)) {
    return level.turnInNpc ? { npc: level.turnInNpc, kind: 'turn_in' } : null;
  }
  for (const s of statuses) {
    if (!s.done && s.objective.type === 'talk') return { npc: s.objective.npc, kind: 'talk' };
  }
  return null;
}

/** The active level's intro should auto-play when the player is in this area. */
export function shouldAutoStartIntro(progress: StoryProgress, area: StoryArea): LevelId | null {
  const level = getActiveLevel(progress);
  if (!level || hasSeenIntro(progress, level.id)) return null;
  return level.autoStartArea === area ? level.id : null;
}

/** Whether an interact target (Koi feeding spot, lost package) is live right now. */
export function isInteractTargetActive(
  progress: StoryProgress,
  target: 'koi_feed' | 'lost_package'
): boolean {
  const level = getActiveLevel(progress);
  if (!level || !hasSeenIntro(progress, level.id)) return false;
  return getObjectiveStatuses(progress, level).some(
    (s) => !s.done && s.objective.type === 'interact' && s.objective.target === target
  );
}

// ---------------------------------------------------------------- shelf unlocks

export function getUnlockedFamilies(progress: StoryProgress): MainFamily[] {
  if (progress.freePlay || isStoryComplete(progress)) return ['fresh', 'floral', 'woody', 'amber'];
  return getActiveChapter(progress).unlockFamilies;
}

export function isFamilyUnlocked(progress: StoryProgress, family: MainFamily): boolean {
  return getUnlockedFamilies(progress).includes(family);
}

/** Chapter number in which a family first becomes available. */
export function getFamilyUnlockChapter(family: MainFamily): number {
  return STORY_CHAPTERS.find((c) => c.unlockFamilies.includes(family))?.number ?? 1;
}

// ---------------------------------------------------------------- persistence

const LEVEL_IDS = new Set<string>(STORY_LEVELS.map((l) => l.id));

function isLevelId(value: unknown): value is LevelId {
  return typeof value === 'string' && LEVEL_IDS.has(value);
}

/** Parses saved progress, dropping anything malformed instead of throwing. */
export function parseStoryProgress(raw: string | null): StoryProgress | null {
  if (!raw) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!data || typeof data !== 'object') return null;
  const d = data as Record<string, unknown>;
  if (d.version !== 1) return null;

  const completed = Array.isArray(d.completedLevelIds) ? d.completedLevelIds.filter(isLevelId) : [];
  const introSeen = Array.isArray(d.introSeenLevelIds) ? d.introSeenLevelIds.filter(isLevelId) : [];

  // Derive the active level from what's completed so a hand-edited or stale save can't
  // point somewhere inconsistent.
  const firstOpen = STORY_LEVELS.find((l) => !completed.includes(l.id));
  const activeLevelId = firstOpen ? firstOpen.id : null;

  const objectiveCounts: Record<string, number> = {};
  if (d.objectiveCounts && typeof d.objectiveCounts === 'object') {
    for (const [k, v] of Object.entries(d.objectiveCounts as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) objectiveCounts[k] = v;
    }
  }
  const levelStars: Partial<Record<LevelId, number>> = {};
  if (d.levelStars && typeof d.levelStars === 'object') {
    for (const [k, v] of Object.entries(d.levelStars as Record<string, unknown>)) {
      if (isLevelId(k) && typeof v === 'number') levelStars[k] = Math.max(0, Math.min(3, v));
    }
  }
  const flags: Record<string, boolean> = {};
  if (d.flags && typeof d.flags === 'object') {
    for (const [k, v] of Object.entries(d.flags as Record<string, unknown>)) {
      if (typeof v === 'boolean') flags[k] = v;
    }
  }

  return {
    version: 1,
    activeLevelId,
    completedLevelIds: STORY_LEVELS.filter((l) => completed.includes(l.id)).map((l) => l.id),
    introSeenLevelIds: introSeen,
    objectiveCounts,
    levelStars,
    flags,
    xp: typeof d.xp === 'number' && d.xp >= 0 ? Math.floor(d.xp) : 0,
    pagesFound: Array.isArray(d.pagesFound)
      ? d.pagesFound.filter((n): n is number => typeof n === 'number' && n >= 1 && n <= 5)
      : [],
    zodiacId: typeof d.zodiacId === 'string' ? d.zodiacId : null,
    freePlay: d.freePlay === true,
  };
}

export function loadStoryProgress(options: { freePlayDefault: boolean }): StoryProgress {
  if (typeof window === 'undefined') return createInitialStoryProgress();
  try {
    const parsed = parseStoryProgress(window.localStorage.getItem(STORY_STORAGE_KEY));
    if (parsed) return parsed;
  } catch {
    // Storage blocked (private mode): fall through to a fresh run.
  }
  return createInitialStoryProgress({ freePlay: options.freePlayDefault });
}

export function saveStoryProgress(progress: StoryProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORY_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}
