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
