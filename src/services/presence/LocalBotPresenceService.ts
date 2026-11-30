import { WORKSHOP_CHALLENGES } from '../../data/challenges';
import { SCENT_NOTES } from '../../data/scentNotes';
import { MAIN_FAMILY_MAP } from '../../data/wheelConfig';
import { createDefaultDiffuserDesign, evaluateBlend, scoreChallengeSubmission } from '../../engine/fragranceEngine';
import { CraftedDiffuser, DiffuserDesign, FormulaDrop, MainFamily } from '../../types/fragrance';
import { ParticipantActivity, WorkshopParticipant } from '../../types/participant';
import { IPresenceService, PresenceSnapshot } from './PresenceService';

interface BotProfile {
  participant: WorkshopParticipant;
  benchPosition: [number, number, number];
  preferredFamilies: MainFamily[];
  preferredDesign: Omit<DiffuserDesign, 'customName' | 'tagline'>;
  sampleTitles: { name: string; tagline: string }[];
  chatLines: Record<ParticipantActivity, string[]>;
  fsmState: 'walking_to_shelf' | 'picking_oils' | 'walking_to_bench' | 'crafting' | 'walking_to_showcase' | 'admiring';
  stateTimer: number;
  targetFamily: MainFamily;
}

const SHOWCASE_SPOTS: [number, number, number][] = [
  [3.6, 0, 1.3],
  [4.3, 0, 2.5],
  [3.4, 0, 3.0],
  [5.4, 0, 2.2],
];

