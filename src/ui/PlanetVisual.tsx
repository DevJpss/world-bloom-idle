import { memo } from 'react';
import type { CosmeticId } from '../game/cosmetics';
import { FlyingBird, Icon, Sprite, type IconName } from './icons';
import {
  BIRD_ROUTES,
  FLOWER_SLOTS,
  ISLANDS,
  SPROUT_SLOTS,
  TREE_SLOTS,
  type PlantSlot,
} from './planetLayout';

type PlanetVisualProps = {
  stageLevel: number;
  showTapRing: boolean;
  hasRain: boolean;
  heavyRain: boolean;
  raindrops: number;
  sproutCount: number;
  treeCount: number;
  flowerCount: number;
  birdCount: number;
  song: boolean;
  touch: boolean;
  bloomKey: number;
  /** quantas cabanas (gerador Cabana) aparecem na ilha (0–3) */
  hutCount: number;
  /** 0–3: árvores crescem e ganham aura por marco (10/25/50 compradas) */
  treeBoost: number;
  /** 0–3: vila evolui; 3+ acende lanternas de festa no planeta */
  villageTier: number;
  /** 0–2: floresta ao fundo (100+ / 250+ Árvores Anciãs) */
  forestLevel: number;
  /** cosmético escolhido no guarda-roupa (chapéu, coroa, óculos...) */
  cosmetic: CosmeticId;
  /** construções do mundo que também aparecem na tela de cima: no globo e/ou ao redor dele no espaço */
  hasObservatory: boolean;
  hasFountain: boolean;
  hasPortal: boolean;
  hasBeacon: boolean;
  hasRocket: boolean;
  hasStation: boolean;
  hasForge: boolean;
  hasDyson: boolean;
  hasSingularity: boolean;
  hasQuasar: boolean;
  hasNebula: boolean;
  hasInfinity: boolean;
  /** Mundo dos Sonhos (era 9): Nuvem de Sonhos, Estrela Adormecida e Coração do Cosmos ao redor do globo */
  hasDream: boolean;
  hasStarlight: boolean;
  hasHeart: boolean;
  /** formas das eras no globo: vila (casinhas → tendas → prédios → torres), pássaros e árvores */
  villageForm: string;
  birdForm: string;
  treeForm: string;
};

const BADGE_PETALS = [-72, -36, 0, 36, 72];

