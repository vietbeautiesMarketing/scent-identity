import { create } from 'zustand';
import { soundEngine } from '../audio/soundEngine';
import { RANDOM_DIFFUSER_NAMES } from '../data/archetypes';
import { getChallengeById, WORKSHOP_CHALLENGES } from '../data/challenges';
import {
  MissionId,
  STUDIO_MISSION_MAP,
} from '../data/missions';
import { SCENT_NOTE_MAP } from '../data/scentNotes';
import {
  createDirect50Voucher,
  generateVoucherDeck,
  isDirect50Zodiac,
  VoucherOffer,
} from '../data/vouchers';
import { matchFormulaToZodiac } from '../data/zodiacCollection';
import {
  createDefaultDiffuserDesign,
  evaluateBlend,
  scoreChallengeSubmission,
} from '../engine/fragranceEngine';
import { LocalBotPresenceService } from '../services/presence/LocalBotPresenceService';
import { GardenBotService } from '../services/presence/GardenBotService';
import {
  CloudflareMultiplayerClient,
  fetchPersistedCreations,
  MultiplayerStatus,
  persistCreationToServer,
  sendCreationLike,
} from '../services/presence/CloudflareMultiplayerClient';
import {
  loadMyCreations,
  randomId,
  rememberLike,
  rememberOwnCreation,
  saveMyCreations,
} from '../services/creationsLocal';
import { trackEvent } from '../utils/analytics';
import {
  CHAT_COOLDOWN_MS,
  sanitizeChatText,
  sanitizePlayerName,
} from '../utils/chatSafety';
import {
  normalizeRoomId,
  resolveRoomIdFromSearch,
} from '../utils/roomLink';
import {
  COURTYARD_EXIT_SPAWN,
  COURTYARD_SPAWN,
  GARDEN_SEATS,
  INTERIOR_SPAWN,
  isGardenSeatOccupiedByBot,
  motionBridge,
  NearbyStationZone,
  resetPlayerJump,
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
  recommendZodiacForProfile,
  VisitorAgeGroup,
  VisitorGender,
  VisitorProfile,
  VisitorSpace,
  VisitorStyle,
  ZODIAC_PRODUCT_MAP,
  ZodiacId,
} from '../data/zodiacCollection';
import {
  compareGraphicsTier,
  detectDeviceGraphicsPreset,
  getHigherGraphicsTier,
  getLowerGraphicsTier,
  getMaxAutoGraphicsTier,
  GraphicsMode,
  GraphicsTier,
  loadSavedGraphicsMode,
  saveGraphicsMode,
} from '../utils/graphicsQuality';
import {
  loadStudioEntryPromptSeen,
  loadStudioTutorialDone,
  loadWorldWelcomeSeen,
  saveStudioEntryPromptSeen,
  saveStudioTutorialDone,
  saveWorldWelcomeSeen,
} from '../utils/studioTutorial';
import { createStorySlice, type StorySliceState } from './storySlice';
import { createDailySlice, type DailySliceState } from './dailySlice';
import { loadDailyProgress, saveDailyProgress } from '../engine/dailyStreak';
import { createCheckinSlice, pushLevelUpNotices, type CheckinSliceState } from './checkinSlice';
import { createAccountSlice, isApplyingCloudSave, type AccountSliceState } from './accountSlice';
import { createAlbumSlice, type AlbumSliceState } from './albumSlice';
import { createTetSlice, type TetSliceState } from './tetSlice';
import { getDailyKey, getDailyNow } from '../engine/dailyOrder';
import { getSeason } from '../engine/season';
import { loadTetProgress, saveTetProgress } from '../engine/tetEvent';
import { createChallengeSlice, type ChallengeSliceState } from './challengeSlice';
import { createFriendshipSlice, type FriendshipSliceState } from './friendshipSlice';
import { loadFriendsProgress, saveFriendsProgress } from '../engine/friendship';
import { readChallengeFromSearch } from '../engine/shareChallenge';
import { loadAlbumProgress, saveAlbumProgress } from '../engine/zodiacAlbum';
import { loadCheckinProgress, saveCheckinProgress } from '../engine/checkin';
import { diffLevelUps, getArtisanLevel } from '../engine/artisanLevel';
import { getPlayerBadgeEmoji } from '../engine/cosmetics';
import { loadStoryProgress, saveStoryProgress } from '../engine/storyEngine';
import type { CraftSummary } from '../data/story/types';

export type StationZone = 'roam' | 'shelf' | 'bench' | 'showcase';
export type GameMode = 'free' | 'challenge';
export type GamePhase = 'title' | 'playing';
export type SceneArea = 'courtyard' | 'interior';
export type CourtyardMascotId = 'chi_nha' | 'hoang' | 'momo' | 'chi_nhi' | 'bot';

const presenceService = new LocalBotPresenceService();
const gardenBotService = new GardenBotService();
const multiplayerClient = new CloudflareMultiplayerClient();
let lastLocalChatSentAt = 0;
const initialGraphicsDetection = detectDeviceGraphicsPreset();
const initialSavedGraphicsMode = loadSavedGraphicsMode();
const initialResolvedTier: GraphicsTier =
  initialSavedGraphicsMode === 'auto'
    ? initialGraphicsDetection.tier
    : initialSavedGraphicsMode;

const initialCompactViewport =
  typeof window !== 'undefined' &&
  (window.innerWidth <= 900 ||
    (typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches));

