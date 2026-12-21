import type { CollarStyle, ReedStyle } from '../types/fragrance';
import { isDailyKey } from './dailyOrder';

/**
 * Điểm danh 7 ngày: open the game once a day to claim a gift. Missing a day never resets the
 * calendar; the next claim just moves on to the next square. After square 7 it starts over.
 */
export const CHECKIN_STORAGE_KEY = 'miyako_checkin_v1';
export const CHECKIN_CYCLE_DAYS = 7;

/** Crafts per day that earn XP, and how much each one gives. */
export const CRAFT_XP_PER_DAY = 5;
export const CRAFT_XP = 15;
const CRAFT_XP_HISTORY_DAYS = 3;

export type CheckinCosmeticId = 'collar_pearl' | 'reed_lavender' | 'badge_regular' | 'badge_loyal';

export interface CheckinCosmeticMeta {
  id: CheckinCosmeticId;
  kind: 'badge' | 'collar' | 'reed';
  labelVi: string;
  emoji: string;
  collarStyle?: CollarStyle;
  reedStyle?: ReedStyle;
}

export const CHECKIN_COSMETICS: Record<CheckinCosmeticId, CheckinCosmeticMeta> = {
  collar_pearl: {
    id: 'collar_pearl',
    kind: 'collar',
    labelVi: 'Khoen Ngọc Trai',
    emoji: '🦪',
    collarStyle: 'pearl',
  },
  reed_lavender: {
    id: 'reed_lavender',
    kind: 'reed',
    labelVi: 'Que Tím Oải Hương',
    emoji: '💜',
    reedStyle: 'lavender',
  },
  badge_regular: { id: 'badge_regular', kind: 'badge', labelVi: 'Huy hiệu Khách Quen', emoji: '🎁' },
  badge_loyal: { id: 'badge_loyal', kind: 'badge', labelVi: 'Huy hiệu Khách Ruột', emoji: '💎' },
};

/** XP for squares 1–7 of the calendar. */
const DAY_XP = [20, 30, 40, 50, 60, 70, 120];
/** Big square-7 gift of each cycle; later cycles give extra XP instead. */
const CYCLE_GIFTS: CheckinCosmeticId[] = ['collar_pearl', 'reed_lavender'];
const LATE_CYCLE_DAY7_XP = 150;

/** Rewards for the total number of days checked in. */
export const CHECKIN_TOTAL_MILESTONES: { total: number; reward: CheckinCosmeticId }[] = [
  { total: 15, reward: 'badge_regular' },
  { total: 30, reward: 'badge_loyal' },
];

export interface CheckinReward {
  day: number;
  xp: number;
  cosmetic?: CheckinCosmeticId;
}

/** Reward of `day` (1–7) in the cycle with 0-based index `cycleIndex`. */
export function getCheckinReward(cycleIndex: number, day: number): CheckinReward {
  const d = Math.max(1, Math.min(CHECKIN_CYCLE_DAYS, Math.floor(day)));
  if (d < CHECKIN_CYCLE_DAYS) return { day: d, xp: DAY_XP[d - 1] };
  const gift = CYCLE_GIFTS[cycleIndex];
  return gift ? { day: d, xp: DAY_XP[d - 1], cosmetic: gift } : { day: d, xp: LATE_CYCLE_DAY7_XP };
}

export interface CheckinProgress {
  version: 1;
  lastClaimKey: string | null;
  /** Last claimed square of the current cycle (0 = none yet, 7 = cycle finished). */
  cycleDay: number;
  /** Cycles fully finished. */
  cycles: number;
  totalClaims: number;
  /** Crafts that earned XP, per day key (last few days only). */
  xpCraftsByKey: Record<string, number>;
  unlockedCosmetics: CheckinCosmeticId[];
  /** Day key the calendar last opened by itself, so it pops up at most once a day. */
  autoOpenedKey: string | null;
}

export function createInitialCheckinProgress(): CheckinProgress {
  return {
    version: 1,
    lastClaimKey: null,
    cycleDay: 0,
    cycles: 0,
    totalClaims: 0,
    xpCraftsByKey: {},
    unlockedCosmetics: [],
    autoOpenedKey: null,
  };
}

export function canClaimToday(progress: CheckinProgress, key: string): boolean {
  if (!progress.lastClaimKey) return true;
  // A clock moved backwards must not hand out another gift.
  return key > progress.lastClaimKey;
}

/** Square the next claim lands on (1–7). */
export function getNextCheckinDay(progress: CheckinProgress): number {
  return progress.cycleDay >= CHECKIN_CYCLE_DAYS ? 1 : progress.cycleDay + 1;
}

export interface CheckinCalendarView {
  /** 0-based cycle shown on the calendar. */
  cycleIndex: number;
  /** Squares already claimed in that cycle. */
  claimedDays: number;
  /** Square that can be claimed today, or null. */
  todayDay: number | null;
}

