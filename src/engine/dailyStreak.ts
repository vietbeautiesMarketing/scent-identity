import { CollarStyle, ReedStyle } from '../types/fragrance';
import { getPrevDailyKey, isDailyKey } from './dailyOrder';

export const DAILY_STORAGE_KEY = 'miyako_daily_v1';
const SCORE_HISTORY_DAYS = 14;

export type DailyCosmeticId =
  | 'badge_sprout'
  | 'collar_rose_gold'
  | 'reed_gilded'
  | 'collar_jade_celadon'
  | 'badge_fire'
  | 'collar_midnight_lacquer'
  | 'badge_crown';

export interface DailyCosmeticMeta {
  id: DailyCosmeticId;
  kind: 'badge' | 'collar' | 'reed';
  labelVi: string;
  emoji: string;
  /** Collar/reed style this unlocks. */
  collarStyle?: CollarStyle;
  reedStyle?: ReedStyle;
}

export interface DailyMilestone {
  streak: number;
  rewards: DailyCosmeticId[];
}

export const DAILY_COSMETICS: Record<DailyCosmeticId, DailyCosmeticMeta> = {
  badge_sprout: { id: 'badge_sprout', kind: 'badge', labelVi: 'Huy hiệu Mầm Non', emoji: '🌱' },
  collar_rose_gold: {
    id: 'collar_rose_gold',
    kind: 'collar',
    labelVi: 'Khoen Vàng Hồng',
    emoji: '🌸',
    collarStyle: 'rose_gold',
  },
  reed_gilded: {
    id: 'reed_gilded',
    kind: 'reed',
    labelVi: 'Que Nhũ Vàng',
    emoji: '✨',
    reedStyle: 'gilded',
  },
  collar_jade_celadon: {
    id: 'collar_jade_celadon',
    kind: 'collar',
    labelVi: 'Khoen Ngọc Bích',
    emoji: '🟢',
    collarStyle: 'jade_celadon',
  },
  badge_fire: { id: 'badge_fire', kind: 'badge', labelVi: 'Huy hiệu Lửa Nghề', emoji: '🔥' },
  collar_midnight_lacquer: {
    id: 'collar_midnight_lacquer',
    kind: 'collar',
    labelVi: 'Khoen Sơn Mài Đêm',
    emoji: '🌙',
    collarStyle: 'midnight_lacquer',
  },
  badge_crown: { id: 'badge_crown', kind: 'badge', labelVi: 'Huy hiệu Vương Miện', emoji: '👑' },
};

export const DAILY_MILESTONES: DailyMilestone[] = [
  { streak: 1, rewards: ['badge_sprout'] },
  { streak: 3, rewards: ['collar_rose_gold'] },
  { streak: 5, rewards: ['reed_gilded'] },
  { streak: 7, rewards: ['collar_jade_celadon', 'badge_fire'] },
  { streak: 14, rewards: ['collar_midnight_lacquer'] },
  { streak: 30, rewards: ['badge_crown'] },
];

/** Badges from weakest to strongest; the strongest unlocked one is shown. */
const BADGE_ORDER: DailyCosmeticId[] = ['badge_sprout', 'badge_fire', 'badge_crown'];

export interface DailyProgress {
  version: 1;
  lastPlayedKey: string | null;
  streak: number;
  bestStreak: number;
  totalDays: number;
  bestScoreByKey: Record<string, number>;
  claimedMilestones: number[];
  unlockedCosmetics: DailyCosmeticId[];
  /** Day key of the last "new order" reminder, so we nag at most once a day. */
  remindedKey: string | null;
}

export function createInitialDailyProgress(): DailyProgress {
  return {
    version: 1,
    lastPlayedKey: null,
    streak: 0,
    bestStreak: 0,
    totalDays: 0,
    bestScoreByKey: {},
    claimedMilestones: [],
    unlockedCosmetics: [],
    remindedKey: null,
  };
}

/** Streak as the player sees it today: a missed day means it is already broken. */
export function getLiveStreak(progress: DailyProgress, todayKey: string): number {
  if (!progress.lastPlayedKey) return 0;
  if (progress.lastPlayedKey === todayKey) return progress.streak;
  if (progress.lastPlayedKey === getPrevDailyKey(todayKey)) return progress.streak;
  return 0;
}

export function hasPlayedToday(progress: DailyProgress, todayKey: string): boolean {
  return progress.lastPlayedKey === todayKey;
}

function pruneScores(scores: Record<string, number>): Record<string, number> {
  const keys = Object.keys(scores).sort().reverse().slice(0, SCORE_HISTORY_DAYS);
  const out: Record<string, number> = {};
  for (const k of keys) out[k] = scores[k];
  return out;
}

export interface DailySubmissionResult {
  progress: DailyProgress;
  isFirstToday: boolean;
  isNewBest: boolean;
  newlyUnlocked: DailyCosmeticId[];
}

