import { memo, type CSSProperties } from 'react';
import { STAGE_NAMES } from '../game/logic';
import { SKY_MOMENT_LABELS, getSkyFromPhase } from './dayCycle';
import { FlyingBird, Icon, Sprite } from './icons';
import { filterWindowDecor, getWindowBlocks } from './windowLayout';
import {
  ArcaneSanctuary,
  ArcaneWorkshop,
  Beacon,
  DysonSwarm,
  LaunchPad,
  MagicTent,
  OrbitalStation,
  QuasarCore,
  QuantumSpire,
  Singularity,
  StarFactory,
  StarForge,
  StarlightTemple,
  StellarNursery,
  InfinitySeed,
  TechBuilding,
  DreamCloud,
  SleepingStar,
  CosmosHeart,
} from './WindowStructures';

/**
 * Visualização interna do planeta: uma janela em close na superfície,
 * na base da cena (onde ficavam as colinas). Reflete a era do mundo, o que o
 * jogador construiu (magma → rocha → água → plantas → vila) e o céu do momento:
 * ciclo dia/noite (sol, lua, estrelas, luzes acesas) e eventos espaciais
 * (meteoros, chuva de estrelas e eclipse) aparecem aqui também.
 */

type WindowEventType = 'meteor' | 'shooting' | 'eclipse' | 'aurora' | 'comet' | 'supernova';

type PlanetInteriorProps = {
  stageLevel: number;
  hasRain: boolean;
  sproutCount: number;
  treeCount: number;
  flowerCount: number;
  birdCount: number;
  /** quantas cabanas (gerador Cabana) aparecem na vila (0–3) */
  hutCount: number;
  /** 0–3: árvores crescem por marco (10/25/50 compradas) */
  treeBoost: number;
  /** 0–3: 3+ acende luzes de festa na vila */
  villageTier: number;
  /** 0–2: floresta ao fundo (100+ / 250+ Árvores Anciãs) */
  forestLevel: number;
  /** ponte de madeira no lago (50+ Cabanas) */
  hasBridge: boolean;
  /** barquinho à vela no lago (100+ Cabanas) */
  hasBoat: boolean;
  /** Oficina construída (gerador workshop) */
  hasWorkshop: boolean;
  /** Templo construído (gerador temple) */
  hasTemple: boolean;
  /** Mundo Radiante: Observatório construído (gerador observatory) */
  hasObservatory: boolean;
  /** Mundo Radiante: Fonte dos Desejos construída (gerador fountain) */
  hasFountain: boolean;
  /** Mundo Radiante: Portal Estelar aberto (gerador portal) */
  hasPortal: boolean;
  /** Mundo Estelar: Foguete Semente na rampa (gerador rocket) */
  hasRocket: boolean;
  /** Mundo Estelar: Estação Orbital no céu (gerador station) */
  hasStation: boolean;
  /** Mundo Estelar: Farol Estelar no rochedo (gerador beacon) */
  hasBeacon: boolean;
  /** Mundo Singular: Forja Estelar flutuante (gerador forge) */
  hasForge: boolean;
  /** Mundo Singular: Manto Solar no topo do céu (gerador dyson) */
  hasDyson: boolean;
  /** Mundo Singular: Singularidade no céu (gerador singularity) */
  hasSingularity: boolean;
  /** Mundo Infinito (era 8): Quasar, Berçário Estelar e Semente do Infinito no céu */
  hasQuasar: boolean;
  hasNebula: boolean;
  hasInfinity: boolean;
  /** Mundo dos Sonhos (era 9): Nuvem de Sonhos, Estrela Adormecida e Coração do Cosmos no céu */
  hasDream: boolean;
  hasStarlight: boolean;
  hasHeart: boolean;
  /** forma ativa da vila (era 4: 'base'; era 5: village_tents; era 6: village_towers; era 7: village_spires) */
  villageForm: string;
  /** forma ativa da Oficina (base | workshop_arcane | workshop_reactor) */
  workshopForm: string;
  /** forma ativa do Templo (base | temple_sanctuary | temple_starlight) */
  templeForm: string;
  /** forma ativa dos Ninho de Pássaros (base | bird_spirits | bird_drones) */
  birdForm: string;
  /** forma ativa das Árvores (base | tree_radiant | tree_circuit) */
  treeForm: string;
  /** fase do ciclo dia/noite (0..1), já quantizada pela cena */
  skyPhase: number;
  eventType: WindowEventType | null;
  eventId: number;
  eventDir: 'left' | 'right';
};

const WIN_HUTS = [
  { x: 204, y: 131.6 },
  { x: 228, y: 135 },
  { x: 251, y: 137.4 },
];

// posição do centro da janelinha acesa de cada cabana (para o brilho noturno)
const HUT_WINDOW_GLOW = [
  { x: 210.7, y: 124.8 },
  { x: 234.7, y: 128.2 },
  { x: 257.7, y: 130.6 },
];

type Slot = { x: number; y: number; scale: number };

// encaixes na curva do chão (viewBox 400x170)
const WIN_TREES: Slot[] = [
  { x: 68, y: 130.2, scale: 1.0 },
  { x: 128, y: 125.6, scale: 1.05 },
  { x: 170, y: 126.6, scale: 0.92 },
  { x: 338, y: 140.3, scale: 1.06 },
];
const WIN_SPROUTS: Slot[] = [
  { x: 42, y: 133.2, scale: 1.0 },
  { x: 96, y: 127.6, scale: 0.95 },
  { x: 150, y: 125.8, scale: 1.0 },
  { x: 386, y: 136.0, scale: 0.9 },
];
const WIN_FLOWERS: Slot[] = [
  { x: 108, y: 126.6, scale: 1.0 },
  { x: 266, y: 138.4, scale: 1.0 },
  { x: 364, y: 139.2, scale: 1.0 },
  { x: 30, y: 134.4, scale: 0.92 },
];

// tufos de grama (x, y sobre a curva do chão)
const WIN_TUFTS: [number, number][] = [
  [24, 136.2],
  [50, 131.6],
  [86, 127.4],
  [118, 125.2],
  [148, 125.4],
  [176, 126.8],
  [284, 138.6],
  [304, 140.4],
  [350, 140.8],
  [372, 139.2],
  [392, 135.6],
];

