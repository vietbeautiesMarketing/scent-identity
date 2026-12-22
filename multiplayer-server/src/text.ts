// Shared text sanitizing (chat, player names, account display names).
// The word list lives in the game client so both sides mask exactly the same things.
import { isPlaceholderName, maskBlockedTerms } from '../../src/utils/chatSafety';

/** A cleaned name, or null when there is none or it is only the game's stand-in. */
export function sanitizeName(raw: unknown, maxLen: number): string | null {
  const name = sanitizeText(raw, maxLen);
  return isPlaceholderName(name) ? null : name;
}

export function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  const collapsed = raw.trim().replace(/\s+/g, ' ').slice(0, maxLen);
  if (!collapsed) return '';
  return maskBlockedTerms(collapsed);
}
