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
import { GardenBotService } from '../services/presence/GardenBotService';
import {
  COURTYARD_EXIT_SPAWN,
  COURTYARD_SPAWN,
  GARDEN_SEATS,
  INTERIOR_SPAWN,
  isGardenSeatOccupiedByBot,
  motionBridge,
  NearbyStationZone,
  setCourtyardWalkTarget,
  setPlayerWalkTarget,
  STUDIO_STOOLS,
} from '../state/motionBridge';
import {
  BlendEvaluation,
  CraftedDiffuser,
  DiffuserDesign,
  FormulaDrop,
  MainFamily,
  PyramidLayer,
  WheelSubfamily,
} from '../types/fragrance';
import {
  AvatarAccessory,
  WorkshopChatMessage,
  WorkshopParticipant,
} from '../types/participant';
import {
  detectDeviceGraphicsPreset,
  GRAPHICS_PRESETS,
  GraphicsMode,
  GraphicsTier,
  loadSavedGraphicsMode,
  saveGraphicsMode,
} from '../utils/graphicsQuality';

export type StationZone = 'roam' | 'shelf' | 'bench' | 'showcase';
export type GameMode = 'free' | 'challenge';
export type GamePhase = 'title' | 'playing';
export type SceneArea = 'courtyard' | 'interior';

const presenceService = new LocalBotPresenceService();
const gardenBotService = new GardenBotService();
const initialGraphicsDetection = detectDeviceGraphicsPreset();
const initialSavedGraphicsMode = loadSavedGraphicsMode();
const initialResolvedTier: GraphicsTier =
  initialSavedGraphicsMode === 'auto'
    ? initialGraphicsDetection.tier
    : initialSavedGraphicsMode;

interface WorkshopState {
  // Game phase & two-space entrance flow
  gamePhase: GamePhase;
  sceneArea: SceneArea;
  isTransitioningArea: boolean;
  loadingDestination: SceneArea | null;
  transitionLabel: string;
  loadingSubtitle: string;
  loadingTipIndex: number;
  isNearStudioDoor: boolean;
  isNearExitDoor: boolean;
  isNearGuide: boolean;
  isGuideDialogueOpen: boolean;
  hasEnteredStudio: boolean;

  // Player & room navigation
  playerName: string;
  playerOutfitHex: string;
  playerAccessory: AvatarAccessory;
  activeZone: StationZone;
  nearbyZone: NearbyStationZone;
  seatedStoolId: string | null;
  nearbyStoolId: string | null;
  nearbyBotId: string | null;
  inspectedBotId: string | null;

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

  // Social bots, Chat & Community showcase (Indoor Studio)
  bots: WorkshopParticipant[];
  chatMessages: WorkshopChatMessage[];
  isChatOpen: boolean;
  unreadChatCount: number;
  showcaseItems: CraftedDiffuser[];
  latestCreatedDiffuser: CraftedDiffuser | null;
  isIdentityModalOpen: boolean;
  inspectedDiffuserId: string | null;

  // Exterior Garden Bots, Benches & Isolated Garden Chat
  gardenBots: WorkshopParticipant[];
  gardenChatMessages: WorkshopChatMessage[];
  isGardenChatOpen: boolean;
  unreadGardenChatCount: number;
  seatedGardenSeatId: string | null;
  nearbyGardenSeatId: string | null;

  // Audio, Graphics & UI flags
  isMusicEnabled: boolean;
  isSfxEnabled: boolean;
  musicVolume: number;
  graphicsMode: GraphicsMode;
  resolvedGraphicsTier: GraphicsTier;
  autoDetectedTier: GraphicsTier;
  graphicsReasonVi: string;
  liveFps: number;
  toastMessage: string | null;

