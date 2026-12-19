import { DurableObject } from 'cloudflare:workers';

export interface Env {
  STUDIO_ROOM: DurableObjectNamespace<StudioRoom>;
  DB?: D1Database;
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

async function saveCreationToD1(
  db: D1Database | undefined,
  diffuser: Record<string, unknown>,
  roomId: string
): Promise<void> {
  if (!db) return;
  const id = typeof diffuser.id === 'string' ? diffuser.id.trim() : '';
  if (!id) return;
  const creatorName =
    typeof diffuser.creatorName === 'string'
      ? diffuser.creatorName.slice(0, 40)
      : 'Khách Miyako';
  const challengeId =
    typeof diffuser.challengeId === 'string' ? diffuser.challengeId : null;
  const challengeScore =
    typeof diffuser.challengeScore === 'number' && Number.isFinite(diffuser.challengeScore)
      ? Math.round(diffuser.challengeScore)
      : null;
  const createdAt =
    typeof diffuser.createdAt === 'number' && Number.isFinite(diffuser.createdAt)
      ? Math.round(diffuser.createdAt)
      : Date.now();
  const payloadJson = JSON.stringify(diffuser);
  if (payloadJson.length > 32768) return;

  await db
    .prepare(
      `INSERT OR REPLACE INTO creations (
        id, room_id, creator_name, challenge_id, challenge_score, created_at, payload_json
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)`
    )
    .bind(
      id,
      normalizeRoomId(roomId),
      creatorName,
      challengeId,
      challengeScore,
      createdAt,
      payloadJson
    )
    .run();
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
  isMoving: boolean;
  isRunning: boolean;
  isJumping: boolean;
  jumpY: number;
  groundY: number;
  seatedSeatId: string | null;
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

function sanitizeClampedNumber(raw: unknown, min: number, max: number, fallback: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizeSeatId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().slice(0, 32);
  return trimmed || null;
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
    isMoving: s.isMoving,
    isRunning: s.isRunning,
    isJumping: s.isJumping,
    jumpY: s.jumpY,
    groundY: s.groundY,
    seatedSeatId: s.seatedSeatId,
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
      isMoving: false,
      isRunning: false,
      isJumping: false,
      jumpY: 0,
      groundY: 0,
      seatedSeatId: null,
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
        state.isMoving = Boolean(data.isMoving);
        state.isRunning = Boolean(data.isRunning);
        state.isJumping = Boolean(data.isJumping);
        state.jumpY = sanitizeClampedNumber(data.jumpY, -2, 15, 0);
        state.groundY = sanitizeClampedNumber(data.groundY, -2, 15, 0);
        state.seatedSeatId = sanitizeSeatId(data.seatedSeatId);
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
        state.isMoving = Boolean(data.isMoving);
        state.isRunning = Boolean(data.isRunning);
        state.isJumping = Boolean(data.isJumping);
        state.jumpY = sanitizeClampedNumber(data.jumpY, -2, 15, 0);
        state.groundY = sanitizeClampedNumber(data.groundY, -2, 15, 0);
        state.seatedSeatId = sanitizeSeatId(data.seatedSeatId);
        ws.serializeAttachment(state);

        this.broadcast(ws, {
          type: 'player_moved',
          id: state.id,
          sceneArea: state.sceneArea,
          position: state.position,
          rotationY: state.rotationY,
          activity: state.activity,
          heldNoteIds: state.heldNoteIds,
          isMoving: state.isMoving,
          isRunning: state.isRunning,
          isJumping: state.isJumping,
          jumpY: state.jumpY,
          groundY: state.groundY,
          seatedSeatId: state.seatedSeatId,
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
        const diffuserObj = data.diffuser as Record<string, unknown>;
        this.broadcast(ws, {
          type: 'creation',
          diffuser: diffuserObj,
        });
        try {
          await saveCreationToD1(this.env.DB, diffuserObj, state.roomId);
        } catch {
          // Keep WebSocket broadcast resilient if D1 is not bound yet.
        }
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

    if (request.method === 'OPTIONS' && url.pathname.startsWith('/api/')) {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (url.pathname === '/health') {
      return Response.json(
        { ok: true, service: 'miyako-multiplayer', d1Configured: Boolean(env.DB) },
        { headers: CORS_HEADERS }
      );
    }

    if (url.pathname === '/api/creations' && request.method === 'GET') {
      if (!env.DB) {
        return Response.json({ items: [] }, { headers: CORS_HEADERS });
      }
      const rawLimit = Number(url.searchParams.get('limit') || 24);
      const limit = Math.max(1, Math.min(50, Number.isFinite(rawLimit) ? rawLimit : 24));
      try {
        const { results } = await env.DB.prepare(
          'SELECT payload_json FROM creations ORDER BY created_at DESC LIMIT ?1'
        )
          .bind(limit)
          .all<{ payload_json: string }>();
        const items = (results || [])
          .map((row) => {
            try {
              return JSON.parse(row.payload_json) as Record<string, unknown>;
            } catch {
              return null;
            }
          })
          .filter((item): item is Record<string, unknown> => item !== null);
        return Response.json({ items }, { headers: CORS_HEADERS });
      } catch {
        return Response.json({ items: [] }, { headers: CORS_HEADERS });
      }
    }

    if (url.pathname === '/api/leaderboard' && request.method === 'GET') {
      const challengeId = url.searchParams.get('challengeId')?.trim() || 'all';
      if (!env.DB) {
        return Response.json({ items: [] }, { headers: CORS_HEADERS });
      }
      const rawLimit = Number(url.searchParams.get('limit') || 10);
      const limit = Math.max(1, Math.min(30, Number.isFinite(rawLimit) ? rawLimit : 10));
      // dedupe=1 keeps each creator's best entry (daily orders allow retries).
      const dedupe = url.searchParams.get('dedupe') === '1' && challengeId !== 'all';
      try {
        const { results } = dedupe
          ? await env.DB.prepare(
              `SELECT payload_json FROM (
                 SELECT payload_json, challenge_score, created_at,
                        ROW_NUMBER() OVER (
                          PARTITION BY creator_name
                          ORDER BY challenge_score DESC, created_at ASC
                        ) AS rn
                 FROM creations
                 WHERE challenge_id = ?1 AND challenge_score IS NOT NULL
               )
               WHERE rn = 1
               ORDER BY challenge_score DESC, created_at ASC
               LIMIT ?2`
            )
              .bind(challengeId, limit)
              .all<{ payload_json: string }>()
          : challengeId === 'all'
            ? await env.DB.prepare(
                `SELECT payload_json FROM creations
                 WHERE challenge_score IS NOT NULL
                 ORDER BY challenge_score DESC, created_at DESC
                 LIMIT ?1`
              )
                .bind(limit)
                .all<{ payload_json: string }>()
            : await env.DB.prepare(
                `SELECT payload_json FROM creations
                 WHERE challenge_id = ?1 AND challenge_score IS NOT NULL
                 ORDER BY challenge_score DESC, created_at DESC
                 LIMIT ?2`
              )
                .bind(challengeId, limit)
                .all<{ payload_json: string }>();
        const items = (results || [])
          .map((row) => {
            try {
              return JSON.parse(row.payload_json) as Record<string, unknown>;
            } catch {
              return null;
            }
          })
          .filter((item): item is Record<string, unknown> => item !== null);
        return Response.json({ items }, { headers: CORS_HEADERS });
      } catch {
        return Response.json({ items: [] }, { headers: CORS_HEADERS });
      }
    }

    if (url.pathname === '/api/creations' && request.method === 'POST') {
      try {
        const body = (await request.json()) as {
          roomId?: string;
          diffuser?: Record<string, unknown>;
        };
        if (body?.diffuser && typeof body.diffuser === 'object') {
          await saveCreationToD1(env.DB, body.diffuser, body.roomId || 'public-1');
        }
        return Response.json({ ok: true }, { headers: CORS_HEADERS });
      } catch {
        return Response.json({ ok: false }, { status: 400, headers: CORS_HEADERS });
      }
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
