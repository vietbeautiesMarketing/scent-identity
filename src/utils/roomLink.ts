export const DEFAULT_PUBLIC_ROOM_ID = 'public-1';

const ROOM_ID_MAX_LEN = 24;
const SAFE_CODE_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

/** Normalizes a room ID to lowercase [a-z0-9-], falling back to public-1 if empty. */
export function normalizeRoomId(raw?: string | null): string {
  if (!raw) return DEFAULT_PUBLIC_ROOM_ID;
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '')
    .slice(0, ROOM_ID_MAX_LEN);
  return cleaned || DEFAULT_PUBLIC_ROOM_ID;
}

/** Extracts and normalizes the ?room= query parameter from a URL search string. */
export function resolveRoomIdFromSearch(search?: string): string {
  if (!search) return DEFAULT_PUBLIC_ROOM_ID;
  const params = new URLSearchParams(search);
  return normalizeRoomId(params.get('room'));
}

const MAX_PUBLIC_ROOMS = 5;

/** The next public room to try when this one is full; null for private rooms or the last one. */
export function nextPublicRoomId(roomId: string): string | null {
  const m = /^public-(\d{1,2})$/.exec(roomId);
  if (!m) return null;
  const next = Number(m[1]) + 1;
  return next >= 2 && next <= MAX_PUBLIC_ROOMS ? `public-${next}` : null;
}

/** Generates a short readable private room code (e.g. miyako-x7k2p9). */
export function generatePrivateRoomId(): string {
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    const idx = Math.floor(Math.random() * SAFE_CODE_ALPHABET.length);
    suffix += SAFE_CODE_ALPHABET[idx];
  }
  return `miyako-${suffix}`;
}

/** Builds a shareable invite URL pointing to the given room ID. */
export function buildRoomInviteUrl(roomId: string, origin?: string): string {
  const resolvedOrigin =
    origin?.trim() ||
    (typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://studio.vietbeauties.vn');
  const cleanOrigin = resolvedOrigin.replace(/\/+$/, '');
  const normalized = normalizeRoomId(roomId);
  return `${cleanOrigin}/?room=${encodeURIComponent(normalized)}`;
}
