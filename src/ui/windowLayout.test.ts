import { describe, expect, it } from 'vitest';
import {
  filterWindowDecor,
  getWindowBlocks,
  isDecorBlocked,
  WINDOW_ZONES,
  type WindowBuildings,
} from './windowLayout';

const NONE: WindowBuildings = {
  stageLevel: 0,
  hasObservatory: false,
  hasFountain: false,
  hasBeacon: false,
  hasPortal: false,
  hasRocket: false,
  hasVillage: false,
};

// encaixes reais da janela (espelham PlanetInterior)
const TREES = [{ x: 68 }, { x: 128 }, { x: 170 }, { x: 362 }];
const SPROUTS = [{ x: 42 }, { x: 96 }, { x: 150 }, { x: 386 }];
const FLOWERS = [{ x: 108 }, { x: 266 }, { x: 364 }, { x: 30 }];
const FOREST = [{ x: 16 }, { x: 46 }, { x: 88 }, { x: 108 }, { x: 148 }, { x: 186 }, { x: 372 }, { x: 392 }];

const xs = (slots: { x: number }[]) => slots.map((s) => s.x);

describe('posicionamento na janela do mundo (zonas × plantas)', () => {
  it('as zonas são ordenadas e não se sobrepõem de forma absurda (beacon < observatory < fountain ≤ village < water < portal ≤ rocket)', () => {
    expect(WINDOW_ZONES.beacon.maxX).toBeLessThanOrEqual(WINDOW_ZONES.observatory.minX);
    expect(WINDOW_ZONES.observatory.maxX).toBeLessThan(WINDOW_ZONES.fountain.minX);
    expect(WINDOW_ZONES.fountain.minX).toBeLessThan(WINDOW_ZONES.village.minX);
    expect(WINDOW_ZONES.village.minX).toBeLessThan(WINDOW_ZONES.water.minX); // a oficina avança sobre a margem do lago
    expect(WINDOW_ZONES.water.maxX).toBeLessThanOrEqual(WINDOW_ZONES.portal.minX);
    expect(WINDOW_ZONES.portal.minX).toBeLessThan(WINDOW_ZONES.rocket.minX);
  });

  it('sem construções e antes do lago (estágio < 2), nenhuma planta é escondida', () => {
    for (const level of [0, 1]) {
      const blocks = getWindowBlocks({ ...NONE, stageLevel: level });
      expect(blocks).toEqual([]);
      expect(filterWindowDecor(TREES, 'tree', blocks)).toHaveLength(TREES.length);
      expect(filterWindowDecor(SPROUTS, 'sprout', blocks)).toHaveLength(SPROUTS.length);
      expect(filterWindowDecor(FLOWERS, 'flower', blocks)).toHaveLength(FLOWERS.length);
      expect(filterWindowDecor(FOREST, 'forest', blocks)).toHaveLength(FOREST.length);
    }
  });

  it('lago (estágio 2+) não esconde nenhuma planta: as plantas ficam nas margens, não dentro da água', () => {
    const blocks = getWindowBlocks({ ...NONE, stageLevel: 2 });
    expect(blocks).toEqual(['water']);
    expect(filterWindowDecor(TREES, 'tree', blocks)).toHaveLength(TREES.length);
    expect(filterWindowDecor(SPROUTS, 'sprout', blocks)).toHaveLength(SPROUTS.length);
    expect(filterWindowDecor(FLOWERS, 'flower', blocks)).toHaveLength(FLOWERS.length);
    expect(filterWindowDecor(FOREST, 'forest', blocks)).toHaveLength(FOREST.length);
  });

  it('Observatório esconde a árvore e o broto que ficavam embaixo do domo (68, 42, 46)', () => {
    const blocks = getWindowBlocks({ ...NONE, stageLevel: 2, hasObservatory: true });
    expect(isDecorBlocked('tree', 68, blocks)).toBe(true);
    expect(isDecorBlocked('sprout', 42, blocks)).toBe(true);
    expect(isDecorBlocked('forest', 46, blocks)).toBe(true);
    expect(xs(filterWindowDecor(TREES, 'tree', blocks))).toEqual([128, 170, 362]);
    expect(xs(filterWindowDecor(SPROUTS, 'sprout', blocks))).toEqual([96, 150, 386]);
    expect(xs(filterWindowDecor(FOREST, 'forest', blocks))).toEqual([16, 88, 108, 148, 186, 372, 392]);
  });

  it('Farol Estelar (extremo esquerdo) esconde a árvore da floresta, a flor e o que mais encostar nele', () => {
    const blocks = getWindowBlocks({ ...NONE, stageLevel: 2, hasBeacon: true });
    expect(xs(filterWindowDecor(FOREST, 'forest', blocks))).toEqual([46, 88, 108, 148, 186, 372, 392]);
    expect(xs(filterWindowDecor(FLOWERS, 'flower', blocks))).toEqual([108, 266, 364]);
    // a árvore em 68 está fora da zona do farol (3–30): continua visível
    expect(isDecorBlocked('tree', 68, blocks)).toBe(false);
  });

  it('Fonte (praça) esconde a árvore da praça (170) e a árvore da floresta (186); a flor do centro (108) fica', () => {
    const blocks = getWindowBlocks({ ...NONE, stageLevel: 2, hasFountain: true });
    expect(xs(filterWindowDecor(TREES, 'tree', blocks))).toEqual([68, 128, 362]);
    expect(xs(filterWindowDecor(FOREST, 'forest', blocks))).toEqual([16, 46, 88, 108, 148, 372, 392]);
    expect(isDecorBlocked('flower', 108, blocks)).toBe(false);
  });

  it('Vila pronta (cabanas/oficina/templo) esconde a flor que ficava entre a cabana e a oficina (266)', () => {
    const blocks = getWindowBlocks({ ...NONE, stageLevel: 4, hasVillage: true });
    expect(xs(filterWindowDecor(FLOWERS, 'flower', blocks))).toEqual([108, 364, 30]);
    expect(xs(filterWindowDecor(TREES, 'tree', blocks))).toEqual([68, 128, 170, 362]);
  });

  it('Portal Estelar (margem direita) esconde a árvore e a flor da margem (362, 364, 372)', () => {
    const blocks = getWindowBlocks({ ...NONE, stageLevel: 5, hasPortal: true });
    expect(xs(filterWindowDecor(TREES, 'tree', blocks))).toEqual([68, 128, 170]);
    expect(xs(filterWindowDecor(FLOWERS, 'flower', blocks))).toEqual([108, 266, 30]);
    expect(xs(filterWindowDecor(FOREST, 'forest', blocks))).toEqual([16, 46, 88, 108, 148, 186, 392]);
  });

  it('Foguete Semente (extremo direito) esconde o broto e a árvore da floresta que ficavam na rampa (386, 392)', () => {
    const blocks = getWindowBlocks({ ...NONE, stageLevel: 6, hasRocket: true });
    expect(xs(filterWindowDecor(SPROUTS, 'sprout', blocks))).toEqual([42, 96, 150]);
    expect(xs(filterWindowDecor(FOREST, 'forest', blocks))).toEqual([16, 46, 88, 108, 148, 186]);
    // a árvore da margem 362 não encosta na rampa (378–400) e continua visível
    expect(isDecorBlocked('tree', 362, blocks)).toBe(false);
  });

  it('mundo completo (todas as construções): cada planta visível fica fora de todas as zonas ocupadas', () => {
    const all: WindowBuildings = {
      stageLevel: 7,
      hasObservatory: true,
      hasFountain: true,
      hasBeacon: true,
      hasPortal: true,
      hasRocket: true,
      hasVillage: true,
    };
    const blocks = getWindowBlocks(all);
    expect(new Set(blocks)).toEqual(new Set(['water', 'beacon', 'observatory', 'fountain', 'village', 'portal', 'rocket']));
    const visible = [
      ...filterWindowDecor(TREES, 'tree', blocks).map((s) => ['tree', s.x] as const),
      ...filterWindowDecor(SPROUTS, 'sprout', blocks).map((s) => ['sprout', s.x] as const),
      ...filterWindowDecor(FLOWERS, 'flower', blocks).map((s) => ['flower', s.x] as const),
      ...filterWindowDecor(FOREST, 'forest', blocks).map((s) => ['forest', s.x] as const),
    ];
    expect(xs(filterWindowDecor(TREES, 'tree', blocks))).toEqual([128]);
    expect(xs(filterWindowDecor(SPROUTS, 'sprout', blocks))).toEqual([96, 150]);
    expect(xs(filterWindowDecor(FLOWERS, 'flower', blocks))).toEqual([108]);
    expect(xs(filterWindowDecor(FOREST, 'forest', blocks))).toEqual([88, 108, 148]);
    for (const [kind, x] of visible) {
      for (const id of blocks) {
        const zone = WINDOW_ZONES[id];
        const half = kind === 'tree' ? 17 : kind === 'forest' ? 8.5 : 7;
        expect(x - half < zone.maxX && x + half > zone.minX).toBe(false);
      }
    }
  });
});
