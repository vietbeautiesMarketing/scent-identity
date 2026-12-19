import { describeTwistVi, isTwistSatisfied } from './dailyOrder';
import { SCENT_ARCHETYPES } from '../data/archetypes';
import { SCENT_NOTE_MAP } from '../data/scentNotes';
import { WHEEL_SUBFAMILY_MAP } from '../data/wheelConfig';
import {
  BlendEvaluation,
  DiffuserDesign,
  FormulaDrop,
  HarmonyType,
  MainFamily,
  ReedCount,
  ScentArchetype,
  VibeKey,
  WorkshopChallenge,
} from '../types/fragrance';

const ALL_VIBES: VibeKey[] = ['cozy', 'fresh', 'focus', 'romantic', 'zen', 'playful'];

export function createDefaultDiffuserDesign(): DiffuserDesign {
  return {
    vesselShape: 'apothecary',
    collarStyle: 'oak',
    reedStyle: 'natural_rattan',
    reedCount: 5,
    botanicalAccent: 'none',
    customName: '',
    tagline: 'Hand-blended in Scent Identity Studio',
  };
}

/**
 * Shortest circular distance on the 12-segment Fragrance Wheel (0..6 steps).
 */
export function wheelDistance(segA: number, segB: number): number {
  const diff = Math.abs(((segA % 12) + 12) % 12 - (((segB % 12) + 12) % 12));
  return Math.min(diff, 12 - diff);
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

/**
 * Blends essential oil colors weighted by drops for the diffuser liquid & aura card.
 */
export function blendColorsHex(drops: FormulaDrop[]): {
  primary: string;
  secondary: string;
} {
  const valid = drops
    .map((d) => ({ drop: d, note: SCENT_NOTE_MAP[d.noteId] }))
    .filter((x) => x.note && x.drop.drops > 0);

  if (valid.length === 0) {
    return { primary: '#FDE68A', secondary: '#DDD6FE' };
  }

  let totalWeight = 0;
  let r = 0;
  let g = 0;
  let b = 0;

  for (const { drop, note } of valid) {
    const [nr, ng, nb] = hexToRgb(note.colorHex);
    r += nr * drop.drops;
    g += ng * drop.drops;
    b += nb * drop.drops;
    totalWeight += drop.drops;
  }

  const primary = rgbToHex(r / totalWeight, g / totalWeight, b / totalWeight);

  // Secondary color takes the second strongest note or a softened tint of primary
  const sorted = [...valid].sort((a, bItem) => bItem.drop.drops - a.drop.drops);
  const secondaryNote = sorted[1]?.note ?? sorted[0].note;
  const [sr, sg, sb] = hexToRgb(secondaryNote.colorHex);
  // Soften toward warm studio cream for pastel aesthetics
  const secondary = rgbToHex(sr * 0.78 + 250 * 0.22, sg * 0.78 + 246 * 0.22, sb * 0.78 + 240 * 0.22);

  return { primary, secondary };
}

export interface HarmonyAnalysis {
  harmonyType: HarmonyType;
  harmonyScore: number;
  harmonyLabelVi: string;
  harmonyDescVi: string;
}

export function analyzeHarmony(drops: FormulaDrop[]): HarmonyAnalysis {
  const activeNotes = drops
    .filter((d) => d.drops > 0 && SCENT_NOTE_MAP[d.noteId])
    .map((d) => SCENT_NOTE_MAP[d.noteId]);

  if (activeNotes.length === 0) {
    return {
      harmonyType: 'monochromatic',
      harmonyScore: 0,
      harmonyLabelVi: 'Chưa Có Nốt Hương',
      harmonyDescVi:
        'Hãy chọn tối đa 3 lọ tinh dầu và nhỏ từng giọt vào bình để bắt đầu phối hương.',
    };
  }

  const segments = Array.from(
    new Set(activeNotes.map((n) => WHEEL_SUBFAMILY_MAP[n.subfamily].segmentIndex))
  );

  if (segments.length === 1) {
    return {
      harmonyType: 'monochromatic',
      harmonyScore: activeNotes.length === 1 ? 74 : 84,
      harmonyLabelVi: 'Đơn Sắc Thuần Khiết (Monochromatic)',
      harmonyDescVi:
        'Các nốt nằm cùng một nhánh trên Vòng tròn mùi hương — cực kỳ sạch, dễ chịu và an toàn cho mọi không gian.',
    };
  }

  const pairwiseDistances: number[] = [];
  for (let i = 0; i < segments.length; i++) {
    for (let j = i + 1; j < segments.length; j++) {
      pairwiseDistances.push(wheelDistance(segments[i], segments[j]));
    }
  }

  const maxDist = Math.max(...pairwiseDistances);
  const minDist = Math.min(...pairwiseDistances);

  // Analogous: all chosen segments sit within 3 steps (<= 90 deg arc)
  if (maxDist <= 3) {
    const score = maxDist <= 2 ? 95 : 90;
    return {
      harmonyType: 'analogous',
      harmonyScore: score,
      harmonyLabelVi: 'Hòa Quyện Liền Kề (Analogous)',
      harmonyDescVi:
        'Các nhánh hương đứng sát cạnh nhau trên vòng tròn, chuyển tầng mượt mà như một bản phối lo-fi êm ái.',
    };
  }

  // Triadic: 3+ segments with spaced intervals (~3..5 steps apart)
  const hasTriadicSpread =
    segments.length >= 3 &&
    pairwiseDistances.filter((d) => d >= 3 && d <= 5).length >= 2 &&
    minDist >= 2;
  if (hasTriadicSpread) {
    return {
      harmonyType: 'triadic',
      harmonyScore: 93,
      harmonyLabelVi: 'Tam Giác Cân Bằng (Triadic)',
      harmonyDescVi:
        'Ba vùng hương cách đều tạo cấu trúc đa tầng chuyên nghiệp: vừa tươi mở đầu, vừa có chiều sâu lưu hương.',
    };
  }

  // Complementary: opposite ends of the wheel (distance 5 or 6)
  const hasOpposite = pairwiseDistances.some((d) => d >= 5);
  if (hasOpposite) {
    const hasBridge = segments.length >= 3 && minDist <= 3;
    return {
      harmonyType: 'complementary',
      harmonyScore: hasBridge ? 92 : 85,
      harmonyLabelVi: 'Tương Phản Cá Tính (Complementary)',
      harmonyDescVi: hasBridge
        ? 'Sự đối lập đầy thu hút giữa hai đầu vòng tròn được nốt chuyển tiếp kết nối cực khéo!'
        : 'Hai cực hương đối xứng tạo điểm nhấn cá tính mạnh — rất hợp làm mùi signature.',
    };
  }

  return {
    harmonyType: 'eclectic',
    harmonyScore: 82,
    harmonyLabelVi: 'Phá Cách Tự Do (Eclectic)',
    harmonyDescVi:
      'Một công thức ngẫu hứng giàu sáng tạo, hãy cân chỉnh số giọt để tầng hương giữa kết nối mượt hơn.',
  };
}

export interface PyramidAnalysis {
  topPct: number;
  heartPct: number;
  basePct: number;
  pyramidScore: number;
  perfumerTipVi: string;
}

export function analyzePyramid(drops: FormulaDrop[]): PyramidAnalysis {
  let top = 0;
  let heart = 0;
  let base = 0;

  for (const d of drops) {
    const note = SCENT_NOTE_MAP[d.noteId];
    if (!note || d.drops <= 0) continue;
    if (note.layer === 'top') top += d.drops;
    if (note.layer === 'heart') heart += d.drops;
    if (note.layer === 'base') base += d.drops;
  }

  const total = top + heart + base;
  if (total === 0) {
    return {
      topPct: 0,
      heartPct: 0,
      basePct: 0,
      pyramidScore: 0,
      perfumerTipVi: 'Chọn tinh dầu từ Kệ Hương để xây dựng tháp hương 3 tầng nhé.',
    };
  }

  const topPct = Math.round((top / total) * 100);
  const heartPct = Math.round((heart / total) * 100);
  const basePct = Math.max(0, 100 - topPct - heartPct);

  // Reed diffusers shine with strong Heart + Base (ideal ~25% Top, 35% Heart, 40% Base)
  let score = 100;
  if (base === 0) score -= 24;
  else if (basePct < 20) score -= 10;

  if (heart === 0) score -= 18;
  if (top === 0) score -= 12;

  if (topPct > 65) score -= 12;

  const presentLayers = [top > 0, heart > 0, base > 0].filter(Boolean).length;
  score = Math.max(45, Math.min(100, score));

  let perfumerTipVi =
    'Tỉ lệ 3 tầng rất cân đối — que mây sẽ tỏa hương mượt từ lúc mở nắp đến nhiều tuần sau!';
  if (base === 0) {
    perfumerTipVi =
      'Thiếu tầng Cuối (Base): tinh dầu tán hương bay hơi khá nhanh, hãy thêm chút Gỗ Đàn Hương, Vanilla hoặc Xạ Hương Trắng để neo mùi lâu hơn!';
  } else if (heart === 0 && presentLayers < 3) {
    perfumerTipVi =
      'Thiếu tầng Giữa (Heart): thêm 1 nốt Hoa hoặc Trà Trắng sẽ giúp phần đầu và phần gỗ kết nối mềm mại hơn.';
  } else if (top === 0) {
    perfumerTipVi =
      'Công thức thiên trầm ấm: bạn có thể thêm 1–2 giọt Cam Bergamot hoặc Yuzu để bình tán hương mở đầu sáng hơn.';
  } else if (topPct > 60) {
    perfumerTipVi =
      'Tầng Đầu hơi nhiều: tăng thêm giọt ở tầng Base để hương bám trên que khuếch tán bền bỉ cả tháng.';
  }

  return {
    topPct,
    heartPct,
    basePct,
    pyramidScore: score,
    perfumerTipVi,
  };
}

export function getScentThrowInfo(
  reedCount: ReedCount,
  basePct: number
): { scentThrowLabelVi: string; recommendedRoomVi: string } {
  if (reedCount === 3) {
    return {
      scentThrowLabelVi: 'Dịu Nhẹ & Tinh Tế (3 que)',
      recommendedRoomVi: 'Góc bàn học, bàn làm việc hoặc tủ đầu giường (8–12 m²)',
    };
  }
  if (reedCount === 7) {
    return {
      scentThrowLabelVi:
        basePct >= 30 ? 'Lan Tỏa Đậm Sâu (7 que)' : 'Lan Tỏa Mạnh & Thoáng (7 que)',
      recommendedRoomVi: 'Phòng khách mở, studio sáng tạo hoặc phòng lớn (20–30 m²)',
    };
  }
  return {
    scentThrowLabelVi: 'Cân Bằng Hàng Ngày (5 que)',
    recommendedRoomVi: 'Phòng ngủ tiêu chuẩn hoặc góc chill cá nhân (12–20 m²)',
  };
}

export function computeVibeVector(
  drops: FormulaDrop[],
  design?: DiffuserDesign
): Record<VibeKey, number> {
  const vec: Record<VibeKey, number> = {
    cozy: 0,
    fresh: 0,
    focus: 0,
    romantic: 0,
    zen: 0,
    playful: 0,
  };

  let totalDrops = 0;
  for (const d of drops) {
    const note = SCENT_NOTE_MAP[d.noteId];
    if (!note || d.drops <= 0) continue;
    totalDrops += d.drops;
    for (const key of ALL_VIBES) {
      vec[key] += (note.vibeWeights[key] ?? 0) * d.drops;
    }
  }

  if (totalDrops > 0) {
    for (const key of ALL_VIBES) {
      vec[key] = Number((vec[key] / totalDrops).toFixed(3));
    }
  }

  // Subtle personality nudge from reed diffuser aesthetics
  if (design) {
    if (design.vesselShape === 'ceramic') vec.zen = Math.min(1, vec.zen + 0.08);
    if (design.reedStyle === 'wavy_art') vec.playful = Math.min(1, vec.playful + 0.08);
    if (design.botanicalAccent === 'dried_orange') vec.cozy = Math.min(1, vec.cozy + 0.06);
    if (design.botanicalAccent === 'sola_flower') vec.romantic = Math.min(1, vec.romantic + 0.06);
  }

  return vec;
}

export function resolveArchetype(
  drops: FormulaDrop[],
  design?: DiffuserDesign
): ScentArchetype {
  const vibeVector = computeVibeVector(drops, design);

  const familyDrops: Record<MainFamily, number> = {
    fresh: 0,
    floral: 0,
    amber: 0,
    woody: 0,
  };

  for (const d of drops) {
    const note = SCENT_NOTE_MAP[d.noteId];
    if (note && d.drops > 0) {
      familyDrops[note.family] += d.drops;
    }
  }

  const total = Object.values(familyDrops).reduce((a, b) => a + b, 0) || 1;

  let best = SCENT_ARCHETYPES[0];
  let bestScore = -Infinity;

  for (const arch of SCENT_ARCHETYPES) {
    let score = 0;
    for (const key of ALL_VIBES) {
      score += (vibeVector[key] ?? 0) * (arch.vibeWeights[key] ?? 0);
    }
    for (const fam of arch.preferredFamilies) {
      score += (familyDrops[fam] / total) * 0.45;
    }
    if (score > bestScore) {
      bestScore = score;
      best = arch;
    }
  }

  return best;
}

export function evaluateBlend(
  drops: FormulaDrop[],
  design: DiffuserDesign
): BlendEvaluation {
  const validDrops = drops.filter((d) => d.drops > 0 && SCENT_NOTE_MAP[d.noteId]);
  const totalDrops = validDrops.reduce((sum, d) => sum + d.drops, 0);

  const harmony = analyzeHarmony(validDrops);
  const pyramid = analyzePyramid(validDrops);
  const { primary, secondary } = blendColorsHex(validDrops);
  const { scentThrowLabelVi, recommendedRoomVi } = getScentThrowInfo(
    design.reedCount,
    pyramid.basePct
  );
  const vibeVector = computeVibeVector(validDrops, design);
  const archetype = resolveArchetype(validDrops, design);

  const overallScore =
    totalDrops === 0
      ? 0
      : Math.round(harmony.harmonyScore * 0.52 + pyramid.pyramidScore * 0.48);

  return {
    totalDrops,
    harmonyType: harmony.harmonyType,
    harmonyScore: harmony.harmonyScore,
    harmonyLabelVi: harmony.harmonyLabelVi,
    harmonyDescVi: harmony.harmonyDescVi,
    topPct: pyramid.topPct,
    heartPct: pyramid.heartPct,
    basePct: pyramid.basePct,
    pyramidScore: pyramid.pyramidScore,
    perfumerTipVi: pyramid.perfumerTipVi,
    overallScore,
    blendedColorHex: primary,
    secondaryColorHex: secondary,
    scentThrowLabelVi,
    recommendedRoomVi,
    vibeVector,
    archetype,
  };
}

export function scoreChallengeSubmission(
  evaluation: BlendEvaluation,
  drops: FormulaDrop[],
  design: DiffuserDesign,
  challenge: WorkshopChallenge
): {
  score: number;
  vibeMatchPct: number;
  feedbackVi: string;
  /** null when the challenge has no twist. */
  twistMet: boolean | null;
} {
  const targetKeys = Object.keys(challenge.targetVibes) as VibeKey[];
  let weightedSum = 0;
  let weightTotal = 0;

  for (const key of targetKeys) {
    const target = challenge.targetVibes[key] ?? 0;
    const actual = evaluation.vibeVector[key] ?? 0;
    weightedSum += Math.min(1, actual / Math.max(0.25, target)) * target;
    weightTotal += target;
  }

  const vibeMatchPct = Math.round(
    weightTotal > 0 ? Math.min(100, (weightedSum / weightTotal) * 100) : 70
  );

  const bonusHits = drops.filter((d) => {
    const note = SCENT_NOTE_MAP[d.noteId];
    return note && d.drops > 0 && challenge.bonusSubfamilies.includes(note.subfamily);
  }).length;

  const bonusScore = Math.min(12, bonusHits * 5);
  const reedBonus = design.reedCount === challenge.idealReedCount ? 6 : 2;

  const twistMet = challenge.twist ? isTwistSatisfied(challenge.twist, drops) : null;
  const twistScore = twistMet === null ? 0 : twistMet ? 4 : -10;

  const rawScore =
    vibeMatchPct * 0.5 +
    evaluation.overallScore * 0.35 +
    bonusScore +
    reedBonus +
    twistScore;

  const score = Math.max(40, Math.min(100, Math.round(rawScore)));

  let feedbackVi = 'Bình tán hương bắt đúng tinh thần không gian rồi đó!';
  if (score >= 90) {
    feedbackVi = `Xuất sắc! Công thức và ${design.reedCount} que tán hương chạm chuẩn vibe "${challenge.titleVi}"!`;
  } else if (score >= 76) {
    feedbackVi = `Rất hợp vibe! Thử chỉnh nhẹ tầng hương cuối hoặc số que (${challenge.idealReedCount} que) để đạt 90+ điểm.`;
  } else {
    feedbackVi = `Ý tưởng thú vị! Hãy thêm 1–2 nốt thuộc nhóm gợi ý của "${challenge.titleVi}" để bật vibe rõ hơn.`;
  }

  if (challenge.twist) {
    feedbackVi += twistMet
      ? ` Đạt yêu cầu đặc biệt: ${describeTwistVi(challenge.twist)} (+4).`
      : ` Chưa đạt yêu cầu đặc biệt: ${describeTwistVi(challenge.twist)} (−10).`;
  }

  return { score, vibeMatchPct, feedbackVi, twistMet };
}
