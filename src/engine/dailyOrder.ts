import {
  DAILY_SPACE_TEMPLATES,
  DAILY_VIBE_PROFILES,
  DailyVibeProfile,
  TET_SPACE_TEMPLATES,
} from '../data/dailyOrderPools';
import { MAIN_FAMILY_MAP, WHEEL_SUBFAMILIES, WHEEL_SUBFAMILY_MAP } from '../data/wheelConfig';
import {
  ChallengeTwist,
  FormulaDrop,
  MainFamily,
  WheelSubfamily,
  WorkshopChallenge,
} from '../types/fragrance';
import { SCENT_NOTE_MAP } from '../data/scentNotes';
import { getTetStage } from './season';

/** Daily orders roll over at midnight Vietnam time (UTC+7, no DST). */
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
export const DAILY_CHALLENGE_PREFIX = 'daily_';
export const DAILY_DEBUG_OFFSET_KEY = 'miyako_debug_day_offset';

/** `Date.now()`, shifted by whole days in dev via localStorage for testing streaks. */
export function getDailyNow(): number {
  const now = Date.now();
  if (!import.meta.env.DEV || typeof localStorage === 'undefined') return now;
  try {
    const raw = Number(localStorage.getItem(DAILY_DEBUG_OFFSET_KEY) || 0);
    return Number.isFinite(raw) ? now + Math.round(raw) * DAY_MS : now;
  } catch {
    return now;
  }
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

/** Calendar day key `YYYYMMDD` in Vietnam time. */
export function getDailyKey(now: number): string {
  const d = new Date(now + VN_OFFSET_MS);
  return `${d.getUTCFullYear()}${pad2(d.getUTCMonth() + 1)}${pad2(d.getUTCDate())}`;
}

export function isDailyKey(key: string): boolean {
  return /^\d{8}$/.test(key);
}

function keyToUtcMidnight(key: string): number {
  const y = Number(key.slice(0, 4));
  const m = Number(key.slice(4, 6));
  const d = Number(key.slice(6, 8));
  return Date.UTC(y, m - 1, d);
}

export function shiftDailyKey(key: string, days: number): string {
  const d = new Date(keyToUtcMidnight(key) + days * DAY_MS);
  return `${d.getUTCFullYear()}${pad2(d.getUTCMonth() + 1)}${pad2(d.getUTCDate())}`;
}

export function getPrevDailyKey(key: string): string {
  return shiftDailyKey(key, -1);
}

/** Milliseconds until the next Vietnam midnight. */
export function msUntilNextDaily(now: number): number {
  const vn = now + VN_OFFSET_MS;
  const nextMidnight = Math.floor(vn / DAY_MS) * DAY_MS + DAY_MS;
  return nextMidnight - vn;
}

export function formatDailyKeyVi(key: string): string {
  return `${key.slice(6, 8)}/${key.slice(4, 6)}`;
}

export function dailyChallengeId(key: string): string {
  return `${DAILY_CHALLENGE_PREFIX}${key}`;
}

export function parseDailyChallengeId(id: string | null | undefined): string | null {
  if (!id || !id.startsWith(DAILY_CHALLENGE_PREFIX)) return null;
  const key = id.slice(DAILY_CHALLENGE_PREFIX.length);
  return isDailyKey(key) ? key : null;
}

// --- Seeded randomness ------------------------------------------------------

export function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rand: () => number, items: readonly T[]): T {
  return items[Math.floor(rand() * items.length) % items.length];
}

