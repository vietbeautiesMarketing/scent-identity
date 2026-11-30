import { create } from 'zustand';
import { soundEngine } from '../audio/soundEngine';
import { RANDOM_DIFFUSER_NAMES } from '../data/archetypes';
import { WORKSHOP_CHALLENGES } from '../data/challenges';
import { SCENT_NOTE_MAP } from '../data/scentNotes';
import {
  createDefaultDiffuserDesign,
  evaluateBlend,
  scoreChallengeSubmission,
} from '../engine/fragranceEngine';
import { LocalBotPresenceService } from '../services/presence/LocalBotPresenceService';
import {
  BlendEvaluation,
  CraftedDiffuser,
  DiffuserDesign,
  FormulaDrop,
  MainFamily,
  PyramidLayer,
  WheelSubfamily,
} from '../types/fragrance';
import { AvatarAccessory, WorkshopParticipant } from '../types/participant';

export type StationZone = 'roam' | 'shelf' | 'bench' | 'showcase';
export type GameMode = 'free' | 'challenge';

const presenceService = new LocalBotPresenceService();

interface WorkshopState {
  // Player & room navigation
  playerName: string;
  playerOutfitHex: string;
  playerAccessory: AvatarAccessory;
  playerPosition: [number, number, number];
  playerTarget: [number, number, number];
  activeZone: StationZone;

  // Mode & Challenge
  gameMode: GameMode;
  activeChallengeId: string;

  // Shelf filters
  selectedFamilyFilter: MainFamily | 'all';
  selectedSubfamilyFilter: WheelSubfamily | null;
  selectedLayerFilter: PyramidLayer | 'all';
  hoveredNoteId: string | null;

  // Player active Reed Diffuser formula & vessel design
  drops: FormulaDrop[];
  design: DiffuserDesign;
  liveEvaluation: BlendEvaluation;

  // Social bots & Community showcase
  bots: WorkshopParticipant[];
  showcaseItems: CraftedDiffuser[];
  latestCreatedDiffuser: CraftedDiffuser | null;
  isIdentityModalOpen: boolean;
  inspectedDiffuserId: string | null;

  // Audio & UI flags
  isMuted: boolean;
  toastMessage: string | null;

  // Actions
  initPresence: () => () => void;
  setPlayerProfile: (name: string, outfitHex: string, accessory: AvatarAccessory) => void;
  setPlayerTarget: (pos: [number, number, number]) => void;
  setPlayerPosition: (pos: [number, number, number]) => void;
  goToZone: (zone: StationZone) => void;
  setGameMode: (mode: GameMode) => void;
  setActiveChallengeId: (challengeId: string) => void;
  setFamilyFilter: (family: MainFamily | 'all') => void;
  setSubfamilyFilter: (subfamily: WheelSubfamily | null) => void;
  setLayerFilter: (layer: PyramidLayer | 'all') => void;
  setHoveredNoteId: (noteId: string | null) => void;

  toggleNoteOnTray: (noteId: string) => void;
  setNoteDrops: (noteId: string, drops: number) => void;
  updateDesign: (patch: Partial<DiffuserDesign>) => void;
  randomizeDiffuserName: () => void;
  clearFormula: () => void;

  completeDiffuserCreation: () => void;
  closeIdentityModal: () => void;
  openShowcaseInspect: (diffuserId: string | null) => void;
  toggleLikeDiffuser: (diffuserId: string) => void;
  cloneDiffuserFormula: (diffuser: CraftedDiffuser) => void;
  toggleMute: () => void;
  clearToast: () => void;
}

const INITIAL_DROPS: FormulaDrop[] = [
  { noteId: 'bergamot', drops: 2 },
  { noteId: 'white_tea', drops: 3 },
  { noteId: 'sandalwood', drops: 3 },
];

const INITIAL_DESIGN: DiffuserDesign = createDefaultDiffuserDesign();

function recalculate(drops: FormulaDrop[], design: DiffuserDesign): BlendEvaluation {
  return evaluateBlend(drops, design);
}

