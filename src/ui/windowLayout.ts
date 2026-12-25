/**
 * Posicionamento das coisas na janela de close-up (viewBox 400×170): garante que
 * plantas e árvores não fiquem por baixo/em cima de construções, do lago ou do portal.
 * Tudo aqui é função pura (testada em windowLayout.test.ts) para o PlanetInterior só desenhar.
 */

export type WindowDecorKind = 'tree' | 'sprout' | 'flower' | 'forest';

/** Estruturas que ocupam uma faixa horizontal do chão da janela. */
export type WindowBuildingId =
  | 'beacon'
  | 'observatory'
  | 'fountain'
  | 'village'
  | 'water'
  | 'portal'
  | 'rocket';

/** Faixas em coordenadas SVG (x), com margem para a sombra/base de cada construção. */
export const WINDOW_ZONES: Record<WindowBuildingId, { minX: number; maxX: number }> = {
  beacon: { minX: 3, maxX: 30 }, // Farol Estelar no rochedo esquerdo
  observatory: { minX: 33, maxX: 76 }, // domo + telescópio na colina esquerda
  fountain: { minX: 160, maxX: 200 }, // praça da Fonte dos Desejos
  village: { minX: 190, maxX: 293 }, // cabanas + oficina + templo
  water: { minX: 275, maxX: 345 }, // lago (margem, ponte e barco)
  portal: { minX: 350, maxX: 380 }, // Portal Estelar na margem direita
  rocket: { minX: 380, maxX: 400 }, // rampa do Foguete Semente no extremo direito
};

/** Meia-largura aproximada de cada tipo de planta (para testar sobreposição com as zonas). */
export const DECOR_HALF_WIDTH: Record<WindowDecorKind, number> = {
  tree: 17,
  sprout: 7,
  flower: 7,
  forest: 8.5,
};

export type WindowBuildings = {
  stageLevel: number;
  hasObservatory: boolean;
  hasFountain: boolean;
  hasBeacon: boolean;
  hasPortal: boolean;
  hasRocket: boolean;
  /** qualquer construção da vila (cabana, oficina ou templo) */
  hasVillage: boolean;
};

/** Quais zonas estão ocupadas agora (o lago existe a partir de Brotando, estágio 2). */
export function getWindowBlocks(buildings: WindowBuildings): WindowBuildingId[] {
  const blocks: WindowBuildingId[] = [];
  if (buildings.stageLevel >= 2) blocks.push('water');
  if (buildings.hasBeacon) blocks.push('beacon');
  if (buildings.hasObservatory) blocks.push('observatory');
  if (buildings.hasFountain) blocks.push('fountain');
  if (buildings.hasVillage) blocks.push('village');
  if (buildings.hasPortal) blocks.push('portal');
  if (buildings.hasRocket) blocks.push('rocket');
  return blocks;
}

/** A planta em `x` (com a meia-largura do seu tipo) encosta em alguma zona ocupada? */
export function isDecorBlocked(
  kind: WindowDecorKind,
  x: number,
  blocks: readonly WindowBuildingId[],
): boolean {
  const half = DECOR_HALF_WIDTH[kind];
  const left = x - half;
  const right = x + half;
  return blocks.some((id) => {
    const zone = WINDOW_ZONES[id];
    return left < zone.maxX && right > zone.minX;
  });
}

/** Filtra os encaixes visíveis; a ordem original (perspectiva/alternância) é preservada. */
export function filterWindowDecor<T extends { x: number }>(
  slots: readonly T[],
  kind: WindowDecorKind,
  blocks: readonly WindowBuildingId[],
): T[] {
  return slots.filter((slot) => !isDecorBlocked(kind, slot.x, blocks));
}
