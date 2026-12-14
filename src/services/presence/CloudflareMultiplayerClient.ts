import { motionBridge } from '../../state/motionBridge';
import { CraftedDiffuser, DiffuserDesign } from '../../types/fragrance';
import {
  AvatarAppearance,
  ParticipantActivity,
  WorkshopChatMessage,
  WorkshopParticipant,
} from '../../types/participant';
import { normalizeRoomId } from '../../utils/roomLink';

export type MultiplayerStatus = 'offline' | 'connecting' | 'connected' | 'full';

export interface MultiplayerProfilePayload {
  displayName: string;
  avatar: AvatarAppearance;
  sceneArea: 'courtyard' | 'interior';
  position: [number, number, number];
  rotationY: number;
  activity: ParticipantActivity;
  heldNoteIds: string[];
  activeDesign: DiffuserDesign;
}

export interface MultiplayerCallbacks {
  onStatusChange: (status: MultiplayerStatus) => void;
  onRemotePlayersChange: (players: WorkshopParticipant[]) => void;
  onRemoteChat: (message: WorkshopChatMessage) => void;
  onRemoteCreation: (diffuser: CraftedDiffuser) => void;
}

const MOVE_SEND_INTERVAL_MS = 100;
const HEARTBEAT_INTERVAL_MS = 25000;
const INITIAL_RECONNECT_MS = 1500;
const MAX_RECONNECT_MS = 15000;

function readWsBaseUrl(): string {
  const raw =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_MULTIPLAYER_WS_URL as string | undefined)
      : undefined;
  return typeof raw === 'string' ? raw.trim().replace(/\/+$/, '') : '';
}

function readHttpBaseUrl(): string {
  const wsUrl = readWsBaseUrl();
  if (!wsUrl) return '';
  if (wsUrl.startsWith('wss://')) return `https://${wsUrl.slice('wss://'.length)}`;
  if (wsUrl.startsWith('ws://')) return `http://${wsUrl.slice('ws://'.length)}`;
  return wsUrl;
}

/** Fetches persisted diffuser creations from Cloudflare D1 via the Worker HTTP API. */
export async function fetchPersistedCreations(limit = 24): Promise<CraftedDiffuser[]> {
  const baseUrl = readHttpBaseUrl();
  if (!baseUrl || typeof fetch !== 'function') return [];
  try {
    const res = await fetch(`${baseUrl}/api/creations?limit=${limit}`);
    if (!res.ok) return [];
    const data = (await res.json()) as { items?: CraftedDiffuser[] };
    return Array.isArray(data.items) ? data.items : [];
  } catch {
    return [];
  }
}

