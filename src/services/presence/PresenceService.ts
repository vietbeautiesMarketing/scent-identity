import { CraftedDiffuser, DiffuserDesign, FormulaDrop } from '../../types/fragrance';
import { ParticipantActivity, WorkshopParticipant } from '../../types/participant';

export interface PresenceSnapshot {
  participants: WorkshopParticipant[];
  newCreations: CraftedDiffuser[];
}

/**
 * Multiplayer-ready presence interface.
 * LocalBotPresenceService implements this locally today;
 * a WebSocket / Supabase Realtime / PartyKit adapter can implement the exact same contract later.
 */
export interface IPresenceService {
  start(onSnapshot: (snapshot: PresenceSnapshot) => void): void;
  stop(): void;
  getParticipants(): WorkshopParticipant[];
  getInitialShowcaseItems(): CraftedDiffuser[];
  updateLocalTransform(position: [number, number, number], rotationY: number): void;
  updateLocalActivity(
    activity: ParticipantActivity,
    heldNoteIds: string[],
    activeDesign: DiffuserDesign
  ): void;
  publishCreation(diffuser: CraftedDiffuser): void;
  sendPlayerCelebrationReaction(diffuser: CraftedDiffuser): void;
  stepSimulation?(dtSeconds: number, nowMs?: number): CraftedDiffuser[];
  craftBotDiffuser?(
    botId: string,
    customDrops?: FormulaDrop[],
    challengeId?: string
  ): CraftedDiffuser | null;
}
