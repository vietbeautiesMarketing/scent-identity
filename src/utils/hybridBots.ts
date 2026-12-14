export const INTERIOR_TARGET_POPULATION = 4;
export const COURTYARD_TARGET_POPULATION = 3;

/**
 * Selects how many ambient bots to show in a scene area so the space feels lively
 * when empty, while progressively hiding bots as real remote players join.
 */
export function selectVisibleBots<T>(
  bots: readonly T[],
  remotePlayerCount: number,
  targetPopulation: number
): T[] {
  const safeRemote = Math.max(0, remotePlayerCount);
  const allowedBots = Math.max(0, targetPopulation - safeRemote);
  return bots.slice(0, allowedBots);
}

