import { soundEngine } from '../audio/soundEngine';
import { STORY_CHAPTER_MAP, STORY_LEVEL_MAP, LEVEL_CHAPTER_ID } from '../data/story/chapters';
import { STORY_DIALOGUES } from '../data/story/dialogues';
import {
  SPEAKER_META,
  type ChapterId,
  type DialogueAction,
  type DialogueChoice,
  type DialogueEffect,
  type DialogueScript,
  type InteractTarget,
  type LevelId,
  type StoryEvent,
  type StoryNpcId,
  type StoryProgress,
} from '../data/story/types';
import {
  applyStoryEvent,
  completeLevel,
  createInitialStoryProgress,
  getActiveLevel,
  getFamilyUnlockChapter,
  getNpcBeat,
  getObjectiveStatuses,
  getRankVi,
  isInteractTargetActive,
  markIntroSeen,
  shouldAutoStartIntro,
  type NpcBeat,
  type StoryStepResult,
} from '../engine/storyEngine';
import { getHeartStory } from '../data/story/friendship';
import { getPendingHeartStory, heartKey, markSeen } from '../engine/friendship';
import type { MainFamily } from '../types/fragrance';
import type { WorkshopState } from './useWorkshopStore';

type LevelBeatRef =
  | { kind: 'intro' | 'outro'; levelId: LevelId }
  | { kind: 'objective_talk'; levelId: LevelId; npc: StoryNpcId }
  | { kind: 'hint'; levelId: LevelId; npc: StoryNpcId };

export type StoryBeatRef =
  | LevelBeatRef
  /** Side scenes outside the main story: a friendship story or thanks for a gift. */
  | { kind: 'friendship'; npc: StoryNpcId; heart: number }
  | { kind: 'gift'; npc: StoryNpcId };

export interface ActiveStoryDialogue {
  script: DialogueScript;
  nodeId: string;
  beat: StoryBeatRef;
  /** The NPC the player is facing during this dialogue (camera framing, NPC stops to listen). */
  npc: StoryNpcId | null;
  pendingActions: DialogueAction[];
}

export interface StoryNotice {
  id: number;
  kind: 'objective' | 'level' | 'page' | 'rank' | 'lock' | 'info';
  title: string;
  body?: string;
}

export interface StorySliceState {
  storyProgress: StoryProgress;
  activeStoryDialogue: ActiveStoryDialogue | null;
  storyDialogueQueue: { scriptId: string; beat: LevelBeatRef }[];
  storyNotices: StoryNotice[];
  chapterTitleCard: ChapterId | null;
  isStoryJournalOpen: boolean;
  /** Story interact spot the player is standing at (courtyard), if it is live. */
  nearbyStoryTarget: InteractTarget | null;

  setNearbyStoryTarget: (target: InteractTarget | null) => void;
  emitStoryEvent: (event: StoryEvent) => void;
  /** Returns true when the story took over this conversation. */
  talkToStoryNpc: (npc: StoryNpcId) => boolean;
  /** Plays a scene that is not part of the main story. */
  playNpcScript: (script: DialogueScript, beat: StoryBeatRef, npc: StoryNpcId) => void;
  advanceStoryDialogue: (choiceIndex?: number) => void;
  closeStoryDialogue: () => void;
  interactStoryTarget: (target: InteractTarget) => void;
  pumpStoryDirector: () => void;
  pushStoryNotice: (notice: Omit<StoryNotice, 'id'>) => void;
  dismissStoryNotice: (id: number) => void;
  dismissChapterTitleCard: () => void;
  setStoryJournalOpen: (open: boolean) => void;
  setStoryFreePlay: (freePlay: boolean) => void;
  /** XP earned outside the story (daily orders). */
  grantStoryXp: (amount: number) => void;
  resetStoryProgress: () => void;
  /** Shelf gate used by the tray actions; pushes a notice when locked. */
  checkFamilyUnlocked: (family: MainFamily) => boolean;
}

type SetFn = (
  partial:
    | Partial<WorkshopState>
    | ((state: WorkshopState) => Partial<WorkshopState>)
) => void;
type GetFn = () => WorkshopState;

let noticeSeq = 1;