  // Actions
  startGame: () => void;
  setNearStudioDoor: (near: boolean) => void;
  setNearExitDoor: (near: boolean) => void;
  setNearGuide: (near: boolean) => void;
  setGuideDialogueOpen: (open: boolean) => void;
  enterStudioInterior: () => void;
  exitStudioToCourtyard: () => void;
  markEnteredStudio: () => void;
  initPresence: () => () => void;
  setPlayerProfile: (name: string, outfitHex: string, accessory: AvatarAccessory) => void;
  setNearbyZone: (zone: NearbyStationZone) => void;
  setNearbyStoolId: (stoolId: string | null) => void;
  setNearbyBotId: (botId: string | null) => void;
  sitOnStool: (stoolId: string) => void;
  standUpFromStool: () => void;
  setNearbyGardenSeatId: (seatId: string | null) => void;
  sitOnGardenSeat: (seatId: string) => void;
  standUpFromGardenSeat: () => void;
  openBotInspect: (botId: string | null) => void;
  cloneBotCurrentMix: (bot: WorkshopParticipant) => void;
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

  toggleChatOpen: () => void;
  sendPlayerChat: (text: string) => void;
  sendQuickReaction: (emoji: string, label: string) => void;

  toggleGardenChatOpen: () => void;
  sendGardenChat: (text: string) => void;

  toggleMusic: () => void;
  toggleSfx: () => void;
  setMusicVolume: (volume: number) => void;
  setGraphicsMode: (mode: GraphicsMode) => void;
  autoDowngradeGraphicsTier: () => void;
  setLiveFps: (fps: number) => void;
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
  gamePhase: 'title',
  sceneArea: 'courtyard',
  isTransitioningArea: false,
  loadingDestination: null,
  transitionLabel: 'MIYAKO HOME GARDEN',
  loadingSubtitle: 'ĐỘC BẢN - CHUYÊN SÂU',
  loadingTipIndex: 0,
  isNearStudioDoor: false,
  isNearExitDoor: false,
  isNearGuide: false,
  isGuideDialogueOpen: false,
  hasEnteredStudio: false,

  playerName: 'Bạn',
  playerOutfitHex: '#F97316',
  playerAccessory: 'headphones',
  activeZone: 'roam',
  nearbyZone: null,
  seatedStoolId: null,
  nearbyStoolId: null,
  nearbyBotId: null,
  inspectedBotId: null,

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
  chatMessages: presenceService.getInitialChatMessages?.() ?? [],
  isChatOpen: true,
  unreadChatCount: 0,
  showcaseItems: presenceService.getInitialShowcaseItems(),
  latestCreatedDiffuser: null,
  isIdentityModalOpen: false,
  inspectedDiffuserId: null,

  gardenBots: gardenBotService.getParticipants(),
  gardenChatMessages: gardenBotService.getInitialGardenChat(),
  isGardenChatOpen: true,
  unreadGardenChatCount: 0,
  seatedGardenSeatId: null,
  nearbyGardenSeatId: null,

  isMusicEnabled: true,
  isSfxEnabled: true,
  musicVolume: 0.45,
  graphicsMode: initialSavedGraphicsMode,
  resolvedGraphicsTier: initialResolvedTier,
  autoDetectedTier: initialGraphicsDetection.tier,
  graphicsReasonVi: initialGraphicsDetection.reasonVi,
  liveFps: 60,
  toastMessage: null,

