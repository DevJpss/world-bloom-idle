/**
 * Estruturas das eras 6 (Mundo Estelar) e 7 (Mundo Singular) desenhadas na janela
 * de close-up (viewBox 400×170). Todas são SVG puro + classes CSS (animações no App.css);
 * posições pensadas para não cobrir o sol/lua, a vila nem o lago (ver windowLayout.ts).
 */

const INK = '#3d2e5e';

/** Farol Estelar: torre no rochedo esquerdo com feixes de luz que varrem o céu. */
export function Beacon({ x, y }: { x: number; y: number }) {
  return (
    <g className="win-beacon" transform={`translate(${x} ${y})`}>
      <ellipse className="win-hut-shadow" cx="0" cy="1.4" rx="12" ry="2.8" />
      <path
        d="M-9 1.2 C -8 -2.4 -3 -4.6 2 -4.2 C 7 -4.4 11 -2.2 11 1.2 Z"
        fill="#7f93c9"
        stroke={INK}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <g className="win-beacon-beam">
        <path d="M0 -38 L-27 -53 L-29 -40 Z" fill="#ffe08a" opacity="0.34" />
        <path d="M0 -38 L27 -53 L29 -40 Z" fill="#ffe08a" opacity="0.34" />
      </g>
      <path
        d="M-5.2 -3.2 L-3.4 -35 H3.4 L5.2 -3.2 Z"
        fill="#f4f1ff"
        stroke={INK}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M-4.8 -12 H4.8 M-4.4 -21 H4.4" fill="none" stroke="#ff7a6b" strokeWidth="2.4" />
      <path d="M-6 -33 H6" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
      <rect x="-3.6" y="-41" width="7.2" height="6" fill="#ffd36e" stroke={INK} strokeWidth="1.4" />
      <circle className="win-beacon-lamp" cx="0" cy="-38" r="2.4" fill="#fff6cf" />
      <path d="M-5 -41 L0 -47.6 L5 -41 Z" fill="#8d7bff" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
    </g>
  );
}

/** Foguete Semente: rampa no extremo direito; o foguete decola em loop (estático com reduced-motion). */
export function LaunchPad({ x, y }: { x: number; y: number }) {
  return (
    <g className="win-rocket-pad" transform={`translate(${x} ${y})`}>
      <ellipse className="win-hut-shadow" cx="0" cy="1.6" rx="12" ry="2.6" />
      <rect x="-10.5" y="-3" width="21" height="4.4" rx="1.6" fill="#8d95c9" stroke={INK} strokeWidth="1.5" />
      <path d="M-9 -3 L-9.6 -25 L-6.2 -25 L-6 -3" fill="none" stroke="#cbd5ea" strokeWidth="2" strokeLinejoin="round" />
      <path d="M-9.4 -20 H-6.2 M-9.4 -14 H-6.2 M-9.4 -8 H-6.2" fill="none" stroke="#cbd5ea" strokeWidth="1.2" />
      <circle cx="8.2" cy="-5.4" r="1.2" fill="#6ff0c0" />
      <circle cx="-4.8" cy="-1.4" r="0.9" fill="#ff7a6b" />
      <circle cx="4.6" cy="-1.4" r="0.9" fill="#ff7a6b" />
      <g className="win-rocket">
        <path
          className="win-rocket-flame"
          d="M-2.2 0 C-2.8 5.4 -1.4 9.4 0 12.6 C1.4 9.4 2.8 5.4 2.2 0 Z"
          fill="#ffd36e"
        />
        <path
          d="M-2.6 0 C-2.4 -8.6 -2.6 -17 0 -23.4 C2.6 -17 2.4 -8.6 2.6 0 Z"
          fill="#f4f1ff"
          stroke={INK}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M-1.9 -20.2 C -1.2 -22.6 -0.6 -24.2 0 -26 C 0.6 -24.2 1.2 -22.6 1.9 -20.2 Z"
          fill="#ff7a6b"
          stroke={INK}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M-2.6 -3.6 L-5.2 -0.6 L-2.6 -1.4 Z M2.6 -3.6 L5.2 -0.6 L2.6 -1.4 Z"
          fill="#ff7a6b"
          stroke={INK}
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <circle cx="0" cy="-10.6" r="1.7" fill="#6fd0ff" stroke={INK} strokeWidth="0.9" />
      </g>
    </g>
  );
}

