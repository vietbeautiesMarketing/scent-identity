import { SCENT_NOTES } from '../data/scentNotes';
import type { CollarStyle, MainFamily, ReedStyle, ScentNote } from '../types/fragrance';
import { hashString } from './dailyOrder';
import { getTetStage, getTetYear, type TetStage } from './season';

export const TET_STORAGE_KEY = 'miyako_tet_v1';
export const TET_LIXI_XP = 30;
export const TET_BADGE_EMOJI = '🧧';

/** One lì xì a day from the tree, one more for finishing the day's order. */
export type TetLixiSource = 'tree' | 'order';
export type TetRewardId = 'peach_reed' | 'lucky_red_collar' | 'badge_lixi';

export interface TetMilestone {
  lixi: number;
  id: TetRewardId;
  labelVi: string;
  emoji: string;
  collarStyle?: CollarStyle;
  reedStyle?: ReedStyle;
}

export const TET_MILESTONES: TetMilestone[] = [
  { lixi: 3, id: 'peach_reed', labelVi: 'Que Đào Phai', emoji: '🌸', reedStyle: 'peach_blossom' },
  { lixi: 10, id: 'lucky_red_collar', labelVi: 'Khoen Son Đỏ Cát Tường', emoji: '🏮', collarStyle: 'lucky_red' },
  { lixi: 20, id: 'badge_lixi', labelVi: 'Huy hiệu Lì Xì', emoji: TET_BADGE_EMOJI },
];

export interface TetProgress {
  version: 1;
  /** Tết these day keys belong to; a new year starts a fresh count. */
  year: number | null;
  /** Day keys with a lì xì from each source. Sets of days, so two devices merge exactly. */
  picks: string[];
  orders: string[];
  /** Latest decoration stage announced to the player this year. */
  seenStage: TetStage;
  /** Kept forever, also after the season and in later years. */
  unlocked: TetRewardId[];
}

export function createInitialTetProgress(): TetProgress {
  return { version: 1, year: null, picks: [], orders: [], seenStage: 0, unlocked: [] };
}

/** Progress as it stands on `key`: another year's count reads as zero. */
export function getTetProgressFor(p: TetProgress, key: string): TetProgress {
  const year = getTetYear(key);
  if (year === null || p.year === year) return p;
  return { ...createInitialTetProgress(), year, unlocked: p.unlocked };
}

export function countLixi(p: TetProgress): number {
  return p.picks.length + p.orders.length;
}

export function canClaimLixi(p: TetProgress, key: string, source: TetLixiSource): boolean {
  const year = getTetYear(key);
  if (year === null || (p.year !== null && year < p.year)) return false;
  const now = getTetProgressFor(p, key);
  const days = source === 'tree' ? now.picks : now.orders;
  // Keys are sorted, so a clock moved backwards cannot collect a day again.
  return days.length === 0 || key > days[days.length - 1];
}

export interface TetClaimResult {
  progress: TetProgress;
  lixi: number;
  newlyUnlocked: TetMilestone[];
}

export function claimLixi(p: TetProgress, key: string, source: TetLixiSource): TetClaimResult | null {
  if (!canClaimLixi(p, key, source)) return null;
  const base = getTetProgressFor(p, key);
  const next: TetProgress =
    source === 'tree' ? { ...base, picks: [...base.picks, key] } : { ...base, orders: [...base.orders, key] };
  const lixi = countLixi(next);
  const newlyUnlocked = TET_MILESTONES.filter((m) => lixi >= m.lixi && !next.unlocked.includes(m.id));
  return {
    progress: { ...next, unlocked: [...next.unlocked, ...newlyUnlocked.map((m) => m.id)] },
    lixi,
    newlyUnlocked,
  };
}

/** Stage to announce on `key`, or null when there is nothing new to tell. */
export function getUnseenTetStage(p: TetProgress, key: string): Exclude<TetStage, 0> | null {
  const stage = getTetStage(key);
  if (stage === 0) return null;
  return stage > getTetProgressFor(p, key).seenStage ? stage : null;
}

export function markTetStageSeen(p: TetProgress, key: string): TetProgress {
  const stage = getTetStage(key);
  return stage === 0 ? p : { ...getTetProgressFor(p, key), seenStage: stage };
}

export function getTetMilestoneForStyle(style: { collar?: CollarStyle; reed?: ReedStyle }): TetMilestone | null {
  return (
    TET_MILESTONES.find(
      (m) => (style.collar && m.collarStyle === style.collar) || (style.reed && m.reedStyle === style.reed)
    ) ?? null
  );
}

