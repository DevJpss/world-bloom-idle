/**
 * Ritmo dos orbes de essência: quanto maior a produção por segundo,
 * mais rápido eles saem dos elementos e mais rápido chegam ao contador.
 */

export function getOrbSpawnInterval(essencePerSecond: number): number {
  if (essencePerSecond <= 0) return 600;
  const log = Math.log10(Math.max(1, essencePerSecond));
  return Math.max(110, Math.round(420 - 45 * log));
}

export function getOrbTravelDuration(essencePerSecond: number, random = 0.5): number {
  if (essencePerSecond <= 0) return 1000;
  const log = Math.log10(Math.max(1, essencePerSecond));
  const value = 1000 - 105 * log - random * 140;
  return Math.max(380, Math.round(value));
}