/** Estação Orbital: estufa-domo num anel com painéis solares, flutuando no alto à esquerda. */
export function OrbitalStation({ x, y }: { x: number; y: number }) {
  return (
    <g className="win-station" transform={`translate(${x} ${y})`}>
      <g className="win-hover">
        <ellipse cx="0" cy="2" rx="24" ry="7.2" fill="none" stroke={INK} strokeWidth="5.4" opacity="0.85" />
        <ellipse cx="0" cy="2" rx="24" ry="7.2" fill="none" stroke="#9fb6ff" strokeWidth="2.6" />
        <path d="M-24 2 -33 -2 M24 2 33 -2" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
        <rect x="-42" y="-8.4" width="12" height="7.6" rx="1.6" fill="#6fd0ff" stroke={INK} strokeWidth="1.5" />
        <path d="M-36 -8.4 V-0.8 M-39.4 -4.6 H-33" stroke="#2e6fb0" strokeWidth="0.9" />
        <rect x="30" y="-8.4" width="12" height="7.6" rx="1.6" fill="#6fd0ff" stroke={INK} strokeWidth="1.5" />
        <path d="M36 -8.4 V-0.8 M32.6 -4.6 H39.4" stroke="#2e6fb0" strokeWidth="0.9" />
        <path
          d="M-12 2 C-12 -12 12 -12 12 2 Z"
          fill="#a8ead8"
          stroke={INK}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M-5.6 2 C-5.6 -6.4 -1.6 -8.6 0 -8.6 C1.6 -8.6 5.6 -6.4 5.6 2" fill="none" stroke="#e8fff8" strokeWidth="1.4" opacity="0.7" />
        <path d="M-4.4 1 c0 -3.6 1 -5.4 2.4 -6.2 M1 1 c0.2 -3 1.4 -4.8 3 -5.6" fill="none" stroke="#2f8a55" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M-3 -3.2 c0.8 -1.6 2 -2 3 -2.2 M2.4 -3.8 c0.9 -1 1.9 -1.4 2.8 -1.4" fill="none" stroke="#7bdc93" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M-12 2 H12" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="-18" cy="1.4" r="1.2" fill="#ffe08a" />
        <circle cx="18" cy="1.4" r="1.2" fill="#ffe08a" />
        <circle cx="0" cy="-11.4" r="1.7" fill="#ffe08a" stroke={INK} strokeWidth="0.9" />
        <path d="M0 -11.4 V-16" stroke={INK} strokeWidth="1.3" strokeLinecap="round" />
        <circle cx="0" cy="-17.2" r="1.4" fill="#ff7a6b" />
      </g>
    </g>
  );
}

/** Forja Estelar: plataforma hexagonal flutuante com bigorna e estrela em brasa, no alto à direita. */
export function StarForge({ x, y }: { x: number; y: number }) {
  return (
    <g className="win-forge" transform={`translate(${x} ${y})`}>
      <g className="win-hover alt">
        <path d="M-20 6 L-12 -4 H12 L20 6 L10 14 H-10 Z" fill="#b9a6ff" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M-20 6 H20 M-12 -4 H12" fill="none" stroke={INK} strokeWidth="1.2" opacity="0.7" />
        <path d="M-10 14 L-15 20 M10 14 L15 20 M0 14 V20" stroke="#ffd36e" strokeWidth="1.6" strokeLinecap="round" />
        <path
          d="M-13 0 H13 C13 3.4 10.4 5.8 6.6 6.2 H2.4 V9.6 H6.6 V12 H-6.6 V9.6 H-2.4 V6.2 H-6.6 C-10.4 5.8 -13 3.4 -13 0 Z"
          fill="#e8ecfb"
          stroke={INK}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <g className="win-forge-star">
          <path
            d="M0 -22 C 1.2 -16.4 4.4 -13.4 10 -12 C 4.4 -10.6 1.2 -7.6 0 -2 -1.2 -7.6 -4.4 -10.6 -10 -12 -4.4 -13.4 -1.2 -16.4 0 -22 Z"
            fill="#ffe08a"
            stroke={INK}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="0" cy="-12" r="2" fill="#ffffff" />
        </g>
        <g className="win-forge-sparks">
          <circle cx="-14" cy="-18" r="1.1" fill="#ffd36e" />
          <circle cx="13" cy="-20" r="1" fill="#ffd36e" />
          <circle cx="16" cy="-11" r="0.9" fill="#ff9fcb" />
          <circle cx="-17" cy="-9" r="0.8" fill="#ffd36e" />
        </g>
        <circle cx="-18" cy="12" r="1.3" fill="#ffe08a" />
        <circle cx="18" cy="12" r="1.3" fill="#ffe08a" />
      </g>
    </g>
  );
}

