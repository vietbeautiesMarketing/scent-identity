export const MAX_CHAT_LENGTH = 140;
export const MAX_PLAYER_NAME_LENGTH = 24;
export const CHAT_COOLDOWN_MS = 2000;

/**
 * Matched with their accents: stripping accents first would also mask everyday words
 * ("các", "buổi", "ngủ", "lớn", "đeo", "bưởi"). Unaccented spellings are listed only when they
 * have no innocent reading.
 */
const BLOCKED_TERMS = [
  // abbreviations
  'dm', 'đm', 'dmm', 'đmm', 'dcm', 'đcm', 'vcl', 'vl', 'vkl', 'vãi l', 'cl', 'clm', 'cc', 'cmm', 'cmnr',
  // accented
  'địt', 'đụ', 'đụ má', 'đụ mẹ', 'đù má', 'đéo', 'đếch', 'lồn', 'buồi', 'cặc', 'ngu', 'chó chết', 'đĩ',
  // unaccented
  'dit me', 'dit', 'du ma', 'du me', 'cho chet',
  // english
  'fuck', 'fucking', 'shit', 'bitch', 'asshole',
];

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// One alternation, longest first, so overlapping terms are masked in a single pass.
const BLOCKED_PATTERN = new RegExp(
  `(^|[^\\p{L}\\p{N}])(${[...BLOCKED_TERMS]
    .sort((a, b) => b.length - a.length)
    .map((t) => escapeRegExp(t.normalize('NFC')))
    .join('|')})(?=$|[^\\p{L}\\p{N}])`,
  'giu'
);

/** Replaces profanity with `***`, leaving ordinary Vietnamese words alone. */
export function maskBlockedTerms(text: string): string {
  return text.normalize('NFC').replace(BLOCKED_PATTERN, (_m, before: string) => `${before}***`);
}

/** Trims, normalizes whitespace, clamps length, and masks profanity in chat messages. */
export function sanitizeChatText(raw: string): string {
  const collapsed = raw.trim().replace(/\s+/g, ' ').slice(0, MAX_CHAT_LENGTH);
  if (!collapsed) return '';
  return maskBlockedTerms(collapsed);
}

/** Names the game fills in by itself; an account must never keep one of these as its own. */
const PLACEHOLDER_NAMES = ['', 'Bạn', 'Khách Miyako'];

export function isPlaceholderName(name: string): boolean {
  return PLACEHOLDER_NAMES.includes(name.trim().normalize('NFC'));
}

/** Sanitizes a player display name, falling back to 'Khách Miyako' when empty. */
export function sanitizePlayerName(raw: string): string {
  const collapsed = raw.trim().replace(/\s+/g, ' ').slice(0, MAX_PLAYER_NAME_LENGTH);
  if (!collapsed) return 'Khách Miyako';
  const masked = maskBlockedTerms(collapsed);
  return masked || 'Khách Miyako';
}