  startGame: () => {
    if (get().isTransitioningArea) return;
    soundEngine.unlockAndStart();
    soundEngine.playBottlePick();
    set((state) => ({
      isTransitioningArea: true,
      loadingDestination: 'courtyard',
      transitionLabel: 'MIYAKO HOME GARDEN',
      loadingSubtitle: 'KHÔNG GIAN TRẢI NGHIỆM • ĐANG MỞ SÂN VƯỜN',
      loadingTipIndex: state.loadingTipIndex + 1,
    }));

    window.setTimeout(() => {
      motionBridge.playerPos = [...COURTYARD_SPAWN];
      motionBridge.playerTarget = [...COURTYARD_SPAWN];
      motionBridge.playerPath = [];
      motionBridge.playerRotY = Math.PI;
      motionBridge.playerMoving = false;
      motionBridge.playerSeatedStoolId = null;
      motionBridge.pendingSeatStoolId = null;
      set({
        gamePhase: 'playing',
        sceneArea: 'courtyard',
        isNearStudioDoor: false,
        isNearExitDoor: false,
        hasEnteredStudio: false,
        activeZone: 'roam',
        seatedStoolId: null,
        seatedGardenSeatId: null,
        nearbyGardenSeatId: null,
        toastMessage:
          'Bạn đang ở sân vườn Miyako Home • Ngồi ghế chill hoặc tới cửa bấm E để vào Studio 🌿',
      });
    }, 550);

    window.setTimeout(() => {
      set({ isTransitioningArea: false, loadingDestination: null });
    }, 1250);
  },

  setNearStudioDoor: (isNearStudioDoor) => set({ isNearStudioDoor }),
  setNearExitDoor: (isNearExitDoor) => set({ isNearExitDoor }),
  setNearGuide: (isNearGuide) => set({ isNearGuide }),
  setGuideDialogueOpen: (isGuideDialogueOpen) => set({ isGuideDialogueOpen }),

  enterStudioInterior: () => {
    if (get().sceneArea === 'interior' || get().isTransitioningArea) return;
    soundEngine.playSniffChime();
    set((state) => ({
      isTransitioningArea: true,
      loadingDestination: 'interior',
      transitionLabel: 'MIYAKO HOME STUDIO',
      loadingSubtitle: 'QUY TRÌNH TEST HƯƠNG • ĐỘC BẢN - CHUYÊN SÂU',
      loadingTipIndex: state.loadingTipIndex + 1,
      isNearStudioDoor: false,
      isNearExitDoor: false,
      seatedGardenSeatId: null,
      nearbyGardenSeatId: null,
    }));

    window.setTimeout(() => {
      motionBridge.playerPos = [...INTERIOR_SPAWN];
      motionBridge.playerTarget = [...INTERIOR_SPAWN];
      motionBridge.playerPath = [];
      motionBridge.playerRotY = Math.PI;
      motionBridge.playerMoving = false;
      motionBridge.playerSeatedStoolId = null;
      motionBridge.pendingSeatStoolId = null;
      set({
        sceneArea: 'interior',
        hasEnteredStudio: true,
        activeZone: 'roam',
        seatedStoolId: null,
        seatedGardenSeatId: null,
        nearbyGardenSeatId: null,
        toastMessage: 'Chào mừng vào Miyako Home Studio! Khám phá kệ hương & bàn pha chế nhé ✨',
      });
    }, 550);

    window.setTimeout(() => {
      set({ isTransitioningArea: false, loadingDestination: null });
    }, 1250);
  },

  exitStudioToCourtyard: () => {
    if (get().sceneArea === 'courtyard' || get().isTransitioningArea) return;
    soundEngine.playSniffChime();
    set((state) => ({
      isTransitioningArea: true,
      loadingDestination: 'courtyard',
      transitionLabel: 'MIYAKO HOME GARDEN',
      loadingSubtitle: 'KHÔNG GIAN SÂN VƯỜN • THƯ THÁI & GIAO LƯU',
      loadingTipIndex: state.loadingTipIndex + 1,
      isNearStudioDoor: false,
      isNearExitDoor: false,
      isNearGuide: false,
      isGuideDialogueOpen: false,
      seatedStoolId: null,
      seatedGardenSeatId: null,
      nearbyGardenSeatId: null,
      inspectedBotId: null,
      inspectedDiffuserId: null,
    }));

    window.setTimeout(() => {
      motionBridge.playerPos = [...COURTYARD_EXIT_SPAWN];
      motionBridge.playerTarget = [...COURTYARD_EXIT_SPAWN];
      motionBridge.playerPath = [];
      motionBridge.playerRotY = 0;
      motionBridge.playerMoving = false;
      motionBridge.playerSeatedStoolId = null;
      motionBridge.pendingSeatStoolId = null;
      set({
        sceneArea: 'courtyard',
        activeZone: 'roam',
        seatedGardenSeatId: null,
        nearbyGardenSeatId: null,
        toastMessage: 'Bạn đã mở cửa ra sân vườn trước Miyako Home Studio 🌿',
      });
    }, 550);

    window.setTimeout(() => {
      set({ isTransitioningArea: false, loadingDestination: null });
    }, 1250);
  },

