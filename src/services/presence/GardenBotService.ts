import { createDefaultDiffuserDesign } from '../../engine/fragranceEngine';
import {
  GARDEN_SEATS,
  motionBridge,
  resolveCourtyardCollision,
} from '../../state/motionBridge';
import {
  WorkshopChatMessage,
  WorkshopParticipant,
} from '../../types/participant';

type GardenFsmState = 'walking_to_spot' | 'strolling' | 'walking_to_seat' | 'sitting';

interface GardenBotAgent {
  participant: WorkshopParticipant;
  fsmState: GardenFsmState;
  stateTimer: number;
  waypoints: [number, number][];
  targetSeatId: string | null;
  seatedSeatId: string | null;
  chatLines: string[];
}

const GARDEN_STROLL_SPOTS: [number, number][] = [
  [-1.1, 8.8],
  [1.1, 9.4],
  [0.9, 4.2],
  [-1.1, 3.6],
  [0, 7.2],
  [-1.0, 2.5],
  [1.15, 2.5],
  [-2.6, 12.6],
  [2.6, 12.6],
];

const INITIAL_GARDEN_AGENTS: Omit<GardenBotAgent, 'waypoints'>[] = [
  {
    participant: {
      id: 'garden_tra_sua',
      kind: 'bot',
      displayName: 'Trà Sữa',
      avatar: {
        skinHex: '#FDE4CF',
        outfitHex: '#FBCFE8',
        hairHex: '#3B2F4A',
        accessory: 'beret',
        badgeEmoji: '🧋',
      },
      position: [-1.2, 0, 8.2],
      targetPosition: [-1.1, 0, 8.8],
      rotationY: Math.PI * 0.15,
      activity: 'roaming',
      heldNoteIds: [],
      activeDesign: createDefaultDiffuserDesign(),
      bubble: null,
    },
    fsmState: 'walking_to_spot',
    stateTimer: 4,
    targetSeatId: null,
    seatedSeatId: null,
    chatLines: [
      'Không khí ngoài sân vườn dễ chịu ghê 🌿',
      'Ai ngồi ghế vườn hóng gió chung không nè?',
      'Thoang thoảng mùi cam chanh từ trong Studio bay ra thơm xỉu ✨',
    ],
  },
  {
    participant: {
      id: 'garden_gio_mat',
      kind: 'bot',
      displayName: 'Gió Mát',
      avatar: {
        skinHex: '#FCE1C8',
        outfitHex: '#A7F3D0',
        hairHex: '#1E293B',
        accessory: 'headphones',
        badgeEmoji: '🍃',
      },
      position: [1.66, 0, 5.34],
      targetPosition: [1.66, 0, 5.34],
      rotationY: -Math.PI / 2,
      activity: 'roaming',
      heldNoteIds: [],
      activeDesign: createDefaultDiffuserDesign(),
      bubble: null,
    },
    fsmState: 'sitting',
    stateTimer: 10,
    targetSeatId: 'garden_bench_r1',
    seatedSeatId: 'garden_bench_r1',
    chatLines: [
      'Ngồi ghế vườn chill chút rồi mình vào pha bình nhé 🎧',
      'Bên cạnh vẫn còn chỗ trống đó bạn ơi!',
      'Đèn vườn buổi tối lung linh quá trời luôn ✨',
    ],
  },
  {
    participant: {
      id: 'garden_mochi',
      kind: 'bot',
      displayName: 'Mochi',
      avatar: {
        skinHex: '#FDE4CF',
        outfitHex: '#FDE68A',
        hairHex: '#4C1D95',
        accessory: 'star_clips',
        badgeEmoji: '🍡',
      },
      position: [1.15, 0, 3.8],
      targetPosition: [0.9, 0, 4.2],
      rotationY: -Math.PI * 0.35,
      activity: 'roaming',
      heldNoteIds: [],
      activeDesign: createDefaultDiffuserDesign(),
      bubble: null,
    },
    fsmState: 'strolling',
    stateTimer: 3.5,
    targetSeatId: null,
    seatedSeatId: null,
    chatLines: [
      'Lát bấm E trước cửa để vào Studio pha mùi riêng nhen 🚪',
      'Lâu lâu có bé mèo cam đi dạo ngang sân dễ thương ghê 🐱',
      'Mấy bồn hoa oải hương ở đây thơm dịu ghê!',
    ],
  },
];

