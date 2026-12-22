// Shared text sanitizing (chat, player names, account display names).

const BLOCKED_TERMS = [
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

function maskProfanity(text: string): string {
  let result = text;
  const normalized = stripDiacritics(text).toLowerCase();
  for (const term of BLOCKED_TERMS) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(`(^|[^a-z0-9])${escaped}(?=$|[^a-z0-9])`, 'gi');
    let match: RegExpExecArray | null;
    const matches: { start: number; end: number }[] = [];
    while ((match = pattern.exec(normalized)) !== null) {
      const prefixLen = match[1] ? match[1].length : 0;
      const start = match.index + prefixLen;
      matches.push({ start, end: start + term.length });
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

export function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  const collapsed = raw.trim().replace(/\s+/g, ' ').slice(0, maxLen);
  if (!collapsed) return '';
  return maskProfanity(collapsed);
}
