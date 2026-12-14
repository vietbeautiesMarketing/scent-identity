import { DurableObject } from 'cloudflare:workers';

export interface Env {
  STUDIO_ROOM: DurableObjectNamespace<StudioRoom>;
}

const MAX_PLAYERS_PER_ROOM = 16;
const CHAT_COOLDOWN_MS = 2000;
const MAX_CHAT_LENGTH = 140;
const MAX_NAME_LENGTH = 24;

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

type SceneArea = 'courtyard' | 'interior';

interface AvatarAppearance {
  skinHex: string;
  outfitHex: string;
  hairHex: string;
  accessory: 'beret' | 'headphones' | 'sprout' | 'star_clips';
  badgeEmoji: string;
}

interface PlayerSessionState {
  id: string;
  roomId: string;
  displayName: string;
  avatar: AvatarAppearance;
  sceneArea: SceneArea;
  position: [number, number, number];
  rotationY: number;
  activity: string;
  heldNoteIds: string[];
  activeDesign: Record<string, unknown>;
  lastChatAt: number;
}

function normalizeRoomId(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '')
    .slice(0, 24);
  return cleaned || 'public-1';
}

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

function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  const collapsed = raw.trim().replace(/\s+/g, ' ').slice(0, maxLen);
  if (!collapsed) return '';
  return maskProfanity(collapsed);
}

function sanitizeVec3(raw: unknown, fallback: [number, number, number]): [number, number, number] {
  if (!Array.isArray(raw) || raw.length < 3) return fallback;
  const x = Number(raw[0]);
  const y = Number(raw[1]);
  const z = Number(raw[2]);
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return fallback;
  return [
    Math.max(-30, Math.min(30, x)),
    Math.max(-5, Math.min(20, y)),
    Math.max(-30, Math.min(30, z)),
  ];
}