export interface WorkshopState
  extends StorySliceState,
    DailySliceState,
    CheckinSliceState,
    AlbumSliceState,
    TetSliceState,
    ChallengeSliceState,
    FriendshipSliceState,
    AccountSliceState {
  // Game phase & two-space entrance flow
  gamePhase: GamePhase;
  sceneArea: SceneArea;
  isTransitioningArea: boolean;
  loadingMode: 'intro' | 'transition' | null;
  isIntroReady: boolean;
  loadingDestination: SceneArea | null;
  transitionLabel: string;
  loadingSubtitle: string;
  loadingTipIndex: number;
  isNearStudioDoor: boolean;
  isNearExitDoor: boolean;
  isNearGuide: boolean;
  isGuideDialogueOpen: boolean;
  isNearGiftCorner: boolean;
  isGiftCardOpen: boolean;
  hasEnteredStudio: boolean;
  visitorProfile: VisitorProfile | null;
  recommendedZodiacId: ZodiacId | null;
  hasCompletedOnboarding: boolean;
  hasCompletedStudioTutorial: boolean;
  hasSeenWorldWelcome: boolean;
  isWorldWelcomeOpen: boolean;
  hasSeenStudioEntryPrompt: boolean;
  isStudioEntryPromptOpen: boolean;
  isStudioDoorOpening: boolean;
  isOnboardingOpen: boolean;
  discoveryStage: 'not_started' | 'ask_style' | 'ask_space' | 'revealed';
  isWhisperDismissed: boolean;
  isZodiacRevealOpen: boolean;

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

  // Missions
  completedMissionIds: MissionId[];
  isMissionPanelOpen: boolean;
  missionPanelTab: 'story' | 'orders';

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
  isVoucherPopupOpen: boolean;
  voucherDeck: VoucherOffer[];
  claimedVoucher: VoucherOffer | null;
  inspectedDiffuserId: string | null;

  // Exterior Garden Bots, Benches & Isolated Garden Chat
  gardenBots: WorkshopParticipant[];
  gardenChatMessages: WorkshopChatMessage[];
  isGardenChatOpen: boolean;
  unreadGardenChatCount: number;
  seatedGardenSeatId: string | null;
  nearbyGardenSeatId: string | null;
  nearbyCourtyardMascotId: CourtyardMascotId | null;

  // Online Multiplayer (Cloudflare Workers + Durable Objects)
  roomId: string;
  multiplayerStatus: MultiplayerStatus;
  remotePlayers: WorkshopParticipant[];
  switchRoom: (roomId: string) => void;
  activeCourtyardMascotDialogue: CourtyardMascotId | null;

  // Audio, Graphics & UI flags
  isMusicEnabled: boolean;
  isSfxEnabled: boolean;
  musicVolume: number;
  graphicsMode: GraphicsMode;
  resolvedGraphicsTier: GraphicsTier;
  autoDetectedTier: GraphicsTier;
  isMobileDevice: boolean;
  autoUpgradeCeiling: GraphicsTier | null;
  graphicsReasonVi: string;
  liveFps: number;

  // Actions
  startGame: () => void;
  dismissIntroLoading: () => void;
  setNearStudioDoor: (near: boolean) => void;
  setNearExitDoor: (near: boolean) => void;
  setNearGuide: (near: boolean) => void;
  /** `bypassStory` opens the regular chit-chat even when the story has a beat for the guide. */
  setGuideDialogueOpen: (open: boolean, bypassStory?: boolean) => void;
  setNearGiftCorner: (near: boolean) => void;
  setGiftCardOpen: (open: boolean) => void;
  openOnboarding: () => void;
  closeOnboarding: (markCompleted?: boolean) => void;
  dismissStudioTutorial: () => void;
  closeWorldWelcome: () => void;
  cancelStudioEntryPrompt: () => void;
  confirmEnterStudioWithGlow: () => void;
  completeStep1CheckIn: (input: {
    name: string;
    gender: VisitorGender;
    ageGroup: VisitorAgeGroup;
    zodiacId: ZodiacId | 'auto';
  }) => void;
  answerDiscoveryStyle: (style: VisitorStyle) => void;
  answerDiscoverySpace: (space: VisitorSpace) => void;
  setZodiacRevealOpen: (open: boolean) => void;
  dismissWhisper: () => void;
  applyZodiacPreset: (zodiacId: ZodiacId, targetZone?: StationZone) => void;
  completeOnboarding: (
    profile: VisitorProfile,
    nextAction: 'apply_bench' | 'browse_shelf' | 'roam',
    chosenZodiacId?: ZodiacId
  ) => void;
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
  setNearbyCourtyardMascotId: (mascotId: CourtyardMascotId | null) => void;
  openCourtyardMascotDialogue: (mascotId: CourtyardMascotId | null, bypassStory?: boolean) => void;
  openBotInspect: (botId: string | null) => void;
  cloneBotCurrentMix: (bot: WorkshopParticipant) => void;
  goToZone: (zone: StationZone) => void;
  setGameMode: (mode: GameMode) => void;
  setActiveChallengeId: (challengeId: string) => void;
  toggleMissionPanel: () => void;
  setMissionPanelOpen: (open: boolean) => void;
  setMissionPanelTab: (tab: 'story' | 'orders') => void;
  completeMission: (missionId: MissionId) => void;
  triggerMissionAction: (missionId: MissionId) => void;
  setFamilyFilter: (family: MainFamily | 'all') => void;
  setSubfamilyFilter: (subfamily: WheelSubfamily | null) => void;
  setLayerFilter: (layer: PyramidLayer | 'all') => void;
  setHoveredNoteId: (noteId: string | null) => void;

  toggleNoteOnTray: (noteId: string) => void;
  addNoteToTray: (noteId: string) => void;
  removeNoteFromTray: (noteId: string) => void;
  pourDrop: (noteId: string, amount?: number) => void;
  setNoteDrops: (noteId: string, drops: number) => void;
  resetPouredDrops: () => void;
  updateDesign: (patch: Partial<DiffuserDesign>) => void;
  randomizeDiffuserName: () => void;
  clearFormula: () => void;

  completeDiffuserCreation: () => void;
  closeIdentityModal: () => void;
  openVoucherPopup: () => void;
  claimVoucher: (voucherId: string) => void;
  closeVoucherPopup: (openIdentityAfter?: boolean) => void;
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
  autoUpgradeGraphicsTier: () => void;
  setLiveFps: (fps: number) => void;
}

const INITIAL_DROPS: FormulaDrop[] = [];

const INITIAL_DESIGN: DiffuserDesign = createDefaultDiffuserDesign();

function appendCompletedMission(
  completedMissionIds: MissionId[],
  missionId: MissionId
): { nextCompleted: MissionId[]; newlyCompleted: boolean } {
  if (completedMissionIds.includes(missionId)) {
    return { nextCompleted: completedMissionIds, newlyCompleted: false };
  }
  return {
    nextCompleted: [...completedMissionIds, missionId],
    newlyCompleted: true,
  };
}

function recalculate(drops: FormulaDrop[], design: DiffuserDesign): BlendEvaluation {
  return evaluateBlend(drops, design);
}

let introAutoDismissTimer: number | null = null;

function clearIntroAutoDismissTimer() {
  if (introAutoDismissTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(introAutoDismissTimer);
    introAutoDismissTimer = null;
  }
}