const FAMILY_LABEL_VI: Record<MainFamily, string> = {
  fresh: 'Tươi Mát',
  floral: 'Hoa Cỏ',
  woody: 'Gỗ & Rêu',
  amber: 'Ngọt Ấm',
};

/** The NPC the player is talking to right now, in a story beat or in plain chit-chat. */
export function selectTalkingNpc(s: WorkshopState): StoryNpcId | null {
  if (s.activeStoryDialogue) return s.activeStoryDialogue.npc;
  if (s.giftNpc) return s.giftNpc;
  if (s.isGuideDialogueOpen) return 'guide';
  return s.activeCourtyardMascotDialogue;
}

/**
 * Chapter whose title card should show before its first level. Free play skips the cards and
 * auto-started intros: the story is still there through NPC talk and the journal.
 */
function getDueChapterCard(s: WorkshopState): ChapterId | null {
  const progress = s.storyProgress;
  if (progress.freePlay || !progress.activeLevelId || s.friendChallengePhase === 'active') return null;
  const chapterId = LEVEL_CHAPTER_ID[progress.activeLevelId];
  const chapter = STORY_CHAPTER_MAP[chapterId];
  if (chapter.levels[0].id !== progress.activeLevelId) return null;
  if (progress.introSeenLevelIds.includes(progress.activeLevelId)) return null;
  return progress.flags[`card_${chapterId}`] ? null : chapterId;
}

function getDueAutoIntro(s: WorkshopState): LevelId | null {
  // Someone who came for a friend's challenge gets to finish it before the story carries on.
  if (s.storyProgress.freePlay || s.friendChallengePhase === 'active') return null;
  return shouldAutoStartIntro(s.storyProgress, s.sceneArea);
}

/** Cheap check so the director only schedules work when a beat is actually waiting. */
export function hasPendingStoryBeat(s: WorkshopState): boolean {
  return (
    s.friendChallengePhase === 'waiting' ||
    s.friendChallengePhase === 'judged' ||
    s.storyDialogueQueue.length > 0 || getDueChapterCard(s) !== null || getDueAutoIntro(s) !== null
  );
}

/** Anything on screen that a story dialogue must not pop over. */
export function isStoryBlocked(s: WorkshopState): boolean {
  return (
    s.gamePhase !== 'playing' ||
    s.isTransitioningArea ||
    s.loadingMode !== null ||
    s.isWorldWelcomeOpen ||
    s.isStudioEntryPromptOpen ||
    s.isStudioDoorOpening ||
    s.isOnboardingOpen ||
    s.isZodiacRevealOpen ||
    s.isVoucherPopupOpen ||
    s.isIdentityModalOpen ||
    Boolean(s.inspectedDiffuserId) ||
    Boolean(s.inspectedBotId) ||
    s.isGuideDialogueOpen ||
    s.isCheckinOpen ||
    s.isTetLocOpen ||
    s.isAccountPanelOpen ||
    s.giftNpc !== null ||
    s.friendChallengePhase === 'offer' ||
    s.friendChallengePhase === 'result' ||
    Boolean(s.activeCourtyardMascotDialogue) ||
    s.isGiftCardOpen ||
    s.isStoryJournalOpen ||
    s.chapterTitleCard !== null ||
    s.activeStoryDialogue !== null ||
    s.activeZone !== 'roam'
  );
}

function buildHintScript(progress: StoryProgress, npc: StoryNpcId): DialogueScript | null {
  const level = getActiveLevel(progress);
  if (!level) return null;
  const pending = getObjectiveStatuses(progress, level).filter((st) => !st.done);
  const todo = pending
    .map((st) =>
      st.target > 1 ? `${st.objective.descVi} (${st.count}/${st.target})` : st.objective.descVi
    )
    .join(' • ');
  return {
    id: `hint_${level.id}_${npc}`,
    start: 'a',
    nodes: {
      a: {
        speaker: npc,
        text: todo
          ? `Level ${level.number}: ${level.titleVi}. Việc còn lại: ${todo}.`
          : `Level ${level.number}: ${level.titleVi}.`,
        choices: [
          { label: 'Mình đi làm ngay!', highlight: true },
          { label: 'Nói chuyện khác', effects: [{ type: 'action', action: 'open_chitchat' }] },
        ],
      },
    },
  };
}

