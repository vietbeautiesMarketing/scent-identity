import { MissionId } from '../data/missions';
import type { GamePhase, SceneArea, StationZone } from '../store/useWorkshopStore';

export const STUDIO_TUTORIAL_STORAGE_KEY = 'miyako_studio_tutorial_done_v1';
export const WORLD_WELCOME_STORAGE_KEY = 'miyako_world_welcome_seen_v1';
export const STUDIO_ENTRY_PROMPT_STORAGE_KEY = 'miyako_studio_entry_ready_seen_v1';

export function loadStudioEntryPromptSeen(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(STUDIO_ENTRY_PROMPT_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveStudioEntryPromptSeen(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STUDIO_ENTRY_PROMPT_STORAGE_KEY, '1');
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function loadWorldWelcomeSeen(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(WORLD_WELCOME_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveWorldWelcomeSeen(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(WORLD_WELCOME_STORAGE_KEY, '1');
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export type StudioTutorialStepId =
  | 'pick_oils'
  | 'pour_oils'
  | 'style_and_craft'
  | 'explore_showcase';

export interface StudioTutorialStep {
  id: StudioTutorialStepId;
  stepNumber: 1 | 2 | 3 | 4;
  totalSteps: 4;
  targetZone: Exclude<StationZone, 'roam'>;
  titleVi: string;
  roamHintVi: string;
  panelHintVi: string;
  ctaLabelVi: string;
}

const STUDIO_TUTORIAL_STEPS: Record<StudioTutorialStepId, StudioTutorialStep> = {
  pick_oils: {
    id: 'pick_oils',
    stepNumber: 1,
    totalSteps: 4,
    targetZone: 'shelf',
    titleVi: 'Chọn 3 Lọ Tinh Dầu',
    roamHintVi: 'Đi tới Kệ Tinh Dầu phát sáng (hoặc bấm nút Kệ bên phải) để chọn 3 nốt hương.',
    panelHintVi: 'Bước 1/4: Chạm hoặc kéo đủ 3 lọ tinh dầu vào khay gỗ bên dưới.',
    ctaLabelVi: 'Đến Kệ Tinh Dầu',
  },
  pour_oils: {
    id: 'pour_oils',
    stepNumber: 2,
    totalSteps: 4,
    targetZone: 'bench',
    titleVi: 'Rót Tối Thiểu 5 Giọt',
    roamHintVi: 'Tới Bàn Pha Chế phát sáng ở giữa phòng để nhỏ giọt và khuấy hương.',
    panelHintVi: 'Bước 2/4: Chạm vào các lọ trên khay (hoặc kéo vào bình) để rót đủ 5 giọt.',
    ctaLabelVi: 'Đến Bàn Pha Chế',
  },
  style_and_craft: {
    id: 'style_and_craft',
    stepNumber: 3,
    totalSteps: 4,
    targetZone: 'bench',
    titleVi: 'Cắm Que & Hoàn Tất Bình',
    roamHintVi: 'Quay lại Bàn Pha Chế phát sáng để cắm que và hoàn tất bình đầu tiên.',
    panelHintVi: 'Bước 3/4: Chọn kiểu que, số que rồi sang tab Hoàn Tất để xuất xưởng bình!',
    ctaLabelVi: 'Hoàn Tất Bình',
  },
  explore_showcase: {
    id: 'explore_showcase',
    stepNumber: 4,
    totalSteps: 4,
    targetZone: 'showcase',
    titleVi: 'Ghé Bàn Trưng Bày Chung',
    roamHintVi: 'Tới Bàn Trưng Bày phát sáng bên phải để xem và thả tim bình tinh dầu.',
    panelHintVi: 'Bước 4/4: Chọn một bình tinh dầu bên phải để xem chi tiết hoặc thả tim!',
    ctaLabelVi: 'Đến Bàn Trưng Bày',
  },
};

export function loadStudioTutorialDone(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(STUDIO_TUTORIAL_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveStudioTutorialDone(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STUDIO_TUTORIAL_STORAGE_KEY, '1');
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export interface StudioTutorialStateSlice {
  hasCompletedStudioTutorial: boolean;
  gamePhase: GamePhase;
  sceneArea: SceneArea;
  isTransitioningArea: boolean;
  isOnboardingOpen: boolean;
  isIdentityModalOpen: boolean;
  isVoucherPopupOpen: boolean;
  isZodiacRevealOpen: boolean;
  dropsCount: number;
  totalDrops: number;
  completedMissionIds: MissionId[];
}

export function getActiveStudioTutorialStep(
  params: StudioTutorialStateSlice
): StudioTutorialStep | null {
  if (
    params.hasCompletedStudioTutorial ||
    params.gamePhase !== 'playing' ||
    params.sceneArea !== 'interior' ||
    params.isTransitioningArea ||
    params.isOnboardingOpen ||
    params.isIdentityModalOpen ||
    params.isVoucherPopupOpen ||
    params.isZodiacRevealOpen
  ) {
    return null;
  }

  const { completedMissionIds, dropsCount, totalDrops } = params;

  if (!completedMissionIds.includes('pick_three_oils') && dropsCount < 3) {
    return STUDIO_TUTORIAL_STEPS.pick_oils;
  }
  if (!completedMissionIds.includes('pour_drops') && totalDrops < 5) {
    return STUDIO_TUTORIAL_STEPS.pour_oils;
  }
  if (!completedMissionIds.includes('craft_first_diffuser')) {
    return STUDIO_TUTORIAL_STEPS.style_and_craft;
  }
  if (!completedMissionIds.includes('explore_showcase')) {
    return STUDIO_TUTORIAL_STEPS.explore_showcase;
  }

  return null;
}