/** Acessórios visuais do planeta (desenhados por cima do globo, sem recorte). */
function PlanetCosmetic({ id }: { id: CosmeticId }) {
  if (id === 'none') return null;
  return (
    <svg className={`planet-cosmetic cosmetic-${id}`} viewBox="0 0 200 200" aria-hidden="true">
      {id === 'hat' && (
        <g>
          <ellipse cx="100" cy="10" rx="42" ry="9.5" fill="#3b2a6e" stroke="#241a4a" strokeWidth="3" />
          <path
            d="M76 9 L80 -28 C 88 -32 112 -32 120 -28 L124 9 Z"
            fill="#4a3586"
            stroke="#241a4a"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M79.4 -11 C 90 -14 110 -14 120.6 -11 L121.6 -2 C 110 -5 90 -5 78.4 -2 Z" fill="#ffd36e" />
          <path d="M90 -28 C 96 -22 104 -22 110 -28" fill="none" stroke="#ffd36e" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="100" cy="-1" r="3.4" fill="#6ff0c0" stroke="#241a4a" strokeWidth="1.6" />
        </g>
      )}
      {id === 'flower' && (
        <g transform="translate(136 10) rotate(16)">
          <path d="M0 8 C -2 24 -10 32 -18 38" fill="none" stroke="#2f8a55" strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="-11" cy="28" rx="7" ry="3.2" fill="#7bdc93" stroke="#241a4a" strokeWidth="2" transform="rotate(-42 -11 28)" />
          {BADGE_PETALS.map((a) => (
            <ellipse
              key={a}
              cx="0"
              cy="-9"
              rx="5.4"
              ry="8.2"
              fill="#ff9fcb"
              stroke="#241a4a"
              strokeWidth="2.2"
              transform={`rotate(${a} 0 0)`}
            />
          ))}
          <circle cx="0" cy="0" r="5.4" fill="#ffd36e" stroke="#241a4a" strokeWidth="2.2" />
        </g>
      )}
      {id === 'shades' && (
        <g>
          <path
            d="M58 76 C 74 66 92 66 99 74 C 106 66 124 66 142 76 L139 90 C 134 100 114 101 106 90 L100 82 L94 90 C 86 101 66 100 61 90 Z"
            fill="#1b1540"
            stroke="#6ff0c0"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M68 78 L82 74 M118 74 L132 78" stroke="#8d7bff" strokeWidth="4" strokeLinecap="round" opacity="0.85" />
          <path d="M74 84 L86 82" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
        </g>
      )}
      {id === 'crown' && (
        <g>
          <path
            d="M68 4 L64 -26 L82 -12 L100 -36 L118 -12 L136 -26 L132 4 Z"
            fill="#ffd36e"
            stroke="#8a5a14"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M70 0 H130" stroke="#ffb04a" strokeWidth="4" />
          <circle cx="100" cy="-10" r="5" fill="#6ff0c0" stroke="#8a5a14" strokeWidth="2" />
          <circle cx="78" cy="-6" r="3.4" fill="#ff7a6b" stroke="#8a5a14" strokeWidth="1.6" />
          <circle cx="122" cy="-6" r="3.4" fill="#8d7bff" stroke="#8a5a14" strokeWidth="1.6" />
          <circle cx="64" cy="-27" r="3.4" fill="#fff6cf" stroke="#8a5a14" strokeWidth="1.6" />
          <circle cx="100" cy="-37" r="3.8" fill="#fff6cf" stroke="#8a5a14" strokeWidth="1.6" />
          <circle cx="136" cy="-27" r="3.4" fill="#fff6cf" stroke="#8a5a14" strokeWidth="1.6" />
        </g>
      )}
      {id === 'halo' && (
        <g>
          <ellipse cx="100" cy="-4" rx="46" ry="11" fill="none" stroke="#ffe08a" strokeWidth="7" opacity="0.35" />
          <ellipse cx="100" cy="-4" rx="46" ry="11" fill="none" stroke="#fff2b0" strokeWidth="3.4" />
          <path d="M56 -6 C 70 -14 90 -16 100 -16 C 110 -16 130 -14 144 -6" fill="none" stroke="#ffffff" strokeWidth="2" opacity="0.7" />
        </g>
      )}
      {id === 'helmet' && (
        <g>
          <circle cx="100" cy="86" r="78" fill="rgba(159,232,255,0.16)" stroke="#d9f6ff" strokeWidth="4.6" />
          <circle cx="100" cy="86" r="78" fill="none" stroke="#6fd0ff" strokeWidth="1.8" opacity="0.7" />
          <path d="M40 56 C 52 32 76 18 102 14" fill="none" stroke="#ffffff" strokeWidth="6" strokeLinecap="round" opacity="0.8" />
          <rect x="12" y="78" width="14" height="26" rx="6" fill="#ffd36e" stroke="#8a5a14" strokeWidth="2.4" />
          <rect x="174" y="78" width="14" height="26" rx="6" fill="#ffd36e" stroke="#8a5a14" strokeWidth="2.4" />
        </g>
      )}
      {id === 'bow' && (
        <g transform="translate(74 4) rotate(-14)">
          <path d="M0 2 C -18 -14 -34 -4 -30 8 C -26 19 -10 13 0 6 Z" fill="#ff9fcb" stroke="#241a4a" strokeWidth="3" strokeLinejoin="round" />
          <path d="M0 2 C 18 -14 34 -4 30 8 C 26 19 10 13 0 6 Z" fill="#ff9fcb" stroke="#241a4a" strokeWidth="3" strokeLinejoin="round" />
          <path d="M-22 0 C -16 2 -10 3 -4 4 M22 0 C 16 2 10 3 4 4" fill="none" stroke="#ffd9ec" strokeWidth="2" strokeLinecap="round" />
          <circle cx="0" cy="4" r="7" fill="#ffd36e" stroke="#241a4a" strokeWidth="2.6" />
          <path d="M0 0.4 l1.2 2.4 2.6.4 -1.9 1.9.5 2.6L0 6.5l-2.4 1.2.5-2.6L-3.8 3.2l2.6-.4Z" fill="#ffffff" />
        </g>
      )}
      {id === 'flowercrown' && (
        <g>
          <path d="M58 12 C 78 -10 122 -10 142 12" fill="none" stroke="#2f8a55" strokeWidth="5" strokeLinecap="round" />
          <ellipse cx="72" cy="4" rx="8" ry="3.4" fill="#7bdc93" stroke="#241a4a" strokeWidth="2" transform="rotate(-34 72 4)" />
          <ellipse cx="128" cy="4" rx="8" ry="3.4" fill="#7bdc93" stroke="#241a4a" strokeWidth="2" transform="rotate(34 128 4)" />
          {[
            { x: 60, y: 12, fill: '#ff9fcb' },
            { x: 80, y: 0, fill: '#ffe08a' },
            { x: 100, y: -5, fill: '#b9a6ff' },
            { x: 120, y: 0, fill: '#ff9fcb' },
            { x: 140, y: 12, fill: '#ffe08a' },
          ].map((f, i) => (
            <g key={i} transform={`translate(${f.x} ${f.y})`}>
              <circle cx="-5.4" cy="0" r="4.4" fill={f.fill} stroke="#241a4a" strokeWidth="2" />
              <circle cx="5.4" cy="0" r="4.4" fill={f.fill} stroke="#241a4a" strokeWidth="2" />
              <circle cx="0" cy="-5.2" r="4.4" fill={f.fill} stroke="#241a4a" strokeWidth="2" />
              <circle cx="0" cy="5.2" r="4.4" fill={f.fill} stroke="#241a4a" strokeWidth="2" />
              <circle cx="0" cy="0" r="3.6" fill="#ffd36e" stroke="#241a4a" strokeWidth="1.8" />
            </g>
          ))}
        </g>
      )}
      {id === 'scarf' && (
        <g>
          <path d="M28 148 C 54 178 146 178 172 148 L 170 166 C 144 194 56 194 30 166 Z" fill="#ff7a6b" stroke="#241a4a" strokeWidth="3" strokeLinejoin="round" />
          <path d="M122 176 L 134 212 L 160 204 L 148 170 Z" fill="#ff9a7a" stroke="#241a4a" strokeWidth="3" strokeLinejoin="round" />
          <path d="M128 192 l16 -4 M131 200 l16 -4 M134 208 l14 -4" fill="none" stroke="#ffd36e" strokeWidth="3" strokeLinecap="round" />
          <path d="M40 158 C 62 178 138 178 162 158" fill="none" stroke="#ffd36e" strokeWidth="2.8" strokeDasharray="5 7" strokeLinecap="round" />
          <circle cx="36" cy="168" r="9" fill="#ffd36e" stroke="#241a4a" strokeWidth="2.6" />
          <circle cx="36" cy="168" r="3.6" fill="#fff6cf" />
        </g>
      )}
    </svg>
  );
}