const INITIAL_BOT_PROFILES: BotProfile[] = [
  {
    participant: {
      id: 'bot_linh_dan',
      kind: 'bot',
      displayName: 'Linh Đan ✨',
      avatar: {
        skinHex: '#FDE4CF',
        outfitHex: '#F9A8D4',
        hairHex: '#3B2F4A',
        accessory: 'beret',
        badgeEmoji: '🌸',
      },
      position: [-3.4, 0, -2.0],
      targetPosition: [-3.4, 0, -2.0],
      rotationY: 0,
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
      bubble: { text: 'Hoa lê + Xạ hương trắng thơm xỉu 🌸', emoji: '✨', expiresAt: 0 },
    },
    benchPosition: [-2.8, 0, 1.6],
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
      browsing_shelf: ['Lấy thử Hoa Lê Trắng nha 🌸', 'Nhánh Hoa Tươi hôm nay xinh ghê!'],
      crafting_diffuser: ['Nhỏ thêm 2 giọt Xạ hương giữ mùi lâu ✨', 'Cắm que uốn lượn nhìn nghệ xỉu!'],
      admiring_showcase: ['Mùi trên bàn trưng bày cuốn ghê 😍', 'Bình này đặt phòng ngủ hết bài!'],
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
      displayName: 'Minh Khôi 🎧',
      avatar: {
        skinHex: '#F7D9C4',
        outfitHex: '#A78BFA',
        hairHex: '#1F1A2E',
        accessory: 'headphones',
        badgeEmoji: '🪵',
      },
      position: [1.6, 0, 2.2],
      targetPosition: [1.6, 0, 2.2],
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
      bubble: { text: 'Gỗ tuyết tùng + Mưa đầu mùa chill phết 🎧', emoji: '🪵', expiresAt: 0 },
    },
    benchPosition: [1.8, 0, 2.1],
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
      browsing_shelf: ['Tìm Gỗ Khô & Sách Cũ để deep work 📖', 'Mưa đầu mùa hợp phối với Tuyết tùng lắm!'],
      crafting_diffuser: ['Bàn học dùng 3 que đen là chuẩn tinh tế 🎧', 'Độ hòa quyện Tam giác cân bằng luôn nè!'],
      admiring_showcase: ['Ai vừa pha mùi Matcha thơm vậy ta?', 'Thử ngửi tầng Base của bình này xem!'],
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
      displayName: 'Bơ Thực Vật 🥑',
      avatar: {
        skinHex: '#FCE2C8',
        outfitHex: '#86EFAC',
        hairHex: '#4A3728',
        accessory: 'sprout',
        badgeEmoji: '🧋',
      },
      position: [-4.6, 0, 1.2],
      targetPosition: [-5.2, 0, -2.0],
      rotationY: 0,
      activity: 'browsing_shelf',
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
      bubble: { text: 'Team Trà Trắng + Matcha điểm danh 🧋', emoji: '🌿', expiresAt: 0 },
    },
    benchPosition: [-2.4, 0, -0.2],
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
      browsing_shelf: ['Kệ Fresh xanh mướt mắt quá đi 🌿', 'Lấy thêm Yuzu Nhật cho tươi tỉnh!'],
      crafting_diffuser: ['Cắm nhánh khuynh diệp vào cổ bình siêu hợp 🪴', 'Matcha + Trà Trắng mùi êm ru luôn!'],
      admiring_showcase: ['Thả tim cho cả bàn trưng bày luôn ❤️', 'Mùi nào cũng muốn mang về phòng!'],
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
      displayName: 'Mây Lang Thang ☁️',
      avatar: {
        skinHex: '#F9DEC9',
        outfitHex: '#FDBA74',
        hairHex: '#5C4742',
        accessory: 'star_clips',
        badgeEmoji: '🧡',
      },
      position: [4.2, 0, 1.1],
      targetPosition: [4.2, 0, 1.1],
      rotationY: -0.6,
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
      bubble: { text: 'Đang ngửi thử bình tán hương mới trên kệ nè ✨', emoji: '☁️', expiresAt: 0 },
    },
    benchPosition: [0.2, 0, 2.7],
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
      browsing_shelf: ['Kệ Amber thơm ngọt ấm như tiệm bánh 🍯', 'Hổ phách + Đàn hương là chân ái!'],
      crafting_diffuser: ['7 que khuếch tán cho phòng khách ấm sực 🧡', 'Kẹp lát cam khô nhìn cưng xỉu!'],
      admiring_showcase: ['Mỗi bình một cá tính riêng luôn á ✨', 'Workshop hôm nay đông vui ghê!'],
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
  private onSnapshot: ((snapshot: PresenceSnapshot) => void) | null = null;
  private lastTickMs = Date.now();
  private creationSeq = 1;

  constructor() {
    this.resetBots();
  }

  private resetBots() {
    const now = Date.now();
    this.bots = INITIAL_BOT_PROFILES.map((bp, idx) => ({
      ...bp,
      participant: {
        ...bp.participant,
        position: [...bp.participant.position] as [number, number, number],
        targetPosition: [...bp.participant.targetPosition] as [number, number, number],
        heldNoteIds: [...bp.participant.heldNoteIds],
        activeDesign: { ...bp.participant.activeDesign },
        bubble: bp.participant.bubble
          ? { ...bp.participant.bubble, expiresAt: now + 5500 + idx * 1400 }
          : null,
      },
      preferredFamilies: [...bp.preferredFamilies],
      preferredDesign: { ...bp.preferredDesign },
      sampleTitles: [...bp.sampleTitles],
    }));
  }

  getParticipants(): WorkshopParticipant[] {
    return this.bots.map((b) => ({
      ...b.participant,
      position: [...b.participant.position] as [number, number, number],
      targetPosition: [...b.participant.targetPosition] as [number, number, number],
      heldNoteIds: [...b.participant.heldNoteIds],
      activeDesign: { ...b.participant.activeDesign },
      bubble: b.participant.bubble ? { ...b.participant.bubble } : null,
    }));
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

  start(onSnapshot: (snapshot: PresenceSnapshot) => void) {
    this.onSnapshot = onSnapshot;
    this.lastTickMs = Date.now();
    if (this.timer) clearInterval(this.timer);
    this.timer = setInterval(() => {
      const now = Date.now();
      const dt = Math.min(0.25, (now - this.lastTickMs) / 1000);
      this.lastTickMs = now;
      const newCreations = this.stepSimulation(dt, now);
      if (this.onSnapshot) {
        this.onSnapshot({
          participants: this.getParticipants(),
          newCreations,
        });
      }
    }, 100);
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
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
    const now = Date.now();
    const reactions = [
      `Bình "${diffuser.design.customName}" của bạn thơm xỉu! ✨`,
      `Đỉnh quá! ${diffuser.evaluation.harmonyLabelVi.split('(')[0].trim()} luôn 😍`,
      `Mùi này cực hợp vibe ${diffuser.evaluation.archetype.titleVi}!`,
      `Xin công thức bình tán hương này với nha ❤️`,
    ];

    // Have 2 bots react naturally staggered
    this.bots.slice(0, 2).forEach((bot, idx) => {
      bot.participant.bubble = {
        text: reactions[(idx + this.creationSeq) % reactions.length],
        emoji: idx === 0 ? '👏' : '❤️',
        expiresAt: now + 5200 + idx * 900,
      };
    });

    if (this.onSnapshot) {
      this.onSnapshot({
        participants: this.getParticipants(),
        newCreations: [],
      });
    }
  }

  craftBotDiffuser(
    botId: string,
    customDrops?: FormulaDrop[],
    challengeId?: string
  ): CraftedDiffuser | null {
    const bot = this.bots.find((b) => b.participant.id === botId);
    if (!bot) return null;

    const drops =
      customDrops ??
      this.generateBalancedDropsForBot(bot.preferredFamilies);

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

    const top = pickRandom(topPool.length ? topPool : SCENT_NOTES.filter((n) => n.layer === 'top'));
    const heart = pickRandom(
      heartPool.length ? heartPool : SCENT_NOTES.filter((n) => n.layer === 'heart')
    );
    const base = pickRandom(basePool);

    const uniqueIds = Array.from(new Set([top.id, heart.id, base.id]));
    return buildDropsFromIds(uniqueIds);
  }

  stepSimulation(dtSeconds: number, nowMs = Date.now()): CraftedDiffuser[] {
    const newCreations: CraftedDiffuser[] = [];
    const speed = 1.65;

    for (const bot of this.bots) {
      const p = bot.participant;

      if (p.bubble && nowMs > p.bubble.expiresAt) {
        p.bubble = null;
      }

      // Move smoothly toward targetPosition
      const dx = p.targetPosition[0] - p.position[0];
      const dz = p.targetPosition[2] - p.position[2];
      const dist = Math.hypot(dx, dz);

      if (dist > 0.08) {
        const step = Math.min(dist, speed * dtSeconds);
        p.position[0] += (dx / dist) * step;
        p.position[2] += (dz / dist) * step;
        p.rotationY = Math.atan2(dx, dz);
        continue;
      }

      bot.stateTimer -= dtSeconds;
      if (bot.stateTimer > 0) continue;

      // Advance FSM
      if (bot.fsmState === 'walking_to_shelf') {
        bot.fsmState = 'picking_oils';
        p.activity = 'browsing_shelf';
        p.rotationY = Math.PI; // face back wall shelf
        bot.stateTimer = 4 + Math.random() * 3;
        if (Math.random() < 0.75) {
          p.bubble = {
            text: pickRandom(bot.chatLines.browsing_shelf),
            emoji: p.avatar.badgeEmoji,
            expiresAt: nowMs + 4200,
          };
        }
      } else if (bot.fsmState === 'picking_oils') {
        const drops = this.generateBalancedDropsForBot(bot.preferredFamilies);
        p.heldNoteIds = drops.map((d) => d.noteId);
        bot.fsmState = 'walking_to_bench';
        p.activity = 'roaming';
        p.targetPosition = [...bot.benchPosition] as [number, number, number];
        bot.stateTimer = 1.5;
      } else if (bot.fsmState === 'walking_to_bench') {
        bot.fsmState = 'crafting';
        p.activity = 'crafting_diffuser';
        p.rotationY = 0;
        bot.stateTimer = 5.5 + Math.random() * 3.5;
        p.bubble = {
          text: pickRandom(bot.chatLines.crafting_diffuser),
          emoji: '🧪',
          expiresAt: nowMs + 4500,
        };
      } else if (bot.fsmState === 'crafting') {
        const created = this.craftBotDiffuser(bot.participant.id);
        if (created) newCreations.push(created);

        bot.fsmState = 'walking_to_showcase';
        p.activity = 'roaming';
        p.targetPosition = [...pickRandom(SHOWCASE_SPOTS)] as [number, number, number];
        bot.stateTimer = 1.2;
      } else if (bot.fsmState === 'walking_to_showcase') {
        bot.fsmState = 'admiring';
        p.activity = 'admiring_showcase';
        p.rotationY = Math.PI / 2;
        bot.stateTimer = 4.5 + Math.random() * 3;
        p.bubble = {
          text: pickRandom(bot.chatLines.admiring_showcase),
          emoji: '✨',
          expiresAt: nowMs + 4200,
        };
      } else {
        // admiring -> go pick new oils from a preferred shelf bay
        bot.targetFamily = pickRandom(bot.preferredFamilies);
        const shelfX = MAIN_FAMILY_MAP[bot.targetFamily].shelfX + (Math.random() - 0.5) * 1.0;
        bot.fsmState = 'walking_to_shelf';
        p.activity = 'roaming';
        p.targetPosition = [shelfX, 0, -2.0];
        bot.stateTimer = 1.0;
      }
    }

    return newCreations;
  }
}

export const defaultDiffuserStarter = createDefaultDiffuserDesign;