// árvores extras da floresta (marcos de 100/250 Árvores Anciãs)
const WIN_FOREST_SLOTS: Slot[] = [
  { x: 16, y: 135.2, scale: 0.9 },
  { x: 46, y: 131.6, scale: 0.95 },
  { x: 88, y: 127.2, scale: 0.9 },
  { x: 108, y: 126.2, scale: 0.95 },
  { x: 148, y: 125.4, scale: 0.9 },
  { x: 186, y: 128.4, scale: 0.9 },
  { x: 372, y: 138.2, scale: 0.95 },
  { x: 392, y: 135.2, scale: 0.88 },
];

// estrelas fixas do céu da janela (posições determinísticas em %, y só no céu)
const WIN_STARS = Array.from({ length: 26 }, (_, i) => {
  const nx = Math.sin((i + 1) * 12.9898) * 43758.5453;
  const ny = Math.sin((i + 1) * 78.233) * 12543.123;
  const fx = Math.abs(nx - Math.trunc(nx));
  const fy = Math.abs(ny - Math.trunc(ny));
  return {
    x: Number((4 + fx * 92).toFixed(1)),
    y: Number((6 + fy * 40).toFixed(1)),
    size: Number((1.2 + ((i * 7) % 5) * 0.42).toFixed(2)),
    delay: `${((i % 6) * 0.45).toFixed(2)}s`,
    spark: i % 7 === 0,
  };
});

type Streak = { sx: number; sy: number; ex: number; ey: number; dur: number; delay: number };

const WIN_METEOR_BIG: Streak = { sx: -16, sy: 2, ex: 112, ey: 44, dur: 1.9, delay: 0 };
const WIN_METEOR_SHOWER: Streak[] = [
  { sx: -12, sy: 5, ex: 56, ey: 38, dur: 1.5, delay: 0 },
  { sx: 18, sy: -4, ex: 102, ey: 34, dur: 1.75, delay: 0.22 },
  { sx: -14, sy: 13, ex: 46, ey: 50, dur: 1.6, delay: 0.45 },
  { sx: 32, sy: 1, ex: 112, ey: 40, dur: 1.7, delay: 0.7 },
  { sx: -8, sy: 9, ex: 68, ey: 48, dur: 1.5, delay: 0.95 },
];

function streakStyle(dir: 'left' | 'right', spec: Streak): CSSProperties {
  const sx = dir === 'left' ? spec.sx : 100 - spec.sx;
  const ex = dir === 'left' ? spec.ex : 100 - spec.ex;
  return {
    '--sx': `${sx}%`,
    '--sy': `${spec.sy}%`,
    '--ex': `${ex}%`,
    '--ey': `${spec.ey}%`,
    '--dur': `${spec.dur}s`,
    '--delay': `${spec.delay}s`,
  } as CSSProperties;
}

const GROUND_PATH =
  'M0 140 C 20 136 40 132 60 130 C 90 126.5 110 125 130 125 ' +
  'C 160 125 175 126.5 190 129 C 220 133.5 240 136 260 137 ' +
  'C 290 139 305 141 320 141 C 350 141 375 138 400 134 L 400 170 L 0 170 Z';
const SOIL_PATH =
  'M0 155 C 40 150 80 149 130 151 C 180 153 230 157 300 157 C 340 157 375 154 400 151 L 400 170 L 0 170 Z';
const RIDGE_FAR_PATH =
  'M0 118 C 24 104 44 92 66 96 C 86 100 96 112 112 110 C 130 108 142 90 164 88 ' +
  'C 184 86 198 102 214 106 C 232 110 246 100 264 96 C 286 92 302 104 322 108 ' +
  'C 342 112 362 100 382 102 C 390 103 396 108 400 110 L 400 170 L 0 170 Z';
const HILL_PATH =
  'M0 132 C 40 112 90 106 135 120 C 170 131 200 108 250 108 C 300 108 330 126 365 120 C 382 117 392 121 400 126 L 400 170 L 0 170 Z';

function GlassPlants({
  slots,
  count,
  icon,
  size,
  kind,
  boost = 0,
  formClass = '',
}: {
  slots: Slot[];
  count: number;
  icon: 'tree' | 'sprout' | 'flower';
  size: number;
  kind: string;
  boost?: number;
  /** classe da forma da era (ex.: 'form-tree_radiant') aplicada ao balanço da planta */
  formClass?: string;
}) {
  if (count <= 0) return null;
  return (
    <>
      {slots.slice(0, count).map((slot, i) => {
        const grow = kind === 'tree' ? boost * 2.1 : 0;
        const s = (size + grow) * slot.scale;
        return (
          <g key={`${kind}-${i}`} transform={`translate(${slot.x} ${slot.y})`}>
            {kind === 'tree' && boost > 0 && (
              <ellipse className="win-plant-glow" cx="0" cy={-s * 0.5} rx={s * 0.72} ry={s * 0.64} />
            )}
            <ellipse className="win-plant-shadow" cx="0" cy="0.8" rx={s * 0.3} ry={s * 0.09} />
            <g className="win-pop" style={{ animationDelay: `${i * 0.12}s` }}>
              <g
                className={`win-sway ${kind} ${formClass}`}
                style={{ animationDelay: `${i * 0.4}s`, animationDuration: `${3.4 + (i % 3) * 0.5}s` }}
              >
                <Sprite name={icon} x={-s / 2} y={-s} size={s} />
              </g>
            </g>
          </g>
        );
      })}
    </>
  );
}

function WindowButterfly({ alt }: { alt?: boolean }) {
  return (
    <g className={`win-butterfly ${alt ? 'alt' : ''}`}>
      <ellipse cx="3.6" cy="4" rx="3.4" ry="2.6" />
      <ellipse cx="9.4" cy="4" rx="3.4" ry="2.6" />
      <rect x="5.9" y="2.2" width="1.2" height="5.6" rx="0.6" />
    </g>
  );
}