  markEnteredStudio: () => {
    get().enterStudioInterior();
  },

  initPresence: () => {
    presenceService.start(({ participants, newCreations, newChatMessages }) => {
      const cur = get();
      if (newChatMessages.length > 0 && cur.gamePhase === 'playing' && cur.sceneArea === 'interior') {
        soundEngine.playChatPop();
      }
      set((state) => {
        const mergedShowcase =
          newCreations.length > 0
            ? [...newCreations, ...state.showcaseItems].slice(0, 12)
            : state.showcaseItems;

        const mergedChat =
          newChatMessages.length > 0
            ? [...state.chatMessages, ...newChatMessages].slice(-40)
            : state.chatMessages;

        const addedUnread =
          !state.isChatOpen && newChatMessages.length > 0
            ? newChatMessages.length
            : 0;

        return {
          bots: participants,
          showcaseItems: mergedShowcase,
          chatMessages: mergedChat,
          unreadChatCount: state.unreadChatCount + addedUnread,
        };
      });
    });

    gardenBotService.start(({ participants, newChatMessages }) => {
      const cur = get();
      if (newChatMessages.length > 0 && cur.gamePhase === 'playing' && cur.sceneArea === 'courtyard') {
        soundEngine.playChatPop();
      }
      set((state) => {
        const mergedGardenChat =
          newChatMessages.length > 0
            ? [...state.gardenChatMessages, ...newChatMessages].slice(-40)
            : state.gardenChatMessages;

        const addedGardenUnread =
          !state.isGardenChatOpen && newChatMessages.length > 0
            ? newChatMessages.length
            : 0;

        return {
          gardenBots: participants,
          gardenChatMessages: mergedGardenChat,
          unreadGardenChatCount: state.unreadGardenChatCount + addedGardenUnread,
        };
      });
    });

    return () => {
      presenceService.stop();
      gardenBotService.stop();
    };
  },

  setPlayerProfile: (playerName, playerOutfitHex, playerAccessory) =>
    set({ playerName, playerOutfitHex, playerAccessory }),

  setNearbyZone: (nearbyZone) => set({ nearbyZone }),
  setNearbyStoolId: (nearbyStoolId) => set({ nearbyStoolId }),
  setNearbyBotId: (nearbyBotId) => set({ nearbyBotId }),

  sitOnStool: (stoolId) => {
    const stool = STUDIO_STOOLS.find((s) => s.id === stoolId);
    if (!stool) return;
    soundEngine.playUiClick();

    const dist = Math.hypot(
      motionBridge.playerPos[0] - stool.position[0],
      motionBridge.playerPos[2] - stool.position[2]
    );

    if (dist <= 0.95) {
      motionBridge.playerPos[0] = stool.position[0];
      motionBridge.playerPos[2] = stool.position[2];
      motionBridge.playerTarget[0] = stool.position[0];
      motionBridge.playerTarget[2] = stool.position[2];
      motionBridge.playerPath = [];
      motionBridge.playerRotY = stool.facingRotY;
      motionBridge.playerMoving = false;
      motionBridge.playerSeatedStoolId = stool.id;
      motionBridge.pendingSeatStoolId = null;
      set({
        activeZone: 'roam',
        seatedStoolId: stool.id,
        toastMessage: `Đã ngồi thư giãn tại ${stool.label} ✨`,
      });
    } else {
      setPlayerWalkTarget(stool.position[0], stool.position[2]);
      motionBridge.pendingSeatStoolId = stool.id;
      set({
        activeZone: 'roam',
        seatedStoolId: null,
      });
    }
  },

