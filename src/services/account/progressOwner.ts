import { parseCloudPayload, type CloudPayload } from '../../engine/cloudSave';

/**
 * Remembers which account the progress on this device belongs to. When someone else signs in, the
 * previous player's progress is set aside instead of being mixed into the new account.
 */
export const PROGRESS_OWNER_KEY = 'miyako_progress_owner_v1';
const BACKUP_PREFIX = 'miyako_progress_backup_v1_';

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export function getProgressOwner(): string | null {
  return storage()?.getItem(PROGRESS_OWNER_KEY) || null;
}

export function setProgressOwner(accountId: string | null): void {
  try {
    if (accountId) storage()?.setItem(PROGRESS_OWNER_KEY, accountId);
    else storage()?.removeItem(PROGRESS_OWNER_KEY);
  } catch {
    // Storage blocked: ownership is only known for this visit.
  }
}

/** Returns false when the copy could not be stored, so the caller must not discard the original. */
export function saveProgressBackup(accountId: string, payload: CloudPayload): boolean {
  const s = storage();
  if (!s) return false;
  try {
    s.setItem(BACKUP_PREFIX + accountId, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function readProgressBackup(accountId: string): CloudPayload | null {
  try {
    return parseCloudPayload(JSON.parse(storage()?.getItem(BACKUP_PREFIX + accountId) ?? 'null'));
  } catch {
    return null;
  }
}

export function clearProgressBackup(accountId: string): void {
  storage()?.removeItem(BACKUP_PREFIX + accountId);
}

/** Removes everything the game stored here, except other accounts' set-aside progress. */
export function wipeLocalGameData(accountId: string): void {
  const s = storage();
  if (!s) return;
  const doomed: string[] = [];
  for (let i = 0; i < s.length; i += 1) {
    const key = s.key(i);
    if (!key?.startsWith('miyako_')) continue;
    if (key.startsWith(BACKUP_PREFIX) && key !== BACKUP_PREFIX + accountId) continue;
    doomed.push(key);
  }
  for (const key of doomed) s.removeItem(key);
}
