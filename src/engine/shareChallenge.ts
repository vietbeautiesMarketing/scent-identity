import { getChallengeById } from '../data/challenges';
import { SCENT_NOTE_MAP } from '../data/scentNotes';
import type { BlendEvaluation, CraftedDiffuser, DiffuserDesign, FormulaDrop, WorkshopChallenge } from '../types/fragrance';
import { normalizeCreation } from './creationGuard';
import { scoreChallengeSubmission } from './fragranceEngine';

/**
 * "Thách bạn bè": the whole challenge travels inside the link (`?c=…`), no server involved.
 * A link is untrusted input, so it goes through the same checks as diffusers from other players
 * and the score to beat is recomputed here.
 */
export const CHALLENGE_PARAM = 'c';
const MAX_CODE_LENGTH = 2000;
const MIN_DROPS = 5;

export interface FriendChallenge {
  /** order: same brief, compare scores. guess: recreate a hidden recipe. */
  kind: 'order' | 'guess';
  from: CraftedDiffuser;
  challenge: WorkshopChallenge | null;
}

export interface FriendChallengeResult {
  kind: FriendChallenge['kind'];
  mine: number;
  /** Friend's score (order only). */
  theirs: number | null;
  outcome: 'win' | 'tie' | 'lose';
  myDrops: FormulaDrop[];
}

function toBase64Url(text: string): string {
  let bin = '';
  for (const b of new TextEncoder().encode(text)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(code: string): string {
  const bin = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

export function encodeChallenge(d: Pick<CraftedDiffuser, 'creatorName' | 'drops' | 'design' | 'challengeId'>): string {
  const g = d.design;
  return toBase64Url(
    JSON.stringify([
      1,
      d.creatorName,
      g.customName,
      d.drops.map((x) => [x.noteId, x.drops]),
      [g.vesselShape, g.collarStyle, g.reedStyle, g.reedCount, g.botanicalAccent],
      d.challengeId ?? '',
    ])
  );
}

/** Reads a challenge code; null for anything damaged, unknown or too small to be a real diffuser. */
export function decodeChallenge(code: string | null | undefined): FriendChallenge | null {
  if (!code || code.length > MAX_CODE_LENGTH || !/^[A-Za-z0-9_-]+$/.test(code)) return null;
  try {
    const raw: unknown = JSON.parse(fromBase64Url(code));
    if (!Array.isArray(raw) || raw[0] !== 1 || !Array.isArray(raw[3]) || !Array.isArray(raw[4])) return null;
    const [vesselShape, collarStyle, reedStyle, reedCount, botanicalAccent] = raw[4] as unknown[];
    const from = normalizeCreation({
      id: 'friend_challenge',
      creatorName: raw[1],
      drops: (raw[3] as unknown[]).map((x) => (Array.isArray(x) ? { noteId: x[0], drops: x[1] } : null)),
      design: { customName: raw[2], vesselShape, collarStyle, reedStyle, reedCount, botanicalAccent },
      challengeId: raw[5],
    });
    if (!from || from.evaluation.totalDrops < MIN_DROPS) return null;
    const challenge = from.challengeId ? (getChallengeById(from.challengeId) ?? null) : null;
    return { kind: challenge ? 'order' : 'guess', from, challenge };
  } catch {
    return null;
  }
}

export function readChallengeFromSearch(search: string): FriendChallenge | null {
  return decodeChallenge(new URLSearchParams(search).get(CHALLENGE_PARAM));
}

export function buildChallengeUrl(base: string, d: Parameters<typeof encodeChallenge>[0]): string {
  const url = new URL(base);
  url.search = '';
  url.hash = '';
  url.searchParams.set(CHALLENGE_PARAM, encodeChallenge(d));
  return url.toString();
}

/** Share of each key in the formula (by drops), 0–1. */
function shares(drops: FormulaDrop[], keyOf: (noteId: string) => string | undefined): Map<string, number> {
  const total = drops.reduce((n, d) => n + d.drops, 0) || 1;
  const out = new Map<string, number>();
  for (const d of drops) {
    const k = keyOf(d.noteId);
    if (k) out.set(k, (out.get(k) ?? 0) + d.drops / total);
  }
  return out;
}

function overlap(a: Map<string, number>, b: Map<string, number>): number {
  let sum = 0;
  for (const [k, v] of a) sum += Math.min(v, b.get(k) ?? 0);
  return sum;
}

/** How alike two formulas are, 0–100: mostly the same oils, then the same groups and layers. */
export function formulaSimilarity(a: FormulaDrop[], b: FormulaDrop[]): number {
  const by = (f: (id: string) => string | undefined) => overlap(shares(a, f), shares(b, f));
  const score =
    0.6 * by((id) => id) +
    0.25 * by((id) => SCENT_NOTE_MAP[id]?.subfamily) +
    0.15 * by((id) => SCENT_NOTE_MAP[id]?.layer);
  return Math.round(Math.min(1, score) * 100);
}

export const GUESS_WIN_PCT = 70;

export function judgeChallenge(
  ch: FriendChallenge,
  mine: { drops: FormulaDrop[]; design: DiffuserDesign; evaluation: BlendEvaluation }
): FriendChallengeResult {
  if (ch.kind === 'order' && ch.challenge) {
    const score = scoreChallengeSubmission(mine.evaluation, mine.drops, mine.design, ch.challenge).score;
    const theirs = ch.from.challengeScore ?? 0;
    return {
      kind: 'order',
      mine: score,
      theirs,
      outcome: score > theirs ? 'win' : score === theirs ? 'tie' : 'lose',
      myDrops: mine.drops,
    };
  }
  const pct = formulaSimilarity(mine.drops, ch.from.drops);
  return { kind: 'guess', mine: pct, theirs: null, outcome: pct >= GUESS_WIN_PCT ? 'win' : 'lose', myDrops: mine.drops };
}
