import type { CollarStyle, ReedStyle } from '../types/fragrance';

/**
 * Cấp Nghệ Nhân: an open-ended level built on the player's total XP (story levels, daily orders,
 * check-ins, crafting). The story alone reaches about level 13–14; the rest comes from coming back.
 */
export const ARTISAN_MAX_LEVEL = 50;
const XP_BASE = 60;
const XP_STEP = 20;

/** XP needed to go from `level` to `level + 1`. */
export function xpToNextLevel(level: number): number {
  return XP_BASE + XP_STEP * (level - 1);
}

/** Total XP at which `level` is reached (level 1 = 0 XP). */
export function totalXpForLevel(level: number): number {
  const l = Math.max(1, Math.min(ARTISAN_MAX_LEVEL, Math.floor(level)));
  const steps = l - 1;
  return XP_BASE * steps + (XP_STEP * steps * (steps - 1)) / 2;
}

export interface ArtisanLevelInfo {
  level: number;
  /** XP earned inside the current level. */
  xpIntoLevel: number;
  /** XP the current level needs in total; 0 at the max level. */
  xpForNext: number;
  /** 0–1 progress to the next level; 1 at the max level. */
  progress01: number;
  isMax: boolean;
}

export function getArtisanLevel(xp: number): ArtisanLevelInfo {
  const total = Math.max(0, Math.floor(Number.isFinite(xp) ? xp : 0));
  let level = 1;
  while (level < ARTISAN_MAX_LEVEL && total >= totalXpForLevel(level + 1)) level += 1;
  if (level >= ARTISAN_MAX_LEVEL) {
    return { level, xpIntoLevel: total - totalXpForLevel(level), xpForNext: 0, progress01: 1, isMax: true };
  }
  const xpIntoLevel = total - totalXpForLevel(level);
  const xpForNext = xpToNextLevel(level);
  return { level, xpIntoLevel, xpForNext, progress01: xpIntoLevel / xpForNext, isMax: false };
}

export interface LevelReward {
  level: number;
  /** New title earned at this level. */
  titleVi?: string;
  collarStyle?: CollarStyle;
  reedStyle?: ReedStyle;
}

export const LEVEL_REWARDS: LevelReward[] = [
  { level: 1, titleVi: 'Học Việc' },
  { level: 5, titleVi: 'Thợ Pha Tập Sự' },
  { level: 10, titleVi: 'Thợ Hương', collarStyle: 'copper_patina' },
  { level: 15, titleVi: 'Nghệ Nhân Trẻ' },
  { level: 20, titleVi: 'Nghệ Nhân Hương', reedStyle: 'rosewood' },
  { level: 30, titleVi: 'Bậc Thầy Pha Chế', collarStyle: 'obsidian_gold' },
  { level: 40, titleVi: 'Đại Sư Hương' },
  { level: 50, titleVi: 'Huyền Thoại Miyako' },
];

export function getLevelRewards(level: number): LevelReward | null {
  return LEVEL_REWARDS.find((r) => r.level === level) ?? null;
}

/** Highest title earned at `level`. */
export function getArtisanTitle(level: number): string {
  let title = LEVEL_REWARDS[0].titleVi as string;
  for (const r of LEVEL_REWARDS) {
    if (r.titleVi && r.level <= level) title = r.titleVi;
  }
  return title;
}

/** Next level that brings a reward, for "Cấp N: …" hints. */
export function getNextLevelReward(level: number): LevelReward | null {
  return LEVEL_REWARDS.find((r) => r.level > level) ?? null;
}

/** Levels newly reached when XP goes from `oldXp` to `newXp` (empty if XP went down). */
export function diffLevelUps(oldXp: number, newXp: number): number[] {
  const from = getArtisanLevel(oldXp).level;
  const to = getArtisanLevel(newXp).level;
  const out: number[] = [];
  for (let l = from + 1; l <= to; l += 1) out.push(l);
  return out;
}

/** Level that unlocks a collar/reed style, or null if no level reward gives it. */
export function getLevelForStyle(style: { collar?: CollarStyle; reed?: ReedStyle }): number | null {
  for (const r of LEVEL_REWARDS) {
    if ((style.collar && r.collarStyle === style.collar) || (style.reed && r.reedStyle === style.reed)) {
      return r.level;
    }
  }
  return null;
}
