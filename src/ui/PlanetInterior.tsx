import { memo } from 'react';
import { FlyingBird, Sprite } from './icons';

/**
 * Visualização interna do planeta: uma janela em close na superfície,
 * na base da cena (onde ficavam as colinas). Reflete a era do mundo e o
 * que o jogador construiu: magma → rocha → água → plantas → vila.
 */

type PlanetInteriorProps = {
  stageLevel: number;
  hasRain: boolean;
  sproutCount: number;
  treeCount: number;
  flowerCount: number;
  birdCount: number;
  /** quantas cabanas (gerador Cabana) aparecem na vila (0–3) */
  hutCount: number;
};

const WIN_HUTS = [
  { x: 204, y: 131.6 },
  { x: 228, y: 135 },
  { x: 251, y: 137.4 },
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

const GROUND_PATH =
  'M0 140 C 20 136 40 132 60 130 C 90 126.5 110 125 130 125 ' +
  'C 160 125 175 126.5 190 129 C 220 133.5 240 136 260 137 ' +
  'C 290 139 305 141 320 141 C 350 141 375 138 400 134 L 400 170 L 0 170 Z';
const SOIL_PATH =
  'M0 155 C 40 150 80 149 130 151 C 180 153 230 157 300 157 C 340 157 375 154 400 151 L 400 170 L 0 170 Z';
const HILL_PATH =
  'M0 132 C 40 112 90 106 135 120 C 170 131 200 108 250 108 C 300 108 330 126 365 120 C 382 117 392 121 400 126 L 400 170 L 0 170 Z';

function GlassPlants({
  slots,
  count,
  icon,
  size,
  kind,
}: {
  slots: Slot[];
  count: number;
  icon: 'tree' | 'sprout' | 'flower';
  size: number;
  kind: string;
}) {
  if (count <= 0) return null;
  return (
    <>
      {slots.slice(0, count).map((slot, i) => {
        const s = size * slot.scale;
        return (
          <g key={`${kind}-${i}`} transform={`translate(${slot.x} ${slot.y})`}>
            <g className="win-pop" style={{ animationDelay: `${i * 0.12}s` }}>
              <g
                className={`win-sway ${kind}`}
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
      <path d="M-12 0V-10L0-19l12 9V0Z" fill="#f2d9b0" stroke="#3a3056" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M-15 -9 0 -21l15 12-3 1.6L0 -16l-12 8.6Z" fill="#d96b4f" stroke="#3a3056" strokeWidth="1.6" strokeLinejoin="round" />
      <rect x="-3" y="-8" width="6" height="8" fill="#8a5a3c" stroke="#3a3056" strokeWidth="1.2" />
      <rect x="4" y="-11" width="4.4" height="4.4" fill="#ffd45c" stroke="#3a3056" strokeWidth="1" />
      <rect x="5" y="-19" width="3.4" height="5" fill="#b08968" stroke="#3a3056" strokeWidth="1.2" />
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
}: PlanetInteriorProps) {
  const watery = stageLevel >= 2;

  return (
    <div
      className={`world-window window-stage-${stageLevel} ${hutCount > 0 ? 'window-village' : ''}`}
      aria-hidden="true"
    >
      <svg className="window-svg" viewBox="0 0 400 170" preserveAspectRatio="xMidYMax slice">
        <defs>
          <radialGradient id="winLavaGrad">
            <stop offset="0%" stopColor="#ffe27a" />
            <stop offset="50%" stopColor="#ff9a3c" />
            <stop offset="100%" stopColor="#c2401c" />
          </radialGradient>
          <radialGradient id="winFireGlow">
            <stop offset="0%" stopColor="#ffe27a" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#ff9a3c" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* colinas ao fundo */}
        <path className="win-hill" d={HILL_PATH} />

        {/* chão e corte do solo */}
        <path className="win-ground" d={GROUND_PATH} />
        <path className="win-soil" d={SOIL_PATH} />
        <circle className="win-pebble" cx="60" cy="161" r="2.4" />
        <circle className="win-pebble" cx="150" cy="163" r="1.8" />
        <circle className="win-pebble" cx="246" cy="162" r="2.6" />
        <circle className="win-pebble" cx="332" cy="163" r="2" />
        <circle className="win-pebble" cx="382" cy="160" r="1.8" />

        {/* era do magma: lago de lava, rachaduras e brasas */}
        {stageLevel === 0 ? (
          <>
            <ellipse className="win-lava" cx="300" cy="148" rx="48" ry="9" fill="url(#winLavaGrad)" />
            <ellipse className="win-lava-glow" cx="300" cy="146" rx="62" ry="16" fill="url(#winFireGlow)" />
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
                <ellipse className="win-pond" cx="316" cy="143" rx="38" ry="7.5" />
                <ellipse className="win-glint" cx="304" cy="141.4" rx="9" ry="1.5" />
                <ellipse className="win-glint g2" cx="328" cy="144.4" rx="6" ry="1.1" />
                {stageLevel >= 3 && (
                  <g className="win-fish">
                    <g>
                      <animateMotion
                        dur="6.5s"
                        repeatCount="indefinite"
                        path="M 298 142 C 306 138 318 138 324 142 C 318 146 306 146 298 142 Z"
                      />
                      <g transform="translate(-5 -3)">
                        <ellipse cx="5.4" cy="3" rx="3.6" ry="2" fill="#ffb347" stroke="#3a3056" strokeWidth="0.9" />
                        <path d="M2.4 3 0.2 1.4v3.2Z" fill="#ff8f6b" stroke="#3a3056" strokeWidth="0.7" strokeLinejoin="round" />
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
                        <ellipse cx="4.6" cy="3" rx="3.2" ry="1.8" fill="#ffd08a" stroke="#3a3056" strokeWidth="0.9" />
                        <path d="M7.6 3 9.8 1.5v3Z" fill="#ffb47a" stroke="#3a3056" strokeWidth="0.7" strokeLinejoin="round" />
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

        {/* plantas (só aparecem conforme você compra) */}
        <GlassPlants slots={WIN_TREES} count={treeCount} icon="tree" size={26} kind="tree" />
        <GlassPlants slots={WIN_SPROUTS} count={sproutCount} icon="sprout" size={13} kind="sprout" />
        <GlassPlants slots={WIN_FLOWERS} count={flowerCount} icon="flower" size={13} kind="flower" />

        {/* vila (gerador Cabana): 1–3 casinhas; 2+ solta fumaça; 3 forma a vila com fogueira */}
        {hutCount > 0 && (
          <g className="win-village">
            {WIN_HUTS.slice(0, hutCount).map((hut, i) => (
              <Hut key={i} x={hut.x} y={hut.y} />
            ))}
            {hutCount >= 2 && (
              <g className="win-chimney-smoke">
                <circle cx="256" cy="118" r="3.4" />
                <circle cx="262" cy="111" r="2.6" />
                <circle cx="257" cy="105" r="2" />
              </g>
            )}
            {hutCount >= 3 && (
              <g transform="translate(240 141)">
                <ellipse className="win-fire-glow" cx="0" cy="-4" rx="15" ry="9" fill="url(#winFireGlow)" />
                <rect x="-7" y="-1.6" width="14" height="2.8" rx="1.4" fill="#8a5a3c" stroke="#3a3056" strokeWidth="1.2" />
                <path
                  className="win-flame"
                  d="M0 -15 C 4 -10 5.4 -6.6 4 -3.2 -2 -5.6 -2.6 -9.6 0 -15Z"
                  fill="#ff9a3c"
                  stroke="#3a3056"
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />
                <path
                  className="win-flame inner"
                  d="M0.4 -10 C 2 -7.4 2.6 -5.2 1.8 -3.4 -0.8 -4.8 -1 -7.2 0.4 -10Z"
                  fill="#ffe27a"
                />
              </g>
            )}
          </g>
        )}

        {/* nuvem de chuva (se você tem Gotas de Chuva) */}
        {hasRain && stageLevel >= 1 && (
          <g className="win-rain" transform="translate(0 6)">
            <g className="win-cloud">
              <ellipse cx="72" cy="34" rx="30" ry="10.5" fill="#ffffff" />
              <circle cx="55" cy="28" r="11" fill="#ffffff" />
              <circle cx="77" cy="24" r="13" fill="#ffffff" />
              <circle cx="92" cy="31" r="9" fill="#ffffff" />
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
          <g className="win-birds">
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
          </g>
        )}
      </svg>
    </div>
  );
});