export function createStorySlice(
  set: SetFn,
  get: GetFn,
  initialProgress: StoryProgress
): StorySliceState {
  const runActions = (actions: DialogueAction[], beat: StoryBeatRef) => {
    const st = get();
    for (const action of actions) {
      switch (action) {
        case 'go_shelf':
          if (st.sceneArea === 'interior') st.goToZone('shelf');
          break;
        case 'go_bench':
          if (st.sceneArea === 'interior') st.goToZone('bench');
          break;
        case 'enter_studio':
          if (st.sceneArea === 'courtyard') {
            if (!st.hasSeenStudioEntryPrompt) st.confirmEnterStudioWithGlow();
            else st.enterStudioInterior();
          }
          break;
        case 'exit_studio':
          if (st.sceneArea === 'interior') st.exitStudioToCourtyard();
          break;
        case 'open_onboarding':
          st.openOnboarding();
          break;
        case 'open_journal':
          set({ isStoryJournalOpen: true });
          break;
        case 'apply_own_zodiac': {
          const zodiacId = st.recommendedZodiacId ?? st.storyProgress.zodiacId;
          if (zodiacId && st.sceneArea === 'interior') {
            st.applyZodiacPreset(zodiacId as Parameters<WorkshopState['applyZodiacPreset']>[0], 'bench');
          } else {
            st.openOnboarding();
          }
          break;
        }
        case 'open_chitchat':
          if (beat.kind === 'hint' || beat.kind === 'objective_talk') {
            if (beat.npc === 'guide') st.setGuideDialogueOpen(true, true);
            else st.openCourtyardMascotDialogue(beat.npc, true);
          }
          break;
        case 'close':
        default:
          break;
      }
    }
  };

  const handleStepResult = (result: StoryStepResult) => {
    const before = get().storyProgress;
    if (result.progress !== before) set({ storyProgress: result.progress });
    const level = getActiveLevel(result.progress);
    if (!level) return;
    for (const objectiveId of result.completedObjectiveIds) {
      const objective = level.objectives.find((o) => o.id === objectiveId);
      if (objective) {
        get().pushStoryNotice({ kind: 'objective', title: 'Hoàn thành mục tiêu', body: objective.descVi });
      }
    }
    if (result.completedObjectiveIds.length > 0) soundEngine.playSniffChime();
    if (result.autoOutroLevelId) {
      set((s) => ({
        storyDialogueQueue: [
          ...s.storyDialogueQueue,
          { scriptId: level.outroDialogueId, beat: { kind: 'outro', levelId: level.id } },
        ],
      }));
    }
    if (result.turnInNpc) {
      get().pushStoryNotice({
        kind: 'info',
        title: 'Đã xong việc!',
        body: `Quay lại gặp ${SPEAKER_META[result.turnInNpc].nameVi} để báo cáo.`,
      });
    }
  };

  const openScript = (script: DialogueScript, beat: StoryBeatRef, npc: StoryNpcId | null) => {
    const node = script.nodes[script.start];
    if (!node) return;
    set({
      activeStoryDialogue: { script, nodeId: script.start, beat, npc, pendingActions: [] },
      // A story beat replaces any chit-chat that might be open.
      isGuideDialogueOpen: false,
      activeCourtyardMascotDialogue: null,
    });
    applyNodeEffects(node.effects);
    soundEngine.playChatPop();
  };

  const applyEffects = (effects: DialogueEffect[] | undefined) => {
    if (!effects) return;
    for (const effect of effects) {
      if (effect.type === 'story_event') {
        get().emitStoryEvent(effect.event);
      } else if (effect.type === 'flag') {
        set((s) => ({
          storyProgress: {
            ...s.storyProgress,
            flags: { ...s.storyProgress.flags, [effect.flag]: true },
          },
        }));
      } else if (effect.type === 'action') {
        set((s) =>
          s.activeStoryDialogue
            ? {
                activeStoryDialogue: {
                  ...s.activeStoryDialogue,
                  pendingActions: [...s.activeStoryDialogue.pendingActions, effect.action],
                },
              }
            : {}
        );
      }
    }
  };

  const applyNodeEffects = (effects: DialogueEffect[] | undefined) => applyEffects(effects);

  const finishDialogue = () => {
    const dialogue = get().activeStoryDialogue;
    if (!dialogue) return;
    set({ activeStoryDialogue: null });
    const { beat } = dialogue;
    const st = get();

    if (beat.kind === 'intro') {
      const result = markIntroSeen(st.storyProgress, beat.levelId, st.completedMissionIds);
      const level = STORY_LEVEL_MAP[beat.levelId];
      if (level.challengeId) {
        set({ gameMode: 'challenge', activeChallengeId: level.challengeId });
      }
      handleStepResult(result);
    } else if (beat.kind === 'outro') {
      const completion = completeLevel(st.storyProgress, beat.levelId);
      if (completion.progress !== st.storyProgress) {
        const level = STORY_LEVEL_MAP[beat.levelId];
        set({
          storyProgress: completion.progress,
          ...(level.challengeId ? { gameMode: 'free' as const } : {}),
        });
        soundEngine.playSuccessFanfare();
        get().pushStoryNotice({
          kind: 'level',
          title: `Hoàn thành Level ${level.number}: ${level.titleVi}`,
          body: `+${completion.xpGained} XP`,
        });
        if (completion.pageFound) {
          get().pushStoryNotice({
            kind: 'page',
            title: `Tìm thấy trang Sổ Hương #${completion.pageFound}`,
            body: 'Mở Sổ Hương ở bảng Hành Trình để đọc.',
          });
        }
        if (completion.chapterCompleted) {
          get().pushStoryNotice({
            kind: 'rank',
            title: `Cấp bậc mới: ${getRankVi(completion.progress)}`,
            body: completion.storyCompleted
              ? 'Bạn đã hoàn thành Hành Trình Nghệ Nhân Miyako!'
              : undefined,
          });
        }
      }
    } else if (beat.kind === 'objective_talk') {
      handleStepResult(applyStoryEvent(st.storyProgress, { type: 'talk', npc: beat.npc }));
    } else if (beat.kind === 'friendship') {
      set({ friendsProgress: markSeen(st.friendsProgress, heartKey(beat.npc, beat.heart)) });
    }

    runActions(dialogue.pendingActions, beat);
  };

  return {
    storyProgress: initialProgress,
    activeStoryDialogue: null,
    storyDialogueQueue: [],
    storyNotices: [],
    chapterTitleCard: null,
    isStoryJournalOpen: false,
    nearbyStoryTarget: null,

    setNearbyStoryTarget: (nearbyStoryTarget) => set({ nearbyStoryTarget }),

    emitStoryEvent: (event) => {
      handleStepResult(applyStoryEvent(get().storyProgress, event));
    },

    talkToStoryNpc: (npc) => {
      const st = get();
      if (st.activeStoryDialogue) return true;
      st.recordFriendTalk(npc);
      const beat: NpcBeat | null = getNpcBeat(st.storyProgress, npc);
      // The main story always goes first; a mere reminder of it can wait for a friend's story.
      if (!beat || beat.kind === 'hint') {
        const heart = getPendingHeartStory(get().friendsProgress, npc);
        const scene = heart ? getHeartStory(npc, heart) : null;
        if (heart && scene) {
          openScript(scene, { kind: 'friendship', npc, heart }, npc);
          return true;
        }
      }
      if (!beat) return false;
      if (beat.kind === 'hint') {
        const script = buildHintScript(st.storyProgress, npc);
        if (!script) return false;
        openScript(script, { kind: 'hint', levelId: beat.levelId, npc }, npc);
        return true;
      }
      const script = STORY_DIALOGUES[beat.dialogueId];
      if (!script) return false;
      openScript(
        script,
        beat.kind === 'objective_talk'
          ? { kind: 'objective_talk', levelId: beat.levelId, npc }
          : { kind: beat.kind, levelId: beat.levelId },
        npc
      );
      return true;
    },

    playNpcScript: (script, beat, npc) => openScript(script, beat, npc),

    advanceStoryDialogue: (choiceIndex) => {
      const dialogue = get().activeStoryDialogue;
      if (!dialogue) return;
      const node = dialogue.script.nodes[dialogue.nodeId];
      if (!node) {
        finishDialogue();
        return;
      }
      let nextId: string | undefined;
      if (node.choices && node.choices.length > 0) {
        const choice: DialogueChoice | undefined =
          choiceIndex !== undefined ? node.choices[choiceIndex] : undefined;
        if (!choice) return; // a choice is required here
        soundEngine.playUiClick();
        applyEffects(choice.effects);
        nextId = choice.next;
      } else {
        nextId = node.next;
      }
      const nextNode = nextId ? dialogue.script.nodes[nextId] : undefined;
      if (!nextId || !nextNode) {
        finishDialogue();
        return;
      }
      set((s) =>
        s.activeStoryDialogue ? { activeStoryDialogue: { ...s.activeStoryDialogue, nodeId: nextId! } } : {}
      );
      applyNodeEffects(nextNode.effects);
    },

    closeStoryDialogue: () => {
      // Closing early still counts as having heard it, so the story never soft-locks.
      finishDialogue();
    },

    interactStoryTarget: (target) => {
      if (!isInteractTargetActive(get().storyProgress, target)) return;
      if (target === 'koi_feed') soundEngine.playSniffChime();
      else soundEngine.playBottlePick();
      get().emitStoryEvent({ type: 'interact', target });
      if (!isInteractTargetActive(get().storyProgress, target)) set({ nearbyStoryTarget: null });
    },

    pumpStoryDirector: () => {
      const st = get();
      if (isStoryBlocked(st)) return;
      if (st.pumpFriendChallenge()) return;

      const cardChapter = getDueChapterCard(st);
      if (cardChapter) {
        set({
          chapterTitleCard: cardChapter,
          storyProgress: {
            ...st.storyProgress,
            flags: { ...st.storyProgress.flags, [`card_${cardChapter}`]: true },
          },
        });
        return;
      }

      const [queued, ...rest] = st.storyDialogueQueue;
      if (queued) {
        set({ storyDialogueQueue: rest });
        const script = STORY_DIALOGUES[queued.scriptId];
        const queuedLevel = STORY_LEVEL_MAP[queued.beat.levelId];
        if (script) openScript(script, queued.beat, queuedLevel.turnInNpc ?? queuedLevel.npc);
        return;
      }

      const autoLevel = getDueAutoIntro(st);
      if (autoLevel) {
        const script = STORY_DIALOGUES[STORY_LEVEL_MAP[autoLevel].introDialogueId];
        if (script) {
          openScript(script, { kind: 'intro', levelId: autoLevel }, STORY_LEVEL_MAP[autoLevel].npc);
        }
      }
    },

    pushStoryNotice: (notice) => {
      const id = noticeSeq++;
      set((s) => ({ storyNotices: [...s.storyNotices, { ...notice, id }].slice(-4) }));
    },

    dismissStoryNotice: (id) =>
      set((s) => ({ storyNotices: s.storyNotices.filter((n) => n.id !== id) })),

    dismissChapterTitleCard: () => set({ chapterTitleCard: null }),

    setStoryJournalOpen: (isStoryJournalOpen) => {
      soundEngine.playUiClick();
      set({ isStoryJournalOpen });
    },

    setStoryFreePlay: (freePlay) =>
      set((s) => ({ storyProgress: { ...s.storyProgress, freePlay } })),

    grantStoryXp: (amount) => {
      if (amount <= 0) return;
      set((s) => ({ storyProgress: { ...s.storyProgress, xp: s.storyProgress.xp + Math.round(amount) } }));
    },

    resetStoryProgress: () =>
      set((s) => ({
        storyProgress: createInitialStoryProgress({ freePlay: s.storyProgress.freePlay }),
        storyDialogueQueue: [],
        activeStoryDialogue: null,
        chapterTitleCard: null,
        gameMode: 'free',
      })),

    checkFamilyUnlocked: (family) => {
      const progress = get().storyProgress;
      if (get().friendChallengePhase === 'active') return true;
      if (progress.freePlay || progress.activeLevelId === null) return true;
      const chapter = STORY_CHAPTER_MAP[LEVEL_CHAPTER_ID[progress.activeLevelId]];
      if (chapter.unlockFamilies.includes(family)) return true;
      get().pushStoryNotice({
        kind: 'lock',
        title: `Ngăn ${FAMILY_LABEL_VI[family]} đang khóa`,
        body: `Mở ở Chương ${getFamilyUnlockChapter(family)}. Muốn dùng ngay thì bật "Chơi tự do" trong Sổ Hương.`,
      });
      return false;
    },
  };
}