function shuffled<T>(rand: () => number, items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// --- Twists -----------------------------------------------------------------

const ALL_FAMILIES: MainFamily[] = ['fresh', 'floral', 'amber', 'woody'];

function buildTwist(
  rand: () => number,
  profile: DailyVibeProfile,
  bonus: WheelSubfamily[]
): ChallengeTwist | undefined {
  const roll = rand();
  if (roll < 0.25) return undefined;
  if (roll < 0.5) {
    // Ask for a family the bonus list does not already cover, so it is a real twist.
    const bonusFamilies = new Set(bonus.map((s) => WHEEL_SUBFAMILY_MAP[s].family));
    const candidates = ALL_FAMILIES.filter((f) => !bonusFamilies.has(f));
    return { type: 'must_family', family: pick(rand, candidates.length ? candidates : ALL_FAMILIES) };
  }
  if (roll < 0.75) {
    return { type: 'max_notes', max: 3 };
  }
  const banned = WHEEL_SUBFAMILIES.map((s) => s.id).filter(
    (id) => !bonus.includes(id) && !profile.bonusPool.includes(id)
  );
  return { type: 'exclude_subfamily', subfamily: pick(rand, banned) };
}

export function describeTwistVi(twist: ChallengeTwist): string {
  switch (twist.type) {
    case 'must_family':
      return `Bắt buộc có ít nhất 1 nốt nhóm ${MAIN_FAMILY_MAP[twist.family].labelVi}`;
    case 'max_notes':
      return `Chỉ được dùng tối đa ${twist.max} loại tinh dầu`;
    case 'exclude_subfamily':
      return `Không dùng nốt nhóm ${WHEEL_SUBFAMILY_MAP[twist.subfamily].labelVi}`;
  }
}

/** Whether the poured drops satisfy the twist. */
export function isTwistSatisfied(twist: ChallengeTwist, drops: FormulaDrop[]): boolean {
  const used = drops.filter((d) => d.drops > 0 && SCENT_NOTE_MAP[d.noteId]);
  switch (twist.type) {
    case 'must_family':
      return used.some((d) => SCENT_NOTE_MAP[d.noteId].family === twist.family);
    case 'max_notes':
      return used.length > 0 && used.length <= twist.max;
    case 'exclude_subfamily':
      return used.length > 0 && used.every((d) => SCENT_NOTE_MAP[d.noteId].subfamily !== twist.subfamily);
  }
}

// --- Generation -------------------------------------------------------------

const PROFILE_MAP = Object.fromEntries(DAILY_VIBE_PROFILES.map((p) => [p.id, p])) as Record<
  string,
  DailyVibeProfile
>;

const challengeCache = new Map<string, WorkshopChallenge>();

/** Deterministic daily order for a day key: every player gets the same brief. */
export function generateDailyChallenge(key: string): WorkshopChallenge {
  const cached = challengeCache.get(key);
  if (cached) return cached;

  const rand = mulberry32(hashString(`miyako-daily-${key}`));
  // From the "sắm Tết" stage on, the customers are getting ready for Tết.
  const space = pick(rand, getTetStage(key) >= 2 ? TET_SPACE_TEMPLATES : DAILY_SPACE_TEMPLATES);
  const profile = PROFILE_MAP[pick(rand, space.profileIds)] ?? DAILY_VIBE_PROFILES[0];
  const bonusCount = rand() < 0.5 ? 3 : 4;
  const bonus = shuffled(rand, profile.bonusPool).slice(0, bonusCount);

  // Small per-day jitter on vibe weights keeps two days with the same profile distinct.
  const targetVibes: WorkshopChallenge['targetVibes'] = {};
  for (const [vibe, weight] of Object.entries(profile.targetVibes)) {
    const jitter = (rand() - 0.5) * 0.1;
    targetVibes[vibe as keyof typeof targetVibes] = Math.round(
      Math.max(0.3, Math.min(1, (weight ?? 0) + jitter)) * 100
    ) / 100;
  }

  const twist = buildTwist(rand, profile, bonus);
  const challenge: WorkshopChallenge = {
    id: dailyChallengeId(key),
    titleVi: space.titleVi,
    subtitleVi: `${space.subtitleVi} • ${formatDailyKeyVi(key)}`,
    promptVi: space.promptVi.replace('{vibe}', profile.phraseVi),
    emoji: space.emoji,
    accentHex: space.accentHex,
    targetVibes,
    bonusSubfamilies: bonus,
    idealReedCount: pick(rand, space.reedCounts),
    twist,
    customerVi: space.customerVi,
  };
  challengeCache.set(key, challenge);
  return challenge;
}

export function getTodayDailyChallenge(now: number = getDailyNow()): WorkshopChallenge {
  return generateDailyChallenge(getDailyKey(now));
}
