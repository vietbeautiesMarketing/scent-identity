import { describe, expect, it } from 'vitest';
import {
  MAX_CHAT_LENGTH,
  MAX_PLAYER_NAME_LENGTH,
  sanitizeChatText,
  sanitizePlayerName,
} from '../chatSafety';
import {
  buildRoomInviteUrl,
  DEFAULT_PUBLIC_ROOM_ID,
  generatePrivateRoomId,
  normalizeRoomId,
  resolveRoomIdFromSearch,
  nextPublicRoomId,
} from '../roomLink';

describe('chatSafety', () => {
  it('preserves normal Vietnamese messages and clamps overly long text', () => {
    expect(sanitizeChatText('  Mùi hương   hôm nay rất dịu!  ')).toBe(
      'Mùi hương hôm nay rất dịu!'
    );
    const longText = 'a'.repeat(MAX_CHAT_LENGTH + 30);
    expect(sanitizeChatText(longText).length).toBe(MAX_CHAT_LENGTH);
  });

  it('masks Vietnamese and English profanity without breaking surrounding text', () => {
    expect(sanitizeChatText('Chơi vui vcl luôn')).toBe('Chơi vui *** luôn');
    expect(sanitizeChatText('What the fuck')).toBe('What the ***');
    expect(sanitizeChatText('địt mẹ')).toBe('*** mẹ');
  });

  it('leaves everyday Vietnamese words alone', () => {
    for (const t of [
      'Chào các bạn', 'Buổi sáng vui vẻ', 'Hương cho phòng ngủ', 'Bình lớn quá', 'Đeo tai nghe',
      'Mùi bưởi thơm', 'Mở lon nước', 'Đi dạo vườn', 'chao cac ban buoi sang',
    ]) {
      expect(sanitizeChatText(t)).toBe(t);
    }
    expect(sanitizePlayerName('Bé Bưởi')).toBe('Bé Bưởi');
  });

  it('masks several terms at once, in any case and in decomposed Unicode', () => {
    expect(sanitizeChatText('VCL thật, đéo vui vl nha')).toBe('*** thật, *** vui *** nha');
    expect(sanitizeChatText('cặc'.normalize('NFD'))).toBe('***');
  });

  it('sanitizes player names and falls back when empty', () => {
    expect(sanitizePlayerName('   ')).toBe('Khách Miyako');
    expect(sanitizePlayerName('An Nhiên 🌸')).toBe('An Nhiên 🌸');
    const longName = 'N'.repeat(MAX_PLAYER_NAME_LENGTH + 10);
    expect(sanitizePlayerName(longName).length).toBe(MAX_PLAYER_NAME_LENGTH);
  });
});

describe('roomLink', () => {
  it('normalizes room IDs and falls back to public-1', () => {
    expect(normalizeRoomId('')).toBe(DEFAULT_PUBLIC_ROOM_ID);
    expect(normalizeRoomId('  Miyako_Room! 01  ')).toBe('miyakoroom01');
    expect(normalizeRoomId('vip-room-99')).toBe('vip-room-99');
  });

  it('parses ?room= from URL search string', () => {
    expect(resolveRoomIdFromSearch('?utm_source=fb&room=Miyako-AB12')).toBe(
      'miyako-ab12'
    );
    expect(resolveRoomIdFromSearch('')).toBe(DEFAULT_PUBLIC_ROOM_ID);
  });

  it('generates private room IDs and builds invite URLs', () => {
    const id = generatePrivateRoomId();
    expect(id).toMatch(/^miyako-[a-z2-9]{6}$/);
    expect(buildRoomInviteUrl(id, 'https://studio.vietbeauties.vn')).toBe(
      `https://studio.vietbeauties.vn/?room=${id}`
    );
  });

  it('moves on from a full public room, but never out of a private one', () => {
    expect(nextPublicRoomId('public-1')).toBe('public-2');
    expect(nextPublicRoomId('public-5')).toBeNull();
    expect(nextPublicRoomId('ban-than')).toBeNull();
  });
});
