import { getChallengeById } from '../data/challenges';
import { COLLAR_STYLE_OPTIONS, REED_STYLE_OPTIONS } from '../data/diffuserStyles';
import { SCENT_NOTE_MAP } from '../data/scentNotes';
import type {
  BotanicalAccent,
  CraftedDiffuser,
  DiffuserDesign,
  FormulaDrop,
  ReedCount,
  VesselShape,
} from '../types/fragrance';
import { maskBlockedTerms, sanitizePlayerName } from '../utils/chatSafety';
import { evaluateBlend, scoreChallengeSubmission } from './fragranceEngine';

/**
 * Validation for diffusers that come from someone else (server, WebSocket, share links).
 * Runs in both the game and the Worker. Anything derived (colours, archetype, scores) is
 * recomputed from the formula, so a sender can neither crash the scene nor claim a score.
 */

export const MAX_CREATION_NAME_LENGTH = 60;
const MAX_TAGLINE_LENGTH = 120;
const MAX_NOTES = 3;
const MAX_DROPS_PER_NOTE = 6;

const VESSELS: readonly VesselShape[] = ['apothecary', 'ribbed', 'cube', 'ceramic'];
const REED_COUNTS: readonly ReedCount[] = [3, 5, 7];
const ACCENTS: readonly BotanicalAccent[] = [
  'none',
  'sola_flower',
  'eucalyptus',
  'dried_orange',
  'bunny_tail',
];

function asRecord(raw: unknown): Record<string, unknown> | null {
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : null;
}

function oneOf<T>(raw: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(raw as T) ? (raw as T) : fallback;
}

export function cleanText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  const collapsed = raw.replace(/\s+/g, ' ').trim().slice(0, maxLen);
  return collapsed ? maskBlockedTerms(collapsed) : '';
}

/** Known notes only, each once, with 1–6 drops. Null when nothing usable is left. */
export function normalizeDrops(raw: unknown): FormulaDrop[] | null {
  if (!Array.isArray(raw)) return null;
  const out: FormulaDrop[] = [];
  for (const item of raw.slice(0, 12)) {
    const d = asRecord(item);
    if (!d || typeof d.noteId !== 'string') continue;
    if (!Object.prototype.hasOwnProperty.call(SCENT_NOTE_MAP, d.noteId)) continue;
    const count = Math.round(Number(d.drops));
    if (!Number.isFinite(count) || count < 1) continue;
    if (out.some((o) => o.noteId === d.noteId)) continue;
    out.push({ noteId: d.noteId, drops: Math.min(MAX_DROPS_PER_NOTE, count) });
    if (out.length >= MAX_NOTES) break;
  }
  return out.length > 0 ? out : null;
}

export function normalizeDesign(raw: unknown): DiffuserDesign {
  const d = asRecord(raw) ?? {};
  return {
    vesselShape: oneOf(d.vesselShape, VESSELS, 'apothecary'),
    collarStyle: oneOf(d.collarStyle, COLLAR_STYLE_OPTIONS.map((o) => o.id), 'oak'),
    reedStyle: oneOf(d.reedStyle, REED_STYLE_OPTIONS.map((o) => o.id), 'natural_rattan'),
    reedCount: oneOf(d.reedCount, REED_COUNTS, 5),
    botanicalAccent: oneOf(d.botanicalAccent, ACCENTS, 'none'),
    customName: cleanText(d.customName, MAX_CREATION_NAME_LENGTH),
    tagline: cleanText(d.tagline, MAX_TAGLINE_LENGTH),
  };
}

export function isValidCreationId(raw: unknown): raw is string {
  return typeof raw === 'string' && /^[A-Za-z0-9_-]{6,64}$/.test(raw);
}

/** A safe copy of a diffuser made by another player, or null if it can't be shown. */
export function normalizeCreation(raw: unknown, now: number = Date.now()): CraftedDiffuser | null {
  const d = asRecord(raw);
  if (!d || !isValidCreationId(d.id)) return null;
  const drops = normalizeDrops(d.drops);
  if (!drops) return null;

  const design = normalizeDesign(d.design);
  const evaluation = evaluateBlend(drops, design);
  if (!design.customName) design.customName = evaluation.archetype.titleVi;

  const challenge = typeof d.challengeId === 'string' ? getChallengeById(d.challengeId) : undefined;
  const createdAt = Number(d.createdAt);
  const likes = Math.floor(Number(d.likes));
  const level = Math.floor(Number(d.creatorLevel));

  return {
    id: d.id,
    creatorId: `remote_${d.id}`,
    creatorName: sanitizePlayerName(typeof d.creatorName === 'string' ? d.creatorName : ''),
    creatorKind: 'remote',
    creatorEmoji: '✨',
    createdAt: Number.isFinite(createdAt) && createdAt > 0 ? Math.min(Math.round(createdAt), now) : now,
    drops,
    design,
    evaluation,
    challengeId: challenge?.id,
    challengeScore: challenge
      ? scoreChallengeSubmission(evaluation, drops, design, challenge).score
      : undefined,
    creatorBadgeEmoji:
      typeof d.creatorBadgeEmoji === 'string' && d.creatorBadgeEmoji
        ? d.creatorBadgeEmoji.slice(0, 8)
        : undefined,
    creatorLevel: Number.isFinite(level) && level >= 1 ? Math.min(50, level) : undefined,
    likes: Number.isFinite(likes) && likes > 0 ? Math.min(likes, 1_000_000) : 0,
    likedByLocal: false,
  };
}
