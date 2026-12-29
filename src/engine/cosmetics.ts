import type { CollarStyle, ReedStyle } from '../types/fragrance';
import { getLevelForStyle } from './artisanLevel';
import { CHECKIN_COSMETICS, type CheckinCosmeticId, type CheckinProgress } from './checkin';
import { FRIENDS_BADGE_EMOJI, hasFriendsBadge, type FriendsProgress } from './friendship';
import { ALBUM_BADGE_EMOJI, countAlbumCards, getAlbumCardsForStyle, hasAlbumBadge, type AlbumProgress } from './zodiacAlbum';
import { getDailyKey, getDailyNow } from './dailyOrder';
import { getSeason } from './season';
import { getTetMilestoneForStyle, TET_BADGE_EMOJI, type TetProgress, type TetRewardId } from './tetEvent';
import { DAILY_COSMETICS, DAILY_MILESTONES, type DailyCosmeticId, type DailyProgress } from './dailyStreak';

/** Everything that can unlock decorations and badges. */
export interface UnlockContext {
  dailyProgress: DailyProgress;
  checkinProgress: CheckinProgress;
  albumProgress?: AlbumProgress;
  friendsProgress?: FriendsProgress;
  tetProgress?: TetProgress;
  level: number;
}

export type StyleUnlockSource =
  | { kind: 'streak'; streak: number; cosmeticId: DailyCosmeticId }
  | { kind: 'level'; level: number }
  | { kind: 'checkin'; cosmeticId: CheckinCosmeticId }
  | { kind: 'album'; cards: number }
  | { kind: 'tet'; lixi: number; rewardId: TetRewardId };

type StyleRef = { collar?: CollarStyle; reed?: ReedStyle };

function matches(meta: { collarStyle?: CollarStyle; reedStyle?: ReedStyle }, style: StyleRef): boolean {
  return Boolean(
    (style.collar && meta.collarStyle === style.collar) || (style.reed && meta.reedStyle === style.reed)
  );
}

/** How a collar/reed style is unlocked, or null if it is a free default style. */
export function getStyleUnlock(style: StyleRef): StyleUnlockSource | null {
  for (const m of DAILY_MILESTONES) {
    for (const r of m.rewards) {
      if (matches(DAILY_COSMETICS[r], style)) return { kind: 'streak', streak: m.streak, cosmeticId: r };
    }
  }
  const level = getLevelForStyle(style);
  if (level !== null) return { kind: 'level', level };
  for (const meta of Object.values(CHECKIN_COSMETICS)) {
    if (matches(meta, style)) return { kind: 'checkin', cosmeticId: meta.id };
  }
  const cards = getAlbumCardsForStyle(style);
  if (cards !== null) return { kind: 'album', cards };
  const tet = getTetMilestoneForStyle(style);
  if (tet) return { kind: 'tet', lixi: tet.lixi, rewardId: tet.id };
  return null;
}

export function isStyleUnlocked(ctx: UnlockContext, style: StyleRef): boolean {
  const unlock = getStyleUnlock(style);
  if (!unlock) return true;
  if (unlock.kind === 'streak') return ctx.dailyProgress.unlockedCosmetics.includes(unlock.cosmeticId);
  if (unlock.kind === 'level') return ctx.level >= unlock.level;
  if (unlock.kind === 'album') return Boolean(ctx.albumProgress && countAlbumCards(ctx.albumProgress) >= unlock.cards);
  if (unlock.kind === 'tet') return Boolean(ctx.tetProgress?.unlocked.includes(unlock.rewardId));
  return ctx.checkinProgress.unlockedCosmetics.includes(unlock.cosmeticId);
}

function isTetNow(): boolean {
  return getSeason(getDailyKey(getDailyNow())) === 'tet';
}

/** Short lock chip text, e.g. "3 ngày" / "Cấp 10" / "Điểm danh". */
export function getLockShortVi(unlock: StyleUnlockSource): string {
  if (unlock.kind === 'streak') return `${unlock.streak} ngày`;
  if (unlock.kind === 'level') return `Cấp ${unlock.level}`;
  if (unlock.kind === 'album') return `${unlock.cards} thẻ`;
  if (unlock.kind === 'tet') return isTetNow() ? `${unlock.lixi} lộc` : 'Dịp Tết';
  return 'Điểm danh';
}

/** Full lock hint for tooltips. */
export function getLockHintVi(unlock: StyleUnlockSource): string {
  if (unlock.kind === 'streak') return `Mở khi đạt chuỗi ${unlock.streak} ngày Đơn Hàng Hôm Nay`;
  if (unlock.kind === 'level') return `Mở khi đạt Cấp Nghệ Nhân ${unlock.level}`;
  if (unlock.kind === 'album') return `Mở khi có ${unlock.cards} thẻ trong Sổ 12 Cung`;
  if (unlock.kind === 'tet') {
    return isTetNow() ? `Mở khi hái đủ ${unlock.lixi} lộc Tết ở Cây Lộc` : 'Chỉ mở dịp Tết';
  }
  return 'Quà ngày 7 của lịch Điểm danh';
}

/** Badges from weakest to strongest; the strongest unlocked one shows next to the player name. */
const BADGE_ORDER: ({ daily: DailyCosmeticId } | { checkin: CheckinCosmeticId })[] = [
  { daily: 'badge_sprout' },
  { checkin: 'badge_regular' },
  { daily: 'badge_fire' },
  { checkin: 'badge_loyal' },
  { daily: 'badge_crown' },
];

export function getPlayerBadgeEmoji(
  ctx: Omit<UnlockContext, 'level'>
): string | null {
  // Seasonal badge: on top while it is Tết, otherwise only when there is no other badge.
  const hasTetBadge = Boolean(ctx.tetProgress?.unlocked.includes('badge_lixi'));
  if (hasTetBadge && isTetNow()) return TET_BADGE_EMOJI;
  if (ctx.albumProgress && hasAlbumBadge(ctx.albumProgress)) return ALBUM_BADGE_EMOJI;
  if (ctx.friendsProgress && hasFriendsBadge(ctx.friendsProgress)) return FRIENDS_BADGE_EMOJI;
  for (let i = BADGE_ORDER.length - 1; i >= 0; i -= 1) {
    const b = BADGE_ORDER[i];
    if ('daily' in b) {
      if (ctx.dailyProgress.unlockedCosmetics.includes(b.daily)) return DAILY_COSMETICS[b.daily].emoji;
    } else if (ctx.checkinProgress.unlockedCosmetics.includes(b.checkin)) {
      return CHECKIN_COSMETICS[b.checkin].emoji;
    }
  }
  return hasTetBadge ? TET_BADGE_EMOJI : null;
}