/** Árvores extras que formam a floresta nos marcos de 100/250 Árvores Anciãs. */
const FOREST_SLOTS: PlantSlot[] = [
  { x: 139.5, y: 78.2, scale: 0.8 },
  { x: 154.5, y: 72.4, scale: 0.78 },
  { x: 122.0, y: 163.0, scale: 0.86 },
  { x: 42.5, y: 66.6, scale: 0.68 },
  { x: 108.5, y: 152.2, scale: 0.82 },
  { x: 160.5, y: 83.4, scale: 0.74 },
];

const GLOBE_HUTS = [
  { x: 60, y: 136, scale: 1 },
  { x: 65.5, y: 133.8, scale: 0.84 },
  { x: 56.5, y: 139.4, scale: 0.88 },
];

// Manto Solar visto de cima: 5 painéis num arco de 113 de raio ao redor do alto à direita do globo
// (o arco fica FORA da esfera do planeta, na camada espacial sobreposta ao botão do mundo).
const DYSON_GLOBE = [-72, -60, -48, -36, -24].map((deg) => {
  const rad = (deg * Math.PI) / 180;
  const r = 113;
  return {
    x: Number((100 + r * Math.cos(rad)).toFixed(1)),
    y: Number((100 + r * Math.sin(rad)).toFixed(1)),
    angle: deg + 90,
  };
});

type PlantGroupProps = {
  slots: PlantSlot[];
  count: number;
  icon: IconName;
  baseSize: number;
  kind: 'tree' | 'sprout' | 'flower';
  /** bônus de tamanho/aura das árvores por marco */
  boost?: number;
  /** classe da forma da era (ex.: 'form-tree_radiant' / 'form-tree_circuit') */
  formClass?: string;
};