/** Persists a newly crafted diffuser to Cloudflare D1 (fire-and-forget safe). */
export async function persistCreationToServer(
  diffuser: CraftedDiffuser,
  roomId: string
): Promise<void> {
  const baseUrl = readHttpBaseUrl();
  if (!baseUrl || typeof fetch !== 'function') return;
  try {
    await fetch(`${baseUrl}/api/creations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roomId: normalizeRoomId(roomId), diffuser }),
    });
  } catch {
    // Keep crafting flow resilient if offline
  }
}

function syncRemotePlayerMotionBridge(player: WorkshopParticipant): void {
  const area = player.sceneArea === 'interior' ? 'interior' : 'courtyard';
  const entry = {
    position: player.position,
    targetPosition: player.position,
    rotationY: player.rotationY,
    seatedSeatId: null,
  };

  if (area === 'interior') {
    delete motionBridge.gardenBots[player.id];
    motionBridge.bots[player.id] = entry;
  } else {
    delete motionBridge.bots[player.id];
    motionBridge.gardenBots[player.id] = entry;
  }
}

function removeRemotePlayerFromMotionBridge(playerId: string): void {
  delete motionBridge.bots[playerId];
  delete motionBridge.gardenBots[playerId];
}

export class CloudflareMultiplayerClient {
  private ws: WebSocket | null = null;
  private callbacks: MultiplayerCallbacks | null = null;
  private roomId = 'public-1';
  private latestProfile: MultiplayerProfilePayload | null = null;
  private players = new Map<string, WorkshopParticipant>();

  private shouldReconnect = false;
  private reconnectAttempts = 0;
  private reconnectTimer: number | null = null;
  private heartbeatTimer: number | null = null;

  private lastMoveSentAt = 0;
  private lastSentPos: [number, number, number] = [0, 0, 0];
  private lastSentRotY = 0;
  private lastSentArea: 'courtyard' | 'interior' = 'courtyard';
  private lastSentActivity: ParticipantActivity = 'roaming';

  constructor(callbacks?: MultiplayerCallbacks) {
    if (callbacks) {
      this.callbacks = callbacks;
    }
  }

  setCallbacks(callbacks: MultiplayerCallbacks): void {
    this.callbacks = callbacks;
  }

  isConfigured(): boolean {
    return readWsBaseUrl().length > 0;
  }

  connect(roomId: string, initialProfile: MultiplayerProfilePayload): void {
    const baseUrl = readWsBaseUrl();
    this.disconnect();

    this.roomId = normalizeRoomId(roomId);
    this.latestProfile = initialProfile;

    if (!baseUrl) {
      this.callbacks?.onStatusChange('offline');
      return;
    }

    this.shouldReconnect = true;
    this.reconnectAttempts = 0;
    this.openSocket(baseUrl);
  }

  disconnect(): void {
    this.shouldReconnect = false;
    if (this.reconnectTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.heartbeatTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.ws) {
      try {
        this.ws.close(1000, 'Client disconnect');
      } catch {
        // Ignore close error
      }
      this.ws = null;
    }
    for (const id of this.players.keys()) {
      removeRemotePlayerFromMotionBridge(id);
    }
    this.players.clear();
    this.callbacks?.onRemotePlayersChange([]);
    this.callbacks?.onStatusChange('offline');
  }

  private openSocket(baseUrl: string): void {
    if (typeof window === 'undefined' || typeof WebSocket === 'undefined') return;
    this.callbacks?.onStatusChange('connecting');

    const url = `${baseUrl}/rooms/${encodeURIComponent(this.roomId)}`;
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.addEventListener('open', () => {
      if (this.ws !== ws) return;
      this.reconnectAttempts = 0;
      this.callbacks?.onStatusChange('connected');
      if (this.latestProfile) {
        this.sendRaw({ type: 'hello', ...this.latestProfile });
      }
      if (this.heartbeatTimer !== null) {
        window.clearInterval(this.heartbeatTimer);
      }
      this.heartbeatTimer = window.setInterval(() => {
        this.sendRaw({ type: 'ping' });
      }, HEARTBEAT_INTERVAL_MS);
    });

    ws.addEventListener('message', (event) => {
      if (typeof event.data !== 'string') return;
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(event.data) as Record<string, unknown>;
      } catch {
        return;
      }
      this.handleMessage(msg);
    });

    ws.addEventListener('close', (event) => {
      if (this.ws !== ws) return;
      this.ws = null;
      if (this.heartbeatTimer !== null) {
        window.clearInterval(this.heartbeatTimer);
        this.heartbeatTimer = null;
      }
      for (const id of this.players.keys()) {
        removeRemotePlayerFromMotionBridge(id);
      }
      this.players.clear();
      this.callbacks?.onRemotePlayersChange([]);

      if (event.code === 4001) {
        this.shouldReconnect = false;
        this.callbacks?.onStatusChange('full');
        return;
      }

      this.callbacks?.onStatusChange('offline');
      if (this.shouldReconnect) {
        const delay = Math.min(
          MAX_RECONNECT_MS,
          INITIAL_RECONNECT_MS * Math.pow(2, this.reconnectAttempts)
        );
        this.reconnectAttempts += 1;
        this.reconnectTimer = window.setTimeout(() => {
          const latestBase = readWsBaseUrl();
          if (this.shouldReconnect && latestBase) {
            this.openSocket(latestBase);
          }
        }, delay);
      }
    });
  }

  private handleMessage(msg: Record<string, unknown>): void {
    switch (msg.type) {
      case 'room_full': {
        this.shouldReconnect = false;
        this.callbacks?.onStatusChange('full');
        return;
      }

      case 'welcome': {
        for (const id of this.players.keys()) {
          removeRemotePlayerFromMotionBridge(id);
        }
        this.players.clear();
        const incoming = Array.isArray(msg.players)
          ? (msg.players as WorkshopParticipant[])
          : [];
        for (const p of incoming) {
          this.players.set(p.id, p);
          syncRemotePlayerMotionBridge(p);
        }
        this.emitPlayers();
        return;
      }

      case 'player_joined': {
        const p = msg.player as WorkshopParticipant | undefined;
        if (!p?.id) return;
        this.players.set(p.id, p);
        syncRemotePlayerMotionBridge(p);
        this.emitPlayers();
        return;
      }

      case 'player_updated': {
        const p = msg.player as WorkshopParticipant | undefined;
        if (!p?.id) return;
        const existing = this.players.get(p.id);
        const merged: WorkshopParticipant = existing
          ? { ...existing, displayName: p.displayName, avatar: p.avatar }
          : p;
        this.players.set(p.id, merged);
        this.emitPlayers();
        return;
      }

      case 'player_moved': {
        const id = typeof msg.id === 'string' ? msg.id : '';
        if (!id) return;
        const existing = this.players.get(id);
        if (!existing) return;
        const area = msg.sceneArea === 'interior' ? 'interior' : 'courtyard';
        const areaChanged = existing.sceneArea !== area;
        const nextPos = Array.isArray(msg.position)
          ? (msg.position as [number, number, number])
          : existing.position;
        const nextRot = typeof msg.rotationY === 'number' ? msg.rotationY : existing.rotationY;
        const nextActivity =
          typeof msg.activity === 'string'
            ? (msg.activity as ParticipantActivity)
            : existing.activity;
        const nextHeld = Array.isArray(msg.heldNoteIds)
          ? (msg.heldNoteIds as string[])
          : existing.heldNoteIds;

        const updated: WorkshopParticipant = {
          ...existing,
          sceneArea: area,
          position: nextPos,
          targetPosition: nextPos,
          rotationY: nextRot,
          activity: nextActivity,
          heldNoteIds: nextHeld,
        };
        this.players.set(id, updated);
        syncRemotePlayerMotionBridge(updated);
        if (areaChanged) {
          this.emitPlayers();
        }
        return;
      }

      case 'player_left': {
        const id = typeof msg.id === 'string' ? msg.id : '';
        if (!id) return;
        this.players.delete(id);
        removeRemotePlayerFromMotionBridge(id);
        this.emitPlayers();
        return;
      }

      case 'chat': {
        const message = msg.message as WorkshopChatMessage | undefined;
        if (message?.id && message?.text) {
          this.callbacks?.onRemoteChat(message);
        }
        return;
      }

      case 'reaction': {
        const id = typeof msg.id === 'string' ? msg.id : '';
        const text = typeof msg.text === 'string' ? msg.text : '';
        const emoji = typeof msg.emoji === 'string' ? msg.emoji : '✨';
        const existing = this.players.get(id);
        if (existing) {
          this.players.set(id, {
            ...existing,
            bubble: { text, emoji, expiresAt: Date.now() + 3600 },
          });
          this.emitPlayers();
        }
        this.callbacks?.onRemoteChat({
          id: `react_${Date.now()}_${id}`,
          senderId: id,
          senderName: typeof msg.senderName === 'string' ? msg.senderName : 'Người chơi',
          senderKind: 'remote',
          avatarColorHex:
            typeof msg.avatarColorHex === 'string' ? msg.avatarColorHex : undefined,
          badgeEmoji: typeof msg.badgeEmoji === 'string' ? msg.badgeEmoji : undefined,
          text: `${emoji} ${text}`.trim(),
          timestamp: Date.now(),
        });
        return;
      }

      case 'creation': {
        const diffuser = msg.diffuser as CraftedDiffuser | undefined;
        if (diffuser?.id) {
          this.callbacks?.onRemoteCreation(diffuser);
        }
      }
    }
  }

  private emitPlayers(): void {
    this.callbacks?.onRemotePlayersChange(Array.from(this.players.values()));
  }

  private sendRaw(payload: unknown): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  sendMove(
    position: [number, number, number],
    rotationY: number,
    sceneArea: 'courtyard' | 'interior',
    activity: ParticipantActivity,
    heldNoteIds: string[],
    activeDesign: DiffuserDesign
  ): void {
    if (this.latestProfile) {
      this.latestProfile = {
        ...this.latestProfile,
        position,
        rotationY,
        sceneArea,
        activity,
        heldNoteIds,
        activeDesign,
      };
    }

    if (this.ws?.readyState !== WebSocket.OPEN) return;

    const now = Date.now();
    const posDelta =
      Math.abs(position[0] - this.lastSentPos[0]) +
      Math.abs(position[1] - this.lastSentPos[1]) +
      Math.abs(position[2] - this.lastSentPos[2]);
    const rotDelta = Math.abs(rotationY - this.lastSentRotY);
    const stateChanged =
      sceneArea !== this.lastSentArea || activity !== this.lastSentActivity;

    if (!stateChanged && posDelta <= 0.03 && rotDelta <= 0.05) return;
    if (!stateChanged && now - this.lastMoveSentAt < MOVE_SEND_INTERVAL_MS) return;

    this.lastMoveSentAt = now;
    this.lastSentPos = [position[0], position[1], position[2]];
    this.lastSentRotY = rotationY;
    this.lastSentArea = sceneArea;
    this.lastSentActivity = activity;

    this.sendRaw({
      type: 'move',
      position,
      rotationY,
      sceneArea,
      activity,
      heldNoteIds,
      activeDesign,
    });
  }

  sendProfile(displayName: string, avatar: AvatarAppearance): void {
    if (this.latestProfile) {
      this.latestProfile = { ...this.latestProfile, displayName, avatar };
    }
    this.sendRaw({ type: 'profile', displayName, avatar });
  }

  sendChat(text: string): void {
    this.sendRaw({ type: 'chat', text });
  }

  sendReaction(emoji: string, text: string): void {
    this.sendRaw({ type: 'reaction', emoji, text });
  }

  sendCreation(diffuser: CraftedDiffuser): void {
    this.sendRaw({ type: 'creation', diffuser });
  }
}