  standUpFromStool: () => {
    motionBridge.playerSeatedStoolId = null;
    motionBridge.pendingSeatStoolId = null;
    if (get().seatedStoolId !== null) {
      set({ seatedStoolId: null });
    }
  },

  setNearbyGardenSeatId: (nearbyGardenSeatId) => set({ nearbyGardenSeatId }),

  sitOnGardenSeat: (seatId) => {
    const requested = GARDEN_SEATS.find((s) => s.id === seatId);
    if (!requested) return;
    soundEngine.playUiClick();

    let seat = requested;
    if (isGardenSeatOccupiedByBot(seat.id)) {
      const sameBenchAlt = GARDEN_SEATS.find(
        (s) => s.label === requested.label && s.id !== requested.id && !isGardenSeatOccupiedByBot(s.id)
      );
      if (sameBenchAlt) {
        seat = sameBenchAlt;
      } else {
        set({
          toastMessage: `${requested.label} đang có bạn ngồi hết rồi, bạn thử ghế bên kia nhé! 🪑`,
        });
        return;
      }
    }

    const dist = Math.hypot(
      motionBridge.playerPos[0] - seat.position[0],
      motionBridge.playerPos[2] - seat.position[2]
    );

    if (dist <= 1.05) {
      motionBridge.playerPos[0] = seat.position[0];
      motionBridge.playerPos[2] = seat.position[2];
      motionBridge.playerTarget[0] = seat.position[0];
      motionBridge.playerTarget[2] = seat.position[2];
      motionBridge.playerPath = [];
      motionBridge.playerRotY = seat.facingRotY;
      motionBridge.playerMoving = false;
      motionBridge.playerSeatedStoolId = seat.id;
      motionBridge.pendingSeatStoolId = null;
      set({
        seatedGardenSeatId: seat.id,
        toastMessage: `Đã ngồi thư giãn tại ${seat.label} 🌿`,
      });
    } else {
      setCourtyardWalkTarget(seat.position[0], seat.position[2]);
      motionBridge.pendingSeatStoolId = seat.id;
      set({ seatedGardenSeatId: null });
    }
  },

  standUpFromGardenSeat: () => {
    motionBridge.playerSeatedStoolId = null;
    motionBridge.pendingSeatStoolId = null;
    if (get().seatedGardenSeatId !== null) {
      set({ seatedGardenSeatId: null });
    }
  },

  openBotInspect: (inspectedBotId) => {
    if (inspectedBotId) {
      soundEngine.playBottlePick();
    }
    set({ inspectedBotId });
  },

  cloneBotCurrentMix: (bot) => {
    const validIds = bot.heldNoteIds.filter((id) => Boolean(SCENT_NOTE_MAP[id])).slice(0, 4);
    const nextDrops: FormulaDrop[] =
      validIds.length > 0
        ? validIds.map((noteId, idx) => ({ noteId, drops: idx === 0 ? 3 : 2 }))
        : get().drops;
    const nextDesign: DiffuserDesign = {
      ...bot.activeDesign,
      customName: `${bot.activeDesign.customName || 'Công Thức Studio'} (Remix)`,
    };
    soundEngine.playInsertReeds();
    motionBridge.playerSeatedStoolId = null;
    motionBridge.pendingSeatStoolId = null;
    setPlayerWalkTarget(-0.7, 1.1);
    motionBridge.benchSpinY = 0;
    set({
      drops: nextDrops,
      design: nextDesign,
      liveEvaluation: recalculate(nextDrops, nextDesign),
      inspectedBotId: null,
      seatedStoolId: null,
      activeZone: 'bench',
      toastMessage: `Đã lấy công thức đang pha của ${bot.displayName} lên bàn!`,
    });
  },