export function recordDailySubmission(
  progress: DailyProgress,
  key: string,
  score: number
): DailySubmissionResult {
  const isFirstToday = progress.lastPlayedKey !== key;
  const prevBest = progress.bestScoreByKey[key] ?? 0;
  const isNewBest = score > prevBest;
  const bestScoreByKey = pruneScores({
    ...progress.bestScoreByKey,
    [key]: Math.max(prevBest, Math.round(score)),
  });

  if (!isFirstToday) {
    return {
      progress: { ...progress, bestScoreByKey },
      isFirstToday,
      isNewBest,
      newlyUnlocked: [],
    };
  }

  // Ignore a submission dated before the last one (clock moved back): keep the streak.
  if (progress.lastPlayedKey && key < progress.lastPlayedKey) {
    return { progress: { ...progress, bestScoreByKey }, isFirstToday: false, isNewBest, newlyUnlocked: [] };
  }

  const continues = progress.lastPlayedKey === getPrevDailyKey(key);
  const streak = continues ? progress.streak + 1 : 1;
  const claimed = new Set(progress.claimedMilestones);
  const unlocked = new Set(progress.unlockedCosmetics);
  const newlyUnlocked: DailyCosmeticId[] = [];
  for (const m of DAILY_MILESTONES) {
    if (streak < m.streak || claimed.has(m.streak)) continue;
    claimed.add(m.streak);
    for (const r of m.rewards) {
      if (!unlocked.has(r)) {
        unlocked.add(r);
        newlyUnlocked.push(r);
      }
    }
  }

  return {
    progress: {
      ...progress,
      lastPlayedKey: key,
      streak,
      bestStreak: Math.max(progress.bestStreak, streak),
      totalDays: progress.totalDays + 1,
      bestScoreByKey,
      claimedMilestones: [...claimed].sort((a, b) => a - b),
      unlockedCosmetics: [...unlocked],
    },
    isFirstToday,
    isNewBest,
    newlyUnlocked,
  };
}

/** Next milestone not yet claimed, for "còn N ngày nữa" hints. */
export function getNextMilestone(progress: DailyProgress): DailyMilestone | null {
  return DAILY_MILESTONES.find((m) => !progress.claimedMilestones.includes(m.streak)) ?? null;
}

export function getDailyBadgeEmoji(progress: DailyProgress): string | null {
  for (let i = BADGE_ORDER.length - 1; i >= 0; i -= 1) {
    if (progress.unlockedCosmetics.includes(BADGE_ORDER[i])) return DAILY_COSMETICS[BADGE_ORDER[i]].emoji;
  }
  return null;
}

/** The milestone that unlocks a collar/reed style, or null if it is a free default style. */
export function getStyleUnlock(
  style: { collar?: CollarStyle; reed?: ReedStyle }
): { cosmeticId: DailyCosmeticId; streak: number } | null {
  for (const m of DAILY_MILESTONES) {
    for (const r of m.rewards) {
      const meta = DAILY_COSMETICS[r];
      if ((style.collar && meta.collarStyle === style.collar) || (style.reed && meta.reedStyle === style.reed)) {
        return { cosmeticId: r, streak: m.streak };
      }
    }
  }
  return null;
}

export function isStyleUnlocked(
  progress: DailyProgress,
  style: { collar?: CollarStyle; reed?: ReedStyle }
): boolean {
  const unlock = getStyleUnlock(style);
  return !unlock || progress.unlockedCosmetics.includes(unlock.cosmeticId);
}

// --- Persistence ------------------------------------------------------------

const COSMETIC_IDS = new Set(Object.keys(DAILY_COSMETICS));

export function migrateDailyProgress(raw: unknown): DailyProgress {
  const base = createInitialDailyProgress();
  if (!raw || typeof raw !== 'object') return base;
  const d = raw as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
  const key = (v: unknown) => (typeof v === 'string' && isDailyKey(v) ? v : null);

  const bestScoreByKey: Record<string, number> = {};
  if (d.bestScoreByKey && typeof d.bestScoreByKey === 'object') {
    for (const [k, v] of Object.entries(d.bestScoreByKey as Record<string, unknown>)) {
      if (isDailyKey(k) && typeof v === 'number' && Number.isFinite(v)) {
        bestScoreByKey[k] = Math.max(0, Math.min(100, Math.round(v)));
      }
    }
  }

  const streak = num(d.streak);
  return {
    version: 1,
    lastPlayedKey: key(d.lastPlayedKey),
    streak,
    bestStreak: Math.max(streak, num(d.bestStreak)),
    totalDays: num(d.totalDays),
    bestScoreByKey: pruneScores(bestScoreByKey),
    claimedMilestones: Array.isArray(d.claimedMilestones)
      ? [...new Set(d.claimedMilestones.filter((m): m is number => typeof m === 'number'))]
      : [],
    unlockedCosmetics: Array.isArray(d.unlockedCosmetics)
      ? [...new Set(d.unlockedCosmetics.filter((c): c is DailyCosmeticId => typeof c === 'string' && COSMETIC_IDS.has(c)))]
      : [],
    remindedKey: key(d.remindedKey),
  };
}

export function loadDailyProgress(): DailyProgress {
  try {
    if (typeof localStorage === 'undefined') return createInitialDailyProgress();
    const raw = localStorage.getItem(DAILY_STORAGE_KEY);
    return raw ? migrateDailyProgress(JSON.parse(raw)) : createInitialDailyProgress();
  } catch {
    return createInitialDailyProgress();
  }
}

export function saveDailyProgress(progress: DailyProgress): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Storage full or blocked: progress just won't persist.
  }
}
