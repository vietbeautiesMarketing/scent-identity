import type { MissionId } from '../missions';
import type { MainFamily, WheelSubfamily } from '../../types/fragrance';

/** Everyone who can speak in a story dialogue. */
export type SpeakerId =
  | 'chi_nha'
  | 'hoang'
  | 'momo'
  | 'chi_nhi'
  | 'bot'
  | 'guide'
  | 'so_huong'
  | 'khach'
  | 'player';

/** NPCs the player can walk up to and talk with. */
export type StoryNpcId = 'chi_nha' | 'hoang' | 'momo' | 'chi_nhi' | 'bot' | 'guide';

export type StoryArea = 'courtyard' | 'interior';

export type InteractTarget = 'koi_feed' | 'lost_package';

export type ChapterId = 'c1' | 'c2' | 'c3' | 'c4' | 'c5';

export type LevelId =
  | 'c1_l1'
  | 'c1_l2'
  | 'c1_l3'
  | 'c2_l4'
  | 'c2_l5'
  | 'c2_l6'
  | 'c3_l7'
  | 'c3_l8'
  | 'c3_l9'
  | 'c4_l10'
  | 'c4_l11'
  | 'c4_l12'
  | 'c5_l13'
  | 'c5_l14'
  | 'c5_l15';

/** Summary of a finished diffuser, as the story engine needs it. */
export interface CraftSummary {
  pyramidScore: number;
  harmonyScore: number;
  overallScore: number;
  reedCount: number;
  families: MainFamily[];
  subfamilies: WheelSubfamily[];
  zodiacMatchId: string | null;
  challengeId: string | null;
  challengeScore: number | null;
}

export type StoryEvent =
  | { type: 'talk'; npc: StoryNpcId }
  | { type: 'interact'; target: InteractTarget }
  | { type: 'mission'; missionId: MissionId }
  | { type: 'craft'; craft: CraftSummary }
  | { type: 'discover_zodiac'; zodiacId: string }
  | { type: 'like_showcase' }
  | { type: 'enter_area'; area: StoryArea };

interface ObjectiveBase {
  id: string;
  descVi: string;
}

export type StoryObjective =
  | (ObjectiveBase & { type: 'talk'; npc: StoryNpcId; dialogueId: string })
  | (ObjectiveBase & { type: 'interact'; target: InteractTarget })
  | (ObjectiveBase & { type: 'mission'; missionId: MissionId })
  | (ObjectiveBase & {
      type: 'craft';
      minPyramid?: number;
      minHarmony?: number;
      minOverall?: number;
      reedCount?: number;
      requireFamilies?: MainFamily[];
      anySubfamily?: WheelSubfamily[];
      matchOwnZodiac?: boolean;
    })
  | (ObjectiveBase & { type: 'challenge'; challengeId: string; minScore: number })
  | (ObjectiveBase & { type: 'discover_zodiac' })
  | (ObjectiveBase & { type: 'like_showcase'; count: number })
  | (ObjectiveBase & { type: 'enter_area'; area: StoryArea });

export interface StoryLevel {
  id: LevelId;
  number: number;
  titleVi: string;
  summaryVi: string;
  /** NPC who opens the level (quest marker sits on them until the intro is seen). */
  npc: StoryNpcId;
  introDialogueId: string;
  /**
   * NPC to report back to once every objective is done. Without one, the outro plays
   * automatically the moment the last objective completes.
   */
  turnInNpc?: StoryNpcId;
  outroDialogueId: string;
  /** Play the intro on its own when the player is in this area (no need to find the NPC). */
  autoStartArea?: StoryArea;
  /** Puts the workshop into order mode with this brief when the intro ends. */
  challengeId?: string;
  objectives: StoryObjective[];
  rewards: {
    xp: number;
    page?: number;
  };
}

export interface StoryChapter {
  id: ChapterId;
  number: number;
  titleVi: string;
  subtitleVi: string;
  /** Rank the player holds while playing this chapter. */
  rankVi: string;
  /** Oil families usable on the shelf from this chapter on (cumulative). */
  unlockFamilies: MainFamily[];
  levels: StoryLevel[];
}

export interface StoryPage {
  number: number;
  titleVi: string;
  bodyVi: string;
}

export interface StoryProgress {
  version: 1;
  activeLevelId: LevelId | null;
  completedLevelIds: LevelId[];
  introSeenLevelIds: LevelId[];
  /** `${levelId}:${objectiveId}` → progress count. */
  objectiveCounts: Record<string, number>;
  levelStars: Partial<Record<LevelId, number>>;
  flags: Record<string, boolean>;
  xp: number;
  pagesFound: number[];
  zodiacId: string | null;
  /** Skips shelf locks (returning players, or anyone who wants a sandbox). */
  freePlay: boolean;
}

// ---------------------------------------------------------------- dialogue scripts

export type DialogueAction =
  | 'close'
  | 'go_shelf'
  | 'go_bench'
  | 'enter_studio'
  | 'exit_studio'
  | 'open_onboarding'
  | 'open_journal'
  | 'apply_own_zodiac'
  /** Internal: leave the story beat and open the NPC's regular chit-chat. */
  | 'open_chitchat';

export type DialogueEffect =
  | { type: 'story_event'; event: StoryEvent }
  | { type: 'action'; action: DialogueAction }
  | { type: 'flag'; flag: string };

export interface DialogueChoice {
  label: string;
  next?: string;
  effects?: DialogueEffect[];
  highlight?: boolean;
}

export interface DialogueNode {
  speaker: SpeakerId;
  /** `{name}` is replaced with the player's name. */
  text: string;
  /** Auto-advance target when there are no choices. Omit to end the dialogue. */
  next?: string;
  choices?: DialogueChoice[];
  /** Run when this node is shown. */
  effects?: DialogueEffect[];
}

export interface DialogueScript {
  id: string;
  start: string;
  nodes: Record<string, DialogueNode>;
}

export const SPEAKER_META: Record<SpeakerId, { nameVi: string; emoji: string; accentHex: string }> = {
  chi_nha: { nameVi: 'Chị Nhã', emoji: '🌸', accentHex: '#F472B6' },
  hoang: { nameVi: 'Anh Hoàng', emoji: '🚚', accentHex: '#F97316' },
  momo: { nameVi: 'Mo Mo', emoji: '🐕', accentHex: '#D97706' },
  chi_nhi: { nameVi: 'Chị Nhi', emoji: '🪺', accentHex: '#A78BFA' },
  bot: { nameVi: 'Bột', emoji: '🐈', accentHex: '#FB923C' },
  guide: { nameVi: 'Hướng dẫn viên', emoji: '🧡', accentHex: '#F97316' },
  so_huong: { nameVi: 'Sổ Hương', emoji: '📜', accentHex: '#C2410C' },
  khach: { nameVi: 'Khách hàng', emoji: '💌', accentHex: '#38BDF8' },
  player: { nameVi: 'Bạn', emoji: '✨', accentHex: '#1C1626' },
};
