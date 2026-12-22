import { SCENT_NOTE_MAP } from '../data/scentNotes';
import type { StoryNpcId } from '../data/story/types';
import type { BlendEvaluation, FormulaDrop, MainFamily, VibeKey } from '../types/fragrance';
import { isDailyKey } from './dailyOrder';

/**
 * Tình bạn với NPC: talk once a day and give diffusers you made yourself to fill five hearts.
 * Hearts 2, 4 and 5 each open a short story; heart 3 is a gift of XP.
 */
export const FRIENDS_STORAGE_KEY = 'miyako_friends_v1';
export const FRIEND_NPCS: StoryNpcId[] = ['chi_nha', 'hoang', 'momo', 'chi_nhi', 'bot', 'guide'];
/** Points at which heart 1–5 fills. */
export const HEART_POINTS = [50, 120, 220, 350, 500] as const;
export const MAX_HEARTS = HEART_POINTS.length;
const MAX_POINTS = HEART_POINTS[MAX_HEARTS - 1];
export const TALK_POINTS = 10;
const GIFT_MIN = 15;
const GIFT_MAX = 40;
export const HEART3_XP = 100;
export const FRIENDS_BADGE_EMOJI = '💞';
/** Hearts that open a story script. */
export const STORY_HEARTS = [2, 4, 5] as const;
const MAX_GIFTED_IDS = 60;

export interface FriendsProgress {
  version: 1;
  points: Partial<Record<StoryNpcId, number>>;
  lastTalkKey: Partial<Record<StoryNpcId, string>>;
  lastGiftKey: Partial<Record<StoryNpcId, string>>;
  /** Diffusers already given away (each can be given once). */
  giftedIds: string[];
  /** `${npc}_h${heart}` stories already told and gifts already paid out. */
  seen: string[];
}

export function createInitialFriendsProgress(): FriendsProgress {
  return { version: 1, points: {}, lastTalkKey: {}, lastGiftKey: {}, giftedIds: [], seen: [] };
}

export function getHearts(p: FriendsProgress, npc: StoryNpcId): number {
  const pts = p.points[npc] ?? 0;
  return HEART_POINTS.filter((h) => pts >= h).length;
}

/** Progress inside the current heart, for the heart bar. */
export function getHeartProgress(p: FriendsProgress, npc: StoryNpcId): { hearts: number; into: number; need: number } {
  const pts = p.points[npc] ?? 0;
  const hearts = getHearts(p, npc);
  if (hearts >= MAX_HEARTS) return { hearts, into: 0, need: 0 };
  const from = hearts === 0 ? 0 : HEART_POINTS[hearts - 1];
  return { hearts, into: pts - from, need: HEART_POINTS[hearts] - from };
}

export function hasFriendsBadge(p: FriendsProgress): boolean {
  return FRIEND_NPCS.every((n) => getHearts(p, n) >= MAX_HEARTS);
}

// --- Tastes -----------------------------------------------------------------

export interface NpcTaste {
  families: MainFamily[];
  vibes: Partial<Record<VibeKey, number>>;
  /** Shown in the gift picker so choosing a present is not a guess. */
  hintVi: string;
}

export const NPC_TASTES: Record<StoryNpcId, NpcTaste> = {
  chi_nha: { families: ['floral', 'fresh'], vibes: { zen: 0.8, fresh: 0.6 }, hintVi: 'Trà trắng, hoa sen, mùi dịu nhẹ' },
  hoang: { families: ['fresh', 'woody'], vibes: { fresh: 0.8, focus: 0.7 }, hintVi: 'Cam bergamot, gỗ tuyết tùng, tỉnh táo' },
  momo: { families: ['amber', 'fresh'], vibes: { playful: 0.8, cozy: 0.6 }, hintVi: 'Mùi ngọt, vui nhộn' },
  chi_nhi: { families: ['floral'], vibes: { romantic: 0.8, zen: 0.5 }, hintVi: 'Hoa nhài, ngọc lan tây, lãng mạn' },
  bot: { families: ['amber', 'woody'], vibes: { cozy: 0.9 }, hintVi: 'Ấm áp như nằm trong chăn' },
  guide: { families: ['woody', 'amber'], vibes: { focus: 0.6, cozy: 0.6 }, hintVi: 'Tầng hương cân bằng, nền gỗ ấm' },
};

/** 15–40 points depending on how well the diffuser suits the NPC. */
export function scoreGift(npc: StoryNpcId, drops: FormulaDrop[], evaluation: BlendEvaluation): number {
  const taste = NPC_TASTES[npc];
  const total = drops.reduce((n, d) => n + d.drops, 0);
  if (total <= 0) return GIFT_MIN;
  const liked = drops.reduce(
    (n, d) => n + (taste.families.includes(SCENT_NOTE_MAP[d.noteId]?.family) ? d.drops : 0),
    0
  );
  let vibe = 0;
  let weight = 0;
  for (const [k, target] of Object.entries(taste.vibes) as [VibeKey, number][]) {
    vibe += Math.min(1, (evaluation.vibeVector[k] ?? 0) / target) * target;
    weight += target;
  }
  const fit = 0.5 * (liked / total) + 0.3 * (vibe / weight) + 0.2 * (evaluation.overallScore / 100);
  return Math.round(GIFT_MIN + (GIFT_MAX - GIFT_MIN) * Math.max(0, Math.min(1, fit)));
}