export const useWorkshopStore = create<WorkshopState>((set, get) => ({
  gamePhase: 'title',
  sceneArea: 'courtyard',
  isTransitioningArea: false,
  loadingMode: null,
  isIntroReady: false,
  loadingDestination: null,
  transitionLabel: 'MIYAKO HOME GARDEN',
  loadingSubtitle: 'ĐỘC BẢN - CHUYÊN SÂU',
  loadingTipIndex: 0,
  isNearStudioDoor: false,
  isNearExitDoor: false,
  isNearGuide: false,
  isGuideDialogueOpen: false,
  isNearGiftCorner: false,
  isGiftCardOpen: false,
  hasEnteredStudio: false,
  visitorProfile: null,
  recommendedZodiacId: null,
  hasCompletedOnboarding: false,
  hasCompletedStudioTutorial: loadStudioTutorialDone(),
  hasSeenWorldWelcome: loadWorldWelcomeSeen(),
  isWorldWelcomeOpen: false,
  hasSeenStudioEntryPrompt: loadStudioEntryPromptSeen(),
  isStudioEntryPromptOpen: false,
  isStudioDoorOpening: false,
  isOnboardingOpen: false,
  discoveryStage: 'not_started',
  isWhisperDismissed: false,
  isZodiacRevealOpen: false,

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

  completedMissionIds: [],
  isMissionPanelOpen: !initialCompactViewport,
  missionPanelTab: 'story',

  selectedFamilyFilter: 'all',
  selectedSubfamilyFilter: null,
  selectedLayerFilter: 'all',
  hoveredNoteId: null,

  drops: INITIAL_DROPS,
  design: INITIAL_DESIGN,
  liveEvaluation: recalculate(INITIAL_DROPS, INITIAL_DESIGN),

  bots: presenceService.getParticipants(),
  chatMessages: presenceService.getInitialChatMessages?.() ?? [],
  isChatOpen: !initialCompactViewport,
  unreadChatCount: 0,
  showcaseItems: presenceService.getInitialShowcaseItems(),
  latestCreatedDiffuser: null,
  isIdentityModalOpen: false,
  isVoucherPopupOpen: false,
  voucherDeck: [],
  claimedVoucher: null,
  inspectedDiffuserId: null,

  gardenBots: gardenBotService.getParticipants(),
  gardenChatMessages: gardenBotService.getInitialGardenChat(),
  isGardenChatOpen: !initialCompactViewport,
  unreadGardenChatCount: 0,
  seatedGardenSeatId: null,
  nearbyGardenSeatId: null,
  nearbyCourtyardMascotId: null,
  activeCourtyardMascotDialogue: null,

  roomId: resolveRoomIdFromSearch(
    typeof window !== 'undefined' ? window.location.search : ''
  ),
  multiplayerStatus: 'offline',
  remotePlayers: [],

  isMusicEnabled: true,
  isSfxEnabled: true,
  musicVolume: 0.72,
  graphicsMode: initialSavedGraphicsMode,
  resolvedGraphicsTier: initialResolvedTier,
  autoDetectedTier: initialGraphicsDetection.tier,
  isMobileDevice: initialGraphicsDetection.isMobile,
  autoUpgradeCeiling: null,
  graphicsReasonVi: initialGraphicsDetection.reasonVi,
  liveFps: 60,

  startGame: () => {
    if (get().isTransitioningArea) return;
    clearIntroAutoDismissTimer();
    soundEngine.unlockAndStart();
    const season = getSeason(getDailyKey(getDailyNow()));
    if (season === 'christmas') soundEngine.playSleighJingle();
    else if (season === 'tet') soundEngine.playTetMelody();
    set((state) => ({
      isTransitioningArea: true,
      loadingMode: 'intro',
      isIntroReady: false,
      loadingDestination: 'courtyard',
      transitionLabel: 'MIYAKO HOME GARDEN',
      loadingSubtitle: 'KHÔNG GIAN TRẢI NGHIỆM • SÂN VƯỜN & STUDIO HƯƠNG THƠM',
      loadingTipIndex: state.loadingTipIndex + 1,
    }));

    window.setTimeout(() => {
      motionBridge.playerPos = [...COURTYARD_SPAWN];
      motionBridge.playerTarget = [...COURTYARD_SPAWN];
      motionBridge.playerPath = [];
      motionBridge.playerRotY = Math.PI;
      motionBridge.playerMoving = false;
      motionBridge.playerRunning = false;
      motionBridge.playerSeatedStoolId = null;
      motionBridge.pendingSeatStoolId = null;
      resetPlayerJump();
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
        nearbyCourtyardMascotId: null,
        activeCourtyardMascotDialogue: null,
      });
    }, 550);

    window.setTimeout(() => {
      if (get().loadingMode === 'intro') {
        set({ isIntroReady: true });
      }
    }, 950);

    introAutoDismissTimer = window.setTimeout(() => {
      introAutoDismissTimer = null;
      if (get().loadingMode === 'intro') {
        const shouldShowWelcome = !get().hasSeenWorldWelcome;
        if (shouldShowWelcome) {
          soundEngine.playChatPop();
        }
        set({
          isTransitioningArea: false,
          loadingDestination: null,
          loadingMode: null,
          isIntroReady: false,
          isWorldWelcomeOpen: shouldShowWelcome,
        });
      }
    }, 8500);
  },

  dismissIntroLoading: () => {
    clearIntroAutoDismissTimer();
    soundEngine.playBottlePick();
    const shouldShowWelcome = !get().hasSeenWorldWelcome;
    if (shouldShowWelcome) {
      soundEngine.playChatPop();
    }
    set({
      isTransitioningArea: false,
      loadingDestination: null,
      loadingMode: null,
      isIntroReady: false,
      isWorldWelcomeOpen: shouldShowWelcome,
    });
  },

  setNearStudioDoor: (isNearStudioDoor) => set({ isNearStudioDoor }),
  setNearExitDoor: (isNearExitDoor) => set({ isNearExitDoor }),
  setNearGuide: (isNearGuide) => set({ isNearGuide }),
  setGuideDialogueOpen: (isGuideDialogueOpen, bypassStory = false) => {
    if (isGuideDialogueOpen && !bypassStory && get().talkToStoryNpc('guide')) return;
    set({ isGuideDialogueOpen });
  },
  setNearGiftCorner: (isNearGiftCorner) => set({ isNearGiftCorner }),
  setGiftCardOpen: (open) => {
    const currentlyOpen = get().isGiftCardOpen;
    if (open) {
      soundEngine.playSuccessFanfare();
    } else if (currentlyOpen) {
      soundEngine.playUiClick();
    }
    set({ isGiftCardOpen: open });
  },

  openOnboarding: () =>
    set({
      isOnboardingOpen: true,
      isGuideDialogueOpen: false,
      isZodiacRevealOpen: false,
    }),

  closeOnboarding: (markCompleted = true) =>
    set((state) => ({
      isOnboardingOpen: false,
      hasCompletedOnboarding: markCompleted ? true : state.hasCompletedOnboarding,
      discoveryStage:
        markCompleted && state.discoveryStage === 'not_started'
          ? 'ask_style'
          : state.discoveryStage,
    })),

  dismissStudioTutorial: () => {
    soundEngine.playUiClick();
    saveStudioTutorialDone();
    set({ hasCompletedStudioTutorial: true });
  },

  closeWorldWelcome: () => {
    soundEngine.playUiClick();
    saveWorldWelcomeSeen();
    set({ hasSeenWorldWelcome: true, isWorldWelcomeOpen: false });
  },

  completeStep1CheckIn: (input) => {
    const cleanName = input.name.trim() || get().playerName;
    soundEngine.playUiClick();
    set({
      playerName: cleanName,
      visitorProfile: {
        name: cleanName,
        gender: input.gender,
        ageGroup: input.ageGroup,
        zodiacId: input.zodiacId,
      },
      hasCompletedOnboarding: true,
      isOnboardingOpen: false,
      discoveryStage: 'ask_style',
      isWhisperDismissed: false,
    });
  },

  answerDiscoveryStyle: (style) => {
    soundEngine.playUiClick();
    set((state) => {
      const baseProfile: VisitorProfile = state.visitorProfile ?? {
        name: state.playerName,
        gender: 'female',
        ageGroup: '20_28',
        zodiacId: 'auto',
      };
      return {
        visitorProfile: { ...baseProfile, style },
        discoveryStage: 'ask_space',
        isWhisperDismissed: false,
      };
    });
  },

  answerDiscoverySpace: (space) => {
    soundEngine.playSniffChime();
    set((state) => {
      const baseProfile: VisitorProfile = state.visitorProfile ?? {
        name: state.playerName,
        gender: 'female',
        ageGroup: '20_28',
        zodiacId: 'auto',
        style: 'cozy_warm',
      };
      const updatedProfile: VisitorProfile = { ...baseProfile, space };
      const rec = recommendZodiacForProfile(updatedProfile);
      const { nextCompleted } = appendCompletedMission(
        state.completedMissionIds,
        'discover_zodiac'
      );
      return {
        visitorProfile: updatedProfile,
        recommendedZodiacId: rec.primary.id,
        discoveryStage: 'revealed',
        isWhisperDismissed: false,
        isZodiacRevealOpen: true,
        completedMissionIds: nextCompleted,
      };
    });
  },

  setZodiacRevealOpen: (isZodiacRevealOpen) => set({ isZodiacRevealOpen }),

  dismissWhisper: () => set({ isWhisperDismissed: true }),

  applyZodiacPreset: (zodiacId, targetZone) => {
    const zodiac = ZODIAC_PRODUCT_MAP[zodiacId];
    if (!zodiac) return;
    soundEngine.playBottlePick();
    set((state) => {
      const nextDrops = zodiac.studioDrops
        .slice(0, 3)
        .map((d) => ({ noteId: d.noteId, drops: 0 }));
      const nextDesign = {
        ...state.design,
        reedStyle: zodiac.recommendedDesign.reedStyle ?? state.design.reedStyle,
        reedCount: zodiac.recommendedDesign.reedCount ?? state.design.reedCount,
        botanicalAccent:
          zodiac.recommendedDesign.botanicalAccent ?? state.design.botanicalAccent,
        customName: `${zodiac.nameVi} • Miyako Zodiac`,
        tagline: zodiac.taglineVi,
      };
      const { nextCompleted } = appendCompletedMission(
        state.completedMissionIds,
        'discover_zodiac'
      );
      const afterOilMission =
        nextDrops.length >= 3
          ? appendCompletedMission(nextCompleted, 'pick_three_oils').nextCompleted
          : nextCompleted;
      return {
        drops: nextDrops,
        design: nextDesign,
        liveEvaluation: evaluateBlend(nextDrops, nextDesign),
        recommendedZodiacId: zodiac.id,
        isZodiacRevealOpen: false,
        completedMissionIds: afterOilMission,
      };
    });
    if (targetZone) {
      get().goToZone(targetZone);
    }
  },

  completeOnboarding: (profile, nextAction, chosenZodiacId) => {
    const rec = recommendZodiacForProfile(profile);
    const targetZodiac = chosenZodiacId
      ? ZODIAC_PRODUCT_MAP[chosenZodiacId]
      : rec.primary;
    const cleanName = profile.name.trim() || get().playerName;

    set((state) => ({
      playerName: cleanName,
      visitorProfile: { ...profile, name: cleanName },
      recommendedZodiacId: targetZodiac.id,
      hasCompletedOnboarding: true,
      discoveryStage: 'revealed',
      isOnboardingOpen: false,
      isZodiacRevealOpen: false,
      completedMissionIds: appendCompletedMission(
        state.completedMissionIds,
        'discover_zodiac'
      ).nextCompleted,
    }));

    if (nextAction === 'apply_bench') {
      get().applyZodiacPreset(targetZodiac.id, 'bench');
    } else if (nextAction === 'browse_shelf') {
      set({
        selectedFamilyFilter: targetZodiac.primaryFamily,
        selectedSubfamilyFilter: null,
        selectedLayerFilter: 'all',
      });
      get().goToZone('shelf');
    }
  },

  enterStudioInterior: () => {
    const state = get();
    if (
      state.sceneArea === 'interior' ||
      state.isTransitioningArea ||
      state.isStudioDoorOpening
    ) {
      return;
    }

    if (!state.hasSeenStudioEntryPrompt) {
      soundEngine.playChatPop();
      set({
        isStudioEntryPromptOpen: true,
        activeCourtyardMascotDialogue: null,
      });
      return;
    }

    soundEngine.playDoorOpen();
    soundEngine.stopCourtyardAmbience();
    set((curr) => ({
      isTransitioningArea: true,
      loadingMode: 'transition',
      isIntroReady: false,
      loadingDestination: 'interior',
      transitionLabel: 'MIYAKO HOME STUDIO',
      loadingSubtitle: 'QUY TRÌNH TEST HƯƠNG • ĐỘC BẢN - CHUYÊN SÂU',
      loadingTipIndex: curr.loadingTipIndex + 1,
      isNearStudioDoor: false,
      isNearExitDoor: false,
      seatedGardenSeatId: null,
      nearbyGardenSeatId: null,
      nearbyCourtyardMascotId: null,
      activeCourtyardMascotDialogue: null,
    }));

    window.setTimeout(() => {
      motionBridge.playerPos = [...INTERIOR_SPAWN];
      motionBridge.playerTarget = [...INTERIOR_SPAWN];
      motionBridge.playerPath = [];
      motionBridge.playerRotY = Math.PI;
      motionBridge.playerMoving = false;
      motionBridge.playerRunning = false;
      motionBridge.playerSeatedStoolId = null;
      motionBridge.pendingSeatStoolId = null;
      resetPlayerJump();
      set({
        sceneArea: 'interior',
        hasEnteredStudio: true,
        activeZone: 'roam',
        seatedStoolId: null,
        seatedGardenSeatId: null,
        nearbyGardenSeatId: null,
        nearbyCourtyardMascotId: null,
        activeCourtyardMascotDialogue: null,
      });
    }, 550);

    window.setTimeout(() => {
      set({
        isTransitioningArea: false,
        loadingMode: null,
        isIntroReady: false,
        loadingDestination: null,
        isOnboardingOpen: !get().hasCompletedOnboarding,
      });
    }, 1250);
  },

  cancelStudioEntryPrompt: () => {
    soundEngine.playUiClick();
    set({ isStudioEntryPromptOpen: false });
  },

  confirmEnterStudioWithGlow: () => {
    const state = get();
    if (
      state.sceneArea === 'interior' ||
      state.isTransitioningArea ||
      state.isStudioDoorOpening
    ) {
      return;
    }

    saveStudioEntryPromptSeen();
    soundEngine.playGrandStudioDoorOpen();
    soundEngine.stopCourtyardAmbience();

    set({
      hasSeenStudioEntryPrompt: true,
      isStudioEntryPromptOpen: false,
      isStudioDoorOpening: true,
      isNearStudioDoor: false,
      activeCourtyardMascotDialogue: null,
    });

    // At peak of the blinding white-gold light bloom (1400ms), switch directly
    // into the Studio interior without showing the loading screen.
    window.setTimeout(() => {
      motionBridge.playerPos = [...INTERIOR_SPAWN];
      motionBridge.playerTarget = [...INTERIOR_SPAWN];
      motionBridge.playerPath = [];
      motionBridge.playerRotY = Math.PI;
      motionBridge.playerMoving = false;
      motionBridge.playerRunning = false;
      motionBridge.playerSeatedStoolId = null;
      motionBridge.pendingSeatStoolId = null;
      resetPlayerJump();
      set({
        sceneArea: 'interior',
        hasEnteredStudio: true,
        activeZone: 'roam',
        seatedStoolId: null,
        seatedGardenSeatId: null,
        nearbyGardenSeatId: null,
        nearbyCourtyardMascotId: null,
        activeCourtyardMascotDialogue: null,
      });
    }, 1400);

    // After the white-gold bloom finishes dissolving into the live Studio (2350ms)
    window.setTimeout(() => {
      set({
        isStudioDoorOpening: false,
        isOnboardingOpen: !get().hasCompletedOnboarding,
      });
    }, 2350);
  },

  exitStudioToCourtyard: () => {
    if (get().sceneArea === 'courtyard' || get().isTransitioningArea) return;
    soundEngine.playDoorOpen();
    set((state) => ({
      isTransitioningArea: true,
      loadingMode: 'transition',
      isIntroReady: false,
      loadingDestination: 'courtyard',
      transitionLabel: 'MIYAKO HOME GARDEN',
      loadingSubtitle: 'KHÔNG GIAN SÂN VƯỜN • THƯ THÁI & GIAO LƯU',
      loadingTipIndex: state.loadingTipIndex + 1,
      isNearStudioDoor: false,
      isNearExitDoor: false,
      isNearGuide: false,
      isGuideDialogueOpen: false,
      isNearGiftCorner: false,
      isGiftCardOpen: false,
      isOnboardingOpen: false,
      seatedStoolId: null,
      seatedGardenSeatId: null,
      nearbyGardenSeatId: null,
      inspectedBotId: null,
      inspectedDiffuserId: null,
      isVoucherPopupOpen: false,
      isIdentityModalOpen: false,
    }));

    window.setTimeout(() => {
      motionBridge.playerPos = [...COURTYARD_EXIT_SPAWN];
      motionBridge.playerTarget = [...COURTYARD_EXIT_SPAWN];
      motionBridge.playerPath = [];
      motionBridge.playerRotY = 0;
      motionBridge.playerMoving = false;
      motionBridge.playerRunning = false;
      motionBridge.playerSeatedStoolId = null;
      motionBridge.pendingSeatStoolId = null;
      resetPlayerJump();
      set({
        sceneArea: 'courtyard',
        activeZone: 'roam',
        seatedGardenSeatId: null,
        nearbyGardenSeatId: null,
        nearbyCourtyardMascotId: null,
        activeCourtyardMascotDialogue: null,
      });
    }, 550);

    window.setTimeout(() => {
      set({
        isTransitioningArea: false,
        loadingMode: null,
        isIntroReady: false,
        loadingDestination: null,
      });
    }, 1250);
  },

  markEnteredStudio: () => {
    get().enterStudioInterior();
  },

  initPresence: () => {
    presenceService.start(
      ({ participants, newCreations, newChatMessages }) => {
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
      },
      () => get().sceneArea === 'interior' && !get().isTransitioningArea
    );

    gardenBotService.start(
      ({ participants, newChatMessages }) => {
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
      },
      () => get().sceneArea === 'courtyard' && !get().isTransitioningArea
    );

    const buildProfilePayload = () => {
      const s = get();
      const activity =
        s.activeZone === 'bench'
          ? 'crafting_diffuser'
          : s.activeZone === 'shelf'
            ? 'browsing_shelf'
            : s.activeZone === 'showcase'
              ? 'admiring_showcase'
              : 'roaming';
      return {
        displayName: s.playerName,
        avatar: {
          skinHex: '#FCD34D',
          outfitHex: s.playerOutfitHex,
          hairHex: '#3B2314',
          accessory: s.playerAccessory,
          badgeEmoji: '✨',
        },
        sceneArea: s.sceneArea,
        position: [
          motionBridge.playerPos[0],
          motionBridge.playerPos[1],
          motionBridge.playerPos[2],
        ] as [number, number, number],
        rotationY: motionBridge.playerRotY,
        activity: activity as 'roaming' | 'browsing_shelf' | 'crafting_diffuser' | 'admiring_showcase',
        heldNoteIds: s.drops.map((d) => d.noteId),
        activeDesign: s.design,
        isMoving: motionBridge.playerMoving,
        isRunning: motionBridge.playerRunning,
        isJumping: motionBridge.playerJumping,
        jumpY: motionBridge.playerJumpY,
        groundY: motionBridge.playerGroundY,
        seatedSeatId:
          s.sceneArea === 'courtyard'
            ? s.seatedGardenSeatId
            : motionBridge.playerSeatedStoolId,
      };
    };

    multiplayerClient.setCallbacks({
      onStatusChange: (multiplayerStatus) => {
        set({ multiplayerStatus });
        if (multiplayerStatus === 'full') {
          get().pushStoryNotice({
            kind: 'info',
            title: 'Phòng đã đầy (16/16)',
            body: 'Bạn vẫn chơi bình thường nhưng chưa thấy người khác. Bấm vào tên phòng để đổi phòng.',
          });
        }
      },
      onRoomChange: (roomId) => set({ roomId, remotePlayers: [] }),
      onRemotePlayersChange: (remotePlayers) => set({ remotePlayers }),
      onRemoteChat: (remoteMsg) => {
        const cur = get();
        if (cur.gamePhase === 'playing') {
          soundEngine.playChatPop();
        }
        set((state) => ({
          chatMessages: [...state.chatMessages, remoteMsg].slice(-40),
          gardenChatMessages: [...state.gardenChatMessages, remoteMsg].slice(-40),
          unreadChatCount:
            state.sceneArea === 'interior' && !state.isChatOpen
              ? state.unreadChatCount + 1
              : state.unreadChatCount,
          unreadGardenChatCount:
            state.sceneArea === 'courtyard' && !state.isGardenChatOpen
              ? state.unreadGardenChatCount + 1
              : state.unreadGardenChatCount,
        }));
      },
      onRemoteCreation: (diffuser) => {
        set((state) => {
          if (state.showcaseItems.some((item) => item.id === diffuser.id)) {
            return state;
          }
          return {
            showcaseItems: [diffuser, ...state.showcaseItems].slice(0, 24),
          };
        });
      },
    });

    // Join only once the player is in the garden: someone still typing a name on the title
    // screen would otherwise stand there as a nameless visitor.
    let unsubJoin: (() => void) | null = null;
    const join = () => multiplayerClient.connect(get().roomId, buildProfilePayload());
    if (get().gamePhase === 'playing') join();
    else {
      unsubJoin = useWorkshopStore.subscribe((s) => {
        if (s.gamePhase !== 'playing') return;
        unsubJoin?.();
        unsubJoin = null;
        join();
      });
    }

    void fetchPersistedCreations(24).then((persisted) => {
      if (persisted.length === 0) return;
      set((state) => {
        const seen = new Set(state.showcaseItems.map((item) => item.id));
        const merged = [...state.showcaseItems];
        for (const item of persisted) {
          if (item?.id && !seen.has(item.id)) {
            seen.add(item.id);
            merged.push(item);
          }
        }
        merged.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
        return { showcaseItems: merged.slice(0, 30) };
      });
    });

    const moveIntervalId =
      typeof window !== 'undefined'
        ? window.setInterval(() => {
            if (!multiplayerClient.isConnected()) return;
            const p = buildProfilePayload();
            multiplayerClient.sendMove(
              p.position,
              p.rotationY,
              p.sceneArea,
              p.activity,
              p.heldNoteIds,
              p.activeDesign,
              {
                isMoving: p.isMoving,
                isRunning: p.isRunning,
                isJumping: p.isJumping,
                jumpY: p.jumpY,
                groundY: p.groundY,
                seatedSeatId: p.seatedSeatId,
              }
            );
          }, 50)
        : null;

    return () => {
      if (moveIntervalId !== null && typeof window !== 'undefined') {
        window.clearInterval(moveIntervalId);
      }
      unsubJoin?.();
      multiplayerClient.disconnect();
      presenceService.stop();
      gardenBotService.stop();
    };
  },

  switchRoom: (nextRoomId) => {
    const normalized = normalizeRoomId(nextRoomId);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('room', normalized);
      window.history.replaceState(null, '', url.toString());
    }
    const s = get();
    set({ roomId: normalized, remotePlayers: [] });
    multiplayerClient.connect(normalized, {
      displayName: s.playerName,
      avatar: {
        skinHex: '#FCD34D',
        outfitHex: s.playerOutfitHex,
        hairHex: '#3B2314',
        accessory: s.playerAccessory,
        badgeEmoji: '✨',
      },
      sceneArea: s.sceneArea,
      position: [
        motionBridge.playerPos[0],
        motionBridge.playerPos[1],
        motionBridge.playerPos[2],
      ],
      rotationY: motionBridge.playerRotY,
      activity: 'roaming',
      heldNoteIds: s.drops.map((d) => d.noteId),
      activeDesign: s.design,
      isMoving: motionBridge.playerMoving,
      isRunning: motionBridge.playerRunning,
      isJumping: motionBridge.playerJumping,
      jumpY: motionBridge.playerJumpY,
      groundY: motionBridge.playerGroundY,
      seatedSeatId:
        s.sceneArea === 'courtyard'
          ? s.seatedGardenSeatId
          : motionBridge.playerSeatedStoolId,
    });
  },

  setPlayerProfile: (rawName, playerOutfitHex, playerAccessory) => {
    const playerName = sanitizePlayerName(rawName);
    set({ playerName, playerOutfitHex, playerAccessory });
    multiplayerClient.sendProfile(playerName, {
      skinHex: '#FCD34D',
      outfitHex: playerOutfitHex,
      hairHex: '#3B2314',
      accessory: playerAccessory,
      badgeEmoji: '✨',
    });
  },

  setNearbyZone: (nearbyZone) => set({ nearbyZone }),
  setNearbyStoolId: (nearbyStoolId) => set({ nearbyStoolId }),
  setNearbyBotId: (nearbyBotId) => set({ nearbyBotId }),

  sitOnStool: (stoolId) => {
    const stool = STUDIO_STOOLS.find((s) => s.id === stoolId);
    if (!stool) return;
    soundEngine.playSitDown();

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
      motionBridge.playerRunning = false;
      motionBridge.playerSeatedStoolId = stool.id;
      motionBridge.pendingSeatStoolId = null;
      resetPlayerJump();
      set({
        activeZone: 'roam',
        seatedStoolId: stool.id,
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

  setNearbyCourtyardMascotId: (nearbyCourtyardMascotId) =>
    set({ nearbyCourtyardMascotId }),

  openCourtyardMascotDialogue: (activeCourtyardMascotDialogue, bypassStory = false) => {
    if (
      activeCourtyardMascotDialogue &&
      !bypassStory &&
      get().talkToStoryNpc(activeCourtyardMascotDialogue)
    ) {
      if (activeCourtyardMascotDialogue === 'momo') soundEngine.playDogBark();
      else if (activeCourtyardMascotDialogue === 'bot') soundEngine.playCatMeow();
      return;
    }
    if (activeCourtyardMascotDialogue === 'momo') {
      soundEngine.playDogBark();
    } else if (activeCourtyardMascotDialogue === 'bot') {
      soundEngine.playCatMeow();
    } else if (activeCourtyardMascotDialogue) {
      soundEngine.playChatPop();
    }
    set({ activeCourtyardMascotDialogue });
  },

  sitOnGardenSeat: (seatId) => {
    const requested = GARDEN_SEATS.find((s) => s.id === seatId);
    if (!requested) return;
    soundEngine.playSitDown();

    let seat = requested;
    if (isGardenSeatOccupiedByBot(seat.id)) {
      const sameBenchAlt = GARDEN_SEATS.find(
        (s) => s.label === requested.label && s.id !== requested.id && !isGardenSeatOccupiedByBot(s.id)
      );
      if (sameBenchAlt) {
        seat = sameBenchAlt;
      } else {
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
      motionBridge.playerRunning = false;
      motionBridge.playerSeatedStoolId = seat.id;
      motionBridge.pendingSeatStoolId = null;
      resetPlayerJump();
      set({
        seatedGardenSeatId: seat.id,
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
    const validIds = bot.heldNoteIds.filter((id) => Boolean(SCENT_NOTE_MAP[id])).slice(0, 3);
    const nextDrops: FormulaDrop[] =
      validIds.length > 0
        ? validIds.map((noteId) => ({ noteId, drops: 0 }))
        : get().drops.slice(0, 3).map((d) => ({ ...d, drops: 0 }));
    const nextDesign: DiffuserDesign = {
      ...bot.activeDesign,
      vesselShape: get().design.vesselShape,
      collarStyle: get().design.collarStyle,
      customName: `${bot.activeDesign.customName || 'Công Thức Studio'} (Remix)`,
    };
    soundEngine.playInsertReeds();
    motionBridge.playerSeatedStoolId = null;
    motionBridge.pendingSeatStoolId = null;
    setPlayerWalkTarget(-0.7, 1.1);
    motionBridge.benchSpinY = 0;
    set((state) => ({
      drops: nextDrops,
      design: nextDesign,
      liveEvaluation: recalculate(nextDrops, nextDesign),
      inspectedBotId: null,
      seatedStoolId: null,
      activeZone: 'bench',
      completedMissionIds:
        nextDrops.length >= 3
          ? appendCompletedMission(state.completedMissionIds, 'pick_three_oils').nextCompleted
          : state.completedMissionIds,
    }));
  },

  goToZone: (zone) => {
    soundEngine.playUiClick();
    motionBridge.playerSeatedStoolId = null;
    motionBridge.pendingSeatStoolId = null;
    if (zone !== 'roam') {
      resetPlayerJump();
    }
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

  toggleMissionPanel: () => {
    soundEngine.playUiClick();
    set((state) => ({ isMissionPanelOpen: !state.isMissionPanelOpen }));
  },

  setMissionPanelOpen: (isMissionPanelOpen) => set({ isMissionPanelOpen }),

  setMissionPanelTab: (missionPanelTab) => {
    soundEngine.playUiClick();
    set({ missionPanelTab });
  },

  completeMission: (missionId) => {
    const state = get();
    const { nextCompleted, newlyCompleted } = appendCompletedMission(
      state.completedMissionIds,
      missionId
    );
    if (!newlyCompleted) return;
    soundEngine.playMissionComplete();
    const shouldFinishTutorial =
      missionId === 'explore_showcase' &&
      nextCompleted.includes('craft_first_diffuser') &&
      !state.hasCompletedStudioTutorial;
    if (shouldFinishTutorial) {
      saveStudioTutorialDone();
    }
    set({
      completedMissionIds: nextCompleted,
      ...(shouldFinishTutorial ? { hasCompletedStudioTutorial: true } : {}),
    });
  },

  triggerMissionAction: (missionId) => {
    const mission = STUDIO_MISSION_MAP[missionId];
    if (!mission) return;
    const state = get();
    soundEngine.playUiClick();
    if (mission.actionType === 'open_zodiac') {
      if (state.recommendedZodiacId) {
        set({ isZodiacRevealOpen: true });
      } else if (
        state.discoveryStage === 'ask_style' ||
        state.discoveryStage === 'ask_space'
      ) {
        set({ isWhisperDismissed: false });
      } else {
        state.openOnboarding();
      }
      return;
    }
    if (mission.actionType === 'go_shelf') {
      state.goToZone('shelf');
      return;
    }
    if (mission.actionType === 'go_bench') {
      state.goToZone('bench');
      return;
    }
    if (mission.actionType === 'go_showcase') {
      state.goToZone('showcase');
    }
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
    if (existing) {
      get().removeNoteFromTray(noteId);
      return;
    }
    get().addNoteToTray(noteId);
  },

  addNoteToTray: (noteId) => {
    const state = get();
    const existing = state.drops.find((d) => d.noteId === noteId);
    if (existing || state.drops.length >= 3) {
      return;
    }
    const note = SCENT_NOTE_MAP[noteId];
    if (note && !state.checkFamilyUnlocked(note.family)) {
      return;
    }
    const nextDrops = [...state.drops, { noteId, drops: 0 }];
    soundEngine.playBottlePick();
    set({
      drops: nextDrops,
      liveEvaluation: recalculate(nextDrops, state.design),
    });
    if (nextDrops.length >= 3) {
      get().completeMission('pick_three_oils');
    }
  },

  removeNoteFromTray: (noteId) => {
    const state = get();
    if (!state.drops.some((d) => d.noteId === noteId)) return;
    const nextDrops = state.drops.filter((d) => d.noteId !== noteId);
    soundEngine.playBottlePick();
    set({
      drops: nextDrops,
      liveEvaluation: recalculate(nextDrops, state.design),
    });
  },

  pourDrop: (noteId, amount = 1) => {
    const state = get();
    const existing = state.drops.find((d) => d.noteId === noteId);
    if (!existing) {
      if (state.drops.length >= 3) {
        return;
      }
      const nextCount = Math.max(1, Math.min(6, amount));
      const nextDrops = [
        ...state.drops,
        { noteId, drops: nextCount },
      ];
      soundEngine.playDropLiquid(nextCount);
      set({
        drops: nextDrops,
        liveEvaluation: recalculate(nextDrops, state.design),
      });
      if (nextDrops.length >= 3) {
        get().completeMission('pick_three_oils');
      }
      if (nextDrops.reduce((sum, d) => sum + d.drops, 0) >= 5) {
        get().completeMission('pour_drops');
      }
      return;
    }

    const nextCount = Math.max(0, Math.min(6, existing.drops + amount));
    if (nextCount === existing.drops) {
      return;
    }
    const nextDrops = state.drops.map((d) =>
      d.noteId === noteId ? { ...d, drops: nextCount } : d
    );
    soundEngine.playDropLiquid(nextCount);
    set({
      drops: nextDrops,
      liveEvaluation: recalculate(nextDrops, state.design),
    });
    if (nextDrops.reduce((sum, d) => sum + d.drops, 0) >= 5) {
      get().completeMission('pour_drops');
    }
  },

  setNoteDrops: (noteId, count) => {
    const state = get();
    const clamped = Math.max(0, Math.min(6, count));
    const nextDrops = state.drops.map((d) =>
      d.noteId === noteId ? { ...d, drops: clamped } : d
    );
    if (clamped > 0) soundEngine.playDropLiquid(clamped);
    else soundEngine.playUiClick();
    set({
      drops: nextDrops,
      liveEvaluation: recalculate(nextDrops, state.design),
    });
    if (nextDrops.reduce((sum, d) => sum + d.drops, 0) >= 5) {
      get().completeMission('pour_drops');
    }
  },

  resetPouredDrops: () => {
    const state = get();
    soundEngine.playUiClick();
    const nextDrops = state.drops.map((d) => ({ ...d, drops: 0 }));
    set({
      drops: nextDrops,
      liveEvaluation: recalculate(nextDrops, state.design),
    });
  },

  updateDesign: (patch) => {
    const state = get();
    const nextDesign = { ...state.design, ...patch };
    const isStylingChange =
      patch.reedStyle !== undefined ||
      patch.reedCount !== undefined ||
      patch.botanicalAccent !== undefined;
    if (isStylingChange || patch.vesselShape !== undefined) {
      soundEngine.playInsertReeds();
    }
    set({
      design: nextDesign,
      liveEvaluation: recalculate(state.drops, nextDesign),
    });
    if (isStylingChange) {
      get().completeMission('style_reeds');
    }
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
    const pouredDrops = state.drops.filter((d) => d.drops > 0);
    const totalDrops = pouredDrops.reduce((sum, d) => sum + d.drops, 0);
    if (totalDrops < 5) {
      return;
    }

    const evaluation = evaluateBlend(pouredDrops, state.design);
    const finalName =
      state.design.customName.trim() || evaluation.archetype.titleVi;
    const finalDesign: DiffuserDesign = {
      ...state.design,
      customName: finalName,
    };

    // A friend's challenge is scored on its own: no leaderboard, daily order or story credit.
    const isFriendChallenge = state.friendChallengePhase === 'active';
    const challenge =
      state.gameMode === 'challenge' && !isFriendChallenge
        ? getChallengeById(state.activeChallengeId)
        : undefined;

    const challengeResult = challenge
      ? scoreChallengeSubmission(evaluation, pouredDrops, finalDesign, challenge)
      : undefined;

    // Daily orders update the streak before the creation is built so the new badge shows on it.
    const dailyResult =
      challenge && challengeResult ? get().recordDailyCraft(challenge.id, challengeResult.score) : null;
    if (!dailyResult) set({ lastDailyResult: null });
    else get().claimTetLixi('order');
    get().grantCraftXp();
    get().recordAlbumCraft(pouredDrops, evaluation);
    const creatorBadgeEmoji = getPlayerBadgeEmoji(get()) ?? undefined;
    const creatorLevel = getArtisanLevel(get().storyProgress.xp).level;

    const created: CraftedDiffuser = {
      id: `c_${randomId()}`,
      creatorId: 'local_player',
      creatorName: state.playerName,
      creatorKind: 'local',
      creatorEmoji: '✨',
      createdAt: Date.now(),
      drops: [...pouredDrops],
      design: finalDesign,
      evaluation,
      challengeId: challenge?.id,
      challengeScore: challengeResult?.score,
      creatorBadgeEmoji,
      creatorLevel,
      likes: 0,
      likedByLocal: false,
    };
    rememberOwnCreation(created.id);
    get().rememberMyCreation(created);
    if (isFriendChallenge) get().judgeFriendChallenge(created);

    const playerAnnouncement: WorkshopChatMessage = {
      id: `chat_craft_${Date.now()}`,
      senderId: 'local_player',
      senderName: state.playerName,
      senderKind: 'local',
      avatarColorHex: state.playerOutfitHex,
      badgeEmoji: creatorBadgeEmoji ?? '✨',
      text: `Vừa hoàn thành bình "${finalDesign.customName}" (${evaluation.archetype.titleVi}) ✨`,
      timestamp: Date.now(),
      linkedDiffuserId: created.id,
      linkedDiffuserName: finalDesign.customName,
    };

    const nextResetDesign = createDefaultDiffuserDesign();
    const zodiacMatch = matchFormulaToZodiac(
      created.drops,
      created.evaluation.vibeVector
    );
    const isDirect50 = isDirect50Zodiac(zodiacMatch.zodiac.id);
    const voucherDeck = isDirect50 ? [] : generateVoucherDeck();
    const initialClaimedVoucher = isDirect50
      ? createDirect50Voucher(zodiacMatch.zodiac.nameVi)
      : null;

    soundEngine.playSuccessFanfare();
    presenceService.publishCreation(created);
    presenceService.sendPlayerCelebrationReaction(created);
    multiplayerClient.sendCreation(created);
    void persistCreationToServer(created, get().roomId);
    trackEvent('scent_crafted', {
      archetype: evaluation.archetype.id,
      zodiac: zodiacMatch.zodiac.id,
      challenge: challenge?.id,
      score: challengeResult?.score ?? evaluation.overallScore,
    });

    set((prev) => ({
      activeZone: 'roam',
      drops: [],
      design: nextResetDesign,
      liveEvaluation: recalculate([], nextResetDesign),
      latestCreatedDiffuser: created,
      showcaseItems: [created, ...prev.showcaseItems].slice(0, 12),
      chatMessages: [...prev.chatMessages, playerAnnouncement].slice(-40),
      voucherDeck,
      claimedVoucher: initialClaimedVoucher,
      isVoucherPopupOpen: true,
      isIdentityModalOpen: false,
      completedMissionIds: appendCompletedMission(
        prev.completedMissionIds,
        'craft_first_diffuser'
      ).nextCompleted,
    }));

    const families = new Set<MainFamily>();
    const subfamilies = new Set<WheelSubfamily>();
    for (const d of pouredDrops) {
      const n = SCENT_NOTE_MAP[d.noteId];
      if (n) {
        families.add(n.family);
        subfamilies.add(n.subfamily);
      }
    }
    const craft: CraftSummary = {
      pyramidScore: evaluation.pyramidScore,
      harmonyScore: evaluation.harmonyScore,
      overallScore: evaluation.overallScore,
      reedCount: finalDesign.reedCount,
      families: [...families],
      subfamilies: [...subfamilies],
      zodiacMatchId: zodiacMatch.zodiac.id,
      challengeId: challenge?.id ?? null,
      challengeScore: challengeResult?.score ?? null,
    };
    get().emitStoryEvent({ type: 'craft', craft });
  },

  closeIdentityModal: () => set({ isIdentityModalOpen: false }),

  openVoucherPopup: () =>
    set((state) => {
      if (state.claimedVoucher) {
        return {
          isVoucherPopupOpen: true,
          isIdentityModalOpen: false,
        };
      }
      if (state.latestCreatedDiffuser) {
        const matched = matchFormulaToZodiac(
          state.latestCreatedDiffuser.drops,
          state.latestCreatedDiffuser.evaluation.vibeVector
        );
        if (isDirect50Zodiac(matched.zodiac.id)) {
          return {
            voucherDeck: [],
            claimedVoucher: createDirect50Voucher(matched.zodiac.nameVi),
            isVoucherPopupOpen: true,
            isIdentityModalOpen: false,
          };
        }
      }
      return {
        voucherDeck:
          state.voucherDeck.length === 6
            ? state.voucherDeck
            : generateVoucherDeck(),
        isVoucherPopupOpen: true,
        isIdentityModalOpen: false,
      };
    }),

  claimVoucher: (voucherId) => {
    const state = get();
    const picked = state.voucherDeck.find((v) => v.id === voucherId);
    if (!picked) return;
    soundEngine.playSuccessFanfare();
    set({ claimedVoucher: picked });
  },

  closeVoucherPopup: (openIdentityAfter = false) =>
    set((state) => ({
      isVoucherPopupOpen: false,
      isIdentityModalOpen: openIdentityAfter
        ? Boolean(state.latestCreatedDiffuser)
        : state.isIdentityModalOpen,
    })),

  openShowcaseInspect: (inspectedDiffuserId) => {
    if (inspectedDiffuserId) {
      soundEngine.playBottlePick();
      get().completeMission('explore_showcase');
    }
    set({ inspectedDiffuserId });
  },

  toggleLikeDiffuser: (diffuserId) => {
    soundEngine.playHeartLike();
    const likedItem = get().showcaseItems.find((item) => item.id === diffuserId);
    if (likedItem && !likedItem.likedByLocal && likedItem.creatorId !== 'local_player') {
      get().emitStoryEvent({ type: 'like_showcase' });
    }
    // Studio bots' diffusers only exist on this device; real ones are counted on the server.
    if (likedItem && likedItem.creatorKind !== 'bot') {
      rememberLike(diffuserId, !likedItem.likedByLocal);
      void sendCreationLike(diffuserId, !likedItem.likedByLocal);
    }
    set((state) => {
      const nextCompleted = appendCompletedMission(
        state.completedMissionIds,
        'explore_showcase'
      ).nextCompleted;
      const shouldFinishTutorial =
        nextCompleted.includes('explore_showcase') &&
        nextCompleted.includes('craft_first_diffuser') &&
        !state.hasCompletedStudioTutorial;
      if (shouldFinishTutorial) {
        saveStudioTutorialDone();
      }
      return {
        showcaseItems: state.showcaseItems.map((item) => {
          if (item.id !== diffuserId) return item;
          const nextLiked = !item.likedByLocal;
          return {
            ...item,
            likedByLocal: nextLiked,
            likes: Math.max(0, item.likes + (nextLiked ? 1 : -1)),
          };
        }),
        completedMissionIds: nextCompleted,
        ...(shouldFinishTutorial ? { hasCompletedStudioTutorial: true } : {}),
      };
    });
  },

  cloneDiffuserFormula: (diffuser) => {
    const nextDrops = diffuser.drops
      .slice(0, 3)
      .map((d) => ({ noteId: d.noteId, drops: 0 }));
    const nextDesign: DiffuserDesign = {
      ...diffuser.design,
      vesselShape: get().design.vesselShape,
      collarStyle: get().design.collarStyle,
      customName: `${diffuser.design.customName} (Remix)`,
    };
    soundEngine.playInsertReeds();
    motionBridge.playerSeatedStoolId = null;
    motionBridge.pendingSeatStoolId = null;
    setPlayerWalkTarget(-0.7, 1.1);
    motionBridge.benchSpinY = 0;
    set((state) => ({
      drops: nextDrops,
      design: nextDesign,
      liveEvaluation: recalculate(nextDrops, nextDesign),
      inspectedDiffuserId: null,
      seatedStoolId: null,
      activeZone: 'bench',
      completedMissionIds:
        nextDrops.length >= 3
          ? appendCompletedMission(state.completedMissionIds, 'pick_three_oils').nextCompleted
          : state.completedMissionIds,
    }));
  },

  toggleChatOpen: () =>
    set((state) => ({
      isChatOpen: !state.isChatOpen,
      unreadChatCount: !state.isChatOpen ? 0 : state.unreadChatCount,
    })),

  sendPlayerChat: (text) => {
    const trimmed = sanitizeChatText(text);
    if (!trimmed) return;
    const now = Date.now();
    if (now - lastLocalChatSentAt < CHAT_COOLDOWN_MS) return;
    lastLocalChatSentAt = now;
    soundEngine.playChatPop();
    const state = get();
    const localMsg: WorkshopChatMessage = {
      id: `chat_local_${now}`,
      senderId: 'local_player',
      senderName: state.playerName,
      senderKind: 'local',
      avatarColorHex: state.playerOutfitHex,
      badgeEmoji: '💬',
      text: trimmed,
      timestamp: now,
    };
    set((prev) => ({
      chatMessages: [...prev.chatMessages, localMsg].slice(-40),
    }));
    presenceService.handlePlayerChatMessage?.(state.playerName, trimmed);
    multiplayerClient.sendChat(trimmed);
  },

  sendQuickReaction: (emoji, label) => {
    get().sendPlayerChat(`${emoji} ${label}`);
    multiplayerClient.sendReaction(emoji, label);
  },

  toggleGardenChatOpen: () =>
    set((state) => ({
      isGardenChatOpen: !state.isGardenChatOpen,
      unreadGardenChatCount: !state.isGardenChatOpen ? 0 : state.unreadGardenChatCount,
    })),

  sendGardenChat: (text) => {
    const trimmed = sanitizeChatText(text);
    if (!trimmed) return;
    const now = Date.now();
    if (now - lastLocalChatSentAt < CHAT_COOLDOWN_MS) return;
    lastLocalChatSentAt = now;
    soundEngine.playChatPop();
    const state = get();
    multiplayerClient.sendChat(trimmed);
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
      autoUpgradeCeiling: null,
    });
  },

  autoDowngradeGraphicsTier: () => {
    const st = get();
    if (st.graphicsMode !== 'auto') return;
    const nextTier = getLowerGraphicsTier(st.resolvedGraphicsTier);
    if (!nextTier) return;
    set({
      resolvedGraphicsTier: nextTier,
      autoUpgradeCeiling: nextTier,
    });
  },

  autoUpgradeGraphicsTier: () => {
    const st = get();
    if (st.graphicsMode !== 'auto') return;
    const nextTier = getHigherGraphicsTier(st.resolvedGraphicsTier);
    if (!nextTier) return;
    if (compareGraphicsTier(nextTier, getMaxAutoGraphicsTier(st.isMobileDevice)) > 0) return;
    if (st.autoUpgradeCeiling && compareGraphicsTier(nextTier, st.autoUpgradeCeiling) > 0) {
      return;
    }
    set({
      resolvedGraphicsTier: nextTier,
    });
  },

  setLiveFps: (liveFps) => set({ liveFps }),

  ...createStorySlice(set, get, loadStoryProgress({ freePlayDefault: loadStudioTutorialDone() })),
  ...createDailySlice(set, get, loadDailyProgress()),
  ...createCheckinSlice(set, get, loadCheckinProgress()),
  ...createAlbumSlice(set, get, loadAlbumProgress()),
  ...createTetSlice(set, get, loadTetProgress()),
  ...createFriendshipSlice(set, get, { friends: loadFriendsProgress(), creations: loadMyCreations() }),
  ...createChallengeSlice(
    set,
    get,
    typeof window !== 'undefined' ? readChallengeFromSearch(window.location?.search ?? '') : null
  ),
  ...createAccountSlice(set, get),
}));

// ------------------------------------------------------------------ story wiring
// Gameplay facts that are spread across many actions are observed here once, rather than
// threading story calls through every code path that touches them.
let storySaveTimer: ReturnType<typeof setTimeout> | null = null;
useWorkshopStore.subscribe((state, prev) => {
  if (state.completedMissionIds !== prev.completedMissionIds) {
    for (const missionId of state.completedMissionIds) {
      if (!prev.completedMissionIds.includes(missionId)) {
        state.emitStoryEvent({ type: 'mission', missionId });
      }
    }
  }
  if (state.recommendedZodiacId && state.recommendedZodiacId !== prev.recommendedZodiacId) {
    state.emitStoryEvent({ type: 'discover_zodiac', zodiacId: state.recommendedZodiacId });
  }
  if (state.sceneArea !== prev.sceneArea) {
    state.emitStoryEvent({ type: 'enter_area', area: state.sceneArea });
  }
  if (state.dailyProgress !== prev.dailyProgress) {
    saveDailyProgress(state.dailyProgress);
  }
  if (state.checkinProgress !== prev.checkinProgress) {
    saveCheckinProgress(state.checkinProgress);
  }
  if (state.albumProgress !== prev.albumProgress) saveAlbumProgress(state.albumProgress);
  if (state.tetProgress !== prev.tetProgress) saveTetProgress(state.tetProgress);
  if (state.friendsProgress !== prev.friendsProgress) saveFriendsProgress(state.friendsProgress);
  if (state.myCreations !== prev.myCreations) saveMyCreations(state.myCreations);
  if (
    state.account &&
    (state.storyProgress !== prev.storyProgress ||
      state.dailyProgress !== prev.dailyProgress ||
      state.checkinProgress !== prev.checkinProgress ||
      state.albumProgress !== prev.albumProgress ||
      state.tetProgress !== prev.tetProgress ||
      state.friendsProgress !== prev.friendsProgress)
  ) {
    state.scheduleCloudPush();
  }
  if (state.storyProgress.xp > prev.storyProgress.xp && !isApplyingCloudSave()) {
    // Every XP source (story levels, daily orders, check-ins, crafting) lands here.
    pushLevelUpNotices(useWorkshopStore.getState, diffLevelUps(prev.storyProgress.xp, state.storyProgress.xp));
  }
  if (state.storyProgress !== prev.storyProgress) {
    if (storySaveTimer) clearTimeout(storySaveTimer);
    storySaveTimer = setTimeout(() => {
      storySaveTimer = null;
      saveStoryProgress(useWorkshopStore.getState().storyProgress);
    }, 250);
  }
});