/** Plantas ancoradas na base, dentro das ilhas, com sombra de contato e balanço próprio. */
function PlantGroup({ slots, count, icon, baseSize, kind, boost = 0, formClass = '' }: PlantGroupProps) {
  if (count <= 0) return null;
  return (
    <>
      {slots.slice(0, count).map((slot, i) => {
        const grow = kind === 'tree' ? boost * 0.9 : 0;
        const size = (baseSize + grow) * slot.scale;
        const swayDur = 3.2 + (i % 4) * 0.45;
        return (
          <g key={`${kind}-${i}`} transform={`translate(${slot.x} ${slot.y})`}>
            {kind === 'tree' && boost > 0 && (
              <ellipse className="plant-glow" cx="0" cy={-size * 0.5} rx={size * 0.7} ry={size * 0.62} />
            )}
            <ellipse className="plant-shadow" cx="0" cy="1" rx={size * 0.34} ry={size * 0.1} />
            <g className="plant-pop" style={{ animationDelay: `${i * 0.1}s` }}>
              <g
                className={`plant-sway ${kind} ${formClass}`}
                style={{ animationDelay: `${i * 0.4}s`, animationDuration: `${swayDur}s` }}
              >
                <Sprite name={icon} x={-size / 2} y={-size} size={size} />
              </g>
            </g>
          </g>
        );
      })}
    </>
  );
}

/**
 * Tudo que vive DENTRO/ao redor do planeta.
 * É memoizado: o tick de essência (60fps) não re-renderiza essa árvore SVG;
 * só quando muda estágio, contagens ou upgrades.
 */