export type GiftReaction = 'love' | 'like' | 'ok';

export function giftReaction(points: number): GiftReaction {
  return points >= 35 ? 'love' : points >= 27 ? 'like' : 'ok';
}

// --- Actions ----------------------------------------------------------------

function addPoints(p: FriendsProgress, npc: StoryNpcId, amount: number): FriendsProgress {
  return { ...p, points: { ...p.points, [npc]: Math.min(MAX_POINTS, (p.points[npc] ?? 0) + amount) } };
}

/** A clock moved backwards must not open another day's points. */
function isNewDay(last: string | undefined, key: string): boolean {
  return !last || key > last;
}

/** First talk of the day; null when already counted. */
export function recordTalk(p: FriendsProgress, npc: StoryNpcId, key: string): FriendsProgress | null {
  if (!isNewDay(p.lastTalkKey[npc], key)) return null;
  return { ...addPoints(p, npc, TALK_POINTS), lastTalkKey: { ...p.lastTalkKey, [npc]: key } };
}

export function canGiftToday(p: FriendsProgress, npc: StoryNpcId, key: string): boolean {
  return isNewDay(p.lastGiftKey[npc], key);
}

/** Gives a diffuser; null if this NPC already got one today or the diffuser was given before. */
export function recordGift(
  p: FriendsProgress,
  npc: StoryNpcId,
  key: string,
  gift: { id: string; drops: FormulaDrop[]; evaluation: BlendEvaluation }
): { progress: FriendsProgress; points: number } | null {
  if (!canGiftToday(p, npc, key) || p.giftedIds.includes(gift.id)) return null;
  const points = scoreGift(npc, gift.drops, gift.evaluation);
  return {
    points,
    progress: {
      ...addPoints(p, npc, points),
      lastGiftKey: { ...p.lastGiftKey, [npc]: key },
      giftedIds: [gift.id, ...p.giftedIds].slice(0, MAX_GIFTED_IDS),
    },
  };
}

export function heartKey(npc: StoryNpcId, heart: number): string {
  return `${npc}_h${heart}`;
}

/** Next friendship story waiting for this NPC, lowest heart first. */
export function getPendingHeartStory(p: FriendsProgress, npc: StoryNpcId): number | null {
  const hearts = getHearts(p, npc);
  return STORY_HEARTS.find((h) => hearts >= h && !p.seen.includes(heartKey(npc, h))) ?? null;
}

export function markSeen(p: FriendsProgress, key: string): FriendsProgress {
  return p.seen.includes(key) ? p : { ...p, seen: [...p.seen, key] };
}

// --- Merge & persistence ----------------------------------------------------

export function mergeFriends(a: FriendsProgress, b: FriendsProgress): FriendsProgress {
  const out = createInitialFriendsProgress();
  for (const npc of FRIEND_NPCS) {
    const pts = Math.max(a.points[npc] ?? 0, b.points[npc] ?? 0);
    if (pts > 0) out.points[npc] = pts;
    for (const field of ['lastTalkKey', 'lastGiftKey'] as const) {
      const later = [a[field][npc], b[field][npc]].filter((k): k is string => Boolean(k)).sort().pop();
      if (later) out[field][npc] = later;
    }
  }
  out.giftedIds = [...new Set([...a.giftedIds, ...b.giftedIds])].slice(0, MAX_GIFTED_IDS);
  out.seen = [...new Set([...a.seen, ...b.seen])];
  return out;
}

export function migrateFriendsProgress(raw: unknown): FriendsProgress {
  const out = createInitialFriendsProgress();
  if (!raw || typeof raw !== 'object') return out;
  const d = raw as Record<string, unknown>;
  const rec = (v: unknown) => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {});
  const validSeen = new Set(FRIEND_NPCS.flatMap((n) => [1, 2, 3, 4, 5].map((h) => heartKey(n, h))));
  for (const npc of FRIEND_NPCS) {
    const pts = Number(rec(d.points)[npc]);
    if (Number.isFinite(pts) && pts > 0) out.points[npc] = Math.min(MAX_POINTS, Math.floor(pts));
    for (const field of ['lastTalkKey', 'lastGiftKey'] as const) {
      const k = rec(d[field])[npc];
      if (typeof k === 'string' && isDailyKey(k)) out[field][npc] = k;
    }
  }
  const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
  out.giftedIds = [...new Set(strings(d.giftedIds).filter((x) => x.length <= 64))].slice(0, MAX_GIFTED_IDS);
  out.seen = [...new Set(strings(d.seen).filter((x) => validSeen.has(x)))];
  return out;
}

export function loadFriendsProgress(): FriendsProgress {
  try {
    if (typeof localStorage === 'undefined') return createInitialFriendsProgress();
    return migrateFriendsProgress(JSON.parse(localStorage.getItem(FRIENDS_STORAGE_KEY) ?? 'null'));
  } catch {
    return createInitialFriendsProgress();
  }
}

export function saveFriendsProgress(progress: FriendsProgress): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(FRIENDS_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Storage full or blocked: progress just won't persist.
  }
}