export const useWorkshopStore = create<WorkshopState>((set, get) => ({
  playerName: 'Bạn ✨',
  playerOutfitHex: '#F9A8D4',
  playerAccessory: 'headphones',
  playerPosition: [-0.6, 0, 1.8],
  playerTarget: [-0.6, 0, 1.8],
  activeZone: 'roam',

  gameMode: 'free',
  activeChallengeId: WORKSHOP_CHALLENGES[0].id,

  selectedFamilyFilter: 'all',
  selectedSubfamilyFilter: null,
  selectedLayerFilter: 'all',
  hoveredNoteId: null,

  drops: INITIAL_DROPS,
  design: INITIAL_DESIGN,
  liveEvaluation: recalculate(INITIAL_DROPS, INITIAL_DESIGN),

  bots: presenceService.getParticipants(),
  showcaseItems: presenceService.getInitialShowcaseItems(),
  latestCreatedDiffuser: null,
  isIdentityModalOpen: false,
  inspectedDiffuserId: null,

  isMuted: false,
  toastMessage: null,

  initPresence: () => {
    presenceService.start(({ participants, newCreations }) => {
      set((state) => {
        if (newCreations.length === 0) {
          return { bots: participants };
        }
        const merged = [...newCreations, ...state.showcaseItems].slice(0, 12);
        return {
          bots: participants,
          showcaseItems: merged,
        };
      });
    });
    return () => presenceService.stop();
  },

  setPlayerProfile: (playerName, playerOutfitHex, playerAccessory) =>
    set({ playerName, playerOutfitHex, playerAccessory }),

  setPlayerTarget: (pos) => set({ playerTarget: pos }),
  setPlayerPosition: (pos) => set({ playerPosition: pos }),

  goToZone: (zone) => {
    let target: [number, number, number] = get().playerTarget;
    if (zone === 'shelf') target = [-0.6, 0, -1.9];
    else if (zone === 'bench') target = [-0.7, 0, 0.8];
    else if (zone === 'showcase') target = [3.4, 0, 1.2];
    set({ activeZone: zone, playerTarget: target });
  },

  setGameMode: (gameMode) => set({ gameMode }),
  setActiveChallengeId: (activeChallengeId) => set({ activeChallengeId }),

  setFamilyFilter: (selectedFamilyFilter) =>
    set({ selectedFamilyFilter, selectedSubfamilyFilter: null }),

  setSubfamilyFilter: (selectedSubfamilyFilter) =>
    set((state) => ({
      selectedSubfamilyFilter,
      selectedFamilyFilter: selectedSubfamilyFilter
        ? 'all'
        : state.selectedFamilyFilter,
    })),

  setLayerFilter: (selectedLayerFilter) => set({ selectedLayerFilter }),
  setHoveredNoteId: (hoveredNoteId) => set({ hoveredNoteId }),

  toggleNoteOnTray: (noteId) => {
    const state = get();
    const existing = state.drops.find((d) => d.noteId === noteId);
    let nextDrops: FormulaDrop[];

    if (existing) {
      nextDrops = state.drops.filter((d) => d.noteId !== noteId);
      soundEngine.playBottlePick();
      set({
        drops: nextDrops,
        liveEvaluation: recalculate(nextDrops, state.design),
        toastMessage: `Đã bỏ ${SCENT_NOTE_MAP[noteId]?.nameVi ?? 'tinh dầu'} khỏi khay`,
      });
      return;
    }

    if (state.drops.length >= 4) {
      set({
        toastMessage: 'Khay chỉ giữ tối đa 4 lọ tinh dầu để mùi không bị rối nhé!',
      });
      return;
    }

    nextDrops = [...state.drops, { noteId, drops: 2 }];
    soundEngine.playBottlePick();
    set({
      drops: nextDrops,
      liveEvaluation: recalculate(nextDrops, state.design),
      toastMessage: `Đã thêm ${SCENT_NOTE_MAP[noteId]?.nameVi ?? 'tinh dầu'} vào khay`,
    });
  },

  setNoteDrops: (noteId, count) => {
    const state = get();
    const clamped = Math.max(1, Math.min(6, count));
    const nextDrops = state.drops.map((d) =>
      d.noteId === noteId ? { ...d, drops: clamped } : d
    );
    soundEngine.playDropLiquid(clamped);
    set({
      drops: nextDrops,
      liveEvaluation: recalculate(nextDrops, state.design),
    });
  },

  updateDesign: (patch) => {
    const state = get();
    const nextDesign = { ...state.design, ...patch };
    if (
      patch.reedStyle !== undefined ||
      patch.reedCount !== undefined ||
      patch.vesselShape !== undefined ||
      patch.botanicalAccent !== undefined
    ) {
      soundEngine.playInsertReeds();
    }
    set({
      design: nextDesign,
      liveEvaluation: recalculate(state.drops, nextDesign),
    });
  },

  randomizeDiffuserName: () => {
    const pick =
      RANDOM_DIFFUSER_NAMES[
        Math.floor(Math.random() * RANDOM_DIFFUSER_NAMES.length)
      ];
    get().updateDesign({ customName: pick.name, tagline: pick.tagline });
  },

  clearFormula: () => {
    const nextDesign = createDefaultDiffuserDesign();
    set({
      drops: [],
      design: nextDesign,
      liveEvaluation: recalculate([], nextDesign),
    });
  },

  completeDiffuserCreation: () => {
    const state = get();
    if (state.drops.length === 0) {
      set({
        toastMessage: 'Hãy chọn ít nhất 1 lọ tinh dầu trên kệ trước khi cắm que nhé!',
      });
      return;
    }

    const evaluation = evaluateBlend(state.drops, state.design);
    const finalName =
      state.design.customName.trim() || evaluation.archetype.titleVi;
    const finalDesign: DiffuserDesign = {
      ...state.design,
      customName: finalName,
    };

    const challenge =
      state.gameMode === 'challenge'
        ? WORKSHOP_CHALLENGES.find((c) => c.id === state.activeChallengeId)
        : undefined;

    const challengeResult = challenge
      ? scoreChallengeSubmission(evaluation, state.drops, finalDesign, challenge)
      : undefined;

    const created: CraftedDiffuser = {
      id: `local_diff_${Date.now()}`,
      creatorId: 'local_player',
      creatorName: state.playerName,
      creatorKind: 'local',
      creatorEmoji: '✨',
      createdAt: Date.now(),
      drops: [...state.drops],
      design: finalDesign,
      evaluation,
      challengeId: challenge?.id,
      challengeScore: challengeResult?.score,
      likes: 1,
      likedByLocal: true,
    };

    soundEngine.playSuccessFanfare();
    presenceService.publishCreation(created);
    presenceService.sendPlayerCelebrationReaction(created);

    set((prev) => ({
      design: finalDesign,
      latestCreatedDiffuser: created,
      showcaseItems: [created, ...prev.showcaseItems].slice(0, 12),
      isIdentityModalOpen: true,
    }));
  },

  closeIdentityModal: () => set({ isIdentityModalOpen: false }),

  openShowcaseInspect: (inspectedDiffuserId) => {
    if (inspectedDiffuserId) {
      soundEngine.playBottlePick();
    }
    set({ inspectedDiffuserId });
  },

  toggleLikeDiffuser: (diffuserId) =>
    set((state) => ({
      showcaseItems: state.showcaseItems.map((item) => {
        if (item.id !== diffuserId) return item;
        const nextLiked = !item.likedByLocal;
        return {
          ...item,
          likedByLocal: nextLiked,
          likes: Math.max(0, item.likes + (nextLiked ? 1 : -1)),
        };
      }),
    })),

  cloneDiffuserFormula: (diffuser) => {
    const nextDrops = diffuser.drops.map((d) => ({ ...d }));
    const nextDesign: DiffuserDesign = {
      ...diffuser.design,
      customName: `${diffuser.design.customName} (Remix)`,
    };
    soundEngine.playInsertReeds();
    set({
      drops: nextDrops,
      design: nextDesign,
      liveEvaluation: recalculate(nextDrops, nextDesign),
      inspectedDiffuserId: null,
      activeZone: 'bench',
      playerTarget: [-0.7, 0, 0.8],
      toastMessage: `Đã nạp công thức của ${diffuser.creatorName} lên bàn điều chế!`,
    });
  },

  toggleMute: () =>
    set((state) => {
      const next = !state.isMuted;
      soundEngine.setMuted(next);
      return { isMuted: next };
    }),

  clearToast: () => set({ toastMessage: null }),
}));