function buildGardenRoute(
  fromZ: number,
  toX: number,
  toZ: number
): [number, number][] {
  const [sx, sz] = resolveCourtyardCollision(toX, toZ);
  const wps: [number, number][] = [];
  const crossingGate = (fromZ > 11.4 && sz < 11.4) || (fromZ < 11.4 && sz > 11.4);
  if (crossingGate) {
    wps.push([0, 11.4]);
  }
  wps.push([sx, sz]);
  return wps;
}

export interface GardenSnapshot {
  participants: WorkshopParticipant[];
  newChatMessages: WorkshopChatMessage[];
}

/**
 * Autonomous Garden Courtyard Bot presence & isolated Garden Chat channel.
 * Completely independent from the indoor Studio workshop bots and chat.
 */
export class GardenBotService {
  private agents: GardenBotAgent[];
  private tickTimer: ReturnType<typeof setInterval> | null = null;
  private chatCooldown = 10;
  private replyTimeouts: ReturnType<typeof setTimeout>[] = [];

  constructor() {
    this.agents = INITIAL_GARDEN_AGENTS.map((a) => ({
      ...a,
      participant: {
        ...a.participant,
        avatar: { ...a.participant.avatar },
        position: [...a.participant.position],
        targetPosition: [...a.participant.targetPosition],
        activeDesign: { ...a.participant.activeDesign },
      },
      waypoints: a.fsmState === 'walking_to_spot'
        ? [[a.participant.targetPosition[0], a.participant.targetPosition[2]]]
        : [],
    }));
    this.syncMotionBridge();
  }

  private syncMotionBridge(): void {
    for (const agent of this.agents) {
      motionBridge.gardenBots[agent.participant.id] = {
        position: [...agent.participant.position],
        targetPosition: [...agent.participant.targetPosition],
        rotationY: agent.participant.rotationY,
        seatedSeatId: agent.seatedSeatId,
      };
    }
  }

  getParticipants(): WorkshopParticipant[] {
    return this.agents.map((a) => ({
      ...a.participant,
      position: [...a.participant.position],
      targetPosition: [...a.participant.targetPosition],
    }));
  }

  getInitialGardenChat(): WorkshopChatMessage[] {
    const now = Date.now();
    return [
      {
        id: 'garden_welcome_1',
        senderId: 'garden_gio_mat',
        senderName: 'Gió Mát',
        senderKind: 'bot',
        avatarColorHex: '#A7F3D0',
        text: 'Hóng gió ở ghế vườn thích ghê, bạn ngồi chung cho vui nhen 🌿',
        timestamp: now - 52000,
      },
      {
        id: 'garden_welcome_2',
        senderId: 'garden_tra_sua',
        senderName: 'Trà Sữa',
        senderKind: 'bot',
        avatarColorHex: '#FBCFE8',
        text: 'Ai sẵn sàng pha mùi hương thì tiến lại cửa Studio bấm E mở cửa nha ✨',
        timestamp: now - 28000,
      },
      {
        id: 'garden_welcome_3',
        senderId: 'garden_mochi',
        senderName: 'Mochi',
        senderKind: 'bot',
        avatarColorHex: '#FDE68A',
        text: 'Đây là kênh chat riêng ngoài sân vườn, lát vào trong có phòng chat Studio riêng đó!',
        timestamp: now - 11000,
      },
    ];
  }