export function getCheckinCalendarView(progress: CheckinProgress, key: string): CheckinCalendarView {
  const claimable = canClaimToday(progress, key);
  if (progress.cycleDay >= CHECKIN_CYCLE_DAYS) {
    // Finished cycle: keep showing it on the day it was finished, start a fresh one after.
    return claimable
      ? { cycleIndex: progress.cycles, claimedDays: 0, todayDay: 1 }
      : { cycleIndex: progress.cycles - 1, claimedDays: CHECKIN_CYCLE_DAYS, todayDay: null };
  }
  return {
    cycleIndex: progress.cycles,
    claimedDays: progress.cycleDay,
    todayDay: claimable ? progress.cycleDay + 1 : null,
  };
}

export interface CheckinClaimResult {
  progress: CheckinProgress;
  reward: CheckinReward;
  newlyUnlocked: CheckinCosmeticId[];
}

/** Claims today's gift; null if it was already claimed (or the clock went back). */
export function claimCheckin(progress: CheckinProgress, key: string): CheckinClaimResult | null {
  if (!canClaimToday(progress, key)) return null;
  const day = getNextCheckinDay(progress);
  const cycleIndex = progress.cycles;
  const reward = getCheckinReward(cycleIndex, day);
  const totalClaims = progress.totalClaims + 1;

  const unlocked = new Set(progress.unlockedCosmetics);
  const newlyUnlocked: CheckinCosmeticId[] = [];
  const unlock = (id: CheckinCosmeticId) => {
    if (unlocked.has(id)) return;
    unlocked.add(id);
    newlyUnlocked.push(id);
  };
  if (reward.cosmetic) unlock(reward.cosmetic);
  for (const m of CHECKIN_TOTAL_MILESTONES) {
    if (totalClaims >= m.total) unlock(m.reward);
  }

  return {
    progress: {
      ...progress,
      lastClaimKey: key,
      cycleDay: day,
      cycles: day === CHECKIN_CYCLE_DAYS ? cycleIndex + 1 : cycleIndex,
      totalClaims,
      unlockedCosmetics: [...unlocked],
    },
    reward,
    newlyUnlocked,
  };
}

/** Next total-days milestone not reached yet. */
export function getNextCheckinMilestone(
  progress: CheckinProgress
): { total: number; reward: CheckinCosmeticId } | null {
  return CHECKIN_TOTAL_MILESTONES.find((m) => progress.totalClaims < m.total) ?? null;
}

function pruneCraftXp(byKey: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const k of Object.keys(byKey).sort().reverse().slice(0, CRAFT_XP_HISTORY_DAYS)) out[k] = byKey[k];
  return out;
}

/** XP for one finished bottle: the first few crafts of each day count. */
export function recordCraftXp(progress: CheckinProgress, key: string): { progress: CheckinProgress; xp: number } {
  const count = progress.xpCraftsByKey[key] ?? 0;
  if (count >= CRAFT_XP_PER_DAY) return { progress, xp: 0 };
  return {
    progress: { ...progress, xpCraftsByKey: pruneCraftXp({ ...progress.xpCraftsByKey, [key]: count + 1 }) },
    xp: CRAFT_XP,
  };
}

export function getCraftXpLeftToday(progress: CheckinProgress, key: string): number {
  return Math.max(0, CRAFT_XP_PER_DAY - (progress.xpCraftsByKey[key] ?? 0));
}

// --- Persistence ------------------------------------------------------------

const COSMETIC_IDS = new Set(Object.keys(CHECKIN_COSMETICS));

export function migrateCheckinProgress(raw: unknown): CheckinProgress {
  const base = createInitialCheckinProgress();
  if (!raw || typeof raw !== 'object') return base;
  const d = raw as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
  const key = (v: unknown) => (typeof v === 'string' && isDailyKey(v) ? v : null);

  const xpCraftsByKey: Record<string, number> = {};
  if (d.xpCraftsByKey && typeof d.xpCraftsByKey === 'object') {
    for (const [k, v] of Object.entries(d.xpCraftsByKey as Record<string, unknown>)) {
      if (isDailyKey(k)) xpCraftsByKey[k] = Math.min(CRAFT_XP_PER_DAY, num(v));
    }
  }

  return {
    version: 1,
    lastClaimKey: key(d.lastClaimKey),
    cycleDay: Math.min(CHECKIN_CYCLE_DAYS, num(d.cycleDay)),
    cycles: num(d.cycles),
    totalClaims: num(d.totalClaims),
    xpCraftsByKey: pruneCraftXp(xpCraftsByKey),
    unlockedCosmetics: Array.isArray(d.unlockedCosmetics)
      ? [
          ...new Set(
            d.unlockedCosmetics.filter(
              (c): c is CheckinCosmeticId => typeof c === 'string' && COSMETIC_IDS.has(c)
            )
          ),
        ]
      : [],
    autoOpenedKey: key(d.autoOpenedKey),
  };
}

export function loadCheckinProgress(): CheckinProgress {
  try {
    if (typeof localStorage === 'undefined') return createInitialCheckinProgress();
    const raw = localStorage.getItem(CHECKIN_STORAGE_KEY);
    return raw ? migrateCheckinProgress(JSON.parse(raw)) : createInitialCheckinProgress();
  } catch {
    return createInitialCheckinProgress();
  }
}

export function saveCheckinProgress(progress: CheckinProgress): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(CHECKIN_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Storage full or blocked: progress just won't persist.
  }
}
