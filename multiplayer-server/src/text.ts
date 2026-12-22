// Shared text sanitizing (chat, player names, account display names).
// The word list lives in the game client so both sides mask exactly the same things.
import { maskBlockedTerms } from '../../src/utils/chatSafety';

export function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  const collapsed = raw.trim().replace(/\s+/g, ' ').slice(0, maxLen);
  if (!collapsed) return '';
  return maskBlockedTerms(collapsed);
}