function sanitizeRotationY(raw: unknown, fallback = 0): number {
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

function sanitizeAvatar(raw: unknown): AvatarAppearance {
  const obj = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const accessory =
    obj.accessory === 'beret' ||
    obj.accessory === 'headphones' ||
    obj.accessory === 'sprout' ||
    obj.accessory === 'star_clips'
      ? obj.accessory
      : 'headphones';

  return {
    skinHex: typeof obj.skinHex === 'string' ? obj.skinHex.slice(0, 16) : '#FCD34D',
    outfitHex: typeof obj.outfitHex === 'string' ? obj.outfitHex.slice(0, 16) : '#FB923C',
    hairHex: typeof obj.hairHex === 'string' ? obj.hairHex.slice(0, 16) : '#3B2314',
    accessory,
    badgeEmoji: typeof obj.badgeEmoji === 'string' ? obj.badgeEmoji.slice(0, 8) : '✨',
  };
}

function toPublicPlayer(s: PlayerSessionState) {
  return {
    id: s.id,
    kind: 'remote' as const,
    displayName: s.displayName,
    avatar: s.avatar,
    sceneArea: s.sceneArea,
    position: s.position,
    targetPosition: s.position,
    rotationY: s.rotationY,
    activity: s.activity,
    heldNoteIds: s.heldNoteIds,
    activeDesign: s.activeDesign,
    bubble: null,
  };
}

export class StudioRoom extends DurableObject<Env> {
  async fetch(request: Request): Promise<Response> {
    if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
      return new Response('Expected WebSocket Upgrade', { status: 426 });
    }

    const activeSockets = this.ctx.getWebSockets();
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    if (activeSockets.length >= MAX_PLAYERS_PER_ROOM) {
      server.accept();
      server.send(JSON.stringify({ type: 'room_full', maxPlayers: MAX_PLAYERS_PER_ROOM }));
      server.close(4001, 'Room is full');
      return new Response(null, { status: 101, webSocket: client });
    }

    const url = new URL(request.url);
    const roomId = normalizeRoomId(url.pathname.split('/').pop() || 'public-1');
    const playerId = `p_${crypto.randomUUID().slice(0, 8)}`;

    const initialState: PlayerSessionState = {
      id: playerId,
      roomId,
      displayName: 'Khách Miyako',
      avatar: sanitizeAvatar(null),
      sceneArea: 'courtyard',
      position: [0, 0, 12.9],
      rotationY: Math.PI,
      activity: 'roaming',
      heldNoteIds: [],
      activeDesign: {},
      lastChatAt: 0,
    };

    this.ctx.acceptWebSocket(server);
    server.serializeAttachment(initialState);

    return new Response(null, { status: 101, webSocket: client });
  }

  private broadcast(sender: WebSocket | null, payload: unknown): void {
    const encoded = JSON.stringify(payload);
    for (const ws of this.ctx.getWebSockets()) {
      if (sender && ws === sender) continue;
      try {
        ws.send(encoded);
      } catch {
        // Ignore closed socket; webSocketClose/webSocketError will clean up.
      }
    }
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    if (typeof message !== 'string') return;
    let data: Record<string, unknown>;
    try {
      data = JSON.parse(message) as Record<string, unknown>;
    } catch {
      return;
    }

    const state = ws.deserializeAttachment() as PlayerSessionState | null;
    if (!state) return;

    switch (data.type) {
      case 'ping': {
        ws.send(JSON.stringify({ type: 'pong' }));
        return;
      }

      case 'hello': {
        state.displayName = sanitizeText(data.displayName, MAX_NAME_LENGTH) || 'Khách Miyako';
        state.avatar = sanitizeAvatar(data.avatar);
        state.sceneArea = data.sceneArea === 'interior' ? 'interior' : 'courtyard';
        state.position = sanitizeVec3(data.position, state.position);
        state.rotationY = sanitizeRotationY(data.rotationY, state.rotationY);
        state.activity = typeof data.activity === 'string' ? data.activity.slice(0, 32) : 'roaming';
        state.heldNoteIds = Array.isArray(data.heldNoteIds)
          ? data.heldNoteIds.filter((v): v is string => typeof v === 'string').slice(0, 8)
          : [];
        if (typeof data.activeDesign === 'object' && data.activeDesign !== null) {
          state.activeDesign = data.activeDesign as Record<string, unknown>;
        }
        ws.serializeAttachment(state);

        const existingPlayers = this.ctx
          .getWebSockets()
          .filter((other) => other !== ws)
          .map((other) => other.deserializeAttachment() as PlayerSessionState | null)
          .filter((s): s is PlayerSessionState => s !== null)
          .map(toPublicPlayer);

        ws.send(
          JSON.stringify({
            type: 'welcome',
            playerId: state.id,
            roomId: state.roomId,
            players: existingPlayers,
          })
        );

        this.broadcast(ws, {
          type: 'player_joined',
          player: toPublicPlayer(state),
        });
        return;
      }

      case 'move': {
        state.sceneArea = data.sceneArea === 'interior' ? 'interior' : 'courtyard';
        state.position = sanitizeVec3(data.position, state.position);
        state.rotationY = sanitizeRotationY(data.rotationY, state.rotationY);
        state.activity = typeof data.activity === 'string' ? data.activity.slice(0, 32) : state.activity;
        if (Array.isArray(data.heldNoteIds)) {
          state.heldNoteIds = data.heldNoteIds
            .filter((v): v is string => typeof v === 'string')
            .slice(0, 8);
        }
        if (typeof data.activeDesign === 'object' && data.activeDesign !== null) {
          state.activeDesign = data.activeDesign as Record<string, unknown>;
        }
        ws.serializeAttachment(state);

        this.broadcast(ws, {
          type: 'player_moved',
          id: state.id,
          sceneArea: state.sceneArea,
          position: state.position,
          rotationY: state.rotationY,
          activity: state.activity,
          heldNoteIds: state.heldNoteIds,
        });
        return;
      }

      case 'profile': {
        state.displayName = sanitizeText(data.displayName, MAX_NAME_LENGTH) || state.displayName;
        state.avatar = sanitizeAvatar(data.avatar);
        ws.serializeAttachment(state);

        this.broadcast(ws, {
          type: 'player_updated',
          player: toPublicPlayer(state),
        });
        return;
      }

      case 'chat': {
        const now = Date.now();
        if (now - state.lastChatAt < CHAT_COOLDOWN_MS) return;
        const text = sanitizeText(data.text, MAX_CHAT_LENGTH);
        if (!text) return;

        state.lastChatAt = now;
        ws.serializeAttachment(state);

        this.broadcast(ws, {
          type: 'chat',
          message: {
            id: `chat_${now}_${state.id}`,
            senderId: state.id,
            senderName: state.displayName,
            senderKind: 'remote',
            avatarColorHex: state.avatar.outfitHex,
            badgeEmoji: state.avatar.badgeEmoji,
            text,
            timestamp: now,
          },
        });
        return;
      }

      case 'reaction': {
        const emoji = typeof data.emoji === 'string' ? data.emoji.slice(0, 8) : '✨';
        const text = sanitizeText(data.text, 40) || emoji;
        this.broadcast(ws, {
          type: 'reaction',
          id: state.id,
          senderName: state.displayName,
          avatarColorHex: state.avatar.outfitHex,
          badgeEmoji: state.avatar.badgeEmoji,
          emoji,
          text,
        });
        return;
      }

      case 'creation': {
        if (typeof data.diffuser !== 'object' || data.diffuser === null) return;
        this.broadcast(ws, {
          type: 'creation',
          diffuser: data.diffuser,
        });
      }
    }
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    const state = ws.deserializeAttachment() as PlayerSessionState | null;
    if (state) {
      this.broadcast(ws, { type: 'player_left', id: state.id });
    }
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    const state = ws.deserializeAttachment() as PlayerSessionState | null;
    if (state) {
      this.broadcast(ws, { type: 'player_left', id: state.id });
    }
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/health') {
      return Response.json(
        { ok: true, service: 'miyako-multiplayer' },
        { headers: { 'Access-Control-Allow-Origin': '*' } }
      );
    }

    if (url.pathname.startsWith('/rooms/')) {
      const rawRoom = url.pathname.slice('/rooms/'.length).split('/')[0] || 'public-1';
      const roomId = normalizeRoomId(rawRoom);
      const id = env.STUDIO_ROOM.idFromName(roomId);
      const stub = env.STUDIO_ROOM.get(id);
      return stub.fetch(request);
    }

    return new Response('Miyako Multiplayer Server', { status: 200 });
  },
};
