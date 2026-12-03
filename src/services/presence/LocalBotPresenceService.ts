import { WORKSHOP_CHALLENGES } from '../../data/challenges';
import { SCENT_NOTES } from '../../data/scentNotes';
import { MAIN_FAMILY_MAP } from '../../data/wheelConfig';
import {
  createDefaultDiffuserDesign,
  evaluateBlend,
  scoreChallengeSubmission,
} from '../../engine/fragranceEngine';
import {
  findWalkPath,
  motionBridge,
  resolveObstacleCollision,
} from '../../state/motionBridge';
import {
  CraftedDiffuser,
  DiffuserDesign,
  FormulaDrop,
  MainFamily,
} from '../../types/fragrance';
import {
  ParticipantActivity,
  WorkshopChatMessage,
  WorkshopParticipant,
} from '../../types/participant';
import { IPresenceService, PresenceSnapshot } from './PresenceService';

interface BotProfile {
  participant: WorkshopParticipant;
  benchPosition: [number, number, number];
  benchFacingRotY: number;
  waypoints: [number, number][];
  preferredFamilies: MainFamily[];
  preferredDesign: Omit<DiffuserDesign, 'customName' | 'tagline'>;
  sampleTitles: { name: string; tagline: string }[];
  chatLines: Record<ParticipantActivity, string[]>;
  fsmState:
    | 'walking_to_shelf'
    | 'picking_oils'
    | 'walking_to_bench'
    | 'crafting'
    | 'walking_to_showcase'
    | 'admiring';
  stateTimer: number;
  targetFamily: MainFamily;
}

// All spots strictly outside padded OBSTACLES
const SHOWCASE_SPOTS: [number, number, number][] = [
  [4.65, 0, -0.25],
  [4.65, 0, 0.55],
  [4.65, 0, 1.35],
  [6.35, 0, 2.55],
];