  goToZone: (zone) => {
    soundEngine.playUiClick();
    motionBridge.playerSeatedStoolId = null;
    motionBridge.pendingSeatStoolId = null;
    if (zone === 'shelf') setPlayerWalkTarget(-0.6, -1.9);
    else if (zone === 'bench') {
      setPlayerWalkTarget(-0.7, 1.1);
      motionBridge.benchSpinY = 0;
    } else if (zone === 'showcase') setPlayerWalkTarget(3.35, 1.25);

    set((state) => ({
      activeZone: zone,
      seatedStoolId: null,
      isGuideDialogueOpen: false,
      hasEnteredStudio: state.hasEnteredStudio || zone !== 'roam',
    }));
  },

  setGameMode: (gameMode) => {
    soundEngine.playUiClick();
    set({ gameMode });
  },
  setActiveChallengeId: (activeChallengeId) => {
    soundEngine.playUiClick();
    set({ activeChallengeId });
  },

  setFamilyFilter: (selectedFamilyFilter) => {
    soundEngine.playUiClick();
    set({ selectedFamilyFilter, selectedSubfamilyFilter: null });
  },

  setSubfamilyFilter: (selectedSubfamilyFilter) => {
    soundEngine.playUiClick();
    set((state) => ({
      selectedSubfamilyFilter,
      selectedFamilyFilter: selectedSubfamilyFilter
        ? 'all'
        : state.selectedFamilyFilter,
    }));
  },

  setLayerFilter: (selectedLayerFilter) => {
    soundEngine.playUiClick();
    set({ selectedLayerFilter });
  },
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

    const playerAnnouncement: WorkshopChatMessage = {
      id: `chat_craft_${Date.now()}`,
      senderId: 'local_player',
      senderName: state.playerName,
      senderKind: 'local',
      avatarColorHex: state.playerOutfitHex,
      badgeEmoji: '✨',
      text: `Vừa hoàn thành bình "${finalDesign.customName}" (${evaluation.archetype.titleVi}) ✨`,
      timestamp: Date.now(),
      linkedDiffuserId: created.id,
      linkedDiffuserName: finalDesign.customName,
    };

    soundEngine.playSuccessFanfare();
    presenceService.publishCreation(created);
    presenceService.sendPlayerCelebrationReaction(created);

    set((prev) => ({
      design: finalDesign,
      latestCreatedDiffuser: created,
      showcaseItems: [created, ...prev.showcaseItems].slice(0, 12),
      chatMessages: [...prev.chatMessages, playerAnnouncement].slice(-40),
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

  toggleLikeDiffuser: (diffuserId) => {
    soundEngine.playHeartLike();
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
    }));
  },

  cloneDiffuserFormula: (diffuser) => {
    const nextDrops = diffuser.drops.map((d) => ({ ...d }));
    const nextDesign: DiffuserDesign = {
      ...diffuser.design,
      customName: `${diffuser.design.customName} (Remix)`,
    };
    soundEngine.playInsertReeds();
    motionBridge.playerSeatedStoolId = null;
    motionBridge.pendingSeatStoolId = null;
    setPlayerWalkTarget(-0.7, 1.1);
    motionBridge.benchSpinY = 0;
    set({
      drops: nextDrops,
      design: nextDesign,
      liveEvaluation: recalculate(nextDrops, nextDesign),
      inspectedDiffuserId: null,
      seatedStoolId: null,
      activeZone: 'bench',
      toastMessage: `Đã nạp công thức của ${diffuser.creatorName} lên bàn điều chế!`,
    });
  },

  toggleChatOpen: () =>
    set((state) => ({
      isChatOpen: !state.isChatOpen,
      unreadChatCount: !state.isChatOpen ? 0 : state.unreadChatCount,
    })),