// --- Fortune ----------------------------------------------------------------

const FORTUNES: string[] = [
  'An khang thịnh vượng, nhà cửa lúc nào cũng thơm.',
  'Năm nay gặp đúng người, đúng việc, đúng mùi hương.',
  'Vạn sự như ý, tiền vào như nước sông Hồng.',
  'Ngủ ngon mỗi tối, dậy sớm mà vẫn vui.',
  'Đi đâu cũng có người nhớ, về nhà có người chờ.',
  'Công việc hanh thông, cuối tuần không ai nhắn việc.',
  'Sức khỏe dồi dào, cười nhiều hơn năm ngoái.',
  'Một năm nhẹ như hương trà, bền như hương gỗ.',
  'Ước gì được nấy, miễn là chịu khó ước.',
  'Bớt lo một chút, thương mình thêm một chút.',
  'Lộc biếc đầu xuân, quả ngọt cuối năm.',
  'Gia đình sum vầy, mâm cơm luôn đủ đũa.',
  'Học đâu nhớ đó, làm đâu xong đó.',
  'Chuyện cũ gác lại, chuyện vui kéo tới.',
];

/** Today's wish and lucky oil. Stable for the day; only picks oils the player can already use. */
export function getTetFortune(
  key: string,
  isFamilyUnlocked: (family: MainFamily) => boolean = () => true
): { wish: string; note: ScentNote } {
  const h = hashString(`miyako-tet-${key}`);
  const usable = SCENT_NOTES.filter((n) => isFamilyUnlocked(n.family));
  const pool = usable.length ? usable : SCENT_NOTES;
  return { wish: FORTUNES[h % FORTUNES.length], note: pool[(h >>> 8) % pool.length] };
}

// --- Storage and cloud merge --------------------------------------------------

function cleanDays(raw: unknown, year: number): string[] {
  if (!Array.isArray(raw)) return [];
  const days = raw.filter(
    (k): k is string => typeof k === 'string' && /^\d{8}$/.test(k) && getTetYear(k) === year
  );
  return [...new Set(days)].sort();
}

export function migrateTetProgress(raw: unknown): TetProgress {
  const out = createInitialTetProgress();
  if (!raw || typeof raw !== 'object') return out;
  const d = raw as Record<string, unknown>;
  if (Array.isArray(d.unlocked)) {
    const saved = d.unlocked;
    out.unlocked = TET_MILESTONES.filter((m) => saved.includes(m.id)).map((m) => m.id);
  }
  if (typeof d.year !== 'number' || !Number.isInteger(d.year)) return out;
  out.year = d.year;
  out.picks = cleanDays(d.picks, d.year);
  out.orders = cleanDays(d.orders, d.year);
  const stage = Number(d.seenStage);
  if (stage >= 1 && stage <= 4) out.seenStage = Math.floor(stage) as TetStage;
  return out;
}

/** The later Tết wins; within one Tết the days are united, so nothing is lost or counted twice. */
export function mergeTet(a: TetProgress, b: TetProgress): TetProgress {
  const have = new Set([...a.unlocked, ...b.unlocked]);
  let merged: TetProgress;
  if (a.year === b.year && a.year !== null) {
    merged = {
      ...a,
      picks: [...new Set([...a.picks, ...b.picks])].sort(),
      orders: [...new Set([...a.orders, ...b.orders])].sort(),
      seenStage: Math.max(a.seenStage, b.seenStage) as TetStage,
    };
    // Two devices together can reach a milestone that neither reached alone.
    const lixi = countLixi(merged);
    for (const m of TET_MILESTONES) if (lixi >= m.lixi) have.add(m.id);
  } else {
    merged = (a.year ?? 0) >= (b.year ?? 0) ? a : b;
  }
  return { ...merged, unlocked: TET_MILESTONES.filter((m) => have.has(m.id)).map((m) => m.id) };
}

export function loadTetProgress(): TetProgress {
  try {
    if (typeof localStorage === 'undefined') return createInitialTetProgress();
    return migrateTetProgress(JSON.parse(localStorage.getItem(TET_STORAGE_KEY) ?? 'null'));
  } catch {
    return createInitialTetProgress();
  }
}

export function saveTetProgress(p: TetProgress): void {
  try {
    localStorage.setItem(TET_STORAGE_KEY, JSON.stringify(p));
  } catch {
    // Storage full or blocked: the event still works for this visit.
  }
}
