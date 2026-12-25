import { memo } from 'react';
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
};

type PlantGroupProps = {
  slots: PlantSlot[];
  count: number;
  icon: IconName;
  baseSize: number;
  kind: 'tree' | 'sprout' | 'flower';
};

/** Plantas ancoradas na base, dentro das ilhas, com sombra de contato e balanço próprio. */
function PlantGroup({ slots, count, icon, baseSize, kind }: PlantGroupProps) {
  if (count <= 0) return null;
  return (
    <>
      {slots.slice(0, count).map((slot, i) => {
        const size = baseSize * slot.scale;
        const swayDur = 3.2 + (i % 4) * 0.45;
        return (
          <g key={`${kind}-${i}`} transform={`translate(${slot.x} ${slot.y})`}>
            <ellipse className="plant-shadow" cx="0" cy="1" rx={size * 0.34} ry={size * 0.1} />
            <g className="plant-pop" style={{ animationDelay: `${i * 0.1}s` }}>
              <g
                className={`plant-sway ${kind}`}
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
}: PlanetVisualProps) {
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
          <PlantGroup slots={TREE_SLOTS} count={treeCount} icon="tree" baseSize={18} kind="tree" />
          <PlantGroup slots={SPROUT_SLOTS} count={sproutCount} icon="sprout" baseSize={11} kind="sprout" />
          <PlantGroup slots={FLOWER_SLOTS} count={flowerCount} icon="flower" baseSize={11} kind="flower" />

          {/* vila da era Civilização: casinhas e luzinhas vistas de longe */}
          {stageLevel >= 5 && (
            <g className="village-globe">
              <g transform="translate(60 136)">
                <path d="M-4.6 0V-3.4L0-7l4.6 3.6V0Z" fill="#f2d9b0" stroke="#3a3056" strokeWidth="1.1" strokeLinejoin="round" />
                <path d="M-5.8 -3.2 0 -7.8l5.8 4.6-1.1.6L0 -6l-4.7 3.4Z" fill="#d96b4f" stroke="#3a3056" strokeWidth="1" strokeLinejoin="round" />
                <rect x="-1" y="-2.6" width="2" height="2.6" fill="#8a5a3c" />
              </g>
              <g transform="translate(65.5 133.8) scale(0.84)">
                <path d="M-4.6 0V-3.4L0-7l4.6 3.6V0Z" fill="#f2d9b0" stroke="#3a3056" strokeWidth="1.1" strokeLinejoin="round" />
                <path d="M-5.8 -3.2 0 -7.8l5.8 4.6-1.1.6L0 -6l-4.7 3.4Z" fill="#d96b4f" stroke="#3a3056" strokeWidth="1" strokeLinejoin="round" />
                <rect x="-1" y="-2.6" width="2" height="2.6" fill="#8a5a3c" />
              </g>
              <circle className="village-light" cx="62" cy="137.6" r="1.7" />
            </g>
          )}

          {/* pássaros voando de verdade entre as ilhas */}
          {birdCount > 0 && (
            <g className="birds">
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
    </>
  );
});