/** Singularidade: buraco negro domesticado com disco de acreção girando no alto do centro. */
export function Singularity({ x, y }: { x: number; y: number }) {
  return (
    <g className="win-singularity" transform={`translate(${x} ${y})`}>
      <g className="win-hover slow">
        <ellipse className="win-sing-swirl" cx="0" cy="1" rx="26" ry="8.4" fill="none" stroke="#ffb04a" strokeWidth="2.6" opacity="0.75" />
        <ellipse className="win-sing-swirl inner" cx="0" cy="1" rx="18" ry="5.4" fill="none" stroke="#ff9fcb" strokeWidth="2" opacity="0.8" />
        <circle cx="0" cy="0" r="14" fill="#2a1a5e" opacity="0.25" />
        <circle cx="0" cy="0" r="9.4" fill="#140c34" stroke={INK} strokeWidth="1.8" />
        <circle cx="0" cy="0" r="11.6" fill="none" stroke="#b9a6ff" strokeWidth="1.4" opacity="0.85" />
        <path d="M-7.6 -4.4 C -4 -7.4 2.4 -8 6.6 -5.6" fill="none" stroke="#8d7bff" strokeWidth="2" strokeLinecap="round" />
        <circle cx="0" cy="0" r="2.6" fill="#3a2a86" />
        <path d="M9.6 -8.4 l1.2 1.2 M-11 6 l1 1 M13 8.6 l1.1 1.1 M-15 -6 l0.9 0.9" stroke="#ffd36e" strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="-19" cy="3.4" r="1.1" fill="#ffd36e" />
        <circle cx="21" cy="-2.6" r="1" fill="#ff9fcb" />
      </g>
    </g>
  );
}

// painéis do Manto Solar ao longo de um arco no topo do céu (curva quadrática)
const DYSON_CONTROL = { x: 200, y: -18 };
const DYSON_POINTS = Array.from({ length: 10 }, (_, i) => {
  const t = 0.05 + i * (0.9 / 9);
  const u = 1 - t;
  const x = u * u * 8 + 2 * u * t * DYSON_CONTROL.x + t * t * 392;
  const y = u * u * 30 + 2 * u * t * DYSON_CONTROL.y + t * t * 30;
  const dx = 2 * u * (DYSON_CONTROL.x - 8) + 2 * t * (392 - DYSON_CONTROL.x);
  const dy = 2 * u * (DYSON_CONTROL.y - 30) + 2 * t * (30 - DYSON_CONTROL.y);
  return {
    x: Number(x.toFixed(1)),
    y: Number(y.toFixed(1)),
    angle: Number(((Math.atan2(dy, dx) * 180) / Math.PI).toFixed(1)),
    delay: `${(i * 0.35).toFixed(2)}s`,
  };
});

export const DYSON_PANEL_COUNT = DYSON_POINTS.length;

/** Manto Solar: arco de painéis dourados que colhem a luz da estrela no topo do céu. */
export function DysonSwarm() {
  return (
    <g className="win-dyson">
      <path
        d="M8 30 Q 200 -18 392 30"
        fill="none"
        stroke="#ffd36e"
        strokeWidth="1.2"
        opacity="0.55"
        strokeDasharray="2 4"
      />
      {DYSON_POINTS.map((p, i) => (
        <g
          key={i}
          className="win-dyson-panel"
          transform={`translate(${p.x} ${p.y}) rotate(${p.angle})`}
          style={{ animationDelay: p.delay }}
        >
          <rect x="-9" y="-3" width="18" height="6" rx="1.4" fill="#ffd36e" stroke={INK} strokeWidth="1.2" />
          <path d="M-3 -3 V3 M3 -3 V3 M-9 0 H9" stroke="#b8862f" strokeWidth="0.7" />
        </g>
      ))}
    </g>
  );
}

/* ============================================================
   FORMAS DAS ERAS — arte das construções que evoluem (janela)
   Era 5 (Mágica): tendas encantadas, ateliê arcano, santuário de cristais
   Era 6 (Tecnológica): prédios estelares, fábrica estelar, catedral estelar
   Era 7 (Cósmica): torres quânticas
   ============================================================ */

