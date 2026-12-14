import { DiffuserDesign } from './fragrance';

export type ParticipantKind = 'local' | 'bot' | 'remote';

export type AvatarAccessory = 'beret' | 'headphones' | 'sprout' | 'star_clips';

export interface AvatarAppearance {
  skinHex: string;
  outfitHex: string;
  hairHex: string;
  accessory: AvatarAccessory;
  badgeEmoji: string;
}

export type ParticipantActivity =
  | 'roaming'
  | 'browsing_shelf'
  | 'crafting_diffuser'
  | 'admiring_showcase';

export interface ChatBubbleState {
  text: string;
  emoji?: string;
  expiresAt: number;
}

export interface WorkshopChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderKind: 'local' | 'bot' | 'remote' | 'system';
  avatarColorHex?: string;
  badgeEmoji?: string;
  text: string;
  timestamp: number;
  linkedDiffuserId?: string;
  linkedDiffuserName?: string;
}

export interface WorkshopParticipant {
  id: string;
  kind: ParticipantKind;
  displayName: string;
  avatar: AvatarAppearance;
  position: [number, number, number];
  targetPosition: [number, number, number];
  rotationY: number;
  activity: ParticipantActivity;
  heldNoteIds: string[];
  activeDesign: DiffuserDesign;
  bubble: ChatBubbleState | null;
  latestDiffuserId?: string;
  sceneArea?: 'courtyard' | 'interior';
}
