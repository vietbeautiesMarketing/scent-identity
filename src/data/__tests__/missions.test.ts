import { beforeEach, describe, expect, it } from 'vitest';
import { STUDIO_MISSION_MAP, STUDIO_MISSIONS } from '../missions';
import { useWorkshopStore } from '../../store/useWorkshopStore';
import { createInitialStoryProgress } from '../../engine/storyEngine';

describe('Miyako Studio Mission System', () => {
  beforeEach(() => {
    useWorkshopStore.setState({
      completedMissionIds: [],
      isMissionPanelOpen: true,
      missionPanelTab: 'story',
      recommendedZodiacId: null,
      discoveryStage: 'not_started',
      drops: [],
      activeZone: 'roam',
      inspectedDiffuserId: null,
      isIdentityModalOpen: false,
      gameMode: 'free',
      // The story's shelf locks are covered in storySlice.test.ts; here every family is open.
      storyProgress: createInitialStoryProgress({ freePlay: true }),
    });
  });

  it('defines 6 sequential Studio missions with valid Vietnamese copy and actions', () => {
    expect(STUDIO_MISSIONS).toHaveLength(6);
    const ids = new Set(STUDIO_MISSIONS.map((m) => m.id));
    expect(ids.size).toBe(6);

    STUDIO_MISSIONS.forEach((mission, idx) => {
      expect(mission.stepNumber).toBe(idx + 1);
      expect(mission.titleVi.trim().length).toBeGreaterThan(5);
      expect(mission.descVi.trim().length).toBeGreaterThan(10);
      expect(mission.actionLabelVi.trim().length).toBeGreaterThan(2);
      expect(mission.rewardVi.trim().length).toBeGreaterThan(3);
      expect(STUDIO_MISSION_MAP[mission.id]).toEqual(mission);
    });
  });

  it('automatically tracks and completes every mission across actual gameplay actions', () => {
    const store = useWorkshopStore.getState();

    // 1. Discover zodiac identity
    store.answerDiscoverySpace('bedroom');
    expect(useWorkshopStore.getState().completedMissionIds).toContain('discover_zodiac');

    // 2. Pick 3 essential oils onto the tray
    useWorkshopStore.getState().addNoteToTray('bergamot');
    useWorkshopStore.getState().addNoteToTray('white_tea');
    expect(useWorkshopStore.getState().completedMissionIds).not.toContain('pick_three_oils');
    useWorkshopStore.getState().addNoteToTray('sandalwood');
    expect(useWorkshopStore.getState().completedMissionIds).toContain('pick_three_oils');

    // 3. Pour at least 5 drops into the diffuser
    useWorkshopStore.getState().pourDrop('bergamot', 2);
    useWorkshopStore.getState().pourDrop('white_tea', 2);
    expect(useWorkshopStore.getState().completedMissionIds).not.toContain('pour_drops');
    useWorkshopStore.getState().setNoteDrops('sandalwood', 3);
    expect(useWorkshopStore.getState().completedMissionIds).toContain('pour_drops');

    // 4. Customize reed sticks / botanical decor
    useWorkshopStore.getState().updateDesign({ reedCount: 7 });
    expect(useWorkshopStore.getState().completedMissionIds).toContain('style_reeds');

    // 5. Complete the crafted diffuser
    useWorkshopStore.getState().completeDiffuserCreation();
    expect(useWorkshopStore.getState().completedMissionIds).toContain('craft_first_diffuser');

    // 6. Inspect or like a showcase diffuser
    const firstShowcaseId = useWorkshopStore.getState().showcaseItems[0]?.id;
    expect(firstShowcaseId).toBeTruthy();
    useWorkshopStore.getState().openShowcaseInspect(firstShowcaseId);
    expect(useWorkshopStore.getState().completedMissionIds).toContain('explore_showcase');

    expect(useWorkshopStore.getState().completedMissionIds).toHaveLength(6);
  });

  it('toggles mission panel visibility and navigates via triggerMissionAction', () => {
    useWorkshopStore.getState().toggleMissionPanel();
    expect(useWorkshopStore.getState().isMissionPanelOpen).toBe(false);

    useWorkshopStore.getState().triggerMissionAction('pick_three_oils');
    expect(useWorkshopStore.getState().activeZone).toBe('shelf');

    useWorkshopStore.getState().triggerMissionAction('pour_drops');
    expect(useWorkshopStore.getState().activeZone).toBe('bench');

    useWorkshopStore.getState().triggerMissionAction('explore_showcase');
    expect(useWorkshopStore.getState().activeZone).toBe('showcase');
  });
});
