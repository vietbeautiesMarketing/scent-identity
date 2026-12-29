/**
 * Which decorations are up on a given day. Pure functions over Vietnam day keys (`YYYYMMDD`, see
 * dailyOrder.getDailyKey). Imports nothing, so dailyOrder and the server can use it freely.
 */
export type Season = 'christmas' | 'tet' | 'none';

/** 0 = no Tết decor; 1 đón năm mới, 2 sắm Tết, 3 ông Táo về trời, 4 Tết. */
export type TetStage = 0 | 1 | 2 | 3 | 4;

/** First day of the lunar year, per solar year. Add a row to extend the event. */
const TET_FIRST_DAY: Record<number, string> = {
  2027: '20270206',
  2028: '20280126',
  2029: '20290213',
};

/** Days relative to mùng 1 on which each stage starts, latest first. */
const STAGE_STARTS: [stage: TetStage, offset: number][] = [
  [4, -1],
  [3, -7],
  [2, -25],
  [1, -39],
];
/** Rằm tháng Giêng is the last decorated day. */
const TET_LAST_OFFSET = 14;

const DAY_MS = 86_400_000;

function keyToDay(key: string): number {
  return Math.round(Date.UTC(+key.slice(0, 4), +key.slice(4, 6) - 1, +key.slice(6, 8)) / DAY_MS);
}

function isChristmas(key: string): boolean {
  const md = key.slice(4);
  return md >= '1201' && md <= '1227';
}

/** Tết whose decorated window contains `key`, as [year, days from mùng 1]. */
function findTet(key: string): [year: number, offset: number] | null {
  if (isChristmas(key)) return null;
  const year = +key.slice(0, 4);
  for (const y of [year, year + 1]) {
    const first = TET_FIRST_DAY[y];
    if (!first) continue;
    const offset = keyToDay(key) - keyToDay(first);
    if (offset >= STAGE_STARTS[STAGE_STARTS.length - 1][1] && offset <= TET_LAST_OFFSET) return [y, offset];
  }
  return null;
}

export function getTetStage(key: string): TetStage {
  const tet = findTet(key);
  if (!tet) return 0;
  return STAGE_STARTS.find(([, from]) => tet[1] >= from)?.[0] ?? 0;
}

/** Solar year of the Tết being celebrated on `key`, or null outside the season. */
export function getTetYear(key: string): number | null {
  return findTet(key)?.[0] ?? null;
}

export function getSeason(key: string): Season {
  if (isChristmas(key)) return 'christmas';
  return findTet(key) ? 'tet' : 'none';
}

/** New Year's Eve and Day, and giao thừa to mùng 2. */
export function isFireworksNight(key: string): boolean {
  const md = key.slice(4);
  if (md === '1231' || md === '0101') return true;
  const tet = findTet(key);
  return tet !== null && tet[1] >= -1 && tet[1] <= 1;
}

/** Year to wish people a happy one: December already looks ahead. */
export function getGreetingYear(key: string): number {
  const year = +key.slice(0, 4);
  return key.slice(4, 6) === '12' ? year + 1 : year;
}

/** Short news line shown once when a new stage goes up. */
export const TET_STAGE_NEWS: Record<Exclude<TetStage, 0>, { title: string; body: string }> = {
  1: { title: '🏮 Vườn bắt đầu đón Tết', body: 'Đèn lồng đã lên, Cây Lộc bên phải vườn chờ bạn hái mỗi ngày.' },
  2: { title: '🧧 Vườn vừa treo câu đối đỏ', body: 'Chậu đào đã về, và các khách đầu tiên đặt hương Tết.' },
  3: { title: '🎋 Ông Táo về trời', body: 'Studio bày bánh chưng, mâm ngũ quả và dưa hấu.' },
  4: { title: '🌸 Chúc mừng năm mới!', body: 'Mai đào nở rộ khắp vườn. Chúc bạn một năm thơm lành.' },
};
