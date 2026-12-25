/**
 * Progressão visual do planeta: como o mundo cresce além dos tetos de
 * instâncias. Tudo aqui é função pura das quantidades compradas, para o
 * PlanetVisual/PlanetInterior continuarem memoizados e testáveis.
 */

/** Árvores crescem e ganham aura a cada marco de compras (10 / 25 / 50). */
export function getTreeBoost(ownedTrees: number): number {
  if (ownedTrees >= 50) return 3;
  if (ownedTrees >= 25) return 2;
  if (ownedTrees >= 10) return 1;
  return 0;
}

/** Floresta ao fundo: 1 = 100+ Árvores Anciãs, 2 = 250+. */
export function getForestLevel(ownedTrees: number): number {
  if (ownedTrees >= 250) return 2;
  if (ownedTrees >= 100) return 1;
  return 0;
}

/** Ponte de madeira sobre o lago da janela: 50+ Cabanas. */
export function hasBridge(ownedHuts: number): boolean {
  return ownedHuts >= 50;
}

/** Barquinho à vela no lago: 100+ Cabanas. */
export function hasBoat(ownedHuts: number): boolean {
  return ownedHuts >= 100;
}

/** 0 = sem vila, 1 = primeira cabana, 2 = vila com fogueira (3+), 3 = luzes de festa (25+). */
export function getVillageTier(ownedHuts: number): number {
  if (ownedHuts >= 25) return 3;
  if (ownedHuts >= 3) return 2;
  if (ownedHuts >= 1) return 1;
  return 0;
}

/** Até 3 pássaros voando (a terceira rota aparece com 3+ ninhos). */
export function getBirdCount(ownedBirds: number): number {
  return Math.min(3, Math.max(0, Math.floor(ownedBirds)));
}

/**
 * Flores no mundo: uma por semente madura (10+ Sementes Mágicas), uma do Adubo,
 * uma em Florescendo e uma em Mundo Vivo — no máximo 4.
 */
export function getFlowerCount(ownedSeeds: number, fertilizer: boolean, stageLevel: number): number {
  const fromSeeds = ownedSeeds >= 10 ? 1 : 0;
  const fromFertilizer = fertilizer ? 1 : 0;
  const fromBloom = stageLevel >= 3 ? 1 : 0;
  const fromLivingWorld = stageLevel >= 4 ? 1 : 0;
  return Math.min(4, fromSeeds + fromFertilizer + fromBloom + fromLivingWorld);
}