export const PlanetVisual = memo(function PlanetVisual({
  stageLevel,
  showTapRing,
  hasRain,
  heavyRain,
  raindrops,
  sproutCount,
  treeCount,
  flowerCount,
  birdCount,
  song,
  touch,
  bloomKey,
  hutCount,
  treeBoost,
  villageTier,
  forestLevel,
  cosmetic,
  hasObservatory,
  hasFountain,
  hasPortal,
  hasBeacon,
  hasRocket,
  hasStation,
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
  birdForm,
  treeForm,
}: PlanetVisualProps) {
  const treeFormClass = treeForm !== 'base' ? `form-${treeForm}` : '';
  const birdFormClass = birdForm !== 'base' ? `form-${birdForm}` : '';
  // o Observatório ocupa a ilhota D (em vez da 4ª árvore); o Farol encosta na 6ª árvore da floresta
  const treeSlots = hasObservatory ? TREE_SLOTS.filter((_, i) => i !== 3) : TREE_SLOTS;
  const forestSlots = hasBeacon ? FOREST_SLOTS.filter((_, i) => i !== 5) : FOREST_SLOTS;
  return (
    <>
      <span className="planet-halo" aria-hidden="true" />
      {showTapRing && <span className="tap-ring" aria-hidden="true" />}

      {stageLevel === 0 && (
        <>
          <span className="dust-ring" aria-hidden="true" />
          <span className="orbit orbit-debris" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        </>
      )}

      <span className="world" aria-hidden="true">
        <svg className="planet-scene" viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice">
          <defs>
            <radialGradient id="lavaGrad">
              <stop offset="0%" stopColor="#ffe27a" />
              <stop offset="45%" stopColor="#ff9a3c" />
              <stop offset="72%" stopColor="#ff6428" stopOpacity="0" />
            </radialGradient>
          </defs>

          <ellipse
            className="planet-shine"
            cx="66"
            cy="48"
            rx="30"
            ry="15"
            transform="rotate(-26 66 48)"
          />

          {/* ilhas (aparecem conforme o estágio) */}
          {ISLANDS.map((island) => (
            <path
              key={island.id}
              d={island.path}
              className={`island ${island.className} ${stageLevel < island.minStage ? 'is-hidden' : ''}`}
            />
          ))}

          {/* magma do planeta em formação */}
          <g className="lava-layer">
            <ellipse className="lava-blob l1" cx="62" cy="142" rx="24" ry="14" fill="url(#lavaGrad)" />
            <ellipse className="lava-blob l2" cx="132" cy="54" rx="18" ry="11" fill="url(#lavaGrad)" />
            <ellipse className="lava-blob l3" cx="104" cy="164" rx="14" ry="9" fill="url(#lavaGrad)" />
            <path className="crack" d="M40 126 C 52 116 62 126 76 114" />
            <path className="crack" d="M96 148 C 106 140 116 150 132 138" />
            <path className="crack" d="M116 64 C 126 56 134 62 146 52" />
          </g>

          {/* rosto */}
          <g className="face">
            <g className="eyes-layer eyes-sleep">
              <path d="M78 79 q6 5 12 0" />
              <path d="M110 79 q6 5 12 0" />
            </g>
            <g className="eyes-layer eyes-normal">
              <g className="eye-open">
                <ellipse cx="84" cy="78" rx="6" ry="7.6" fill="#241f33" />
                <circle cx="82" cy="75.2" r="2.2" fill="#ffffff" />
              </g>
              <g className="eye-open">
                <ellipse cx="116" cy="78" rx="6" ry="7.6" fill="#241f33" />
                <circle cx="114" cy="75.2" r="2.2" fill="#ffffff" />
              </g>
            </g>
            <g className="eyes-layer eyes-happy">
              <path d="M77 81 q7 -7 14 0" />
              <path d="M109 81 q7 -7 14 0" />
            </g>

            <g className="mouth-layer mouth-sleep">
              <ellipse cx="100" cy="96" rx="3.4" ry="2.8" fill="#241f33" />
            </g>
            <g className="mouth-layer mouth-smile">
              <path d="M90 93 q10 8 20 0" />
            </g>
            <g className="mouth-layer mouth-big">
              <path
                d="M89 92 q11 12 22 0 q-11 4 -22 0 Z"
                fill="#3d2a4d"
                stroke="#241f33"
                strokeWidth="3"
                strokeLinejoin="round"
              />
            </g>
            <g className="mouth-layer mouth-happy">
              <path
                d="M86 90 q14 17 28 0 q-14 5 -28 0 Z"
                fill="#3d2a4d"
                stroke="#241f33"
                strokeWidth="3"
                strokeLinejoin="round"
              />
            </g>
          </g>

          {/* vida no planeta (só nas ilhas, com perspectiva por escala) */}
          {forestLevel > 0 && (
            <PlantGroup
              slots={forestSlots.slice(0, forestLevel >= 2 ? 6 : 3)}
              count={forestLevel >= 2 ? 6 : 3}
              icon="tree"
              baseSize={11}
              kind="tree"
              formClass={treeFormClass}
            />
          )}
          <PlantGroup
            slots={treeSlots}
            count={treeCount}
            icon="tree"
            baseSize={18}
            kind="tree"
            boost={treeBoost}
            formClass={treeFormClass}
          />
          <PlantGroup slots={SPROUT_SLOTS} count={sproutCount} icon="sprout" baseSize={11} kind="sprout" />
          <PlantGroup slots={FLOWER_SLOTS} count={flowerCount} icon="flower" baseSize={11} kind="flower" />

          {/* vila (gerador Cabana) no globo, com as formas das eras: casinha → tenda mágica → prédio → torre */}
          {hutCount > 0 && (
            <g className={`village-globe village-form-${villageForm}`}>
              {GLOBE_HUTS.slice(0, hutCount).map((hut, i) => {
                const t = `translate(${hut.x} ${hut.y}) scale(${hut.scale})`;
                if (villageForm === 'village_tents') {
                  return (
                    <g key={i} transform={t}>
                      <path d="M0 -9 5.6 0h-11.2Z" fill="#f3ecff" stroke="#3a3056" strokeWidth="1" strokeLinejoin="round" />
                      <path d="M0 -9 2.5 0h-5Z" fill="#ff9fcb" />
                      <path d="M0 -9v-2.4l2.8.8-2.8.9Z" fill="#ffd36e" stroke="#3a3056" strokeWidth="0.6" strokeLinejoin="round" />
                    </g>
                  );
                }
                if (villageForm === 'village_towers') {
                  return (
                    <g key={i} transform={t}>
                      <rect x="-3.6" y="-12.6" width="7.2" height="12.6" rx="0.8" fill="#d5e6ff" stroke="#3a3056" strokeWidth="1" />
                      <path
                        d="M-1.8 -10.2h1.5M0.4 -10.2h1.5M-1.8 -7.2h1.5M0.4 -7.2h1.5M-1.8 -4.2h1.5M0.4 -4.2h1.5"
                        fill="none"
                        stroke="#3e7fd6"
                        strokeWidth="1"
                        strokeLinecap="round"
                      />
                      <path d="M0 -12.6v-2.2" fill="none" stroke="#3a3056" strokeWidth="0.8" />
                      <circle cx="0" cy="-15.4" r="0.9" fill="#ff7a6b" />
                    </g>
                  );
                }
                if (villageForm === 'village_spires') {
                  return (
                    <g key={i} transform={t}>
                      <path d="M-2.4 0 -2 -11.6 0 -16 2 -11.6 2.4 0Z" fill="#d9c8ff" stroke="#3a3056" strokeWidth="1" strokeLinejoin="round" />
                      <path d="M0 -13V-1.6" fill="none" stroke="#6ff0c0" strokeWidth="0.9" />
                      <ellipse cx="0" cy="-10.6" rx="4.8" ry="1.3" fill="none" stroke="#ffd36e" strokeWidth="0.8" />
                      <circle cx="0" cy="-17" r="0.9" fill="#fff2b0" />
                    </g>
                  );
                }
                return (
                  <g key={i} transform={t}>
                    <path d="M-4.6 0V-3.4L0-7l4.6 3.6V0Z" fill="#f2d9b0" stroke="#3a3056" strokeWidth="1.1" strokeLinejoin="round" />
                    <path d="M-5.8 -3.2 0 -7.8l5.8 4.6-1.1.6L0 -6l-4.7 3.4Z" fill="#d96b4f" stroke="#3a3056" strokeWidth="1" strokeLinejoin="round" />
                    <rect x="-1" y="-2.6" width="2" height="2.6" fill="#8a5a3c" />
                  </g>
                );
              })}
              {hutCount >= 3 && (villageForm === 'base' || villageForm === 'village_tents') && (
                <circle className="village-light" cx="61.5" cy="137.8" r="1.7" />
              )}
              {villageTier >= 3 && (
                <g className="village-lanterns">
                  <path d="M53.6 128.6 C 58.6 133.4 64 127.6 70 131.2" />
                  <circle cx="57.4" cy="131.6" r="0.95" />
                  <circle cx="61.6" cy="131.4" r="0.8" />
                  <circle cx="65.2" cy="130.2" r="0.9" />
                  <circle cx="68.6" cy="131.4" r="0.75" />
                </g>
              )}
            </g>
          )}

          {/* construções do mundo na tela de cima (as mesmas da janela, em miniatura no globo) */}
          {hasObservatory && (
            <g className="globe-landmark globe-observatory" transform="translate(52 67) scale(0.8)">
              <ellipse cx="0" cy="0.6" rx="9.4" ry="2.2" fill="rgba(10,18,48,.28)" />
              <rect x="-8.4" y="-4.2" width="16.8" height="4.2" rx="1.2" fill="#c7d8ff" stroke="#3a3056" strokeWidth="1.3" />
              <path d="M-7.4 -4.2 C -7.4 -13.4 7.4 -13.4 7.4 -4.2 Z" fill="#b9caf7" stroke="#3a3056" strokeWidth="1.4" strokeLinejoin="round" />
              <path d="M-2.2 -5 V-11 c0 -1.8 4.4 -1.8 4.4 0 V-5 Z" fill="#3a4a86" />
              <path d="M-0.6 -10 8 -18.6" fill="none" stroke="#3a3056" strokeWidth="3.6" strokeLinecap="round" />
              <path d="M-0.6 -10 8 -18.6" fill="none" stroke="#ffd36e" strokeWidth="1.8" strokeLinecap="round" />
              <circle cx="8.8" cy="-19.4" r="1.6" fill="#bdeeff" stroke="#3a3056" strokeWidth="0.8" />
            </g>
          )}
          {hasFountain && (
            <g className="globe-landmark globe-fountain" transform="translate(65 147.6) scale(0.82)">
              <ellipse cx="0" cy="0.6" rx="8" ry="2.2" fill="rgba(10,18,48,.26)" />
              <ellipse cx="0" cy="0" rx="7" ry="2.4" fill="#e2eeff" stroke="#3a3056" strokeWidth="1.1" />
              <ellipse cx="0" cy="-0.5" rx="5.2" ry="1.6" fill="#56c8ff" />
              <rect x="-1.1" y="-5.6" width="2.2" height="5" fill="#eef3ff" stroke="#3a3056" strokeWidth="0.8" />
              <path d="M-3.4 -6.4h6.8c0 1.6-1.6 2.6-3.4 2.6s-3.4-1-3.4-2.6Z" fill="#eef3ff" stroke="#3a3056" strokeWidth="0.9" />
              <path d="M0 -6.6V-11" fill="none" stroke="#56c8ff" strokeWidth="1.5" strokeLinecap="round" />
              <circle cx="0" cy="-11.6" r="1.3" fill="#bdeeff" stroke="#3a3056" strokeWidth="0.7" />
              <path d="M-4 -4.4c-1.6 1.4-2 3-1.8 4.6M4 -4.4c1.6 1.4 2 3 1.8 4.6" fill="none" stroke="#56c8ff" strokeWidth="1" strokeLinecap="round" />
            </g>
          )}
          {hasPortal && (
            <g className="globe-landmark globe-portal" transform="translate(133 163) scale(0.86)">
              <ellipse cx="0" cy="0.4" rx="5.6" ry="1.8" fill="rgba(10,18,48,.3)" />
              <rect x="-4.4" y="-1.6" width="8.8" height="2.2" rx="0.8" fill="#d9e6ff" stroke="#3a3056" strokeWidth="1" />
              <ellipse cx="0" cy="-9.6" rx="4" ry="8.2" fill="#2a2f86" stroke="#ffd36e" strokeWidth="1.5" />
              <ellipse cx="0" cy="-9.6" rx="2.4" ry="5.8" fill="#6f7bff" />
              <ellipse cx="0" cy="-9.6" rx="2.4" ry="5.8" fill="#9fe8ff" className="globe-portal-glow" />
              <circle cx="-0.8" cy="-11.4" r="0.7" fill="#ffffff" />
              <path d="M0 -14l.5 1.2 1.2.5-1.2.5-.5 1.2-.5-1.2-1.2-.5 1.2-.5Z" fill="#ffe08a" />
            </g>
          )}
          {hasBeacon && (
            <g className="globe-landmark globe-beacon" transform="translate(168 81) scale(0.82)">
              <ellipse cx="0" cy="0.4" rx="5.4" ry="1.6" fill="rgba(10,18,48,.28)" />
              <path d="M-2.6 0 -1.8 -16 H1.8 L2.6 0 Z" fill="#f4f1ff" stroke="#3a3056" strokeWidth="1.2" strokeLinejoin="round" />
              <path d="M-2.4 -6H2.4M-2.2 -11H2.2" fill="none" stroke="#ff7a6b" strokeWidth="1.5" />
              <rect x="-1.8" y="-19" width="3.6" height="3.2" fill="#ffd36e" stroke="#3a3056" strokeWidth="0.9" />
              <path d="M-2.4 -19 0 -22.4 2.4 -19 Z" fill="#8d7bff" stroke="#3a3056" strokeWidth="0.9" strokeLinejoin="round" />
              <g className="globe-beacon-beam">
                <path d="M0 -17.4 -11 -23 -12 -17.6 Z" fill="#ffe08a" opacity="0.42" />
                <path d="M0 -17.4 11 -23 12 -17.6 Z" fill="#ffe08a" opacity="0.42" />
              </g>
              <circle cx="0" cy="-17.4" r="1.3" fill="#fff6cf" />
            </g>
          )}

          {/* Foguete Semente: rampa e foguete no planeta (quando comprado); no Singular, estrelas ao redor */}
          {hasRocket && (
            <g className="globe-cosmic">
              <g transform="translate(74 134.4) scale(0.9)">
                <rect x="-5" y="-1.6" width="10" height="2.4" rx="0.8" fill="#8d95c9" stroke="#3a3056" strokeWidth="0.8" />
                <path d="M-1.6 0 C -1.6 -4.6 -0.8 -7.6 0 -9.4 C 0.8 -7.6 1.6 -4.6 1.6 0 Z" fill="#f4f1ff" stroke="#3a3056" strokeWidth="0.8" />
                <path d="M-1.6 -1.8 L-3.4 0 H-1.6 Z M1.6 -1.8 L3.4 0 H1.6 Z" fill="#ff7a6b" />
                <circle cx="0" cy="-4.6" r="0.9" fill="#6fd0ff" />
                <path d="M0 0 C -0.6 1.8 -0.3 3 0 4.2 C 0.3 3 0.6 1.8 0 0 Z" fill="#ffd36e" className="globe-flame" />
              </g>
            </g>
          )}
          {stageLevel >= 7 && (
            <g className="globe-stars">
              <path d="M166 58l1.4 3.4 3.4 1.4-3.4 1.4-1.4 3.4-1.4-3.4-3.4-1.4 3.4-1.4Z" />
              <path d="M36 86l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1Z" />
              <path d="M150 120l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1Z" />
            </g>
          )}

          {/* pássaros voando de verdade entre as ilhas */}
          {birdCount > 0 && (
            <g className={`birds ${birdFormClass}`}>
              {BIRD_ROUTES.slice(0, birdCount).map((route, i) => (
                <g key={i}>
                  <animateMotion
                    dur={`${route.dur}s`}
                    begin={`-${route.delay}s`}
                    repeatCount="indefinite"
                    path={route.path}
                  />
                  <g transform={`scale(${route.scale})`}>
                    <g transform="translate(-10 -10)">
                      <FlyingBird delay={i * 0.13} />
                    </g>
                  </g>
                </g>
              ))}
            </g>
          )}
        </svg>

        {stageLevel === 0 && (
          <>
            <span className="sleep-z z1">z</span>
            <span className="sleep-z z2">z</span>
          </>
        )}

        {hasRain && (
          <span className={`rain-layer ${heavyRain ? 'rain-heavy' : ''}`}>
            <span className="rain-cloud" />
            {heavyRain && (
              <svg className="rain-bolt" viewBox="0 0 48 48" aria-hidden="true">
                <path
                  d="M26 29l-8 11h6l-3 8 10-12h-6l4-7Z"
                  fill="#ffd45c"
                  stroke="#3a3056"
                  strokeWidth="2.6"
                  strokeLinejoin="round"
                />
              </svg>
            )}
            {Array.from({ length: raindrops }).map((_, i) => (
              <span
                key={i}
                className="raindrop"
                style={{
                  left: `${24 + (i % 5) * 11}%`,
                  top: `${16 + (i % 3) * 2}%`,
                  animationDelay: `${((i * 0.23) % 1.1).toFixed(2)}s`,
                }}
              />
            ))}
          </span>
        )}

        {/* sombra do terminador (dia/noite) girando ao redor do planeta */}
        <span className="world-night" aria-hidden="true" />

        {/* onda de vida quando o mundo evolui de estágio */}
        {bloomKey > 0 && (
          <span className="bloom-layer" key={bloomKey} aria-hidden="true">
            <span className="bloom-flash" />
            <span className="bloom-ring" />
            <span className="bloom-ring ring-2" />
          </span>
        )}
      </span>

      {/* coisas do mundo que fazem sentido no espaço: a Estação Orbital orbita o planeta, a Forja
          Estelar e a Singularidade flutuam ao redor e o Manto Solar forma um arco de painéis no alto —
          tudo isso aparece também na tela de cima, não só na visualização da superfície. */}
      {(hasStation || hasForge || hasDyson || hasSingularity || hasQuasar || hasNebula || hasInfinity ||
        hasDream || hasStarlight || hasHeart) && (
        <span className="space-layer" aria-hidden="true">
          {hasDyson && (
            <svg className="space-dyson" viewBox="0 0 200 200">
              <path className="space-dyson-arc" d="M127.3 -9.6 A 113 113 0 0 1 206.2 61.4" />
              {DYSON_GLOBE.map((p, i) => (
                <g
                  key={i}
                  className="space-dyson-panel"
                  transform={`translate(${p.x} ${p.y}) rotate(${p.angle})`}
                  style={{ animationDelay: `${(i * 0.3).toFixed(2)}s` }}
                >
                  <rect x="-8" y="-2.8" width="16" height="5.6" rx="1.2" />
                  <path d="M-2.8 -2.8 V2.8 M2.8 -2.8 V2.8" fill="none" stroke="#b8862f" strokeWidth="0.7" />
                </g>
              ))}
            </svg>
          )}
          {hasForge && (
            <span className="space-item space-forge">
              <Icon name="forge" size={34} />
            </span>
          )}
          {hasQuasar && (
            <span className="space-item space-quasar">
              <Icon name="quasar" size={36} />
            </span>
          )}
          {hasNebula && (
            <span className="space-item space-nebula">
              <Icon name="nebula" size={34} />
            </span>
          )}
          {hasInfinity && (
            <span className="space-item space-infinity">
              <Icon name="infinity" size={34} />
            </span>
          )}
          {hasDream && (
            <span className="space-item space-dream">
              <Icon name="dream" size={36} />
            </span>
          )}
          {hasStarlight && (
            <span className="space-item space-starlight">
              <Icon name="starlight" size={32} />
            </span>
          )}
          {hasHeart && (
            <span className="space-item space-heart">
              <Icon name="heart" size={34} />
            </span>
          )}
          {hasSingularity && (
            <span className="space-item space-singularity">
              <Icon name="singularity" size={32} />
            </span>
          )}
          {hasStation && (
            <span className="station-orbit">
              <span className="orbit-station">
                <Icon name="station" size={30} />
              </span>
            </span>
          )}
        </span>
      )}

      {song && (
        <span className="orbit orbit-notes" aria-hidden="true">
          <i><Icon name="note" /></i>
          <i><Icon name="note" /></i>
        </span>
      )}

      {touch && (
        <span className="orbit orbit-sparkles" aria-hidden="true">
          <i><Icon name="sparkle" /></i>
          <i><Icon name="sparkle" /></i>
          <i><Icon name="sparkle" /></i>
        </span>
      )}

      {/* guarda-roupa: chapéu, flor, óculos, coroa, auréola ou capacete por cima do globo */}
      <PlanetCosmetic id={cosmetic} />
    </>
  );
});
