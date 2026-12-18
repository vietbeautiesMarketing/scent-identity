import { beforeEach, describe, expect, it } from 'vitest';
import { useWorkshopStore } from '../useWorkshopStore';
import { createInitialStoryProgress } from '../../engine/storyEngine';

const store = () => useWorkshopStore.getState();

describe('story slice wiring', () => {
  beforeEach(() => {
    useWorkshopStore.setState({
      storyProgress: createInitialStoryProgress({ freePlay: false }),
      activeStoryDialogue: null,
      storyDialogueQueue: [],
      storyNotices: [],
      chapterTitleCard: null,
      isStoryJournalOpen: false,
      isGuideDialogueOpen: false,
      activeCourtyardMascotDialogue: null,
      completedMissionIds: [],
      recommendedZodiacId: null,
      drops: [],
      gameMode: 'free',
    });
  });

  it('plays level 1 through the store: intro, koi feeding, turn-in, outro', () => {
    // Talking to Chị Nhã starts the story instead of her chit-chat.
    store().openCourtyardMascotDialogue('chi_nha');
    expect(store().activeCourtyardMascotDialogue).toBeNull();
    expect(store().activeStoryDialogue?.beat).toEqual({ kind: 'intro', levelId: 'c1_l1' });

    store().closeStoryDialogue();
    expect(store().storyProgress.introSeenLevelIds).toContain('c1_l1');

    store().interactStoryTarget('koi_feed');
    expect(store().storyNotices.some((n) => n.kind === 'objective')).toBe(true);

    store().openCourtyardMascotDialogue('chi_nha');
    expect(store().activeStoryDialogue?.beat).toEqual({ kind: 'outro', levelId: 'c1_l1' });
    store().closeStoryDialogue();

    expect(store().storyProgress.completedLevelIds).toEqual(['c1_l1']);
    expect(store().storyProgress.activeLevelId).toBe('c1_l2');
    expect(store().storyProgress.xp).toBeGreaterThan(0);
    expect(store().storyNotices.some((n) => n.kind === 'level')).toBe(true);
  });

  it('walks a scripted dialogue node by node until it finishes', () => {
    store().talkToStoryNpc('chi_nha');
    let guard = 0;
    while (store().activeStoryDialogue && guard++ < 50) {
      const d = store().activeStoryDialogue!;
      const node = d.script.nodes[d.nodeId];
      store().advanceStoryDialogue(node.choices?.length ? 0 : undefined);
    }
    expect(store().activeStoryDialogue).toBeNull();
    expect(store().storyProgress.introSeenLevelIds).toContain('c1_l1');
  });

  it('lets an NPC with no story beat fall back to chit-chat', () => {
    store().openCourtyardMascotDialogue('chi_nhi');
    expect(store().activeStoryDialogue).toBeNull();
    expect(store().activeCourtyardMascotDialogue).toBe('chi_nhi');
  });

  it('gives a hint with a way out to chit-chat once the intro was heard', () => {
    store().talkToStoryNpc('chi_nha');
    store().closeStoryDialogue();
    store().openCourtyardMascotDialogue('chi_nha');
    const d = store().activeStoryDialogue!;
    expect(d.beat.kind).toBe('hint');
    const chitChatIndex = d.script.nodes[d.nodeId].choices!.findIndex((c) =>
      c.effects?.some((e) => e.type === 'action' && e.action === 'open_chitchat')
    );
    store().advanceStoryDialogue(chitChatIndex);
    expect(store().activeStoryDialogue).toBeNull();
    expect(store().activeCourtyardMascotDialogue).toBe('chi_nha');
  });

  it('locks shelf families from later chapters, unless free play is on', () => {
    store().addNoteToTray('sandalwood');
    expect(store().drops).toHaveLength(0);
    expect(store().storyNotices[store().storyNotices.length - 1]?.kind).toBe('lock');

    store().addNoteToTray('bergamot');
    expect(store().drops.map((d) => d.noteId)).toEqual(['bergamot']);

    store().setStoryFreePlay(true);
    store().addNoteToTray('sandalwood');
    expect(store().drops.map((d) => d.noteId)).toContain('sandalwood');
  });

  it('turns tutorial missions into story progress through the store subscription', () => {
    useWorkshopStore.setState({
      storyProgress: {
        ...createInitialStoryProgress({ freePlay: false }),
        completedLevelIds: ['c1_l1', 'c1_l2'],
        activeLevelId: 'c1_l3',
        introSeenLevelIds: ['c1_l1', 'c1_l2', 'c1_l3'],
      },
    });
    store().addNoteToTray('bergamot');
    store().addNoteToTray('yuzu');
    store().addNoteToTray('white_tea');
    const counts = store().storyProgress.objectiveCounts;
    expect(Object.keys(counts).some((k) => k.startsWith('c1_l3:'))).toBe(true);
  });

  it('pumps the director: chapter card first, then the auto-start intro', () => {
    useWorkshopStore.setState({
      gamePhase: 'playing',
      sceneArea: 'courtyard',
      activeZone: 'roam',
      isWorldWelcomeOpen: false,
      isTransitioningArea: false,
      loadingMode: null,
    });
    store().pumpStoryDirector();
    expect(store().chapterTitleCard).toBe('c1');
    store().dismissChapterTitleCard();
    store().pumpStoryDirector();
    expect(store().activeStoryDialogue?.beat).toEqual({ kind: 'intro', levelId: 'c1_l1' });
  });
});
