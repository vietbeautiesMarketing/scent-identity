import {
  cleanText,
  isValidCreationId,
  MAX_CREATION_NAME_LENGTH,
  normalizeDesign,
  normalizeDrops,
} from '../engine/creationGuard';
import type { CraftedDiffuser, DiffuserDesign, FormulaDrop } from '../types/fragrance';

/** Per-device memory of which shared diffusers are yours and which ones you liked. */
const DEVICE_KEY = 'miyako_device_v1';
const OWN_IDS_KEY = 'miyako_own_creation_ids_v1';
const LIKED_IDS_KEY = 'miyako_liked_creation_ids_v1';
const MAX_IDS = 200;

function read(key: string): string | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, value);
  } catch {
    // Storage blocked: likes and ownership just won't survive a reload.
  }
}

function readIds(key: string): string[] {
  try {
    const d: unknown = JSON.parse(read(key) ?? '[]');
    return Array.isArray(d) ? d.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function randomId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
}

let memoryDeviceId: string | null = null;

/** Random ID for this browser, used only so one device counts as one like. */
export function getDeviceId(): string {
  if (memoryDeviceId) return memoryDeviceId;
  const saved = read(DEVICE_KEY);
  memoryDeviceId = saved && /^[A-Za-z0-9-]{16,64}$/.test(saved) ? saved : randomId();
  if (memoryDeviceId !== saved) write(DEVICE_KEY, memoryDeviceId);
  return memoryDeviceId;
}

export function rememberOwnCreation(id: string): void {
  write(OWN_IDS_KEY, JSON.stringify([id, ...readIds(OWN_IDS_KEY).filter((x) => x !== id)].slice(0, MAX_IDS)));
}

export function rememberLike(id: string, liked: boolean): void {
  const rest = readIds(LIKED_IDS_KEY).filter((x) => x !== id);
  write(LIKED_IDS_KEY, JSON.stringify((liked ? [id, ...rest] : rest).slice(0, MAX_IDS)));
}

/** Marks which shared diffusers belong to, or were liked on, this device. */
export function applyLocalOwnership(items: CraftedDiffuser[]): CraftedDiffuser[] {
  const own = new Set(readIds(OWN_IDS_KEY));
  const liked = new Set(readIds(LIKED_IDS_KEY));
  return items.map((item) => ({
    ...item,
    ...(own.has(item.id) ? { creatorId: 'local_player', creatorKind: 'local' as const } : {}),
    likedByLocal: liked.has(item.id),
  }));
}

// --- Your own recent diffusers (gifts for NPCs) -------------------------------

const MY_CREATIONS_KEY = 'miyako_my_creations_v1';
export const MAX_MY_CREATIONS = 12;

export interface MyCreation {
  id: string;
  name: string;
  drops: FormulaDrop[];
  design: DiffuserDesign;
  createdAt: number;
}

export function loadMyCreations(): MyCreation[] {
  try {
    const d: unknown = JSON.parse(read(MY_CREATIONS_KEY) ?? '[]');
    if (!Array.isArray(d)) return [];
    const out: MyCreation[] = [];
    for (const raw of d as Partial<MyCreation>[]) {
      const drops = normalizeDrops(raw?.drops);
      if (!drops || !isValidCreationId(raw.id)) continue;
      const design = normalizeDesign(raw.design);
      out.push({
        id: raw.id,
        name: cleanText(raw.name, MAX_CREATION_NAME_LENGTH) || 'Bình hương',
        drops,
        design,
        createdAt: Number(raw.createdAt) || 0,
      });
    }
    return out.slice(0, MAX_MY_CREATIONS);
  } catch {
    return [];
  }
}

export function saveMyCreations(items: MyCreation[]): void {
  write(MY_CREATIONS_KEY, JSON.stringify(items.slice(0, MAX_MY_CREATIONS)));
}