const INITIAL_BOT_PROFILES: Omit<BotProfile, 'waypoints'>[] = [
  {
    participant: {
      id: 'bot_linh_dan',
      kind: 'bot',
      displayName: 'Linh Đan',
      avatar: {
        skinHex: '#FDE4CF',
        outfitHex: '#F9A8D4',
        hairHex: '#3B2F4A',
        accessory: 'beret',
        badgeEmoji: '🌸',
      },
      position: [-4.4, 0, -3.15],
      targetPosition: [-4.4, 0, -3.15],
      rotationY: Math.PI,
      activity: 'browsing_shelf',
      heldNoteIds: ['peony', 'pear_blossom', 'white_musk'],
      activeDesign: {
        vesselShape: 'ribbed',
        collarStyle: 'champagne_gold',
        reedStyle: 'wavy_art',
        reedCount: 5,
        botanicalAccent: 'sola_flower',
        customName: 'Sáng Chủ Nhật Ban Công',
        tagline: 'Soft petals & morning sun',
      },
      bubble: null,
    },
    benchPosition: [-4.4, 0, 0.55],
    benchFacingRotY: Math.PI,
    preferredFamilies: ['floral', 'fresh'],
    preferredDesign: {
      vesselShape: 'ribbed',
      collarStyle: 'champagne_gold',
      reedStyle: 'wavy_art',
      reedCount: 5,
      botanicalAccent: 'sola_flower',
    },
    sampleTitles: [
      { name: 'Sáng Chủ Nhật Ban Công', tagline: 'Soft petals & clean air' },
      { name: 'Mây Hồng Sau Rèm', tagline: 'Dreamy bedroom diffuser' },
      { name: 'Trà Hoa Lê Nhẹ', tagline: 'Bright floral morning' },
    ],
    chatLines: {
      browsing_shelf: [
        'Lấy thử Hoa Lê Trắng nha 🌸',
        'Nhánh Hoa Tươi hôm nay xinh ghê!',
      ],
      crafting_diffuser: [
        'Nhỏ thêm 2 giọt Xạ hương giữ mùi lâu ✨',
        'Cắm que uốn lượn nhìn nghệ xỉu!',
      ],
      admiring_showcase: [
        'Mùi trên bàn trưng bày cuốn ghê 😍',
        'Bình này đặt phòng ngủ hết bài!',
      ],
      roaming: ['Studio hôm nay nắng ấm quá ☀️'],
    },
    fsmState: 'picking_oils',
    stateTimer: 4,
    targetFamily: 'floral',
  },
  {
    participant: {
      id: 'bot_minh_khoi',
      kind: 'bot',
      displayName: 'Minh Khôi',
      avatar: {
        skinHex: '#F7D9C4',
        outfitHex: '#A78BFA',
        hairHex: '#1F1A2E',
        accessory: 'headphones',
        badgeEmoji: '🪵',
      },
      position: [2.75, 0, 0.95],
      targetPosition: [2.75, 0, 0.95],
      rotationY: Math.PI,
      activity: 'crafting_diffuser',
      heldNoteIds: ['old_books', 'cedarwood', 'petrichor'],
      activeDesign: {
        vesselShape: 'cube',
        collarStyle: 'matte_silver',
        reedStyle: 'black_fiber',
        reedCount: 3,
        botanicalAccent: 'none',
        customName: 'Thư Viện Ngày Mưa',
        tagline: 'Deep work lo-fi desk',
      },
      bubble: null,
    },
    benchPosition: [2.75, 0, 0.95],
    benchFacingRotY: Math.PI,
    preferredFamilies: ['woody', 'fresh'],
    preferredDesign: {
      vesselShape: 'cube',
      collarStyle: 'matte_silver',
      reedStyle: 'black_fiber',
      reedCount: 3,
      botanicalAccent: 'none',
    },
    sampleTitles: [
      { name: 'Thư Viện Ngày Mưa', tagline: 'Lo-fi desk deep focus' },
      { name: 'Bàn Làm Việc Tối Giản', tagline: 'Cedarwood & rain mist' },
      { name: 'Gỗ Sách 5 Giờ Chiều', tagline: 'Quiet studio corner' },
    ],
    chatLines: {
      browsing_shelf: [
        'Tìm Gỗ Khô & Sách Cũ để deep work 📖',
        'Mưa đầu mùa hợp phối với Tuyết tùng lắm!',
      ],
      crafting_diffuser: [
        'Bàn học dùng 3 que đen là chuẩn tinh tế 🎧',
        'Độ hòa quyện Tam giác cân bằng luôn nè!',
      ],
      admiring_showcase: [
        'Ai vừa pha mùi Matcha thơm vậy ta?',
        'Thử ngửi tầng Base của bình này xem!',
      ],
      roaming: ['Đang nghĩ công thức cho đêm mưa 🌧️'],
    },
    fsmState: 'crafting',
    stateTimer: 5,
    targetFamily: 'woody',
  },
  {
    participant: {
      id: 'bot_bo_thuc_vat',
      kind: 'bot',
      displayName: 'Bơ Thực Vật',
      avatar: {
        skinHex: '#FCE2C8',
        outfitHex: '#86EFAC',
        hairHex: '#4A3728',
        accessory: 'sprout',
        badgeEmoji: '🧋',
      },
      position: [-6.1, 0, -2.9],
      targetPosition: [-6.5, 0, -3.15],
      rotationY: Math.PI,
      activity: 'roaming',
      heldNoteIds: ['yuzu', 'white_tea', 'matcha_cream'],
      activeDesign: {
        vesselShape: 'apothecary',
        collarStyle: 'oak',
        reedStyle: 'natural_rattan',
        reedCount: 5,
        botanicalAccent: 'eucalyptus',
        customName: 'Ly Matcha Nắng Sớm',
        tagline: 'Dopamine green energy',
      },
      bubble: null,
    },
    benchPosition: [-4.4, 0, -1.6],
    benchFacingRotY: 0,
    preferredFamilies: ['fresh', 'amber'],
    preferredDesign: {
      vesselShape: 'apothecary',
      collarStyle: 'oak',
      reedStyle: 'natural_rattan',
      reedCount: 5,
      botanicalAccent: 'eucalyptus',
    },
    sampleTitles: [
      { name: 'Ly Matcha Nắng Sớm', tagline: 'Fresh tea & oat cream' },
      { name: 'Vườn Sung Sau Mưa', tagline: 'Green fig & white tea' },
      { name: 'Yuzu Dopamine', tagline: 'Bright Sunday boost' },
    ],
    chatLines: {
      browsing_shelf: [
        'Kệ Fresh xanh mướt mắt quá đi 🌿',
        'Lấy thêm Yuzu Nhật cho tươi tỉnh!',
      ],
      crafting_diffuser: [
        'Cắm nhánh khuynh diệp vào cổ bình siêu hợp 🪴',
        'Matcha + Trà Trắng mùi êm ru luôn!',
      ],
      admiring_showcase: [
        'Thả tim cho cả bàn trưng bày luôn ❤️',
        'Mùi nào cũng muốn mang về phòng!',
      ],
      roaming: ['Đi lấy thêm tinh dầu Cam Chanh đây 🍊'],
    },
    fsmState: 'walking_to_shelf',
    stateTimer: 6,
    targetFamily: 'fresh',
  },
  {
    participant: {
      id: 'bot_may',
      kind: 'bot',
      displayName: 'Mây Lang Thang',
      avatar: {
        skinHex: '#F9DEC9',
        outfitHex: '#FDBA74',
        hairHex: '#5C4742',
        accessory: 'star_clips',
        badgeEmoji: '🧡',
      },
      position: [4.65, 0, 0.55],
      targetPosition: [4.65, 0, 0.55],
      rotationY: Math.PI / 2,
      activity: 'admiring_showcase',
      heldNoteIds: ['cardamom', 'vanilla_bean', 'sandalwood'],
      activeDesign: {
        vesselShape: 'ceramic',
        collarStyle: 'pastel_clay',
        reedStyle: 'natural_rattan',
        reedCount: 7,
        botanicalAccent: 'dried_orange',
        customName: 'Đêm Đèn Vàng 22:00',
        tagline: 'Warm amber & vanilla hug',
      },
      bubble: null,
    },
    benchPosition: [2.75, 0, -1.15],
    benchFacingRotY: 0,
    preferredFamilies: ['amber', 'woody'],
    preferredDesign: {
      vesselShape: 'ceramic',
      collarStyle: 'pastel_clay',
      reedStyle: 'natural_rattan',
      reedCount: 7,
      botanicalAccent: 'dried_orange',
    },
    sampleTitles: [
      { name: 'Đêm Đèn Vàng 22:00', tagline: 'Golden amber & vanilla' },
      { name: 'Góc Phim Cuối Tuần', tagline: 'Cozy cardamom hug' },
      { name: 'Bình Gốm Hổ Phách', tagline: 'Slow night ritual' },
    ],
    chatLines: {
      browsing_shelf: [
        'Kệ Amber thơm ngọt ấm như tiệm bánh 🍯',
        'Hổ phách + Đàn hương là chân ái!',
      ],
      crafting_diffuser: [
        '7 que khuếch tán cho phòng khách ấm sực 🧡',
        'Kẹp lát cam khô nhìn cưng xỉu!',
      ],
      admiring_showcase: [
        'Mỗi bình một cá tính riêng luôn á ✨',
        'Workshop hôm nay đông vui ghê!',
      ],
      roaming: ['Chạy qua Bàn Trưng Bày xem thành phẩm mới ☁️'],
    },
    fsmState: 'admiring',
    stateTimer: 5,
    targetFamily: 'amber',
  },
];