  private pickFreeGardenSeat(excludeBotId: string) {
    const takenIds = new Set<string>();
    if (motionBridge.playerSeatedStoolId) takenIds.add(motionBridge.playerSeatedStoolId);
    if (motionBridge.pendingSeatStoolId) takenIds.add(motionBridge.pendingSeatStoolId);

    for (const other of this.agents) {
      if (other.participant.id === excludeBotId) continue;
      if (other.seatedSeatId) takenIds.add(other.seatedSeatId);
      if (other.targetSeatId) takenIds.add(other.targetSeatId);
    }

    const free = GARDEN_SEATS.filter(
      (s) => s.id !== 'garden_egg_chair' && !takenIds.has(s.id)
    );
    if (free.length === 0) return null;
    return free[Math.floor(Math.random() * free.length)];
  }

  private chooseNextTask(agent: GardenBotAgent): void {
    const wantsToSit = Math.random() < 0.48;
    if (wantsToSit) {
      const seat = this.pickFreeGardenSeat(agent.participant.id);
      if (seat) {
        agent.targetSeatId = seat.id;
        agent.seatedSeatId = null;
        agent.fsmState = 'walking_to_seat';
        agent.waypoints = buildGardenRoute(
          agent.participant.position[2],
          seat.position[0],
          seat.position[2]
        );
        agent.participant.targetPosition = [...seat.position];
        return;
      }
    }

    const spot =
      GARDEN_STROLL_SPOTS[Math.floor(Math.random() * GARDEN_STROLL_SPOTS.length)];
    agent.targetSeatId = null;
    agent.seatedSeatId = null;
    agent.fsmState = 'walking_to_spot';
    agent.waypoints = buildGardenRoute(
      agent.participant.position[2],
      spot[0],
      spot[1]
    );
    agent.participant.targetPosition = [spot[0], 0, spot[1]];
  }

  private moveAgent(agent: GardenBotAgent, dtSec: number): boolean {
    if (agent.waypoints.length === 0) return true;
    const speed = 1.45;
    const [tx, tz] = agent.waypoints[0];
    const px = agent.participant.position[0];
    const pz = agent.participant.position[2];
    const dx = tx - px;
    const dz = tz - pz;
    const dist = Math.hypot(dx, dz);

    if (dist <= 0.14) {
      agent.waypoints.shift();
      return agent.waypoints.length === 0;
    }

    const step = Math.min(dist, speed * dtSec);
    const [nx, nz] = resolveCourtyardCollision(
      px + (dx / dist) * step,
      pz + (dz / dist) * step
    );
    agent.participant.position = [nx, 0, nz];
    agent.participant.rotationY = Math.atan2(dx, dz);
    return false;
  }

  step(dtSec: number): GardenSnapshot {
    const newChatMessages: WorkshopChatMessage[] = [];
    this.chatCooldown -= dtSec;

    for (const agent of this.agents) {
      agent.stateTimer -= dtSec;

      if (agent.fsmState === 'walking_to_spot') {
        const arrived = this.moveAgent(agent, dtSec);
        if (arrived) {
          agent.fsmState = 'strolling';
          agent.stateTimer = 3.0 + Math.random() * 4.0;
        }
      } else if (agent.fsmState === 'strolling') {
        if (agent.stateTimer <= 0) {
          this.chooseNextTask(agent);
        }
      } else if (agent.fsmState === 'walking_to_seat') {
        const seat = GARDEN_SEATS.find((s) => s.id === agent.targetSeatId);
        const seatTaken =
          !seat ||
          motionBridge.playerSeatedStoolId === seat.id ||
          motionBridge.pendingSeatStoolId === seat.id ||
          this.agents.some(
            (o) =>
              o.participant.id !== agent.participant.id &&
              o.seatedSeatId === seat.id
          );

        if (seatTaken) {
          this.chooseNextTask(agent);
        } else if (this.moveAgent(agent, dtSec)) {
          agent.participant.position = [...seat.position];
          agent.participant.targetPosition = [...seat.position];
          agent.participant.rotationY = seat.facingRotY;
          agent.seatedSeatId = seat.id;
          agent.fsmState = 'sitting';
          agent.stateTimer = 7.0 + Math.random() * 8.0;
        }
      } else if (agent.fsmState === 'sitting') {
        if (agent.stateTimer <= 0) {
          agent.seatedSeatId = null;
          agent.targetSeatId = null;
          this.chooseNextTask(agent);
        }
      }
    }

    if (this.chatCooldown <= 0) {
      this.chatCooldown = 11 + Math.random() * 6;
      const speaker = this.agents[Math.floor(Math.random() * this.agents.length)];
      const line =
        speaker.chatLines[Math.floor(Math.random() * speaker.chatLines.length)];
      newChatMessages.push({
        id: `garden_chat_${Date.now()}_${speaker.participant.id}`,
        senderId: speaker.participant.id,
        senderName: speaker.participant.displayName,
        senderKind: 'bot',
        avatarColorHex: speaker.participant.avatar.outfitHex,
        text: line,
        timestamp: Date.now(),
      });
    }

    this.syncMotionBridge();
    return {
      participants: this.getParticipants(),
      newChatMessages,
    };
  }