  sendPlayerChat: (text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    soundEngine.playChatPop();
    const state = get();
    const localMsg: WorkshopChatMessage = {
      id: `chat_local_${Date.now()}`,
      senderId: 'local_player',
      senderName: state.playerName,
      senderKind: 'local',
      avatarColorHex: state.playerOutfitHex,
      badgeEmoji: '💬',
      text: trimmed,
      timestamp: Date.now(),
    };
    set((prev) => ({
      chatMessages: [...prev.chatMessages, localMsg].slice(-40),
    }));
    presenceService.handlePlayerChatMessage?.(state.playerName, trimmed);
  },

  sendQuickReaction: (emoji, label) => {
    get().sendPlayerChat(`${emoji} ${label}`);
  },

  toggleGardenChatOpen: () =>
    set((state) => ({
      isGardenChatOpen: !state.isGardenChatOpen,
      unreadGardenChatCount: !state.isGardenChatOpen ? 0 : state.unreadGardenChatCount,
    })),

  sendGardenChat: (text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    soundEngine.playChatPop();
    const state = get();
    const playerMsg = gardenBotService.handleGardenPlayerMessage(
      state.playerName,
      state.playerOutfitHex,
      trimmed,
      (replyMsg) => {
        const cur = get();
        if (cur.gamePhase === 'playing' && cur.sceneArea === 'courtyard') {
          soundEngine.playChatPop();
        }
        set((prev) => ({
          gardenChatMessages: [...prev.gardenChatMessages, replyMsg].slice(-40),
          unreadGardenChatCount: !prev.isGardenChatOpen
            ? prev.unreadGardenChatCount + 1
            : prev.unreadGardenChatCount,
        }));
      }
    );
    set((prev) => ({
      gardenChatMessages: [...prev.gardenChatMessages, playerMsg].slice(-40),
    }));
  },

  toggleMusic: () =>
    set((state) => {
      const next = !state.isMusicEnabled;
      soundEngine.setMusicEnabled(next);
      return { isMusicEnabled: next };
    }),

  toggleSfx: () =>
    set((state) => {
      const next = !state.isSfxEnabled;
      soundEngine.setSfxEnabled(next);
      if (next) soundEngine.playUiClick();
      return { isSfxEnabled: next };
    }),

  setMusicVolume: (volume) => {
    const clamped = Math.max(0, Math.min(1, volume));
    soundEngine.setMusicVolume(clamped);
    set({ musicVolume: clamped });
  },

  setGraphicsMode: (mode) => {
    soundEngine.playUiClick();
    saveGraphicsMode(mode);
    const resolved = mode === 'auto' ? get().autoDetectedTier : mode;
    set({
      graphicsMode: mode,
      resolvedGraphicsTier: resolved,
      toastMessage:
        mode === 'auto'
          ? `Đồ họa Tự động: đang dùng mức ${GRAPHICS_PRESETS[resolved].shortLabelVi}`
          : `Đã chuyển đồ họa sang mức ${GRAPHICS_PRESETS[resolved].labelVi}`,
    });
  },

  autoDowngradeGraphicsTier: () => {
    const st = get();
    if (st.graphicsMode !== 'auto') return;
    if (st.resolvedGraphicsTier === 'high') {
      set({
        resolvedGraphicsTier: 'medium',
        toastMessage: 'FPS giảm nhẹ — tự động hạ đồ họa xuống Trung Bình để mượt hơn ✨',
      });
    } else if (st.resolvedGraphicsTier === 'medium') {
      set({
        resolvedGraphicsTier: 'low',
        toastMessage: 'Máy hơi tải nặng — tự động chuyển sang đồ họa Thấp để giữ mượt mà!',
      });
    }
  },

  setLiveFps: (liveFps) => set({ liveFps }),

  clearToast: () => set({ toastMessage: null }),
}));