/** Tenda Mágica (vila na era 5): tenda cônica listrada com bandeirinha, porta em arco e luzinhas. */
export function MagicTent({ x, y, variant = 0 }: { x: number; y: number; variant?: number }) {
  const stripe = variant % 2 === 0 ? '#8d7bff' : '#ffb04a';
  return (
    <g className="win-magic-tent" transform={`translate(${x} ${y})`}>
      <ellipse className="win-hut-shadow" cx="0" cy="1.2" rx="13.4" ry="2.6" />
      <path d="M0 -30 L12.4 0 H-12.4 Z" fill="#f5efff" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M0 -30 L5.4 0 H-5.4 Z" fill="#ff9fcb" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
      <path
        d="M-3.4 -16.2 H-8.8 M3.4 -16.2 H8.8 M-5.2 -8.2 H-10.4 M5.2 -8.2 H10.4"
        fill="none"
        stroke={stripe}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path d="M-3.4 0 C -3.4 -7.2 3.4 -7.2 3.4 0 Z" fill="#4a2b7a" stroke={INK} strokeWidth="1.2" />
      <circle cx="0" cy="-6.8" r="1.1" fill="#ffd36e" />
      <path d="M0 -30 V-36" fill="none" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
      <path d="M0 -36 L8 -33.4 L0 -30.8 Z" fill="#ffd36e" stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
      <circle cx="-9.6" cy="-6" r="1.1" fill="#ffe08a" />
      <circle cx="9.6" cy="-6" r="1.1" fill="#ffe08a" />
      <circle cx="-6.4" cy="-20" r="0.9" fill="#bdeeff" />
      <circle cx="6.4" cy="-20" r="0.9" fill="#bdeeff" />
    </g>
  );
}

