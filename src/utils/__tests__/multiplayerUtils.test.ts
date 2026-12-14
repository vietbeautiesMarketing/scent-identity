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
});