function Hut({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse className="win-hut-shadow" cx="0" cy="1.4" rx="15" ry="2.8" />
      {/* parede de madeira clara */}
      <path
        d="M-11.5 0 V-11.5 L0 -19.5 L11.5 -11.5 V0 Z"
        fill="#f4e2c2"
        stroke="#2b2238"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      {/* tábuas */}
      <path d="M-7.8 -10.6 V-0.6 M-4.2 -12.6 V-0.6 M4.4 -10.6 V-7.4" stroke="#c9ab84" strokeWidth="0.9" strokeLinecap="round" />
      {/* porta */}
      <path d="M-5.6 0 V-10.4 a2.4 2.4 0 0 1 4.8 0 V0 Z" fill="#7a4f33" stroke="#2b2238" strokeWidth="1.3" strokeLinejoin="round" />
      <circle cx="-2.1" cy="-5" r="0.62" fill="#f2bf4a" />
      {/* janelinha acesa */}
      <rect x="4.2" y="-9.4" width="4.8" height="4.8" rx="0.7" fill="#ffd45c" stroke="#2b2238" strokeWidth="1.2" />
      <path d="M6.6 -9.2 V-4.8 M4.4 -7 H8.8" stroke="#2b2238" strokeWidth="0.7" />
      {/* telhado de barro com cumeeira e beirado */}
      <path
        d="M-15.4 -9.6 L0 -22.4 L15.4 -9.6 L12.6 -8 L0 -18.6 L-12.6 -8 Z"
        fill="#d4634a"
        stroke="#2b2238"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M-7.4 -13.6 L0 -19.6 L7.4 -13.6" fill="none" stroke="#f09a72" strokeWidth="1.1" strokeLinecap="round" />
      {/* chaminé */}
      <path d="M4.8 -20.8 V-18.8" fill="none" />
      <rect x="4.6" y="-23.4" width="3.8" height="6.2" rx="0.6" fill="#b08968" stroke="#2b2238" strokeWidth="1.3" />
    </g>
  );
}

function Workshop({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse className="win-hut-shadow" cx="0" cy="1.2" rx="18" ry="3" />
      <path
        d="M-14 0 V-13 H-1 V-17 H10 V-13 H14 V0 Z"
        fill="#f4e6d0"
        stroke="#3d2e5e"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M-17 -12 L-4 -23 H4 L17 -12 Z" fill="#59b6e8" stroke="#3d2e5e" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M-11 -12 H11" stroke="#2d6c9e" strokeWidth="1" />
      <rect x="-10" y="-9" width="6" height="9" fill="#7a4f33" stroke="#3d2e5e" strokeWidth="1.2" />
      <rect x="2.4" y="-9.4" width="6.2" height="5" rx="0.6" fill="#ffe08a" stroke="#3d2e5e" strokeWidth="1" />
      <path d="M5.5 -9.4 V-4.4 M2.6 -6.6 H8.4" stroke="#3d2e5e" strokeWidth="0.6" />
      <rect x="-11.6" y="-24" width="3.8" height="7" fill="#b08968" stroke="#3d2e5e" strokeWidth="1.2" />
      {/* roda d'água */}
      <circle cx="12.6" cy="-5.8" r="4.6" fill="none" stroke="#b9824b" strokeWidth="1.4" />
      <path
        d="M12.6 -10.4 V-1.2 M8 -5.8 H17.2 M9.4 -8.9 L15.8 -2.7 M15.8 -8.9 L9.4 -2.7"
        fill="none"
        stroke="#b9824b"
        strokeWidth="0.8"
      />
    </g>
  );
}

function Temple({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse className="win-hut-shadow" cx="0" cy="1" rx="24" ry="3.4" />
      <rect x="-22" y="-6" width="44" height="6" rx="1.5" fill="#d9e6ff" stroke="#3d2e5e" strokeWidth="1.6" />
      <rect x="-18" y="-11" width="36" height="5.5" rx="1.4" fill="#eef3ff" stroke="#3d2e5e" strokeWidth="1.5" />
      <rect x="-15" y="-30" width="5.6" height="19" fill="#fff6e4" stroke="#3d2e5e" strokeWidth="1.5" />
      <rect x="-3.6" y="-30" width="5.6" height="19" fill="#fff6e4" stroke="#3d2e5e" strokeWidth="1.5" />
      <rect x="8.6" y="-30" width="5.6" height="19" fill="#fff6e4" stroke="#3d2e5e" strokeWidth="1.5" />
      <path d="M-21 -30 L0 -44 L21 -30 Z" fill="#ffe08a" stroke="#3d2e5e" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M-23 -29.4 H23" stroke="#3d2e5e" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="0" cy="-35.4" r="3" fill="#6ff0c0" stroke="#3d2e5e" strokeWidth="1.1" />
      <path d="M-1.4 -35.4 H1.4 M0 -36.8 V-34" stroke="#0c4a3a" strokeWidth="0.7" strokeLinecap="round" />
    </g>
  );
}

function Observatory({ x, y }: { x: number; y: number }) {
  return (
    <g className="win-observatory" transform={`translate(${x} ${y})`}>
      <ellipse className="win-hut-shadow" cx="0" cy="1.2" rx="21" ry="3.2" />
      <rect x="-19" y="-6" width="38" height="6" rx="1.4" fill="#d9e6ff" stroke="#3d2e5e" strokeWidth="1.5" />
      <path d="M-16 -6 C -16 -19 16 -19 16 -6 Z" fill="#b9caf7" stroke="#3d2e5e" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M-16 -8.4 H16" stroke="#3d2e5e" strokeWidth="1.1" />
      <path d="M-4 -6 V-10 c0 -2.6 8 -2.6 8 0 V-6 Z" fill="#3a4a86" stroke="#3d2e5e" strokeWidth="1.2" />
      <path d="M-2 -11 13 -23" fill="none" stroke="#3d2e5e" strokeWidth="5.4" strokeLinecap="round" />
      <path d="M-2 -11 13 -23" fill="none" stroke="#ffd36e" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="14.4" cy="-24.4" r="2.3" fill="#bdeeff" stroke="#3d2e5e" strokeWidth="1.1" />
      <path d="M17 -16.6l.8 1.8 1.8.8-1.8.8-.8 1.8-.8-1.8-1.8-.8 1.8-.8Z" fill="#ffe08a" />
      <circle cx="-12.6" cy="-8.2" r="1.3" fill="#ffe08a" stroke="#3d2e5e" strokeWidth="0.7" />
    </g>
  );
}