/** Prédio Estelar (vila na era 6): torre de vidro/aço com janelas acesas, antena/solar/holo. */
export function TechBuilding({ x, y, variant = 0 }: { x: number; y: number; variant?: number }) {
  const w = 8.4;
  const h = [40, 46, 36][variant % 3];
  const rows: number[] = [];
  for (let yy = -h + 6; yy <= -8; yy += 5.4) rows.push(yy);
  return (
    <g className={`win-tech-building v${variant % 3}`} transform={`translate(${x} ${y})`}>
      <ellipse className="win-hut-shadow" cx="0" cy="1.3" rx={w + 2.2} ry="2.4" />
      <rect x={-w} y={-h} width={w * 2} height={h} rx="1.8" fill="#d5e6ff" stroke={INK} strokeWidth="1.7" />
      <rect x={-w + 1.4} y={-h + 1.4} width={w * 2 - 2.8} height={h - 2.8} rx="1" fill="none" stroke="#8fb2ee" strokeWidth="0.8" opacity="0.7" />
      {rows.map((yy, r) =>
        [-4.5, 1.2].map((xx, c) => (
          <rect
            key={`${r}-${c}`}
            x={xx}
            y={yy}
            width="3.3"
            height="2.8"
            rx="0.5"
            fill={(r + c + variant) % 3 === 0 ? '#ffe08a' : '#6fd0ff'}
          />
        )),
      )}
      <rect x="-3" y="-4.8" width="6" height="4.8" rx="0.6" fill="#3b4f9e" />
      <rect x="-2.2" y="-4.2" width="4.4" height="3.5" rx="0.4" fill="#9fe8ff" opacity="0.85" />
      {variant % 3 === 0 && (
        <>
          <path d={`M0 ${-h} V${-h - 6}`} fill="none" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="0" cy={-h - 6.8} r="1.5" fill="#ff7a6b" />
        </>
      )}
      {variant % 3 === 1 && (
        <path d={`M${-w + 1} ${-h} l5 -4 h${w - 2.4} l-5 4 Z`} fill="#6fd0ff" stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
      )}
      {variant % 3 === 2 && (
        <>
          <circle cx="0" cy={-h - 2.4} r="2.6" fill="#b9a6ff" stroke={INK} strokeWidth="1.2" />
          <path d={`M${-w - 1.4} ${-h + 5.2} H${w + 1.4}`} fill="none" stroke="#6ff0c0" strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}
    </g>
  );
}

/** Torre Quântica (vila na era 7): torre cristalina flutuante com anel dourado e núcleo de luz. */
export function QuantumSpire({ x, y, variant = 0 }: { x: number; y: number; variant?: number }) {
  const w = 6.4;
  const h = [56, 63, 50][variant % 3];
  return (
    <g className={`win-quantum-spire v${variant % 3}`} transform={`translate(${x} ${y})`}>
      <ellipse className="win-hut-shadow" cx="0" cy="1.3" rx={w + 3.2} ry="2.6" />
      <path
        d={`M${-w} 0 L${-w - 1.2} ${-h + 10} L0 ${-h} L${w + 1.2} ${-h + 10} L${w} 0 Z`}
        fill="#d4c2ff"
        stroke={INK}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path d={`M${-w + 1.4} 0 L${-w * 0.5} ${-h + 8}`} fill="none" stroke="#f4ecff" strokeWidth="1.2" opacity="0.8" />
      <path d={`M0 ${-h + 5} V-3`} fill="none" stroke="#6ff0c0" strokeWidth="1.5" strokeLinecap="round" />
      <path
        d={`M${-w + 0.4} ${-h + 18} H${w - 0.4} M${-w + 0.8} ${-h + 28} H${w - 0.8} M${-w + 0.4} ${-h + 38} H${w - 0.4}`}
        fill="none"
        stroke="#7c6bff"
        strokeWidth="1.2"
        opacity="0.85"
      />
      <ellipse cx="0" cy={-h + 14} rx={w + 6.2} ry="2.6" fill="none" stroke="#ffd36e" strokeWidth="1.5" />
      <path d={`M${-w - 1.4} ${-h + 10} H${w + 1.4}`} fill="none" stroke="#9fe8ff" strokeWidth="1.4" />
      <circle cx="0" cy={-h - 2.2} r="2.2" fill="#fff2b0" stroke={INK} strokeWidth="1" />
      <circle cx="-3" cy={-h + 25} r="0.9" fill="#9fe8ff" />
      <circle cx="2.8" cy={-h + 32} r="0.8" fill="#ffe08a" />
    </g>
  );
}

/** Ateliê Arcano (Oficina na era 5): casinha torta com torre, caldeirão borbulhando e estrelas. */
export function ArcaneWorkshop({ x, y }: { x: number; y: number }) {
  return (
    <g className="win-arcane-workshop" transform={`translate(${x} ${y})`}>
      <ellipse className="win-hut-shadow" cx="0" cy="1.2" rx="19" ry="3" />
      <path d="M-16 0 V-12 H2 V0 Z" fill="#eadfff" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M-19 -12 L-9 -24 L4 -12 Z" fill="#8d6fe0" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M-10.4 0 V-7.6 H-4.2 V0 Z" fill="#4a2f86" stroke={INK} strokeWidth="1.1" />
      <rect x="-1.2" y="-22.2" width="6" height="5" rx="1" fill="#ffe08a" stroke={INK} strokeWidth="1" />
      <path d="M4 -4 L3 -28 H13 L14 -4 Z" fill="#f3ecff" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M1.6 -28 L7.6 -40 L15.4 -28 Z" fill="#c9a6ff" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
      <circle cx="8" cy="-20.4" r="2.4" fill="#ffe08a" stroke={INK} strokeWidth="1" />
      <path d="M8 -23 V-30" fill="none" stroke={INK} strokeWidth="1" strokeLinecap="round" />
      <path d="M-13.4 -2.6 C -13.4 1.6 -8.6 2.6 -6.4 2.6 C -4.2 2.6 0.6 1.6 0.6 -2.6 Z" fill="#2d2a55" stroke={INK} strokeWidth="1.3" />
      <path d="M-11 -3 c0.4 -4 2.6 -4.6 4.4 -0.4" fill="#6ff0c0" opacity="0.9" />
      <circle cx="-8.6" cy="-6.8" r="1.3" fill="#6ff0c0" />
      <circle cx="-5.4" cy="-9.6" r="1" fill="#ff9fcb" />
      <circle cx="18" cy="-24.6" r="2.2" fill="#ffe08a" />
      <circle cx="19.4" cy="-25.8" r="1.8" fill="#f8f4ff" opacity="0" />
      <path d="M24 -8 l.9 2 2 .9 -2 .9 -.9 2 -.9 -2 -2 -.9 2 -.9 Z" fill="#ffd36e" />
      <path d="M-20.4 -26 l.8 1.8 1.8.8 -1.8.8 -.8 1.8 -.8 -1.8 -1.8 -.8 1.8 -.8 Z" fill="#bdeeff" />
    </g>
  );
}

/** Fábrica Estelar (Oficina na era 6): galpão tecnológico com chaminé de plasma, engrenagem e luzes. */
export function StarFactory({ x, y }: { x: number; y: number }) {
  return (
    <g className="win-star-factory" transform={`translate(${x} ${y})`}>
      <ellipse className="win-hut-shadow" cx="0" cy="1.2" rx="20" ry="3" />
      <path d="M-17 0 V-14 H-8 L-2 -20 L4 -14 H17 V0 Z" fill="#c5dcff" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
      <rect x="-14" y="-10.4" width="7" height="3.4" rx="0.8" fill="#6ff0c0" />
      <rect x="-4" y="-10.4" width="7" height="3.4" rx="0.8" fill="#6fd0ff" />
      <rect x="6" y="-10.4" width="7" height="3.4" rx="0.8" fill="#ffd36e" />
      <rect x="-14" y="-4.6" width="28" height="4.6" rx="0.8" fill="#8fa8e6" stroke={INK} strokeWidth="1" />
      <path d="M9 -14 V-27 H14 V-14" fill="#e8f1ff" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M11.5 -27 c-1.6 -3 1.6 -4.6 0 -8 c2.8 1.6 2.8 4.6 0 8 Z" fill="#6ff0c8" opacity="0.9" />
      <path d="M-13 -20.6 a4.6 4.6 0 1 1 9.2 0" fill="none" stroke="#ffd36e" strokeWidth="1.6" />
      <circle cx="-8.4" cy="-20.6" r="1.6" fill="#ffd36e" />
      <path d="M-2 -14 V-17.6" fill="none" stroke={INK} strokeWidth="1.2" />
      <circle cx="-2" cy="-18.6" r="1.3" fill="#ff7a6b" />
    </g>
  );
}

/** Santuário Arcano (Templo na era 5): obelisco de cristal flutuando entre pilares com anéis dourados. */
export function ArcaneSanctuary({ x, y }: { x: number; y: number }) {
  return (
    <g className="win-arcane-sanctuary" transform={`translate(${x} ${y})`}>
      <ellipse className="win-hut-shadow" cx="0" cy="1" rx="24" ry="3.4" />
      <ellipse cx="0" cy="-3" rx="21" ry="5.2" fill="#e9dcff" stroke={INK} strokeWidth="1.6" />
      <ellipse cx="0" cy="-4.8" rx="15" ry="3.4" fill="#c9b6ff" />
      <rect x="-18" y="-24" width="5" height="19" rx="1" fill="#f4f1ff" stroke={INK} strokeWidth="1.5" />
      <rect x="13" y="-24" width="5" height="19" rx="1" fill="#f4f1ff" stroke={INK} strokeWidth="1.5" />
      <circle cx="-15.5" cy="-26.4" r="2.4" fill="#9fe8ff" stroke={INK} strokeWidth="1.1" />
      <circle cx="15.5" cy="-26.4" r="2.4" fill="#ff9fcb" stroke={INK} strokeWidth="1.1" />
      <path d="M0 -50 L6.6 -34 L4.4 -16 L-4.4 -16 L-6.6 -34 Z" fill="#d9f6ff" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M0 -50 V-16 M-6.6 -34 H6.6" fill="none" stroke="#7f9cff" strokeWidth="1.1" />
      <ellipse cx="0" cy="-33" rx="13.6" ry="3.6" fill="none" stroke="#ffd36e" strokeWidth="1.6" />
      <ellipse cx="0" cy="-33" rx="17.4" ry="4.8" fill="none" stroke="#ffd36e" strokeWidth="1" opacity="0.5" />
      <circle cx="0" cy="-51.8" r="2" fill="#fff2b0" />
      <path d="M0 -16 V-10" fill="none" stroke="#b9a6ff" strokeWidth="2" strokeLinecap="round" />
      <circle cx="-11" cy="-32" r="0.9" fill="#ffe08a" />
      <circle cx="11" cy="-40" r="0.9" fill="#bdeeff" />
    </g>
  );
}

/** Catedral Estelar (Templo na era 6): agulha de luz tecnológica com janela em arco, contrafortes e halo. */
export function StarlightTemple({ x, y }: { x: number; y: number }) {
  return (
    <g className="win-starlight-temple" transform={`translate(${x} ${y})`}>
      <ellipse className="win-hut-shadow" cx="0" cy="1" rx="24" ry="3.4" />
      <rect x="-20" y="-10" width="40" height="8" rx="1.6" fill="#c5dcff" stroke={INK} strokeWidth="1.6" />
      <path d="M-14 0 V-35 L-18 -35 M14 0 V-35 L18 -35" fill="none" stroke="#9fb6ff" strokeWidth="2" strokeLinecap="round" />
      <path d="M-11 -2 V-41 L-6 -51 L0 -64 L6 -51 L11 -41 V-2 Z" fill="#e8f2ff" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M0 -47 C 4.6 -41 6 -34 6 -29 V-13 H-6 V-29 C -6 -34 -4.6 -41 0 -47 Z" fill="#6fd0ff" stroke={INK} strokeWidth="1.3" />
      <path d="M0 -43 V-13 M-6 -25 H6" fill="none" stroke="#e8fff8" strokeWidth="1" opacity="0.85" />
      <ellipse cx="0" cy="-56" rx="13.4" ry="3.4" fill="none" stroke="#ffd36e" strokeWidth="1.6" />
      <path d="M0 -64 V-70" fill="none" stroke={INK} strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="0" cy="-65.6" r="2.2" fill="#fff2b0" stroke={INK} strokeWidth="0.9" />
      <circle cx="-16" cy="-36" r="1.2" fill="#6fd0ff" />
      <circle cx="16" cy="-36" r="1.2" fill="#6ff0c0" />
    </g>
  );
}

/** Quasar (era 8): núcleo brilhante com jatos e disco de acreção. */
export function QuasarCore({ x, y }: { x: number; y: number }) {
  return (
    <g className="win-quasar" transform={`translate(${x} ${y})`}>
      <g className="win-hover slow">
        <path d="M0 -19V-8M0 8v11" fill="none" stroke="#ffd36e" strokeWidth="3.6" strokeLinecap="round" opacity="0.9" />
        <path d="M0 -16V-9M0 9v7" fill="none" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" />
        <ellipse cx="0" cy="0" rx="19" ry="6.2" transform="rotate(-22)" fill="none" stroke={INK} strokeWidth="4.6" />
        <ellipse cx="0" cy="0" rx="19" ry="6.2" transform="rotate(-22)" fill="none" stroke="#ffb04a" strokeWidth="2.2" />
        <ellipse cx="0" cy="0" rx="12" ry="3.8" transform="rotate(-22)" fill="none" stroke="#ffe08a" strokeWidth="1.6" opacity="0.9" />
        <circle cx="0" cy="0" r="7" fill="#ffe08a" stroke={INK} strokeWidth="1.6" />
        <circle cx="0" cy="0" r="3" fill="#ffffff" />
      </g>
    </g>
  );
}

/** Berçário Estelar (era 8): nuvens coloridas de fundo com estrelinhas nascendo. */
export function StellarNursery() {
  return (
    <g className="win-nursery">
      <ellipse cx="58" cy="40" rx="46" ry="20" fill="#ff9fcb" opacity="0.2" />
      <ellipse cx="122" cy="30" rx="38" ry="17" fill="#8d7bff" opacity="0.22" />
      <ellipse cx="238" cy="28" rx="42" ry="18" fill="#6fd0ff" opacity="0.18" />
      <ellipse cx="342" cy="44" rx="42" ry="18" fill="#ff9fcb" opacity="0.16" />
      <g fill="#ffffff">
        <circle className="win-star-birth" cx="92" cy="36" r="1.3" />
        <circle className="win-star-birth" cx="150" cy="24" r="1.1" />
        <circle className="win-star-birth" cx="222" cy="34" r="1.2" />
        <circle className="win-star-birth" cx="286" cy="26" r="1" />
        <circle className="win-star-birth" cx="352" cy="36" r="1.3" />
      </g>
    </g>
  );
}

/** Semente do Infinito (era 8): ovo cósmico com anel em órbita. */
export function InfinitySeed({ x, y }: { x: number; y: number }) {
  return (
    <g className="win-infinity" transform={`translate(${x} ${y})`}>
      <g className="win-hover alt">
        <ellipse cx="0" cy="0" rx="16" ry="6.4" fill="none" stroke={INK} strokeWidth="4.6" />
        <ellipse cx="0" cy="0" rx="16" ry="6.4" fill="none" stroke="#6ff0c0" strokeWidth="2.2" />
        <ellipse cx="0" cy="0" rx="9" ry="15" fill="#8d7bff" stroke={INK} strokeWidth="1.8" />
        <ellipse cx="0" cy="-1" rx="5.4" ry="10" fill="#c9b8ff" opacity="0.85" />
        <path d="M-3 -6c1.4 3 1.4 8 0 11M3 -5c-1.2 3-1.2 7 0 9" fill="none" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" opacity="0.75" />
        <circle cx="0" cy="14" r="1.2" fill="#ffe08a" />
        <circle cx="-15" cy="-2" r="1.1" fill="#6fd0ff" />
        <circle cx="16" cy="1" r="1.1" fill="#ff9fcb" />
      </g>
    </g>
  );
}

/** Nuvem de Sonhos (era 9): nuvem fofa e sonolenta que flutua no céu da janela. */
export function DreamCloud({ x, y }: { x: number; y: number }) {
  return (
    <g className="win-dream" transform={`translate(${x} ${y})`}>
      <g className="win-hover slow">
        <path
          d="M-20 7c-7 0-10-6-8-11 2-4 7-5 11-3 2-7 10-9 15-5 4-5 12-3 13 3 6-1 10 4 8 9-1 4-5 7-9 7-2 3-6 4-10 3-3 3-8 3-11 0-3 1-7 0-9-3Z"
          fill="#efe6ff"
          stroke={INK}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path d="M-15 2c-2-3-1-6 2-8" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
        <path
          d="M-10 2.6c1.4-1.6 3-1.6 4.4 0M1 2.6c1.4-1.6 3-1.6 4.4 0M-5 5.4c1.6 1.4 3.8 1.4 5.4 0"
          fill="none"
          stroke="#6b5bd6"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <circle cx="13" cy="-9" r="2.2" fill="#ffe08a" />
        <circle cx="19" cy="-4" r="1.3" fill="#ff9fcb" />
        <circle cx="-18" cy="-1" r="1.2" fill="#ffe08a" />
      </g>
    </g>
  );
}

/** Estrela Adormecida (era 9): estrela dourada de olhos fechados com sonzinho. */
export function SleepingStar({ x, y }: { x: number; y: number }) {
  return (
    <g className="win-starlight" transform={`translate(${x} ${y})`}>
      <circle r="21" fill="#ffe08a" opacity="0.16" />
      <g className="win-star-sleep">
        <path
          d="M0 -18 4.82 -6.63 17.12 -5.56 7.8 2.53 10.58 14.56 0 8.2 -10.58 14.56 -7.8 2.53 -17.12 -5.56 -4.82 -6.63Z"
          fill="#ffd45c"
          stroke={INK}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path
          d="M-7.8 -1.4c1.2-1.5 2.8-1.5 4 0M3.8 -1.4c1.2-1.5 2.8-1.5 4 0M-1.8 3c1.2 1.1 2.4 1.1 3.6 0"
          fill="none"
          stroke={INK}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
      <path
        d="M10 -19h5l-5 5h5M17 -13h3.4l-3.4 3.4h3.4"
        className="win-star-z"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.85"
      />
    </g>
  );
}

/** Coração do Cosmos (era 9): coração rosa pulsante com anel em órbita. */
export function CosmosHeart({ x, y }: { x: number; y: number }) {
  return (
    <g className="win-heart" transform={`translate(${x} ${y})`}>
      <circle r="22" fill="#ff8fa8" opacity="0.18" />
      <ellipse
        className="win-heart-ring"
        rx="22"
        ry="6.4"
        transform="rotate(-18)"
        fill="none"
        stroke="#ffd36e"
        strokeWidth="1.8"
        opacity="0.9"
      />
      <g className="win-heart-beat">
        <path
          d="M0 16C-13 6-17-2-14-8c3-5 10-4 14 2 4-6 11-7 14-2 3 6-1 14-14 24Z"
          fill="#ff8fa8"
          stroke={INK}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path d="M-9-5c1-2 2.8-2.8 4.8-2" fill="none" stroke="#ffe1ea" strokeWidth="2" strokeLinecap="round" />
        <circle cx="12" cy="-13" r="1.7" fill="#ffe08a" />
        <circle cx="-15" cy="-13" r="1.3" fill="#8d7bff" />
      </g>
    </g>
  );
}
