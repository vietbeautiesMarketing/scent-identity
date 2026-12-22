const PLAYER_NAME_STORAGE_KEY = 'miyako_player_name';

/** The name a guest typed on this device. Signed-in players use their account's name instead. */
export function loadSavedPlayerName(): string {
  try {
    return localStorage.getItem(PLAYER_NAME_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function savePlayerName(name: string): void {
  try {
    localStorage.setItem(PLAYER_NAME_STORAGE_KEY, name);
  } catch {
    // Storage blocked: the name lasts for this visit only.
  }
}