function Fountain({ x, y }: { x: number; y: number }) {
  return (
    <g className="win-fountain" transform={`translate(${x} ${y})`}>
      <ellipse className="win-hut-shadow" cx="0" cy="1.4" rx="19" ry="3.4" />
      <ellipse cx="0" cy="0" rx="16" ry="5.2" fill="#d9e6ff" stroke="#3d2e5e" strokeWidth="1.5" />
      <ellipse cx="0" cy="-1.2" rx="12.4" ry="3.2" fill="#56c8ff" />
      <ellipse cx="0" cy="-1.6" rx="7" ry="1.7" fill="rgba(255,255,255,0.55)" />
      <rect x="-2.6" y="-10" width="5.2" height="8" fill="#eef3ff" stroke="#3d2e5e" strokeWidth="1.3" />
      <path d="M-8 -12h16c0 2.8-3.6 4.8-8 4.8s-8-2-8-4.8Z" fill="#eef3ff" stroke="#3d2e5e" strokeWidth="1.4" strokeLinejoin="round" />
      <rect x="-1.2" y="-19.4" width="2.4" height="6" rx="1.2" fill="#56c8ff" stroke="#3d2e5e" strokeWidth="1.2" />
      <circle cx="0" cy="-21.4" r="2.3" fill="#bdeeff" stroke="#3d2e5e" strokeWidth="1.2" />
      <path d="M-9.6 -8.2c-3 2.6-4.2 5.4-4 8.6M9.6 -8.2c3 2.6 4.2 5.4 4 8.6" fill="none" stroke="#56c8ff" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="-12.6" cy="-13" r="1.1" fill="#bdeeff" />
      <circle cx="12.4" cy="-14.2" r="1" fill="#bdeeff" />
    </g>
  );
}

function Portal({ x, y }: { x: number; y: number }) {
  return (
    <g className="win-portal" transform={`translate(${x} ${y})`}>
      <ellipse className="win-hut-shadow" cx="0" cy="1.6" rx="13" ry="2.8" />
      <rect x="-10" y="-2.6" width="20" height="4.4" rx="1.4" fill="#d9e6ff" stroke="#3d2e5e" strokeWidth="1.4" />
      <ellipse cx="0" cy="-20" rx="8.6" ry="17.4" fill="#2a2f86" stroke="#ffd36e" strokeWidth="2.2" />
      <ellipse cx="0" cy="-20" rx="5.2" ry="12.2" fill="#6f7bff" />
      <ellipse className="win-portal-glow" cx="0" cy="-20" rx="5.2" ry="12.2" fill="#9fe8ff" />
      <circle cx="-1.8" cy="-24" r="1.1" fill="#ffffff" />
      <circle cx="2" cy="-17" r="0.9" fill="#bdeeff" />
      <path d="M0 -29l.8 1.9 1.9.8-1.9.8L0 -23.6l-.8-1.9-1.9-.8 1.9-.8Z" fill="#ffe08a" />
    </g>
  );
}

