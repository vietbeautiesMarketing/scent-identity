import { matchFormulaToZodiac, ZODIAC_COLLECTION, ZODIAC_PRODUCT_MAP, type ZodiacId } from '../data/zodiacCollection';
import type { CollarStyle, FormulaDrop, ReedStyle, VibeKey } from '../types/fragrance';

/**
 * Sổ Sưu Tập 12 Cung: every finished diffuser is matched to a zodiac sign. The first match opens
 * that sign's card, closer matches add stars. Rewards are derived from the cards themselves.
 */
export const ALBUM_STORAGE_KEY = 'miyako_album_v1';
export const ALBUM_SIZE = ZODIAC_COLLECTION.length;
export const NEW_CARD_XP = 40;

export type AlbumStars = 1 | 2 | 3;

export interface AlbumCard {
  stars: AlbumStars;
  bestPct: number;
}

export interface AlbumProgress {
  version: 1;
  cards: Partial<Record<ZodiacId, AlbumCard>>;
}

export interface AlbumMilestone {
  cards: number;
  labelVi: string;
  emoji: string;
  xp?: number;
  collarStyle?: CollarStyle;
  reedStyle?: ReedStyle;
  badge?: boolean;
}

export const ALBUM_MILESTONES: AlbumMilestone[] = [
  { cards: 4, labelVi: '+100 XP', emoji: '✨', xp: 100 },
  { cards: 8, labelVi: 'Que Ánh Sao', emoji: '🌠', reedStyle: 'starlight' },
  { cards: 12, labelVi: 'Khoen Vàng Hoàng Đạo + huy hiệu', emoji: '🌟', collarStyle: 'zodiac_gold', badge: true },
];

export const ALBUM_BADGE_EMOJI = '🌟';

export function createInitialAlbumProgress(): AlbumProgress {
  return { version: 1, cards: {} };
}

export function countAlbumCards(p: AlbumProgress): number {
  return Object.keys(p.cards).length;
}

export function countAlbumStars(p: AlbumProgress): number {
  return Object.values(p.cards).reduce((sum, c) => sum + (c?.stars ?? 0), 0);
}

export function starsForMatch(matchPct: number): AlbumStars {
  return matchPct >= 95 ? 3 : matchPct >= 88 ? 2 : 1;
}

/** Sign this formula belongs to, or null when it shares no oil with the closest sign. */
export function getAlbumMatch(
  drops: FormulaDrop[],
  vibeVector: Record<VibeKey, number>
): { zodiacId: ZodiacId; matchPct: number; stars: AlbumStars } | null {
  const poured = drops.filter((d) => d.drops > 0);
  const { zodiac, matchPct } = matchFormulaToZodiac(poured, vibeVector);
  if (!zodiac.studioDrops.some((s) => poured.some((d) => d.noteId === s.noteId))) return null;
  return { zodiacId: zodiac.id, matchPct, stars: starsForMatch(matchPct) };
}

export interface AlbumCraftResult {
  progress: AlbumProgress;
  zodiacId: ZodiacId;
  stars: AlbumStars;
  isNewCard: boolean;
  isMoreStars: boolean;
  xp: number;
  milestone: AlbumMilestone | null;
}

/** Records a finished diffuser; null when it changes nothing in the album. */
export function recordAlbumCraft(
  progress: AlbumProgress,
  drops: FormulaDrop[],
  vibeVector: Record<VibeKey, number>
): AlbumCraftResult | null {
  const match = getAlbumMatch(drops, vibeVector);
  if (!match) return null;
  const prev = progress.cards[match.zodiacId];
  if (prev && prev.bestPct >= match.matchPct) return null;

  const next: AlbumProgress = {
    version: 1,
    cards: {
      ...progress.cards,
      [match.zodiacId]: { stars: match.stars, bestPct: match.matchPct },
    },
  };
  const milestone = prev ? null : (ALBUM_MILESTONES.find((m) => m.cards === countAlbumCards(next)) ?? null);
  return {
    progress: next,
    zodiacId: match.zodiacId,
    stars: match.stars,
    isNewCard: !prev,
    isMoreStars: Boolean(prev && match.stars > prev.stars),
    xp: (prev ? 0 : NEW_CARD_XP) + (milestone?.xp ?? 0),
    milestone,
  };
}

/** Cards needed for an album-only collar/reed, or null for any other style. */
export function getAlbumCardsForStyle(style: { collar?: CollarStyle; reed?: ReedStyle }): number | null {
  const m = ALBUM_MILESTONES.find(
    (x) => (style.collar && x.collarStyle === style.collar) || (style.reed && x.reedStyle === style.reed)
  );
  return m?.cards ?? null;
}

export function hasAlbumBadge(p: AlbumProgress): boolean {
  return countAlbumCards(p) >= ALBUM_SIZE;
}

/** Union of cards, keeping the better match of each. */
export function mergeAlbum(a: AlbumProgress, b: AlbumProgress): AlbumProgress {
  const cards = { ...a.cards };
  for (const [id, card] of Object.entries(b.cards) as [ZodiacId, AlbumCard][]) {
    const mine = cards[id];
    if (!mine || card.bestPct > mine.bestPct) cards[id] = card;
  }
  return { version: 1, cards };
}

export function migrateAlbumProgress(raw: unknown): AlbumProgress {
  const out = createInitialAlbumProgress();
  const cards = (raw as { cards?: unknown } | null)?.cards;
  if (!cards || typeof cards !== 'object') return out;
  for (const [id, c] of Object.entries(cards as Record<string, unknown>)) {
    if (!Object.prototype.hasOwnProperty.call(ZODIAC_PRODUCT_MAP, id)) continue;
    const pct = Number((c as { bestPct?: unknown } | null)?.bestPct);
    if (!Number.isFinite(pct) || pct <= 0) continue;
    const bestPct = Math.min(99, Math.round(pct));
    out.cards[id as ZodiacId] = { bestPct, stars: starsForMatch(bestPct) };
  }
  return out;
}

export function loadAlbumProgress(): AlbumProgress {
  try {
    if (typeof localStorage === 'undefined') return createInitialAlbumProgress();
    return migrateAlbumProgress(JSON.parse(localStorage.getItem(ALBUM_STORAGE_KEY) ?? 'null'));
  } catch {
    return createInitialAlbumProgress();
  }
}

export function saveAlbumProgress(progress: AlbumProgress): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(ALBUM_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Storage full or blocked: progress just won't persist.
  }
}
