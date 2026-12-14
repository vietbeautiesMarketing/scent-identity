export const MAX_CHAT_LENGTH = 140;
export const MAX_PLAYER_NAME_LENGTH = 24;
export const CHAT_COOLDOWN_MS = 2000;

const BLOCKED_TERMS_NORMALIZED = [
  'dm',
  'dmm',
  'vcl',
  'vl',
  'vkl',
  'cl',
  'clm',
  'cc',
  'cmm',
  'dit',
  'du ma',
  'du me',
  'deo',
  'lon',
  'buoi',
  'cac',
  'ngu',
  'cho chet',
  'fuck',
  'shit',
  'bitch',
  'asshole',
];

function stripDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function maskBlockedTerms(text: string): string {
  let result = text;
  const normalized = stripDiacritics(text).toLowerCase();

  for (const term of BLOCKED_TERMS_NORMALIZED) {
    const pattern = new RegExp(`(^|[^a-z0-9])${escapeRegExp(term)}(?=$|[^a-z0-9])`, 'gi');
    let match: RegExpExecArray | null;
    const matches: { start: number; end: number }[] = [];

    while ((match = pattern.exec(normalized)) !== null) {
      const prefixLen = match[1] ? match[1].length : 0;
      const start = match.index + prefixLen;
      const end = start + term.length;
      matches.push({ start, end });
    }

    if (matches.length > 0) {
      let rebuilt = '';
      let cursor = 0;
      for (const m of matches) {
        rebuilt += result.slice(cursor, m.start) + '***';
        cursor = m.end;
      }
      rebuilt += result.slice(cursor);
      result = rebuilt;
    }
  }

  return result;
}

/** Trims, normalizes whitespace, clamps length, and masks profanity in chat messages. */
export function sanitizeChatText(raw: string): string {
  const collapsed = raw.trim().replace(/\s+/g, ' ').slice(0, MAX_CHAT_LENGTH);
  if (!collapsed) return '';
  return maskBlockedTerms(collapsed);
}

/** Sanitizes a player display name, falling back to 'Khách Miyako' when empty. */
export function sanitizePlayerName(raw: string): string {
  const collapsed = raw.trim().replace(/\s+/g, ' ').slice(0, MAX_PLAYER_NAME_LENGTH);
  if (!collapsed) return 'Khách Miyako';
  const masked = maskBlockedTerms(collapsed);
  return masked || 'Khách Miyako';
}
