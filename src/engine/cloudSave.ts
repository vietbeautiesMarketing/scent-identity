import type { StoryProgress } from '../data/story/types';
import { migrateCheckinProgress, type CheckinProgress } from './checkin';
import { migrateDailyProgress, type DailyProgress } from './dailyStreak';
import { mergeFriends, migrateFriendsProgress, type FriendsProgress } from './friendship';
import { parseStoryProgress } from './storyEngine';
import { mergeTet, migrateTetProgress, type TetProgress } from './tetEvent';
import { mergeAlbum, migrateAlbumProgress, type AlbumProgress } from './zodiacAlbum';

/**
 * Cloud save for signed-in players. The server stores this payload as-is; the client merges the
 * local and server copies before every write, so neither device can lose progress and signing in
 * again can never hand out the same gift twice (merges take maxima and unions, never sums).
 */
export interface CloudPayload {
  version: 1;
  story: StoryProgress;
  daily: DailyProgress;
  checkin: CheckinProgress;
  /** Missing in saves made before the album and friendships existed; read as empty. */
  album: AlbumProgress;
  friends: FriendsProgress;
  /** Missing in saves made before the Tết event; read as empty. */
  tet: TetProgress;
  playerName: string | null;
}

export function buildCloudPayload(src: {
  storyProgress: StoryProgress;
  dailyProgress: DailyProgress;
  checkinProgress: CheckinProgress;
  albumProgress: AlbumProgress;
  friendsProgress: FriendsProgress;
  tetProgress: TetProgress;
  playerName: string | null;
}): CloudPayload {
  return {
    version: 1,
    story: src.storyProgress,
    daily: src.dailyProgress,
    checkin: src.checkinProgress,
    album: src.albumProgress,
    friends: src.friendsProgress,
    tet: src.tetProgress,
    playerName: src.playerName,
  };
}

/** Reads a payload from the server, or null if it is missing or unusable. */
export function parseCloudPayload(raw: unknown): CloudPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const d = raw as Record<string, unknown>;
  if (d.version !== 1) return null;
  let story: StoryProgress | null = null;
  try {
    story = parseStoryProgress(JSON.stringify(d.story ?? null));
  } catch {
    story = null;
  }
  if (!story) return null;
  return {
    version: 1,
    story,
    daily: migrateDailyProgress(d.daily),
    checkin: migrateCheckinProgress(d.checkin),
    album: migrateAlbumProgress(d.album),
    friends: migrateFriendsProgress(d.friends),
    tet: migrateTetProgress(d.tet),
    playerName:
      typeof d.playerName === 'string' && d.playerName.trim() ? d.playerName.trim().slice(0, 40) : null,
  };
}

function laterKey(a: string | null, b: string | null): string | null {
  if (!a) return b;
  if (!b) return a;
  return a >= b ? a : b;
}

function union<T>(a: readonly T[], b: readonly T[]): T[] {
  return [...new Set([...a, ...b])];
}

function maxByKey(a: Record<string, number>, b: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = Math.max(out[k] ?? 0, v);
  return out;
}

/** Story: keep the run that got further, and never drop XP, pages, stars or seen intros. */
export function mergeStory(a: StoryProgress, b: StoryProgress): StoryProgress {
  const aAhead =
    a.completedLevelIds.length !== b.completedLevelIds.length
      ? a.completedLevelIds.length > b.completedLevelIds.length
      : a.xp >= b.xp;
  const base = aAhead ? a : b;
  const other = aAhead ? b : a;

  const levelStars = { ...other.levelStars, ...base.levelStars };
  for (const [k, v] of Object.entries(other.levelStars)) {
    const key = k as keyof typeof levelStars;
    levelStars[key] = Math.max(levelStars[key] ?? 0, v ?? 0);
  }
  const flags = { ...other.flags, ...base.flags };
  for (const [k, v] of Object.entries(other.flags)) flags[k] = Boolean(flags[k] || v);

  return {
    ...base,
    xp: Math.max(a.xp, b.xp),
    introSeenLevelIds: union(base.introSeenLevelIds, other.introSeenLevelIds),
    levelStars,
    flags,
    pagesFound: union(base.pagesFound, other.pagesFound).sort((x, y) => x - y),
    zodiacId: base.zodiacId ?? other.zodiacId,
    freePlay: a.freePlay || b.freePlay,
  };
}

/** Daily orders: the streak comes from whichever device played last; records only go up. */
export function mergeDaily(a: DailyProgress, b: DailyProgress): DailyProgress {
  const aLater = laterKey(a.lastPlayedKey, b.lastPlayedKey) === a.lastPlayedKey;
  const base = aLater ? a : b;
  return migrateDailyProgress({
    ...base,
    bestStreak: Math.max(a.bestStreak, b.bestStreak, base.streak),
    totalDays: Math.max(a.totalDays, b.totalDays),
    bestScoreByKey: maxByKey(a.bestScoreByKey, b.bestScoreByKey),
    claimedMilestones: union(a.claimedMilestones, b.claimedMilestones).sort((x, y) => x - y),
    unlockedCosmetics: union(a.unlockedCosmetics, b.unlockedCosmetics),
    remindedKey: laterKey(a.remindedKey, b.remindedKey),
  });
}

/** Check-in: the calendar follows the most recent claim, so today's gift can't be claimed twice. */
export function mergeCheckin(a: CheckinProgress, b: CheckinProgress): CheckinProgress {
  let aBase: boolean;
  if (a.lastClaimKey === b.lastClaimKey) aBase = a.totalClaims >= b.totalClaims;
  else aBase = laterKey(a.lastClaimKey, b.lastClaimKey) === a.lastClaimKey;
  const base = aBase ? a : b;
  return migrateCheckinProgress({
    ...base,
    totalClaims: Math.max(a.totalClaims, b.totalClaims),
    xpCraftsByKey: maxByKey(a.xpCraftsByKey, b.xpCraftsByKey),
    unlockedCosmetics: union(a.unlockedCosmetics, b.unlockedCosmetics),
    autoOpenedKey: laterKey(a.autoOpenedKey, b.autoOpenedKey),
  });
}

export function mergeCloudPayload(local: CloudPayload, remote: CloudPayload | null): CloudPayload {
  if (!remote) return local;
  return {
    version: 1,
    story: mergeStory(local.story, remote.story),
    daily: mergeDaily(local.daily, remote.daily),
    checkin: mergeCheckin(local.checkin, remote.checkin),
    album: mergeAlbum(local.album, remote.album),
    friends: mergeFriends(local.friends, remote.friends),
    tet: mergeTet(local.tet, remote.tet),
    playerName: local.playerName ?? remote.playerName,
  };
}
