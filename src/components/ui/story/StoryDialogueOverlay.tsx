import { useCallback, useMemo } from 'react';
import { LEVEL_CHAPTER_ID, STORY_CHAPTER_MAP, STORY_LEVEL_MAP } from '../../../data/story/chapters';
import { SPEAKER_META } from '../../../data/story/types';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import { DialogueBox, type DialogueBoxChoice } from './DialogueBox';

/** Renders the active story beat (intro, outro, objective talk, hint) in the DialogueBox. */
export function StoryDialogueOverlay() {
  const dialogue = useWorkshopStore((s) => s.activeStoryDialogue);
  const playerName = useWorkshopStore((s) => s.playerName);
  const advanceStoryDialogue = useWorkshopStore((s) => s.advanceStoryDialogue);
  const closeStoryDialogue = useWorkshopStore((s) => s.closeStoryDialogue);

  const node = dialogue ? dialogue.script.nodes[dialogue.nodeId] : undefined;

  const choices = useMemo<DialogueBoxChoice[] | undefined>(
    () => node?.choices?.map((c) => ({ label: c.label.replace(/\{name\}/g, playerName), highlight: c.highlight })),
    [node, playerName]
  );

  const onChoose = useCallback((index: number) => advanceStoryDialogue(index), [advanceStoryDialogue]);
  const onAdvance = useCallback(() => advanceStoryDialogue(), [advanceStoryDialogue]);

  if (!dialogue || !node) return null;

  const meta = SPEAKER_META[node.speaker];
  const level = STORY_LEVEL_MAP[dialogue.beat.levelId];
  const chapter = STORY_CHAPTER_MAP[LEVEL_CHAPTER_ID[level.id]];
  const caption =
    dialogue.beat.kind === 'hint'
      ? `Nhắc việc · Level ${level.number}`
      : `Chương ${chapter.number} · Level ${level.number} — ${level.titleVi}`;

  return (
    <DialogueBox
      ariaLabel={`Hội thoại cùng ${meta.nameVi}`}
      speaker={{
        name: node.speaker === 'player' ? playerName : meta.nameVi,
        emoji: meta.emoji,
        accentHex: meta.accentHex,
        subtitle: node.speaker === 'player' ? 'Bạn' : undefined,
      }}
      text={node.text.replace(/\{name\}/g, playerName)}
      lineKey={`${dialogue.script.id}:${dialogue.nodeId}`}
      choices={choices}
      onChoose={onChoose}
      onAdvance={onAdvance}
      onClose={closeStoryDialogue}
      caption={caption}
    />
  );
}