  start(onUpdate: (snapshot: GardenSnapshot) => void, shouldTick?: () => boolean): void {
    this.stop();
    let lastMs = Date.now();
    this.tickTimer = setInterval(() => {
      const nowMs = Date.now();
      if (shouldTick && !shouldTick()) {
        lastMs = nowMs;
        return;
      }
      const dtSec = Math.min(0.25, Math.max(0.05, (nowMs - lastMs) / 1000));
      lastMs = nowMs;
      const prevSeated = this.agents.map((a) => a.seatedSeatId);
      const snap = this.step(dtSec);
      const seatChanged = this.agents.some((a, idx) => a.seatedSeatId !== prevSeated[idx]);
      if (snap.newChatMessages.length > 0 || seatChanged) {
        onUpdate(snap);
      }
    }, 100);
  }

  stop(): void {
    if (this.tickTimer) {
      clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
    for (const tid of this.replyTimeouts) {
      clearTimeout(tid);
    }
    this.replyTimeouts = [];
  }

  handleGardenPlayerMessage(
    playerName: string,
    playerOutfitHex: string,
    text: string,
    onReply: (replyMsg: WorkshopChatMessage) => void
  ): WorkshopChatMessage {
    const clean = text.trim();
    const playerMsg: WorkshopChatMessage = {
      id: `garden_player_${Date.now()}`,
      senderId: 'local_player',
      senderName: playerName,
      senderKind: 'local',
      avatarColorHex: playerOutfitHex,
      text: clean,
      timestamp: Date.now(),
    };

    const responder = this.agents[Math.floor(Math.random() * this.agents.length)];
    const lower = clean.toLowerCase();
    let replyText = 'Sân vườn hôm nay chill ghê bạn ha, ngồi nghỉ chút rồi vào Studio nha 🌿';
    if (lower.includes('ghế') || lower.includes('ngồi') || lower.includes('chill')) {
      replyText = 'Hai chiếc ghế vườn ngồi êm lắm, tụi mình ngồi ngắm hoa chút nhen 🪑✨';
    } else if (lower.includes('vào') || lower.includes('cửa') || lower.includes('pha')) {
      replyText = 'Lại gần cửa chính Studio bấm E mở cửa là vào bàn pha tinh dầu liền đó bạn! 🚪💛';
    } else if (lower.includes('chào') || lower.includes('hi') || lower.includes('hello')) {
      replyText = `Chào ${playerName}! Tụi mình đang hóng gió ngoài sân vườn nè 🧋🍃`;
    }

    const timeout = setTimeout(() => {
      onReply({
        id: `garden_reply_${Date.now()}_${responder.participant.id}`,
        senderId: responder.participant.id,
        senderName: responder.participant.displayName,
        senderKind: 'bot',
        avatarColorHex: responder.participant.avatar.outfitHex,
        text: replyText,
        timestamp: Date.now(),
      });
    }, 1100 + Math.random() * 650);
    this.replyTimeouts.push(timeout);

    return playerMsg;
  }
}