export const PlanetInterior = memo(function PlanetInterior({
  stageLevel,
  hasRain,
  sproutCount,
  treeCount,
  flowerCount,
  birdCount,
  hutCount,
  treeBoost,
  villageTier,
  forestLevel,
  hasBridge,
  hasBoat,
  hasWorkshop,
  hasTemple,
  hasObservatory,
  hasFountain,
  hasPortal,
  hasRocket,
  hasStation,
  hasBeacon,
  hasForge,
  hasDyson,
  hasSingularity,
  hasQuasar,
  hasNebula,
  hasInfinity,
  hasDream,
  hasStarlight,
  hasHeart,
  villageForm,
  workshopForm,
  templeForm,
  birdForm,
  treeForm,
  skyPhase,
  eventType,
  eventId,
  eventDir,
}: PlanetInteriorProps) {
  const treeFormClass = treeForm !== 'base' ? `form-${treeForm}` : '';
  const birdFormClass = birdForm !== 'base' ? `form-${birdForm}` : '';
  const tallVillage = villageForm === 'village_towers' || villageForm === 'village_spires';
  const campVillage = villageForm === 'base' || villageForm === 'village_tents';
  const watery = stageLevel >= 2;
  const sky = getSkyFromPhase(skyPhase);
  const eclipse = eventType === 'eclipse';
  const meteor = eventType === 'meteor' || eventType === 'shooting';
  const skyMomentLabel = eclipse ? 'Eclipse' : SKY_MOMENT_LABELS[sky.moment];
  const stageName = STAGE_NAMES[Math.max(0, Math.min(STAGE_NAMES.length - 1, stageLevel))];
  // Zonas ocupadas por construções/lago: plantas e árvores que encostam nelas somem (windowLayout.ts).
  // Assim o Observatório não fica em cima de um broto, a Fonte não esconde uma árvore, etc.
  const blocks = getWindowBlocks({
    stageLevel,
    hasObservatory,
    hasFountain,
    hasBeacon,
    hasPortal,
    hasRocket,
    hasVillage: hutCount > 0 || hasWorkshop || hasTemple,
  });
  const visibleTrees = filterWindowDecor(WIN_TREES, 'tree', blocks);
  const visibleSprouts = filterWindowDecor(WIN_SPROUTS, 'sprout', blocks);
  const visibleFlowers = filterWindowDecor(WIN_FLOWERS, 'flower', blocks);
  const visibleForest = filterWindowDecor(WIN_FOREST_SLOTS, 'forest', blocks);
  const hasSkyStructures =
    hasStation || hasForge || hasSingularity || hasDyson || hasQuasar || hasNebula || hasInfinity ||
    hasDream || hasStarlight || hasHeart;

  // Eclipse acontece no sol atual da janela (se ele estiver visível); à noite,
  // usa um ponto fixo no céu para o sol e a lua não aparecerem atrás das colinas.
  const eclipseX = sky.daylight > 0.06 ? sky.sunX : 68;
  const eclipseY = sky.daylight > 0.06 ? Math.min(sky.sunY, 40) : 26;
  const winStyle = {
    '--sky-night': sky.night.toFixed(3),
    '--sky-daylight': sky.daylight.toFixed(3),
    '--eclipse-x': `${eclipseX.toFixed(1)}%`,
    '--eclipse-y': `${eclipseY.toFixed(1)}%`,
    // posição normal da lua no céu da janela: o eclipse parte daqui (não entra pela borda)
    '--win-moon-x': `${sky.moonX.toFixed(1)}%`,
    '--win-moon-y': `${sky.moonY.toFixed(1)}%`,
  } as CSSProperties;

  return (
    <div
      className={`world-window window-stage-${stageLevel} ${hutCount > 0 ? 'window-village' : ''} ${eclipse ? 'is-eclipse' : ''}`}
      style={winStyle}
      aria-hidden="true"
    >
      {/* céu da janela: sol, lua, estrelas, meteoros e eclipse */}
      <div className="win-sky">
        {stageLevel >= 5 && <div className="win-aurora" aria-hidden="true" />}
        <div className="win-stars">
          {WIN_STARS.map((star, i) =>
            star.spark ? (
              <i
                key={i}
                className="win-star spark"
                style={{ left: `${star.x}%`, top: `${star.y}%`, animationDelay: star.delay }}
              />
            ) : (
              <i
                key={i}
                className="win-star"
                style={{
                  left: `${star.x}%`,
                  top: `${star.y}%`,
                  width: star.size,
                  height: star.size,
                  animationDelay: star.delay,
                }}
              />
            ),
          )}
        </div>

        <span
          className={`win-orb sun ${sky.daylight > 0.04 && !eclipse ? 'is-up' : ''}`}
          style={{ left: `${sky.sunX.toFixed(1)}%`, top: `${sky.sunY.toFixed(1)}%` }}
        />
        <span
          className={`win-orb moon ${sky.night > 0.04 && !eclipse ? 'is-up' : ''}`}
          style={{ left: `${sky.moonX.toFixed(1)}%`, top: `${sky.moonY.toFixed(1)}%` }}
        />
        <span className="win-cloudlet c1" />
        <span className="win-cloudlet c2" />

        {eventType === 'aurora' && (
          <span className="win-event-aurora" key={`wea-${eventId}`} aria-hidden="true">
            <i /><i /><i />
          </span>
        )}
        {eventType === 'comet' && <span className="win-event-comet" key={`wec-${eventId}`} aria-hidden="true" />}
        {eventType === 'supernova' && (
          <span className="win-event-supernova" key={`wes-${eventId}`} aria-hidden="true">
            <i className="win-sn-core" /><i className="win-sn-ring r1" /><i className="win-sn-ring r2" />
          </span>
        )}

        {meteor && (
          <span className="win-meteors" key={`wm-${eventId}`}>
            {(eventType === 'meteor' ? [WIN_METEOR_BIG] : WIN_METEOR_SHOWER).map((m, i) => (
              <i
                key={i}
                className={`win-meteor ${eventType === 'meteor' ? 'big' : 'small'} ${eventDir === 'right' ? 'rev' : ''}`}
                style={streakStyle(eventDir, m)}
              />
            ))}
          </span>
        )}
      </div>

      <svg className="window-svg" viewBox="0 0 400 170" preserveAspectRatio="xMidYMax slice">
        <defs>
          <radialGradient id="winLavaGrad">
            <stop offset="0%" stopColor="#fff0a8" />
            <stop offset="45%" stopColor="#ff9a3c" />
            <stop offset="100%" stopColor="#c2401c" />
          </radialGradient>
          <radialGradient id="winFireGlow">
            <stop offset="0%" stopColor="#ffe27a" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#ff9a3c" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="winWarmGlow">
            <stop offset="0%" stopColor="#ffe9a0" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#ffb24a" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#ffb24a" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="winPortalGlow">
            <stop offset="0%" stopColor="#d6f6ff" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#7fe6ff" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#6f7bff" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* céu cósmico (eras 6/7): Manto Solar no topo, Estação Orbital, Singularidade e Forja Estelar */}
        {hasSkyStructures && (
          <g className="win-cosmic-sky">
            {hasDyson && <DysonSwarm />}
            {hasStation && <OrbitalStation x={86} y={38} />}
            {hasSingularity && <Singularity x={200} y={36} />}
            {hasForge && <StarForge x={312} y={40} />}
            {hasNebula && <StellarNursery />}
            {hasQuasar && <QuasarCore x={150} y={44} />}
            {hasInfinity && <InfinitySeed x={262} y={40} />}
            {hasDream && <DreamCloud x={40} y={44} />}
            {hasStarlight && <SleepingStar x={118} y={20} />}
            {hasHeart && <CosmosHeart x={364} y={30} />}
          </g>
        )}

        {/* serras ao fundo + colina do meio */}
        <path className="win-ridge-far" d={RIDGE_FAR_PATH} />
        <path className="win-hill" d={HILL_PATH} />

        {/* chão e corte do solo */}
        <path className="win-ground" d={GROUND_PATH} />
        <path className="win-soil" d={SOIL_PATH} />
        <path className="win-soil-line" d="M0 155 C 40 150 80 149 130 151 C 180 153 230 157 300 157 C 340 157 375 154 400 151" />
        <circle className="win-pebble" cx="60" cy="161" r="2.4" />
        <circle className="win-pebble" cx="150" cy="163" r="1.8" />
        <circle className="win-pebble" cx="246" cy="162" r="2.6" />
        <circle className="win-pebble" cx="332" cy="163" r="2" />
        <circle className="win-pebble" cx="382" cy="160" r="1.8" />

        {/* era do magma: lago de lava, rachaduras e brasas */}
        {stageLevel === 0 ? (
          <>
            <ellipse className="win-lava-glow" cx="300" cy="146" rx="64" ry="17" fill="url(#winFireGlow)" />
            <ellipse className="win-lava" cx="300" cy="148" rx="48" ry="9" fill="url(#winLavaGrad)" />
            <path className="win-lava-crust" d="M276 148 C 284 144 292 150 300 146 C 310 142 320 149 328 146" />
            <g className="win-embers">
              <circle cx="282" cy="136" r="1.6" />
              <circle cx="300" cy="130" r="1.3" />
              <circle cx="318" cy="134" r="1.8" />
              <circle cx="334" cy="127" r="1.2" />
              <circle cx="292" cy="122" r="1.1" />
            </g>
            <g className="win-ash">
              <circle cx="70" cy="100" r="2.2" />
              <circle cx="112" cy="82" r="1.6" />
              <circle cx="150" cy="104" r="2" />
            </g>
          </>
        ) : (
          <>
            <g className="win-cracks">
              <path d="M96 150 C 108 145 118 151 130 146" />
              <path d="M170 152 C 180 148 190 154 202 149" />
              <path d="M240 148 C 250 143 258 149 268 144" />
            </g>
            {watery ? (
              <>
                <ellipse className="win-pond-bank" cx="316" cy="144.5" rx="44" ry="10" />
                <ellipse className="win-pond" cx="316" cy="143" rx="38" ry="7.5" />
                <path className="win-pond-rim" d="M279 142 C 288 137 306 135 324 136 C 338 137 349 140 354 143" />
                <ellipse className="win-glint" cx="304" cy="141.4" rx="9" ry="1.5" />
                <ellipse className="win-glint g2" cx="331" cy="144.6" rx="6" ry="1.1" />
                <ellipse className="win-lily" cx="340" cy="143.6" rx="3.4" ry="1.6" />
                <ellipse className="win-lily" cx="289" cy="141.6" rx="2.6" ry="1.3" />
                {stageLevel >= 3 && (
                  <g className="win-fish">
                    <g>
                      <animateMotion
                        dur="6.5s"
                        repeatCount="indefinite"
                        path="M 298 142 C 306 138 318 138 324 142 C 318 146 306 146 298 142 Z"
                      />
                      <g transform="translate(-5 -3)">
                        <ellipse cx="5.4" cy="3" rx="3.6" ry="2" fill="#ffb347" stroke="#2f2540" strokeWidth="0.9" />
                        <path d="M2.4 3 0.2 1.4v3.2Z" fill="#ff8f6b" stroke="#2f2540" strokeWidth="0.7" strokeLinejoin="round" />
                        <circle cx="7.2" cy="2.6" r="0.55" fill="#241f33" />
                      </g>
                    </g>
                    <g>
                      <animateMotion
                        dur="7.6s"
                        begin="-3s"
                        repeatCount="indefinite"
                        path="M 332 144 C 324 140 312 141 308 144 C 314 147 326 147 332 144 Z"
                      />
                      <g transform="translate(-5 -3)">
                        <ellipse cx="4.6" cy="3" rx="3.2" ry="1.8" fill="#ffd08a" stroke="#2f2540" strokeWidth="0.9" />
                        <path d="M7.6 3 9.8 1.5v3Z" fill="#ffb47a" stroke="#2f2540" strokeWidth="0.7" strokeLinejoin="round" />
                        <circle cx="2.9" cy="2.6" r="0.5" fill="#241f33" />
                      </g>
                    </g>
                  </g>
                )}
              </>
            ) : (
              <>
                <ellipse className="win-puddle" cx="110" cy="136.5" rx="16" ry="3.4" />
                <ellipse className="win-puddle" cx="294" cy="146" rx="24" ry="4.6" />
              </>
            )}
          </>
        )}

        {/* marcos de civilização no lago: ponte (50+ Cabanas) e barco (100+) */}
        {watery && hasBridge && (
          <g className="win-bridge">
            <path d="M292 142 C 300 132.6 318 131 332 139" fill="none" stroke="#8a5a3c" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M292 139.4 C 300 130 318 128.4 332 136.4" fill="none" stroke="#c98a55" strokeWidth="2" strokeLinecap="round" />
            <path
              d="M294 140 V135.2 M302 135.4 V130.6 M311 133 V128.2 M320 133.2 V128.4 M328 135.4 V130.6"
              fill="none"
              stroke="#8a5a3c"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          </g>
        )}
        {watery && hasBoat && (
          <g className="win-boat" transform="translate(342 143)">
            <path d="M-9 0 Q 0 6.4 9 0 Z" fill="#d4634a" stroke="#3d2e5e" strokeWidth="1.2" strokeLinejoin="round" />
            <path d="M0 -1 V-16" fill="none" stroke="#3d2e5e" strokeWidth="1.4" strokeLinecap="round" />
            <path d="M0.8 -15.2 L10 -4.6 H0.8 Z" fill="#fff6e4" stroke="#3d2e5e" strokeWidth="1.2" strokeLinejoin="round" />
            <path d="M-0.8 -12.4 L-7.4 -4.6 H-0.8 Z" fill="#ff7a6b" stroke="#3d2e5e" strokeWidth="1.1" strokeLinejoin="round" />
          </g>
        )}

        {/* tufos de grama (eras verdes) */}
        {stageLevel >= 2 && (
          <g className="win-tufts">
            {WIN_TUFTS.map(([x, y], i) => (
              <path key={i} d={`M${x} ${y} l-1.6 -4.4 M${x} ${y} l0.2 -5.4 M${x} ${y} l2.4 -3.4`} />
            ))}
          </g>
        )}

        {/* floresta ao fundo (100+ / 250+ Árvores Anciãs), sem as árvores que encostam em construções */}
        {forestLevel > 0 && visibleForest.length > 0 && (
          <GlassPlants
            slots={visibleForest}
            count={forestLevel >= 2 ? 6 : 3}
            icon="tree"
            size={15}
            kind="tree"
            formClass={treeFormClass}
          />
        )}

        {/* plantas (só aparecem conforme você compra) */}
        <GlassPlants slots={visibleTrees} count={treeCount} icon="tree" size={27} kind="tree" boost={treeBoost} formClass={treeFormClass} />
        <GlassPlants slots={visibleSprouts} count={sproutCount} icon="sprout" size={13} kind="sprout" />
        <GlassPlants slots={visibleFlowers} count={flowerCount} icon="flower" size={13} kind="flower" />

        {/* civilização: Oficina e Templo ficam atrás das construções da vila e mudam de forma por era
            (Mágica: Ateliê Arcano / Santuário Arcano · Tecnológica: Fábrica Estelar / Catedral Estelar) */}
        {hasWorkshop &&
          (workshopForm === 'workshop_reactor' ? (
            <StarFactory x={274} y={134.8} />
          ) : workshopForm === 'workshop_arcane' ? (
            <ArcaneWorkshop x={274} y={134.8} />
          ) : (
            <Workshop x={274} y={134.8} />
          ))}
        {hasTemple &&
          (templeForm === 'temple_starlight' ? (
            <StarlightTemple x={228} y={132} />
          ) : templeForm === 'temple_sanctuary' ? (
            <ArcaneSanctuary x={228} y={132} />
          ) : (
            <Temple x={228} y={132} />
          ))}

        {/* Mundo Radiante: Observatório (colina esquerda), Fonte (praça) e Portal Estelar (margem direita do lago) */}
        {hasObservatory && <Observatory x={54} y={131} />}
        {hasFountain && <Fountain x={180} y={131} />}
        {hasPortal && <Portal x={368} y={138.4} />}

        {/* Mundo Estelar: Farol Estelar no rochedo esquerdo e rampa do Foguete Semente no extremo direito */}
        {hasBeacon && <Beacon x={16} y={135.4} />}
        {hasRocket && <LaunchPad x={388} y={135.8} />}

        {/* vila (gerador Cabana) e suas formas por era: base = casinhas primitivas; era 5 = tendas
            mágicas; era 6 = prédios estelares; era 7 = torres quânticas. 3+ unidades formam a vila. */}
        {hutCount > 0 && (
          <g className={`win-village village-form-${villageForm}`}>
            {villageForm === 'village_spires' ? (
              WIN_HUTS.slice(0, hutCount).map((hut, i) => (
                <QuantumSpire key={i} x={hut.x} y={hut.y} variant={i} />
              ))
            ) : villageForm === 'village_towers' ? (
              WIN_HUTS.slice(0, hutCount).map((hut, i) => (
                <TechBuilding key={i} x={hut.x} y={hut.y + 0.8} variant={i} />
              ))
            ) : villageForm === 'village_tents' ? (
              WIN_HUTS.slice(0, hutCount).map((hut, i) => (
                <MagicTent key={i} x={hut.x} y={hut.y} variant={i} />
              ))
            ) : (
              WIN_HUTS.slice(0, hutCount).map((hut, i) => <Hut key={i} x={hut.x} y={hut.y} />)
            )}
            {hutCount >= 2 && campVillage && (
              <g className="win-chimney-smoke">
                <circle cx="256" cy="113" r="3.2" />
                <circle cx="261" cy="106" r="2.5" />
                <circle cx="256.5" cy="100" r="1.9" />
              </g>
            )}
            {hutCount >= 2 && tallVillage && (
              <g className="win-plaza-light" transform="translate(239 143)">
                <ellipse cx="0" cy="0" rx="11" ry="2.8" fill="#6fd0ff" opacity="0.3" />
                <path d="M0 -15 V0" fill="none" stroke="#9fe8ff" strokeWidth="1.3" opacity="0.75" />
                <circle cx="0" cy="-16.4" r="2.4" fill="#6ff0c0" />
                <circle cx="0" cy="-16.4" r="4.4" fill="none" stroke="#9fe8ff" strokeWidth="0.8" opacity="0.6" />
              </g>
            )}
            {hutCount >= 3 && campVillage && (
              <g transform="translate(239 143)">
                <rect x="-8" y="-1.8" width="16" height="3.2" rx="1.6" fill="#7a4f33" stroke="#2b2238" strokeWidth="1.3" />
                <circle cx="-4" cy="-2.6" r="2" fill="#8d9199" stroke="#2b2238" strokeWidth="1" />
                <circle cx="4" cy="-2.6" r="2" fill="#8d9199" stroke="#2b2238" strokeWidth="1" />
                <path
                  className="win-flame"
                  d="M0 -16 C 4.4 -10.6 5.6 -6.8 4 -3.2 -2 -5.8 -2.8 -10 0 -16Z"
                  fill="#ff9a3c"
                  stroke="#2b2238"
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />
                <path
                  className="win-flame inner"
                  d="M0.4 -10.6 C 2 -7.8 2.6 -5.4 1.8 -3.6 -0.8 -5 -1 -7.6 0.4 -10.6Z"
                  fill="#ffe27a"
                />
              </g>
            )}
            {villageTier >= 3 && (
              <g className="win-festival">
                <path
                  className="win-bunting-line"
                  d="M176 90 C 190 98 204 96 216 90 C 230 84 242 98 256 92 C 268 88 278 96 290 91"
                />
                <path className="win-bunting b1" d="M184 93 l4.4 0 -2.2 5.4 Z" />
                <path className="win-bunting b2" d="M196 96 l4.4 0 -2.2 5.4 Z" />
                <path className="win-bunting b3" d="M208 93 l4.4 0 -2.2 5.4 Z" />
                <path className="win-bunting b1" d="M222 89 l4.4 0 -2.2 5.4 Z" />
                <path className="win-bunting b2" d="M235 92 l4.4 0 -2.2 5.4 Z" />
                <path className="win-bunting b3" d="M248 95 l4.4 0 -2.2 5.4 Z" />
                <path className="win-bunting b1" d="M261 91 l4.4 0 -2.2 5.4 Z" />
                <path className="win-bunting b2" d="M274 93 l4.4 0 -2.2 5.4 Z" />
                <g className="win-lanterns">
                  <ellipse cx="190" cy="97.6" rx="1.9" ry="2.7" />
                  <ellipse cx="202" cy="96.4" rx="1.7" ry="2.5" />
                  <ellipse cx="214" cy="92.4" rx="1.8" ry="2.6" />
                  <ellipse cx="229" cy="88.8" rx="1.7" ry="2.5" />
                  <ellipse cx="242" cy="96.8" rx="1.9" ry="2.7" />
                  <ellipse cx="256" cy="93.6" rx="1.7" ry="2.5" />
                  <ellipse cx="270" cy="91.8" rx="1.8" ry="2.6" />
                  <ellipse cx="284" cy="92.8" rx="1.6" ry="2.4" />
                </g>
              </g>
            )}
          </g>
        )}

        {/* nuvem de chuva (se você tem Gotas de Chuva). Fica mais abaixo no céu (translate 18 45):
            na posição antiga (18 18) ela cobria a Estação Orbital (x=86, y=38) e as placas solares dela
            apareciam cortadas atrás da nuvem, parecendo "algo estranho" no céu */}
        {hasRain && stageLevel >= 1 && (
          <g className="win-rain" transform="translate(18 45)">
            <g className="win-cloud">
              <ellipse cx="72" cy="34" rx="30" ry="10.5" fill="#fbf8f0" stroke="#2b2238" strokeWidth="1.4" />
              <circle cx="55" cy="28" r="11" fill="#fbf8f0" stroke="#2b2238" strokeWidth="1.4" />
              <circle cx="77" cy="24" r="13" fill="#fbf8f0" stroke="#2b2238" strokeWidth="1.4" />
              <circle cx="92" cy="31" r="9" fill="#fbf8f0" stroke="#2b2238" strokeWidth="1.4" />
              <ellipse cx="73" cy="30" rx="26" ry="7" fill="#fbf8f0" />
              <path d="M62 38 C 70 41 82 41 90 38" fill="none" stroke="#cfd9e6" strokeWidth="1.4" strokeLinecap="round" />
            </g>
            <g className="win-drops">
              <line x1="52" y1="44" x2="50" y2="52" />
              <line x1="66" y1="46" x2="64" y2="54" />
              <line x1="80" y1="44" x2="78" y2="52" />
              <line x1="94" y1="46" x2="92" y2="54" />
            </g>
          </g>
        )}

        {/* borboletas nas flores */}
        {flowerCount >= 1 && (
          <g className="win-butterflies">
            <g>
              <animateMotion
                dur="7s"
                repeatCount="indefinite"
                path="M 100 114 C 112 104 128 108 124 118 C 120 128 102 126 98 118 C 96 114 98 114 100 114 Z"
              />
              <g transform="translate(-6 -4)">
                <WindowButterfly />
              </g>
            </g>
            {flowerCount >= 3 && (
              <g>
                <animateMotion
                  dur="8.5s"
                  begin="-3s"
                  repeatCount="indefinite"
                  path="M 258 126 C 270 116 286 120 282 130 C 278 140 260 138 256 130 C 254 126 256 126 258 126 Z"
                />
                <g transform="translate(-6 -4)">
                  <WindowButterfly alt />
                </g>
              </g>
            )}
          </g>
        )}

        {/* pássaros no céu da janela */}
        {birdCount > 0 && (
          <g className={`win-birds ${birdFormClass}`}>
            <g>
              <animateMotion
                dur="15s"
                repeatCount="indefinite"
                path="M -20 54 C 80 30 180 66 280 46 C 330 36 380 50 430 42"
              />
              <g transform="translate(-10 -10)">
                <FlyingBird />
              </g>
            </g>
            {birdCount >= 2 && (
              <g>
                <animateMotion
                  dur="18s"
                  begin="-6s"
                  repeatCount="indefinite"
                  path="M 430 70 C 320 46 220 78 120 56 C 70 46 20 60 -30 52"
                />
                <g transform="translate(-8 -8) scale(0.8)">
                  <FlyingBird delay={0.15} />
                </g>
              </g>
            )}
            {birdCount >= 3 && (
              <g>
                <animateMotion
                  dur="21s"
                  begin="-9s"
                  repeatCount="indefinite"
                  path="M -30 42 C 70 74 180 28 300 52 C 350 62 402 40 430 48"
                />
                <g transform="translate(-8 -8) scale(0.72)">
                  <FlyingBird delay={0.3} />
                </g>
              </g>
            )}
          </g>
        )}

        {/* noite: véu azul sobre a paisagem + luzes acesas por cima */}
        <rect className="win-night-veil" x="0" y="0" width="400" height="170" />
        <g className="win-night-lights">
          {campVillage &&
            WIN_HUTS.slice(0, hutCount).map((_, i) => (
              <circle key={i} className="win-window-glow" cx={HUT_WINDOW_GLOW[i].x} cy={HUT_WINDOW_GLOW[i].y} r="8.5" fill="url(#winWarmGlow)" />
            ))}
          {hutCount >= 3 && campVillage && (
            <circle className="win-fire-glow" cx="239" cy="137" r="15" fill="url(#winWarmGlow)" />
          )}
          {hasObservatory && <circle className="win-window-glow" cx="42.4" cy="122.4" r="6" fill="url(#winWarmGlow)" />}
          {hasPortal && <circle className="win-portal-night" cx="368" cy="118.4" r="17" fill="url(#winPortalGlow)" />}
          {hasFountain && <circle className="win-fountain-glow" cx="180" cy="127" r="10" fill="url(#winPortalGlow)" />}
          {hasBeacon && <circle className="win-window-glow" cx="16" cy="97.4" r="9" fill="url(#winWarmGlow)" />}
          {hasRocket && <circle className="win-window-glow" cx="388" cy="129.4" r="6" fill="url(#winWarmGlow)" />}
          {hasStation && <circle className="win-portal-night" cx="86" cy="34" r="13" fill="url(#winPortalGlow)" />}
          {hasForge && <circle className="win-window-glow" cx="312" cy="33" r="12" fill="url(#winWarmGlow)" />}
          {hasQuasar && <circle className="win-window-glow" cx="150" cy="42" r="14" fill="url(#winWarmGlow)" />}
          {hasInfinity && <circle className="win-portal-night" cx="262" cy="36" r="12" fill="url(#winPortalGlow)" />}
          {hasDream && <circle className="win-portal-night" cx="40" cy="42" r="13" fill="url(#winPortalGlow)" opacity="0.8" />}
          {hasStarlight && <circle className="win-window-glow" cx="118" cy="18" r="11" fill="url(#winWarmGlow)" opacity="0.75" />}
          {hasHeart && <circle className="win-portal-night" cx="364" cy="28" r="12" fill="url(#winPortalGlow)" opacity="0.8" />}
          {stageLevel >= 2 && (
            <g className="win-fireflies">
              <circle cx="88" cy="108" r="1.1" />
              <circle cx="148" cy="112" r="0.9" />
              <circle cx="272" cy="118" r="1" />
              <circle cx="362" cy="122" r="1.1" />
              <circle cx="38" cy="122" r="0.8" />
              <circle cx="196" cy="102" r="0.8" />
            </g>
          )}
        </g>
      </svg>

      {/* eclipse também no céu da janela */}
      {eclipse && (
        <span className="win-eclipse" key={`we-${eventId}`}>
          <i className="win-eclipse-veil" />
          <i className="win-eclipse-glow" />
          <i className="win-eclipse-sun" />
          <i className="win-eclipse-corona" />
          <i className="win-eclipse-moon" />
        </span>
      )}

      <span className="window-plate">
        <Icon name="planet" size={12} /> Superfície · {stageName}
      </span>
      <span className={`window-time moment-${eclipse ? 'eclipse' : sky.moment}`}>
        <i aria-hidden="true" /> {skyMomentLabel}
      </span>
    </div>
  );
});
