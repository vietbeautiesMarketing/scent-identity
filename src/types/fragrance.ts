export type MainFamily = 'fresh' | 'floral' | 'amber' | 'woody';

export type WheelSubfamily =
  | 'citrus'
  | 'green'
  | 'aquatic'
  | 'fresh_floral'
  | 'soft_floral'
  | 'floral_amber'
  | 'spicy_amber'
  | 'gourmand'
  | 'resinous'
  | 'aromatic_wood'
  | 'dry_wood'
  | 'mossy_wood';

export type PyramidLayer = 'top' | 'heart' | 'base';

export type VibeKey = 'cozy' | 'fresh' | 'focus' | 'romantic' | 'zen' | 'playful';

export type VesselShape = 'apothecary' | 'ribbed' | 'cube' | 'ceramic';

export type CollarStyle =
  | 'oak'
  | 'champagne_gold'
  | 'matte_silver'
  | 'pastel_clay'
  | 'rose_gold'
  | 'jade_celadon'
  | 'midnight_lacquer'
  | 'pearl'
  | 'copper_patina'
  | 'obsidian_gold'
  | 'zodiac_gold'
  | 'lucky_red';

export type ReedStyle =
  | 'natural_rattan'
  | 'black_fiber'
  | 'wavy_art'
  | 'gilded'
  | 'lavender'
  | 'rosewood'
  | 'starlight'
  | 'peach_blossom';

export type ReedCount = 3 | 5 | 7;

export type BotanicalAccent =
  | 'none'
  | 'sola_flower'
  | 'eucalyptus'
  | 'dried_orange'
  | 'bunny_tail';

export interface DiffuserDesign {
  vesselShape: VesselShape;
  collarStyle: CollarStyle;
  reedStyle: ReedStyle;
  reedCount: ReedCount;
  botanicalAccent: BotanicalAccent;
  customName: string;
  tagline: string;
}

export interface FormulaDrop {
  noteId: string;
  drops: number; // 1..6
}

export interface ScentNote {
  id: string;
  nameVi: string;
  nameEn: string;
  family: MainFamily;
  subfamily: WheelSubfamily;
  layer: PyramidLayer;
  colorHex: string;
  emoji: string;
  keywordsVi: string[];
  descriptionVi: string;
  vibeWeights: Partial<Record<VibeKey, number>>;
}

export interface WheelSubfamilyMeta {
  id: WheelSubfamily;
  family: MainFamily;
  segmentIndex: number; // 0..11
  angleDeg: number; // segmentIndex * 30
  labelVi: string;
  labelEn: string;
  colorHex: string;
  pastelHex: string;
  descriptionVi: string;
}

export interface MainFamilyMeta {
  id: MainFamily;
  labelVi: string;
  labelEn: string;
  accentHex: string;
  pastelBgHex: string;
  shelfX: number;
  emoji: string;
}

export interface ScentArchetype {
  id: string;
  titleVi: string;
  titleEn: string;
  badgeEmoji: string;
  gradientFrom: string;
  gradientTo: string;
  personalityVi: string;
  idealSpaceVi: string;
  playlistVibeVi: string;
  traitsVi: string[];
  vibeWeights: Partial<Record<VibeKey, number>>;
  preferredFamilies: MainFamily[];
}

export type ChallengeTwist =
  | { type: 'must_family'; family: MainFamily }
  | { type: 'max_notes'; max: number }
  | { type: 'exclude_subfamily'; subfamily: WheelSubfamily };

export interface WorkshopChallenge {
  id: string;
  titleVi: string;
  subtitleVi: string;
  promptVi: string;
  emoji: string;
  accentHex: string;
  targetVibes: Partial<Record<VibeKey, number>>;
  bonusSubfamilies: WheelSubfamily[];
  idealReedCount: ReedCount;
  /** Optional extra rule (used by daily orders). */
  twist?: ChallengeTwist;
  /** Who placed the order (daily orders). */
  customerVi?: string;
}

export type HarmonyType =
  | 'monochromatic'
  | 'analogous'
  | 'complementary'
  | 'triadic'
  | 'eclectic';

export interface BlendEvaluation {
  totalDrops: number;
  harmonyType: HarmonyType;
  harmonyScore: number; // 0..100
  harmonyLabelVi: string;
  harmonyDescVi: string;
  topPct: number;
  heartPct: number;
  basePct: number;
  pyramidScore: number; // 0..100
  perfumerTipVi: string;
  overallScore: number; // 0..100
  blendedColorHex: string;
  secondaryColorHex: string;
  scentThrowLabelVi: string;
  recommendedRoomVi: string;
  vibeVector: Record<VibeKey, number>;
  archetype: ScentArchetype;
}

export interface CraftedDiffuser {
  id: string;
  creatorId: string;
  creatorName: string;
  creatorKind: 'local' | 'bot' | 'remote';
  creatorEmoji: string;
  createdAt: number;
  drops: FormulaDrop[];
  design: DiffuserDesign;
  evaluation: BlendEvaluation;
  challengeId?: string;
  challengeScore?: number;
  /** Daily-streak badge of the creator at the time it was made. */
  creatorBadgeEmoji?: string;
  /** Artisan level (Cấp Nghệ Nhân) of the creator at the time it was made. */
  creatorLevel?: number;
  likes: number;
  likedByLocal?: boolean;
}
