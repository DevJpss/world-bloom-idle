/**
 * Geografia do planeta em coordenadas SVG (viewBox 0 0 200 200).
 * Tudo aqui é determinístico (sem random em render):
 * - ilhas (blobs orgânicos gerados por Catmull-Rom)
 * - encaixes de plantas dentro das ilhas (com escala de perspectiva: mais embaixo = maior)
 * - rotas de voo dos pássaros entre as ilhas
 */

export type IslandSpec = {
  id: string;
  className: string;
  minStage: number;
  path: string;
};

export type PlantSlot = {
  x: number;
  y: number;
  scale: number;
};

export type BirdRoute = {
  path: string;
  dur: number;
  delay: number;
  /** tamanho relativo do pássaro (perspectiva: mais perto = maior) */
  scale: number;
};

type BlobSpec = {
  id: string;
  className: string;
  minStage: number;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rot: number;
  shape: number[];
};

const BLOB_SHAPES: Record<string, number[]> = {
  a: [1.04, 0.93, 1.05, 0.9, 1.06, 0.94, 1.03, 0.95],
  b: [0.95, 1.06, 0.92, 1.05, 0.96, 1.04, 0.92, 1.06],
  c: [1.05, 0.95, 1.04, 0.92, 1.06, 0.96, 1.03, 0.94],
  d: [1.0, 0.95, 1.05, 0.93, 1.03, 0.96, 1.04, 0.94],
};

function islandPath(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rotDeg: number,
  shape: number[],
): string {
  const n = shape.length;
  const rad = (rotDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const raw = shape.map((s, i) => {
    const a = (Math.PI * 2 * i) / n;
    const u = Math.cos(a) * rx * s;
    const v = Math.sin(a) * ry * s;
    return [cx + u * cos - v * sin, cy + u * sin + v * cos];
  });
  const pts = raw.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10] as const);
  const fmt = (x: number, y: number) => `${x} ${y}`;

  let d = `M ${fmt(pts[0][0], pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${fmt(Math.round(c1x * 10) / 10, Math.round(c1y * 10) / 10)} ${fmt(
      Math.round(c2x * 10) / 10,
      Math.round(c2y * 10) / 10,
    )} ${fmt(p2[0], p2[1])}`;
  }
  return `${d} Z`;
}

const ISLAND_SPECS: BlobSpec[] = [
  // ilha principal (embaixo à esquerda) — surge no estágio 1
  { id: 'a', className: 'island-a', minStage: 1, cx: 56, cy: 132, rx: 32, ry: 24, rot: -8, shape: BLOB_SHAPES.a },
  // ilha alta à direita — surge no estágio 1
  { id: 'b', className: 'island-b', minStage: 1, cx: 150, cy: 74, rx: 24, ry: 16, rot: 14, shape: BLOB_SHAPES.b },
  // ilha pequena embaixo — surge no estágio 2
  { id: 'c', className: 'island-c', minStage: 2, cx: 118, cy: 158, rx: 22, ry: 13, rot: -5, shape: BLOB_SHAPES.c },
  // ilhota no alto à esquerda — surge no estágio 3
  { id: 'd', className: 'island-d', minStage: 3, cx: 52, cy: 68, rx: 16, ry: 10, rot: -18, shape: BLOB_SHAPES.d },
];

export const ISLANDS: IslandSpec[] = ISLAND_SPECS.map((s) => ({
  id: s.id,
  className: s.className,
  minStage: s.minStage,
  path: islandPath(s.cx, s.cy, s.rx, s.ry, s.rot, s.shape),
}));

/**
 * Encaixes de plantas: todos caem DENTRO das ilhas (coordenadas locais convertidas
 * para o mundo). A ordem intercala ilhas para o planeta ficar vivo desde a primeira compra.
 * scale cresce conforme y (mais perto da borda de baixo = mais perto do jogador).
 */
export const TREE_SLOTS: PlantSlot[] = [
  { x: 44.4, y: 135.7, scale: 1.04 }, // ilha A
  { x: 145.9, y: 74.0, scale: 0.86 }, // ilha B
  { x: 67.0, y: 138.5, scale: 1.08 }, // ilha A
  { x: 112.0, y: 158.5, scale: 1.06 }, // ilha C
  { x: 58.6, y: 121.5, scale: 0.9 }, // ilha A (mais no alto = menor)
  { x: 157.8, y: 71.8, scale: 0.8 }, // ilha B
  { x: 51.1, y: 65.2, scale: 0.76 }, // ilha D
];

export const SPROUT_SLOTS: PlantSlot[] = [
  { x: 37.0, y: 140.7, scale: 1.05 }, // ilha A
  { x: 150.5, y: 80.3, scale: 0.98 }, // ilha B
  { x: 73.5, y: 141.7, scale: 1.1 }, // ilha A
  { x: 126.2, y: 160.3, scale: 1.1 }, // ilha C
  { x: 46.0, y: 72.1, scale: 0.8 }, // ilha D
  { x: 38.8, y: 124.3, scale: 0.95 }, // ilha A
];

export const FLOWER_SLOTS: PlantSlot[] = [
  { x: 59.7, y: 129.5, scale: 1.0 }, // ilha A
  { x: 108.5, y: 163.9, scale: 1.08 }, // ilha C
  { x: 136.9, y: 82.7, scale: 0.94 }, // ilha B
  { x: 35.9, y: 146.9, scale: 1.1 }, // ilha A
  { x: 59.3, y: 67.7, scale: 0.78 }, // ilha D
];

/**
 * Rotas de voo (loops fechados) entre as ilhas.
 * Passam por cima/embaixo do rosto para não cobrir os olhos.
 */
export const BIRD_ROUTES: BirdRoute[] = [
  {
    // A → D (contorno esquerdo) → topo → B → borda direita → C → A
    path:
      'M 52 118 C 36 108 28 90 38 76 C 44 68 52 64 62 64 C 78 52 100 50 118 58 ' +
      'C 130 64 138 70 146 80 C 156 90 168 98 164 112 C 158 132 140 150 118 152 ' +
      'C 100 156 86 144 76 136 C 68 130 60 124 52 118 Z',
    dur: 13,
    delay: 3,
    scale: 1,
  },
  {
    // volta mais baixa: A → C → B → por baixo do rosto → A
    path:
      'M 66 136 C 82 148 100 156 116 152 C 132 148 146 134 152 120 ' +
      'C 154 110 148 100 138 94 C 126 92 116 102 104 114 C 92 126 78 132 66 136 Z',
    dur: 10.5,
    delay: 6,
    scale: 0.86,
  },
  {
    // vai e volta entre B e C pela borda direita
    path:
      'M 148 82 C 160 92 168 110 162 126 C 156 142 140 154 124 156 ' +
      'C 112 158 104 152 108 142 C 114 132 132 128 144 116 C 152 108 152 92 148 82 Z',
    dur: 11.5,
    delay: 8,
    scale: 0.74,
  },
];