function buildDropsFromIds(noteIds: string[]): FormulaDrop[] {
  const dropCounts = [3, 3, 4, 2];
  return noteIds.map((noteId, idx) => ({
    noteId,
    drops: dropCounts[idx % dropCounts.length],
  }));
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export class LocalBotPresenceService implements IPresenceService {
  private bots: BotProfile[] = [];
  private timer: ReturnType<typeof setInterval> | null = null;
  private replyTimeout: ReturnType<typeof setTimeout> | null = null;
  private onSnapshot: ((snapshot: PresenceSnapshot) => void) | null = null;
  private lastTickMs = Date.now();
  private creationSeq = 1;
  private chatSeq = 1;
  private pendingChatMessages: WorkshopChatMessage[] = [];

  constructor() {
    this.resetBots();
  }

  private resetBots() {
    this.bots = INITIAL_BOT_PROFILES.map((bp) => {
      const [sx, sz] = resolveObstacleCollision(
        bp.participant.position[0],
        bp.participant.position[2]
      );
      const [tx, tz] = resolveObstacleCollision(
        bp.participant.targetPosition[0],
        bp.participant.targetPosition[2]
      );
      const pos: [number, number, number] = [sx, 0, sz];
      const target: [number, number, number] = [tx, 0, tz];

      motionBridge.bots[bp.participant.id] = {
        position: [...pos],
        targetPosition: [...target],
        rotationY: bp.participant.rotationY,
      };
      return {
        ...bp,
        waypoints:
          Math.hypot(tx - sx, tz - sz) > 0.1
            ? findWalkPath(sx, sz, tx, tz)
            : [],
        participant: {
          ...bp.participant,
          position: pos,
          targetPosition: target,
          heldNoteIds: [...bp.participant.heldNoteIds],
          activeDesign: { ...bp.participant.activeDesign },
          bubble: null,
        },
        preferredFamilies: [...bp.preferredFamilies],
        preferredDesign: { ...bp.preferredDesign },
        sampleTitles: [...bp.sampleTitles],
      };
    });
  }

  private assignBotDestination(bot: BotProfile, goalX: number, goalZ: number) {
    const [safeX, safeZ] = resolveObstacleCollision(goalX, goalZ);
    bot.participant.targetPosition = [safeX, 0, safeZ];
    bot.waypoints = findWalkPath(
      bot.participant.position[0],
      bot.participant.position[2],
      safeX,
      safeZ
    );
  }

  private createChatMessage(
    sender: {
      id: string;
      name: string;
      kind: 'local' | 'bot' | 'system';
      colorHex?: string;
      emoji?: string;
    },
    text: string,
    linkedDiffuser?: CraftedDiffuser
  ): WorkshopChatMessage {
    return {
      id: `chat_${Date.now()}_${this.chatSeq++}`,
      senderId: sender.id,
      senderName: sender.name,
      senderKind: sender.kind,
      avatarColorHex: sender.colorHex,
      badgeEmoji: sender.emoji,
      text,
      timestamp: Date.now(),
      linkedDiffuserId: linkedDiffuser?.id,
      linkedDiffuserName: linkedDiffuser?.design.customName,
    };
  }

  getParticipants(): WorkshopParticipant[] {
    return this.bots.map((b) => ({
      ...b.participant,
      position: [...b.participant.position] as [number, number, number],
      targetPosition: [...b.participant.targetPosition] as [number, number, number],
      heldNoteIds: [...b.participant.heldNoteIds],
      activeDesign: { ...b.participant.activeDesign },
      bubble: null,
    }));
  }

  getInitialChatMessages(): WorkshopChatMessage[] {
    const now = Date.now();
    return [
      {
        id: 'seed_chat_sys',
        senderId: 'system',
        senderName: 'Studio Host',
        senderKind: 'system',
        badgeEmoji: '🫧',
        text: 'Chào mừng bạn đến Workshop Tinh Dầu Tán Hương! Dạo quanh kệ hoặc bấm phím E khi đứng gần bàn nhé.',
        timestamp: now - 180_000,
      },
      {
        id: 'seed_chat_linh',
        senderId: 'bot_linh_dan',
        senderName: 'Linh Đan',
        senderKind: 'bot',
        avatarColorHex: '#F9A8D4',
        badgeEmoji: '🌸',
        text: 'Mình vừa pha bình "Sáng Chủ Nhật Ban Công" với Hoa Lê + Xạ Hương Trắng nè 🌸',
        timestamp: now - 110_000,
        linkedDiffuserId: 'seed_diffuser_bot_linh_dan',
        linkedDiffuserName: 'Sáng Chủ Nhật Ban Công',
      },
      {
        id: 'seed_chat_khoi',
        senderId: 'bot_minh_khoi',
        senderName: 'Minh Khôi',
        senderKind: 'bot',
        avatarColorHex: '#A78BFA',
        badgeEmoji: '🪵',
        text: 'Ai thích vibe đọc sách ngày mưa thì thử Gỗ Tuyết Tùng + Mưa Đầu Mùa đi, cuốn xỉu 🎧',
        timestamp: now - 45_000,
        linkedDiffuserId: 'seed_diffuser_bot_minh_khoi',
        linkedDiffuserName: 'Thư Viện Ngày Mưa',
      },
    ];
  }

  getInitialShowcaseItems(): CraftedDiffuser[] {
    const seeded: CraftedDiffuser[] = [];
    const baseTime = Date.now() - 1000 * 60 * 12;

    const specs: { botIdx: number; noteIds: string[]; challengeId: string; likes: number }[] = [
      {
        botIdx: 0,
        noteIds: ['peony', 'pear_blossom', 'white_musk'],
        challengeId: 'sunday_matcha',
        likes: 9,
      },
      {
        botIdx: 1,
        noteIds: ['petrichor', 'old_books', 'cedarwood'],
        challengeId: 'rainy_reading',
        likes: 12,
      },
      {
        botIdx: 2,
        noteIds: ['yuzu', 'white_tea', 'matcha_cream', 'sandalwood'],
        challengeId: 'sunday_matcha',
        likes: 14,
      },
      {
        botIdx: 3,
        noteIds: ['cardamom', 'golden_amber', 'vanilla_bean'],
        challengeId: 'cozy_movie_night',
        likes: 11,
      },
    ];

    for (const spec of specs) {
      const bot = this.bots[spec.botIdx];
      const drops = buildDropsFromIds(spec.noteIds);
      const title = bot.sampleTitles[0];
      const design: DiffuserDesign = {
        ...bot.preferredDesign,
        customName: title.name,
        tagline: title.tagline,
      };
      const evaluation = evaluateBlend(drops, design);
      const challenge = WORKSHOP_CHALLENGES.find((c) => c.id === spec.challengeId);
      const challengeScore = challenge
        ? scoreChallengeSubmission(evaluation, drops, design, challenge).score
        : undefined;

      const diffuser: CraftedDiffuser = {
        id: `seed_diffuser_${bot.participant.id}`,
        creatorId: bot.participant.id,
        creatorName: bot.participant.displayName,
        creatorKind: 'bot',
        creatorEmoji: bot.participant.avatar.badgeEmoji,
        createdAt: baseTime + spec.botIdx * 90_000,
        drops,
        design,
        evaluation,
        challengeId: spec.challengeId,
        challengeScore,
        likes: spec.likes,
      };
      bot.participant.latestDiffuserId = diffuser.id;
      seeded.push(diffuser);
    }

    return seeded;
  }

  start(onSnapshot: (snapshot: PresenceSnapshot) => void, shouldTick?: () => boolean) {
    this.onSnapshot = onSnapshot;
    this.lastTickMs = Date.now();
    if (this.timer) clearInterval(this.timer);
    this.timer = setInterval(() => {
      const now = Date.now();
      if (shouldTick && !shouldTick()) {
        this.lastTickMs = now;
        return;
      }
      const dt = Math.min(0.25, (now - this.lastTickMs) / 1000);
      this.lastTickMs = now;

      const prevActivities = this.bots.map((b) => b.participant.activity);
      const newCreations = this.stepSimulation(dt, now);
      const newChatMessages = this.pendingChatMessages.splice(0);
      const activityChanged = this.bots.some(
        (b, idx) => b.participant.activity !== prevActivities[idx]
      );

      if (
        this.onSnapshot &&
        (newCreations.length > 0 || newChatMessages.length > 0 || activityChanged)
      ) {
        this.onSnapshot({
          participants: this.getParticipants(),
          newCreations,
          newChatMessages,
        });
      }
    }, 50);
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.replyTimeout) {
      clearTimeout(this.replyTimeout);
      this.replyTimeout = null;
    }
    this.onSnapshot = null;
  }

  updateLocalTransform(_position: [number, number, number], _rotationY: number) {
    // Hook for future WebSocket / Realtime sync
  }

  updateLocalActivity(
    _activity: ParticipantActivity,
    _heldNoteIds: string[],
    _activeDesign: DiffuserDesign
  ) {
    // Hook for future WebSocket / Realtime sync
  }

  publishCreation(_diffuser: CraftedDiffuser) {
    // Hook for future WebSocket / Realtime sync
  }

  sendPlayerCelebrationReaction(diffuser: CraftedDiffuser) {
    const reactions = [
      `Bình "${diffuser.design.customName}" của bạn thơm xỉu luôn á! ✨`,
      `Đỉnh quá! ${diffuser.evaluation.harmonyLabelVi.split('(')[0].trim()} chuẩn gu 😍`,
      `Mùi này cực hợp vibe ${diffuser.evaluation.archetype.titleVi}!`,
    ];

    const reactingBot = this.bots[this.creationSeq % this.bots.length];
    const msg = this.createChatMessage(
      {
        id: reactingBot.participant.id,
        name: reactingBot.participant.displayName,
        kind: 'bot',
        colorHex: reactingBot.participant.avatar.outfitHex,
        emoji: reactingBot.participant.avatar.badgeEmoji,
      },
      reactions[this.creationSeq % reactions.length],
      diffuser
    );

    if (this.onSnapshot) {
      this.onSnapshot({
        participants: this.getParticipants(),
        newCreations: [],
        newChatMessages: [msg],
      });
    } else {
      this.pendingChatMessages.push(msg);
    }
  }

  handlePlayerChatMessage(_playerName: string, text: string): WorkshopChatMessage | null {
    const trimmed = text.trim();
    if (!trimmed) return null;

    const lower = trimmed.toLowerCase();
    const bot = pickRandom(this.bots);
    let reply = '';

    if (lower.includes('mưa') || lower.includes('rain')) {
      reply = 'Mùi ngày mưa cứ phối Petrichor + Tuyết Tùng + Xạ Hương Trắng là chill hết nấc 🌧️';
    } else if (lower.includes('ngủ') || lower.includes('relax') || lower.includes('chill')) {
      reply = 'Phòng ngủ thì Oải Hương Pháp + Hoa Bông Sạch + 5 que mây dịu cực kỳ 💜';
    } else if (lower.includes('matcha') || lower.includes('trà') || lower.includes('tươi')) {
      reply = 'Team Trà Trắng & Matcha Sương Sớm đây rồi! Nhớ thêm 1–2 giọt Yuzu cho sáng mùi nha 🧋';
    } else if (lower.includes('hi') || lower.includes('hello') || lower.includes('chào')) {
      reply = 'Chào bạn nha! Hôm nay tụi mình đang thử nhiều công thức Reed Diffuser xinh lắm ✨';
    } else {
      const generic = [
        'Chuẩn gu Gen Z luôn! Bạn nhớ check Vòng Tròn Mùi Hương để cân 3 tầng Top–Heart–Base nha ✨',
        'Thích bình nào trên Bàn Trưng Bày cứ bấm "Ngửi Thử" hoặc Remix công thức nè 🫧',
        'Mình vừa ngắm bình tán hương trên bàn pha chế của bạn, phối màu cưng xỉu 😍',
      ];
      reply = pickRandom(generic);
    }

    const replyMsg = this.createChatMessage(
      {
        id: bot.participant.id,
        name: bot.participant.displayName,
        kind: 'bot',
        colorHex: bot.participant.avatar.outfitHex,
        emoji: bot.participant.avatar.badgeEmoji,
      },
      reply
    );

    if (this.onSnapshot) {
      if (this.replyTimeout) clearTimeout(this.replyTimeout);
      this.replyTimeout = setTimeout(() => {
        this.onSnapshot?.({
          participants: this.getParticipants(),
          newCreations: [],
          newChatMessages: [replyMsg],
        });
      }, 900);
    }

    return replyMsg;
  }

  craftBotDiffuser(
    botId: string,
    customDrops?: FormulaDrop[],
    challengeId?: string
  ): CraftedDiffuser | null {
    const bot = this.bots.find((b) => b.participant.id === botId);
    if (!bot) return null;

    const drops =
      customDrops ?? this.generateBalancedDropsForBot(bot.preferredFamilies);

    const title = pickRandom(bot.sampleTitles);
    const design: DiffuserDesign = {
      ...bot.preferredDesign,
      customName: title.name,
      tagline: title.tagline,
    };

    const evaluation = evaluateBlend(drops, design);
    const pickedChallenge = challengeId
      ? WORKSHOP_CHALLENGES.find((c) => c.id === challengeId)
      : pickRandom(WORKSHOP_CHALLENGES);

    const challengeScore = pickedChallenge
      ? scoreChallengeSubmission(evaluation, drops, design, pickedChallenge).score
      : undefined;

    const id = `bot_diff_${bot.participant.id}_${this.creationSeq++}`;
    bot.participant.latestDiffuserId = id;
    bot.participant.activeDesign = design;
    bot.participant.heldNoteIds = drops.map((d) => d.noteId);

    return {
      id,
      creatorId: bot.participant.id,
      creatorName: bot.participant.displayName,
      creatorKind: 'bot',
      creatorEmoji: bot.participant.avatar.badgeEmoji,
      createdAt: Date.now(),
      drops,
      design,
      evaluation,
      challengeId: pickedChallenge?.id,
      challengeScore,
      likes: 1 + Math.floor(Math.random() * 5),
    };
  }

  private generateBalancedDropsForBot(families: MainFamily[]): FormulaDrop[] {
    const pool = SCENT_NOTES.filter((n) => families.includes(n.family));
    const topPool = pool.filter((n) => n.layer === 'top');
    const heartPool = pool.filter((n) => n.layer === 'heart');
    const basePool = SCENT_NOTES.filter((n) => n.layer === 'base');

    const top = pickRandom(
      topPool.length ? topPool : SCENT_NOTES.filter((n) => n.layer === 'top')
    );
    const heart = pickRandom(
      heartPool.length ? heartPool : SCENT_NOTES.filter((n) => n.layer === 'heart')
    );
    const base = pickRandom(basePool);

    const uniqueIds = Array.from(new Set([top.id, heart.id, base.id]));
    return buildDropsFromIds(uniqueIds);
  }

  stepSimulation(dtSeconds: number, _nowMs = Date.now()): CraftedDiffuser[] {
    const newCreations: CraftedDiffuser[] = [];
    const speed = 1.65;

    for (const bot of this.bots) {
      const p = bot.participant;

      // Follow collision-free A* waypoints
      if (bot.waypoints.length > 0) {
        const nextWp = bot.waypoints[0];
        let dx = nextWp[0] - p.position[0];
        let dz = nextWp[1] - p.position[2];
        const dist = Math.hypot(dx, dz);

        if (dist <= 0.14) {
          bot.waypoints.shift();
        } else {
          const step = Math.min(dist, speed * dtSeconds);
          let nx = p.position[0] + (dx / dist) * step;
          let nz = p.position[2] + (dz / dist) * step;

          // Gentle bot-to-bot separation so bots don't stack on top of each other
          for (const other of this.bots) {
            if (other.participant.id === p.id) continue;
            const sx = nx - other.participant.position[0];
            const sz = nz - other.participant.position[2];
            const sep = Math.hypot(sx, sz);
            if (sep > 0.001 && sep < 0.58) {
              const push = ((0.58 - sep) / sep) * 0.45 * dtSeconds * 4;
              nx += sx * push;
              nz += sz * push;
            }
          }

          const [safeX, safeZ] = resolveObstacleCollision(nx, nz);
          p.position[0] = safeX;
          p.position[2] = safeZ;
          p.rotationY = Math.atan2(dx, dz);

          motionBridge.bots[p.id] = {
            position: [...p.position],
            targetPosition: [...p.targetPosition],
            rotationY: p.rotationY,
          };
          continue;
        }
      }

      bot.stateTimer -= dtSeconds;
      if (bot.stateTimer > 0) {
        motionBridge.bots[p.id] = {
          position: [...p.position],
          targetPosition: [...p.position],
          rotationY: p.rotationY,
        };
        continue;
      }

      // Advance FSM
      if (bot.fsmState === 'walking_to_shelf') {
        bot.fsmState = 'picking_oils';
        p.activity = 'browsing_shelf';
        p.rotationY = Math.PI;
        bot.stateTimer = 4.5 + Math.random() * 3;
        if (Math.random() < 0.45) {
          this.pendingChatMessages.push(
            this.createChatMessage(
              {
                id: p.id,
                name: p.displayName,
                kind: 'bot',
                colorHex: p.avatar.outfitHex,
                emoji: p.avatar.badgeEmoji,
              },
              pickRandom(bot.chatLines.browsing_shelf)
            )
          );
        }
      } else if (bot.fsmState === 'picking_oils') {
        const drops = this.generateBalancedDropsForBot(bot.preferredFamilies);
        p.heldNoteIds = drops.map((d) => d.noteId);
        bot.fsmState = 'walking_to_bench';
        p.activity = 'roaming';
        this.assignBotDestination(bot, bot.benchPosition[0], bot.benchPosition[2]);
        bot.stateTimer = 1.2;
      } else if (bot.fsmState === 'walking_to_bench') {
        bot.fsmState = 'crafting';
        p.activity = 'crafting_diffuser';
        p.rotationY = bot.benchFacingRotY;
        bot.stateTimer = 6 + Math.random() * 3.5;
        if (Math.random() < 0.55) {
          this.pendingChatMessages.push(
            this.createChatMessage(
              {
                id: p.id,
                name: p.displayName,
                kind: 'bot',
                colorHex: p.avatar.outfitHex,
                emoji: p.avatar.badgeEmoji,
              },
              pickRandom(bot.chatLines.crafting_diffuser)
            )
          );
        }
      } else if (bot.fsmState === 'crafting') {
        const created = this.craftBotDiffuser(bot.participant.id);
        if (created) {
          newCreations.push(created);
          this.pendingChatMessages.push(
            this.createChatMessage(
              {
                id: p.id,
                name: p.displayName,
                kind: 'bot',
                colorHex: p.avatar.outfitHex,
                emoji: p.avatar.badgeEmoji,
              },
              `Mình vừa đặt bình "${created.design.customName}" lên Bàn Trưng Bày nè ✨`,
              created
            )
          );
        }

        bot.fsmState = 'walking_to_showcase';
        p.activity = 'roaming';
        const spot = pickRandom(SHOWCASE_SPOTS);
        this.assignBotDestination(bot, spot[0], spot[2]);
        bot.stateTimer = 1.2;
      } else if (bot.fsmState === 'walking_to_showcase') {
        bot.fsmState = 'admiring';
        p.activity = 'admiring_showcase';
        p.rotationY = p.position[2] > 2.0 ? Math.PI : Math.PI / 2;
        bot.stateTimer = 5 + Math.random() * 3;
        if (Math.random() < 0.45) {
          this.pendingChatMessages.push(
            this.createChatMessage(
              {
                id: p.id,
                name: p.displayName,
                kind: 'bot',
                colorHex: p.avatar.outfitHex,
                emoji: p.avatar.badgeEmoji,
              },
              pickRandom(bot.chatLines.admiring_showcase)
            )
          );
        }
      } else {
        bot.targetFamily = pickRandom(bot.preferredFamilies);
        const shelfX = MAIN_FAMILY_MAP[bot.targetFamily].shelfX + (Math.random() - 0.5) * 1.0;
        bot.fsmState = 'walking_to_shelf';
        p.activity = 'roaming';
        this.assignBotDestination(bot, shelfX, -3.15);
        bot.stateTimer = 1.0;
      }

      motionBridge.bots[p.id] = {
        position: [...p.position],
        targetPosition: [...p.targetPosition],
        rotationY: p.rotationY,
      };
    }

    return newCreations;
  }
}

export const defaultDiffuserStarter = createDefaultDiffuserDesign;
