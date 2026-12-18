import { memo, useCallback } from 'react';
import { useWorkshopStore } from '../../../store/useWorkshopStore';
import type { SceneArea } from '../../../store/useWorkshopStore';
import type { WorkshopParticipant } from '../../../types/participant';
import { selectVisibleBots } from '../../../utils/hybridBots';
import { Avatar3D } from './Avatar3D';

function sameStringList(a: readonly string[] | undefined, b: readonly string[] | undefined) {
  if (a === b) return true;
  if (!a || !b || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) return false;
  return true;
}

function sameAvatar(a: WorkshopParticipant['avatar'], b: WorkshopParticipant['avatar']) {
  return (
    a === b ||
    (a.skinHex === b.skinHex &&
      a.outfitHex === b.outfitHex &&
      a.hairHex === b.hairHex &&
      a.accessory === b.accessory &&
      a.badgeEmoji === b.badgeEmoji)
  );
}

const EMPTY_HELD_NOTES: string[] = [];

/**
 * Re-renders a participant only when something it actually draws changed. Positions flow
 * through motionBridge outside React, and `initialPosition` is only read on mount, so a
 * fresh participant snapshot from the presence service is otherwise a no-op here.
 */
const ParticipantAvatar = memo(
  function ParticipantAvatar({
    participant,
    isRemote,
    motionSource,
    showHeldNotes,
    onSelect,
  }: {
    participant: WorkshopParticipant;
    isRemote: boolean;
    motionSource: 'studio' | 'garden';
    showHeldNotes: boolean;
    onSelect?: (id: string) => void;
  }) {
    const handleClick = useCallback(
      () => onSelect?.(participant.id),
      [onSelect, participant.id]
    );
    return (
      <Avatar3D
        participantId={participant.id}
        displayName={participant.displayName}
        avatar={participant.avatar}
        initialPosition={participant.position}
        initialRotationY={participant.rotationY}
        heldNoteIds={showHeldNotes ? participant.heldNoteIds : EMPTY_HELD_NOTES}
        activity={isRemote ? participant.activity : undefined}
        isRemotePlayer={isRemote}
        motionSource={motionSource}
        onClick={onSelect ? handleClick : undefined}
      />
    );
  },
  (prev, next) =>
    prev.isRemote === next.isRemote &&
    prev.motionSource === next.motionSource &&
    prev.showHeldNotes === next.showHeldNotes &&
    prev.onSelect === next.onSelect &&
    prev.participant.id === next.participant.id &&
    prev.participant.displayName === next.participant.displayName &&
    prev.participant.activity === next.participant.activity &&
    sameAvatar(prev.participant.avatar, next.participant.avatar) &&
    (!next.showHeldNotes ||
      sameStringList(prev.participant.heldNoteIds, next.participant.heldNoteIds))
);

/**
 * Bots + remote players for one area. Lives in its own component so presence ticks
 * (every ~2 s) don't re-render the whole room or courtyard tree.
 */
export const ParticipantsLayer = memo(function ParticipantsLayer({
  area,
  botsKey,
  targetPopulation,
  motionSource,
  showHeldNotes,
  onSelectBot,
}: {
  area: SceneArea;
  botsKey: 'bots' | 'gardenBots';
  targetPopulation: number;
  motionSource: 'studio' | 'garden';
  showHeldNotes: boolean;
  onSelectBot?: (id: string) => void;
}) {
  const bots = useWorkshopStore((s) => s[botsKey]);
  const remotePlayers = useWorkshopStore((s) => s.remotePlayers);
  const areaRemotePlayers = remotePlayers.filter((p) => (p.sceneArea ?? 'courtyard') === area);
  const visibleBots = selectVisibleBots(bots, areaRemotePlayers.length, targetPopulation);

  return (
    <>
      {visibleBots.map((bot) => (
        <ParticipantAvatar
          key={bot.id}
          participant={bot}
          isRemote={false}
          motionSource={motionSource}
          showHeldNotes={showHeldNotes}
          onSelect={onSelectBot}
        />
      ))}
      {areaRemotePlayers.map((player) => (
        <ParticipantAvatar
          key={player.id}
          participant={player}
          isRemote
          motionSource={motionSource}
          showHeldNotes={showHeldNotes}
        />
      ))}
    </>
  );
});
