import type { ReactNode } from 'react';

/**
 * Sistema de ícones do World Bloom Idle.
 * SVGs desenhados à mão no código, no estilo "adesivo gordinho":
 * contorno grosso arredondado (INK), preenchimentos chapados e paleta do jogo.
 * Tudo em viewBox 48x48 para manter proporção consistente em qualquer tamanho.
 */

const INK = '#3a3056';

const ICONS = {
  leaf: (
    <>
      <path
        d="M10 38C10 21 21 10 38 9c2 17-8 29-28 29Z"
        fill="#7bdc93"
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M14 34c5-7 12-13 20-17" fill="none" stroke="#2f8a55" strokeWidth="3" strokeLinecap="round" />
      <path d="M26 24c0-4 2-7 6-8" fill="none" stroke="#2f8a55" strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  pointer: (
    <>
      <path
        d="M17 7l22 15.5-10.5 2.2 6.3 12.8-7 3.3-6-12.6L14 33.5Z"
        fill="#ffffff"
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="10" r="2.6" fill="#ffd45c" />
      <circle cx="41" cy="11" r="2" fill="#ffd45c" />
    </>
  ),
  planet: (
    <>
      <circle cx="24" cy="24" r="17" fill="#6fd0ff" stroke={INK} strokeWidth="3" />
      <path
        d="M11 22c3-5 9-6 13-3 3 3 2 7-1 9-4 2-9 1-12-2-1-1-1-3 0-4Z"
        fill="#58c97a"
      />
      <path
        d="M27 27c5-3 11 0 10 5-1 4-6 6-10 4-3-2-3-7 0-9Z"
        fill="#7bdc93"
      />
      <circle cx="17" cy="15" r="2.4" fill="#ffffff" opacity="0.75" />
    </>
  ),
  sprout: (
    <>
      <path d="M24 42V25" fill="none" stroke="#2f8a55" strokeWidth="4" strokeLinecap="round" />
      <path
        d="M24 27c-1-8-7-12-15-11 0 8 6 13 15 11Z"
        fill="#7bdc93"
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M24 23c1-9 7-13 16-12 0 9-7 14-16 12Z"
        fill="#58c97a"
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
    </>
  ),
  drop: (
    <>
      <path
        d="M24 6S10 22 10 31a14 14 0 0 0 28 0C38 22 24 6 24 6Z"
        fill="#6fd0ff"
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M17 30c0-4 2-8 5-11" fill="none" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />
    </>
  ),
  seed: (
    <>
      <path d="M24 36V23" fill="none" stroke="#2f8a55" strokeWidth="4" strokeLinecap="round" />
      <path
        d="M24 25c-1-7-6-10-13-9 0 7 5 11 13 9Z"
        fill="#7bdc93"
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M24 21c1-7 6-11 14-10 0 8-6 12-14 10Z"
        fill="#58c97a"
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M8 38c5-4 10-5 16-5s11 1 16 5c-4 3-10 5-16 5s-12-2-16-5Z"
        fill="#a9744f"
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <circle cx="17" cy="39" r="1.6" fill="#7a5235" />
      <circle cx="30" cy="40" r="1.6" fill="#7a5235" />
    </>
  ),
  tree: (
    <>
      <path
        d="M20 30h8c1 0 2 1 2 2v10c0 2-1 4-6 4s-6-2-6-4V32c0-1 1-2 2-2Z"
        fill="#a9744f"
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M24 6c6 0 11 4 12 10 5 1 8 5 7 10-1 5-5 8-11 8H16c-6 0-10-3-11-8-1-5 2-9 7-10 1-6 6-10 12-10Z"
        fill="#58c97a"
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M17 16c2-3 5-5 9-5" fill="none" stroke="#9beebb" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  bird: (
    <>
      <path d="M12 29 4 23l2 10-4 7 12-3Z" fill="#4fa9dd" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <circle cx="24" cy="29" r="12" fill="#6fd0ff" stroke={INK} strokeWidth="3" />
      <path d="M17 28c4-2 9-1 12 3-4 4-10 4-13 0-1-1-1-2 1-3Z" fill="#4fa9dd" />
      <circle cx="33" cy="18" r="8" fill="#6fd0ff" stroke={INK} strokeWidth="3" />
      <path d="M40 16l6 2.5L40 22Z" fill="#ffd45c" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <circle cx="35" cy="16" r="2.2" fill={INK} />
    </>
  ),
  sparkle: (
    <>
      <path
        d="M24 5C26 15 33 22 43 24 33 26 26 33 24 43 22 33 15 26 5 24 15 22 22 15 24 5Z"
        fill="#ffd45c"
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <circle cx="40" cy="9" r="2.6" fill="#ffd45c" />
      <circle cx="8" cy="40" r="2.4" fill="#ffd45c" />
    </>
  ),
  storm: (
    <>
      <path
        d="M14 31c-5 0-9-4-9-8s4-8 9-8c1-6 6-10 12-10 7 0 12 5 13 12 4 1 7 4 7 8 0 4-4 6-8 6H14Z"
        fill="#cfe3f7"
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M26 29l-8 11h6l-3 8 10-12h-6l4-7Z"
        fill="#ffd45c"
        stroke={INK}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
    </>
  ),
  flower: (
    <>
      <path d="M24 26v16" fill="none" stroke="#2f8a55" strokeWidth="4" strokeLinecap="round" />
      <path
        d="M24 36c-5 0-9-3-10-8 5-1 9 3 10 8Z"
        fill="#7bdc93"
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <circle cx="24" cy="9" r="6" fill="#ff9fcb" stroke={INK} strokeWidth="3" />
      <circle cx="31.6" cy="14.5" r="6" fill="#ff9fcb" stroke={INK} strokeWidth="3" />
      <circle cx="28.7" cy="23.5" r="6" fill="#ff9fcb" stroke={INK} strokeWidth="3" />
      <circle cx="19.3" cy="23.5" r="6" fill="#ff9fcb" stroke={INK} strokeWidth="3" />
      <circle cx="16.4" cy="14.5" r="6" fill="#ff9fcb" stroke={INK} strokeWidth="3" />
      <circle cx="24" cy="17" r="5.5" fill="#ffd45c" stroke={INK} strokeWidth="3" />
    </>
  ),
  note: (
    <>
      <circle cx="14.5" cy="33.5" r="6" fill="#ffd45c" stroke={INK} strokeWidth="3" />
      <circle cx="33.5" cy="29.5" r="6" fill="#ffd45c" stroke={INK} strokeWidth="3" />
      <path d="M19 33V13M38 29V9" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
      <path
        d="M19 12L38 8v8l-19 4Z"
        fill="#ffd45c"
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
    </>
  ),
  moon: (
    <>
      <path
        d="M31 7a17 17 0 1 0 10 28 14 14 0 0 1-10-28Z"
        fill="#ffd45c"
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M37 10c.6 3 1.8 4.2 4.8 4.8-3 .6-4.2 1.8-4.8 4.8-.6-3-1.8-4.2-4.8-4.8 3-.6 4.2-1.8 4.8-4.8Z"
        fill="#fff2b0"
        stroke={INK}
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </>
  ),
  save: (
    <>
      <circle cx="24" cy="24" r="17" fill="#7bdc93" stroke={INK} strokeWidth="3" />
      <path
        d="M15 24.5l6.5 6.5L33.5 17"
        fill="none"
        stroke="#ffffff"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  trophy: (
    <>
      <path
        d="M16 7h16v10c0 6.5-3.4 11-8 11s-8-4.5-8-11V7Z"
        fill="#ffd45c"
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M16 11H9c0 6 2.2 9.5 7.2 9.5M32 11h7c0 6-2.2 9.5-7.2 9.5"
        fill="none"
        stroke={INK}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M24 28v7" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <rect x="15" y="35" width="18" height="7" rx="3.5" fill="#a9744f" stroke={INK} strokeWidth="3" />
    </>
  ),
  sound: (
    <>
      <path
        d="M8 19v10h7l9 7V12l-9 7H8Z"
        fill="#6fd0ff"
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M29 18c3 3 3 9 0 12M34 13c5 5 5 17 0 22"
        fill="none"
        stroke={INK}
        strokeWidth="3"
        strokeLinecap="round"
      />
    </>
  ),
  mute: (
    <>
      <path
        d="M8 19v10h7l9 7V12l-9 7H8Z"
        fill="#c9d1de"
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M30 18l11 12M41 18 30 30" fill="none" stroke="#e06a6a" strokeWidth="3.6" strokeLinecap="round" />
    </>
  ),
  gear: (
    <>
      <g fill="#cfe3f7" stroke={INK} strokeWidth="3">
        <rect x="20.6" y="3" width="6.8" height="42" rx="3" />
        <rect x="20.6" y="3" width="6.8" height="42" rx="3" transform="rotate(45 24 24)" />
        <rect x="20.6" y="3" width="6.8" height="42" rx="3" transform="rotate(90 24 24)" />
        <rect x="20.6" y="3" width="6.8" height="42" rx="3" transform="rotate(135 24 24)" />
      </g>
      <circle cx="24" cy="24" r="12" fill="#e6f2fb" stroke={INK} strokeWidth="3" />
      <circle cx="24" cy="24" r="4.6" fill="#fffdf8" stroke={INK} strokeWidth="3" />
    </>
  ),
  hut: (
    <>
      <path
        d="M9 24 24 9l15 15v17a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2Z"
        fill="#f2d9b0"
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M6 25 24 7l18 18-3.4 3.4L24 14.4 9.4 28.4Z"
        fill="#d96b4f"
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <rect x="20" y="28" width="8" height="13" rx="1.4" fill="#8a5a3c" stroke={INK} strokeWidth="2.4" />
      <rect x="30" y="28" width="6" height="6" rx="1.2" fill="#ffd45c" stroke={INK} strokeWidth="2.2" />
    </>
  ),
  sliders: (
    <>
      <path d="M8 14h32M8 24h32M8 34h32" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <circle cx="18" cy="14" r="5" fill="#ffd45c" stroke={INK} strokeWidth="3" />
      <circle cx="31" cy="24" r="5" fill="#6fd0ff" stroke={INK} strokeWidth="3" />
      <circle cx="21" cy="34" r="5" fill="#ff9fcb" stroke={INK} strokeWidth="3" />
    </>
  ),
  chart: (
    <>
      <path d="M8 7v34h34" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="13" y="25" width="7" height="11" rx="2" fill="#6fd0ff" stroke={INK} strokeWidth="2.6" />
      <rect x="23" y="18" width="7" height="18" rx="2" fill="#6ff0c0" stroke={INK} strokeWidth="2.6" />
      <rect x="33" y="11" width="7" height="25" rx="2" fill="#ffd36e" stroke={INK} strokeWidth="2.6" />
    </>
  ),
  workshop: (
    <>
      <path
        d="M6 20h24c3 0 5 1.8 5 4v1.4c0 2.2-1.8 3.8-4.4 3.8H22l5.4 7.8H11.6l3.6-7.8h-2.4C8.6 29.2 6 26.2 6 20Z"
        fill="#cbd5ea"
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M10 39.6h25" fill="none" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
      <path d="M30 15.6l7.6-6.6 4 4.2-7.8 6.6-3.8-4.2Z" fill="#ffd36e" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M30.4 16.2l-4.6 4.8" fill="none" stroke="#b9824b" strokeWidth="3.2" strokeLinecap="round" />
    </>
  ),
  temple: (
    <>
      <path d="M24 5 7 15.4h34L24 5Z" fill="#ffd36e" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <rect x="9.4" y="16.4" width="29.2" height="4.6" rx="1.6" fill="#f4ead6" stroke={INK} strokeWidth="2.6" />
      <rect x="11.6" y="21" width="4.8" height="16" fill="#f4ead6" stroke={INK} strokeWidth="2.4" />
      <rect x="21.6" y="21" width="4.8" height="16" fill="#f4ead6" stroke={INK} strokeWidth="2.4" />
      <rect x="31.6" y="21" width="4.8" height="16" fill="#f4ead6" stroke={INK} strokeWidth="2.4" />
      <rect x="7" y="37" width="34" height="5.4" rx="2" fill="#9fd9d0" stroke={INK} strokeWidth="2.8" />
      <circle cx="24" cy="12.4" r="2.2" fill="#fff8dc" stroke={INK} strokeWidth="1.6" />
    </>
  ),
  observatory: (
    <>
      <path d="M5 38V29c0-7.4 8.2-13.2 19-13.2S43 21.6 43 29v9Z" fill="#b9caf7" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <rect x="4" y="37" width="40" height="5.6" rx="2" fill="#9fd9d0" stroke={INK} strokeWidth="2.8" />
      <path d="M16.6 32.6h5.2v-9.4c0-1.4-1.2-2.6-2.6-2.6s-2.6 1.2-2.6 2.6Z" fill="#3a4a86" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M20 21.6 35.4 10.4" fill="none" stroke={INK} strokeWidth="8.6" strokeLinecap="round" />
      <path d="M20 21.6 35.4 10.4" fill="none" stroke="#ffd36e" strokeWidth="4.2" strokeLinecap="round" />
      <circle cx="36.8" cy="9.4" r="3.8" fill="#bdeeff" stroke={INK} strokeWidth="2.2" />
      <path d="M40.4 20.6l1.1 2.6 2.6 1.1-2.6 1.1-1.1 2.6-1.1-2.6-2.6-1.1 2.6-1.1Z" fill="#ffe08a" />
    </>
  ),
  fountain: (
    <>
      <ellipse cx="24" cy="39.6" rx="18" ry="4.6" fill="#9fd9d0" stroke={INK} strokeWidth="2.8" />
      <rect x="20.6" y="32.6" width="6.8" height="8" fill="#eef3ff" stroke={INK} strokeWidth="2.6" />
      <path d="M11.6 27.4h24.8c0 4.4-5.6 7.4-12.4 7.4s-12.4-3-12.4-7.4Z" fill="#d9e6ff" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M16.6 19.4h14.8c0 3.2-3.3 5.4-7.4 5.4s-7.4-2.2-7.4-5.4Z" fill="#eef3ff" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <rect x="22.4" y="11.6" width="3.2" height="8" rx="1.6" fill="#56c8ff" stroke={INK} strokeWidth="2.2" />
      <circle cx="24" cy="9.6" r="3.4" fill="#bdeeff" stroke={INK} strokeWidth="2.4" />
      <path d="M14.4 24.2c-2.8 3.8-3.4 8-2.4 12.4M33.6 24.2c2.8 3.8 3.4 8 2.4 12.4" fill="none" stroke="#56c8ff" strokeWidth="3" strokeLinecap="round" />
      <circle cx="12.6" cy="17.4" r="1.7" fill="#bdeeff" stroke={INK} strokeWidth="1.6" />
      <circle cx="35.8" cy="15.6" r="1.5" fill="#bdeeff" stroke={INK} strokeWidth="1.6" />
    </>
  ),
  portal: (
    <>
      <rect x="12" y="37.4" width="24" height="6" rx="2" fill="#9fd9d0" stroke={INK} strokeWidth="2.8" />
      <ellipse cx="24" cy="23" rx="11" ry="17" fill="#2a2f86" stroke="#ffd36e" strokeWidth="3.4" />
      <ellipse cx="24" cy="23" rx="9" ry="14" fill="none" stroke="#ffd36e" strokeWidth="1.6" opacity="0.6" />
      <ellipse cx="24" cy="23" rx="6.2" ry="11.2" fill="#6f7bff" />
      <circle cx="21.4" cy="19" r="1.5" fill="#ffffff" />
      <circle cx="26.7" cy="26" r="1.3" fill="#bdeeff" />
      <path d="M24 12.8l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1Z" fill="#ffe08a" />
    </>
  ),
  refresh: (
    <>
      <path d="M38.4 19.6A15.4 15.4 0 1 0 39.4 29" fill="none" stroke={INK} strokeWidth="8.4" strokeLinecap="round" />
      <path d="M38.4 19.6A15.4 15.4 0 1 0 39.4 29" fill="none" stroke="#6ff0c0" strokeWidth="4.2" strokeLinecap="round" />
      <path d="M36.4 8.4 40 20.8 27.6 17.4Z" fill="#6ff0c0" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
    </>
  ),
  // ---- ícones das eras 6/7, mecânicas novas e cosméticos ----
  rocket: (
    <>
      <path d="M24 4c6 5 9 12 9 22v10H15V26c0-10 3-17 9-22Z" fill="#f4f1ff" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M24 4c3 2.6 5.4 6 7 10h-14c1.6-4 4-7.4 7-10Z" fill="#ff7a6b" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <circle cx="24" cy="23" r="4.2" fill="#6fd0ff" stroke={INK} strokeWidth="2.6" />
      <circle cx="22.8" cy="21.8" r="1.2" fill="#ffffff" />
      <path d="M15 30 7 39l8-1.6Z" fill="#ff7a6b" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M33 30l8 9-8-1.6Z" fill="#ff7a6b" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M19.6 36h8.8c0 4.6-2 8-4.4 8s-4.4-3.4-4.4-8Z" fill="#ffd36e" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
    </>
  ),
  station: (
    <>
      <ellipse cx="24" cy="26" rx="20" ry="8.4" fill="none" stroke={INK} strokeWidth="6.6" />
      <ellipse cx="24" cy="26" rx="20" ry="8.4" fill="none" stroke="#b9caf7" strokeWidth="3" />
      <path d="M13 26c0-7.4 4.9-12.4 11-12.4S35 18.6 35 26Z" fill="#9fe8ff" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M18 23.6c1.4-2.6 3.2-3.6 4.6-4.2M25.4 25c2.4-.2 4.2-1.2 5.6-3" fill="none" stroke="#2f8a55" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="24" cy="15.4" r="2.4" fill="#ffd36e" stroke={INK} strokeWidth="2" />
      <rect x="4.4" y="29.8" width="6.4" height="4.4" rx="1.4" fill="#ffd36e" stroke={INK} strokeWidth="2" />
      <rect x="37.2" y="29.8" width="6.4" height="4.4" rx="1.4" fill="#ffd36e" stroke={INK} strokeWidth="2" />
      <rect x="20.6" y="34.4" width="6.8" height="8" rx="1.6" fill="#cbd5ea" stroke={INK} strokeWidth="2.4" />
    </>
  ),
  beacon: (
    <>
      <path d="M17 41 20 15h8l3 26Z" fill="#f4f1ff" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M19 28h10M18.2 34.6h11.6" fill="none" stroke="#ff7a6b" strokeWidth="3" strokeLinecap="round" />
      <rect x="17.6" y="8.6" width="12.8" height="6.8" rx="1.6" fill="#ffd36e" stroke={INK} strokeWidth="2.6" />
      <path d="M16 8.6 24 3l8 5.6Z" fill="#8d7bff" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M31.6 12 43 6.6M31.6 12 43 17.4" fill="none" stroke="#ffd36e" strokeWidth="2.8" strokeLinecap="round" />
      <rect x="13.6" y="40.6" width="20.8" height="4.4" rx="1.8" fill="#cbd5ea" stroke={INK} strokeWidth="2.4" />
    </>
  ),
  forge: (
    <>
      <path d="M7 24h34c0 4.2-2.8 7.2-6.8 8.2H28v4.8h6v4H14v-4h6v-4.8h-6.2C9.8 31.2 7 28.2 7 24Z" fill="#cbd5ea" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M24 2.6c1.3 5.4 4.6 8.7 10 10-5.4 1.3-8.7 4.6-10 10-1.3-5.4-4.6-8.7-10-10 5.4-1.3 8.7-4.6 10-10Z" fill="#ffd36e" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M37 5.4l1.6 1.6M11 7.6l1.4 1.8M41.6 20.6l-2 .8" fill="none" stroke="#ff7a6b" strokeWidth="2.8" strokeLinecap="round" />
    </>
  ),
  dyson: (
    <>
      <ellipse cx="24" cy="25" rx="20" ry="7.8" fill="none" stroke={INK} strokeWidth="6.6" transform="rotate(-20 24 25)" />
      <ellipse cx="24" cy="25" rx="20" ry="7.8" fill="none" stroke="#ffb04a" strokeWidth="3.2" transform="rotate(-20 24 25)" />
      <circle cx="24" cy="25" r="7.6" fill="#ffd36e" stroke={INK} strokeWidth="3" />
      <circle cx="21.6" cy="22.6" r="1.8" fill="#fff6cf" />
      <rect x="7.6" y="15.4" width="7" height="4.6" rx="1.2" fill="#6fd0ff" stroke={INK} strokeWidth="2.2" transform="rotate(-20 11 17.6)" />
      <rect x="33.4" y="29.6" width="7" height="4.6" rx="1.2" fill="#6fd0ff" stroke={INK} strokeWidth="2.2" transform="rotate(-20 37 32)" />
    </>
  ),
  singularity: (
    <>
      <ellipse cx="24" cy="25" rx="20" ry="8" fill="none" stroke={INK} strokeWidth="6.6" transform="rotate(-24 24 25)" />
      <ellipse cx="24" cy="25" rx="20" ry="8" fill="none" stroke="#ffd36e" strokeWidth="3.2" transform="rotate(-24 24 25)" />
      <circle cx="24" cy="24" r="9.2" fill="#1c1440" stroke={INK} strokeWidth="3" />
      <path d="M17.8 20.4c2.8-2.6 7.4-3.4 11.4-1.4" fill="none" stroke="#8d7bff" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="38" cy="9.4" r="1.8" fill="#ffd36e" />
      <circle cx="8.4" cy="39" r="1.6" fill="#ff9fcb" />
    </>
  ),
  eye: (
    <>
      <path d="M4.6 24C10 14.6 17 11 24 11s14 3.6 19.4 13C38 33.4 31 37 24 37S10 33.4 4.6 24Z" fill="#eef3ff" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <circle cx="24" cy="24" r="8" fill="#6ff0c0" stroke={INK} strokeWidth="2.8" />
      <circle cx="24" cy="24" r="3.6" fill={INK} />
      <circle cx="21.4" cy="21.4" r="1.6" fill="#ffffff" />
    </>
  ),
  comet: (
    <>
      <path d="M32 16 44 5M26 14 36 4M34 22 44 15" fill="none" stroke="#ffd36e" strokeWidth="3" strokeLinecap="round" />
      <path d="M19 11c1.9 6.9 5.9 10.9 12.8 12.8C24.9 25.7 20.9 29.7 19 36.6 17.1 29.7 13.1 25.7 6.2 23.8 13.1 21.9 17.1 17.9 19 11Z" fill="#ffd36e" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <circle cx="19" cy="23.6" r="2.6" fill="#fff6cf" />
    </>
  ),
  wave: (
    <>
      <path d="M5 26h8l4.6-12 6.4 22 5.4-16 3.6 6H43" fill="none" stroke={INK} strokeWidth="7.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 26h8l4.6-12 6.4 22 5.4-16 3.6 6H43" fill="none" stroke="#6ff0c0" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  hanger: (
    <>
      <path d="M24 14c-2.6 0-4.6-1.8-4.6-4.2C19.4 6.6 21.6 5 24 5s4.6 1.6 4.6 4" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
      <path d="M24 13.6 6.6 27c-1.4 1-.6 3 1.2 3h32.4c1.8 0 2.6-2 1.2-3L24 13.6Z" fill="#c9b6ff" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <circle cx="24" cy="13.6" r="2.4" fill="#ffd36e" stroke={INK} strokeWidth="2" />
    </>
  ),
  butler: (
    <>
      <circle cx="24" cy="24" r="18" fill="#c9b6ff" stroke={INK} strokeWidth="3" />
      <circle cx="24" cy="20.4" r="6.4" fill="#f4f1ff" stroke={INK} strokeWidth="2.6" />
      <path d="M12.6 36.6c2.4-5.6 6.6-8.4 11.4-8.4s9 2.8 11.4 8.4" fill="#f4f1ff" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M24 24v4.2M21 28.2h6v3.6h-6Z" fill="#ff7a6b" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
    </>
  ),
  // ---- ícones das formas das eras (tendas mágicas, prédios, torres, ateliê) ----
  tent: (
    <>
      <path d="M24 6 6 40h36L24 6Z" fill="#f3ecff" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M24 6 14.6 40h18.8L24 6Z" fill="#ff9fcb" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M24 6v-3.6" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <path d="M24 2.6l7 2.4-7 2.4Z" fill="#ffd45c" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M24 40V26l-4.2 5.6M24 32l3.8-5" fill="none" stroke="#6a3d9e" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="10.6" cy="37.4" r="1.5" fill="#ffd45c" />
      <circle cx="37.4" cy="37.4" r="1.5" fill="#ffd45c" />
    </>
  ),
  building: (
    <>
      <rect x="7" y="17" width="13" height="25" rx="1.6" fill="#b9d4ff" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <rect x="20" y="9" width="19" height="33" rx="1.6" fill="#e8f1ff" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M11 23h5M11 29h5M11 35h5" fill="none" stroke="#3e7fd6" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M25 15h3.4M31 15h3.4M25 21h3.4M31 21h3.4M25 27h3.4M31 27h3.4M25 33h3.4M31 33h3.4" fill="none" stroke="#3e7fd6" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M29.5 9V4.4" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="29.5" cy="4" r="2" fill="#ff7a6b" stroke={INK} strokeWidth="1.6" />
    </>
  ),
  spire: (
    <>
      <path d="M24 4 31.4 20 28 41H20l-3.4-21L24 4Z" fill="#d9c8ff" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M24 5v35" fill="none" stroke="#8d7bff" strokeWidth="2.4" />
      <path d="M18.6 27h10.8M19.6 34h8.8" fill="none" stroke="#6fd0ff" strokeWidth="2.4" strokeLinecap="round" />
      <ellipse cx="24" cy="20" rx="18" ry="5.4" fill="none" stroke={INK} strokeWidth="4.4" />
      <ellipse cx="24" cy="20" rx="18" ry="5.4" fill="none" stroke="#ffd36e" strokeWidth="2.2" />
      <circle cx="24" cy="11.4" r="2.2" fill="#ffffff" />
      <rect x="14.6" y="41" width="18.8" height="3.8" rx="1.9" fill="#b9a6ff" stroke={INK} strokeWidth="2.4" />
    </>
  ),
  wand: (
    <>
      <path d="M8 40 29 19" fill="none" stroke={INK} strokeWidth="8.4" strokeLinecap="round" />
      <path d="M8 40 29 19" fill="none" stroke="#c9a6ff" strokeWidth="4" strokeLinecap="round" />
      <path d="M33 5c1.4 6.2 4.2 9 10.4 10.4C37.2 16.8 34.4 19.6 33 25.8 31.6 19.6 28.8 16.8 22.6 15.4 28.8 14 31.6 11.2 33 5Z" fill="#ffd45c" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      <circle cx="11" cy="14" r="2.1" fill="#ff9fcb" stroke={INK} strokeWidth="1.6" />
      <circle cx="41" cy="35" r="2.1" fill="#6fd0ff" stroke={INK} strokeWidth="1.6" />
    </>
  ),
  wind: (
    <>
      <path d="M7 15h18c6 0 8.4-7.4 3.4-9.8-3.4-1.6-6.2.6-6.2 3.2" fill="none" stroke={INK} strokeWidth="6.4" strokeLinecap="round" />
      <path d="M7 15h18c6 0 8.4-7.4 3.4-9.8-3.4-1.6-6.2.6-6.2 3.2" fill="none" stroke="#6fd0ff" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M9 25h25c6.4 0 8.6 7.6 3.6 10-3.4 1.6-6.2-.8-6.2-3.4" fill="none" stroke={INK} strokeWidth="6.4" strokeLinecap="round" />
      <path d="M9 25h25c6.4 0 8.6 7.6 3.6 10-3.4 1.6-6.2-.8-6.2-3.4" fill="none" stroke="#b9a6ff" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M13 37h13" fill="none" stroke={INK} strokeWidth="6.4" strokeLinecap="round" />
      <path d="M13 37h13" fill="none" stroke="#ffd45c" strokeWidth="3.2" strokeLinecap="round" />
    </>
  ),
  hand: (
    <>
      <path d="M14 41c-4.4-3-6.4-8.4-5.6-14l2-9.4c.6-2.8 4.6-2.2 4.4.8L16 24l1-13c.2-3 4.4-3 4.4 0v11l.8-12c.2-3 4.4-2.8 4.4.2V23l1.2-9c.4-2.8 4.6-2.2 4.2.8L31 31c-.6 5-3.2 8-7 10H14Z" fill="#ffd9c2" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M18.4 34.4c2.4 1.6 5.6 1.6 8 0" fill="none" stroke="#e0a684" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M37 4c1.1 4.8 3.3 7 8.1 8.1-4.8 1.1-7 3.3-8.1 8.1-1.1-4.8-3.3-7-8.1-8.1 4.8-1.1 7-3.3 8.1-8.1Z" fill="#ffd45c" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
    </>
  ),
  harmony: (
    <>
      <circle cx="18" cy="24" r="10.6" fill="none" stroke={INK} strokeWidth="7.4" />
      <circle cx="18" cy="24" r="10.6" fill="none" stroke="#6fd0ff" strokeWidth="3.2" />
      <circle cx="30" cy="24" r="10.6" fill="none" stroke={INK} strokeWidth="7.4" />
      <circle cx="30" cy="24" r="10.6" fill="none" stroke="#ff9fcb" strokeWidth="3.2" />
      <path d="M24 18c-2.6-3.2-7-1.4-7 2.2 0 3.2 4 5.8 7 8 3-2.2 7-4.8 7-8 0-3.6-4.4-5.4-7-2.2Z" fill="#ffd45c" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      <circle cx="8" cy="8" r="2.2" fill="#ffd45c" stroke={INK} strokeWidth="1.6" />
      <circle cx="41" cy="41" r="2.2" fill="#6fd0ff" stroke={INK} strokeWidth="1.6" />
    </>
  ),
  quasar: (
    <>
      <path d="M24 4v11M24 33v11M6 24h11M31 24h11" fill="none" stroke={INK} strokeWidth="6.4" strokeLinecap="round" />
      <path d="M24 4v11M24 33v11M6 24h11M31 24h11" fill="none" stroke="#ffd45c" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="24" cy="24" rx="20" ry="7.4" transform="rotate(-28 24 24)" fill="none" stroke={INK} strokeWidth="6.4" />
      <ellipse cx="24" cy="24" rx="20" ry="7.4" transform="rotate(-28 24 24)" fill="none" stroke="#6fd0ff" strokeWidth="3" />
      <circle cx="24" cy="24" r="8" fill="#ffe08a" stroke={INK} strokeWidth="3" />
      <circle cx="24" cy="24" r="3.2" fill="#ff7a6b" />
    </>
  ),
  nebula: (
    <>
      <path d="M10 31c-7-11 2-22 12-17 4-9 19-7 19 3 8-1 11 10 4 15-5 8-19 9-25 3-7 3-15-1-10-4Z" fill="#ff9fcb" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M16 32c3-7 9-11 17-12" fill="none" stroke="#8d7bff" strokeWidth="3" strokeLinecap="round" />
      <circle cx="17" cy="23" r="2.2" fill="#ffffff" />
      <circle cx="31" cy="22" r="1.7" fill="#ffd45c" />
      <circle cx="29" cy="35" r="2.1" fill="#6fd0ff" />
    </>
  ),
  infinity: (
    <>
      <path d="M24 24C17 11 6 11 6 22c0 11 11 13 18 2Zm0 0c7-13 18-13 18-2 0 11-11 13-18 2Z" fill="none" stroke={INK} strokeWidth="8.4" strokeLinejoin="round" />
      <path d="M24 24C17 11 6 11 6 22c0 11 11 13 18 2Zm0 0c7-13 18-13 18-2 0 11-11 13-18 2Z" fill="none" stroke="#ffd45c" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="24" cy="24" r="2.6" fill="#6ff0c0" stroke={INK} strokeWidth="1.6" />
    </>
  ),
  dream: (
    <>
      <path d="M9 36c-6-9 2-18 10-14 3-8 17-7 18 2 7-1 10 8 5 12-5 7-18 8-23 3-6 3-14 0-10-3Z" fill="#d9ccff" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M34 5a8.5 8.5 0 1 0 7.5 13 6.8 6.8 0 1 1-7.5-13Z" fill="#ffe08a" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M15 31c1.4-1.6 3.2-1.6 4.6 0M25 31c1.4-1.6 3.2-1.6 4.6 0M20 35c1.6 1.6 4 1.6 5.6 0" fill="none" stroke="#6b5bd6" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="41" cy="26" r="2" fill="#ffb3d9" />
      <circle cx="14" cy="23" r="1.8" fill="#ffd45c" />
    </>
  ),
  starlight: (
    <>
      <path d="M24 10 29.05 20.04 41.12 21.44 32.18 29.66 34.58 41.56 24 35.6 13.42 41.56 15.82 29.66 6.88 21.44 18.95 20.04Z" fill="#ffd45c" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M18.6 27c1.2-1.6 2.8-1.6 4 0M25.4 27c1.2-1.6 2.8-1.6 4 0M22.4 31.4c1 1 2.6 1 3.6 0" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M36 5h5l-5 5h5M42 13h3.4l-3.4 3.4h3.4" fill="none" stroke="#8d7bff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  heart: (
    <>
      <ellipse cx="24" cy="26" rx="21.5" ry="7" transform="rotate(-18 24 26)" fill="none" stroke={INK} strokeWidth="4.4" />
      <path d="M24 42C8 30 4 21 8 14c4-7 13-6 16 1 3-7 12-8 16-1 4 7 0 16-16 28Z" fill="#ff8fa8" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M12.5 17.5c1-2.6 3.6-3.6 6.2-2.6" fill="none" stroke="#ffe1ea" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="9" cy="9" r="2" fill="#ffe08a" />
      <circle cx="40" cy="8" r="1.6" fill="#ffe08a" />
      <circle cx="42" cy="39" r="1.8" fill="#8d7bff" />
    </>
  ),
  hourglass: (
    <>
      <path d="M12 6h24M12 42h24" fill="none" stroke={INK} strokeWidth="4.4" strokeLinecap="round" />
      <path d="M15 7c0 9 5 12 9 17 4-5 9-8 9-17Z" fill="#b9e6ff" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M15 41c0-9 5-12 9-17 4 5 9 8 9 17Z" fill="#ffd45c" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M24 24v6" fill="none" stroke="#ff9a4d" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  scroll: (
    <>
      <path d="M11 11h22a4 4 0 0 1 4 4v19a4 4 0 0 0 4 4H15a4 4 0 0 1-4-4Z" fill="#ffe9b8" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M18 18h13M18 24h13M18 30h8" fill="none" stroke="#b57a2a" strokeWidth="2.8" strokeLinecap="round" />
    </>
  ),
  calendar: (
    <>
      <rect x="7" y="10" width="34" height="31" rx="5" fill="#eef4ff" stroke={INK} strokeWidth="3" />
      <path d="M7 19h34" fill="none" stroke={INK} strokeWidth="3" />
      <path d="M16 6v8M32 6v8" fill="none" stroke={INK} strokeWidth="4.4" strokeLinecap="round" />
      <rect x="13" y="23" width="6" height="5" rx="1.2" fill="#6ff0c0" />
      <rect x="21" y="23" width="6" height="5" rx="1.2" fill="#ff9fcb" />
      <rect x="29" y="23" width="6" height="5" rx="1.2" fill="#ffd45c" />
      <rect x="13" y="31" width="6" height="5" rx="1.2" fill="#8d7bff" />
      <rect x="21" y="31" width="6" height="5" rx="1.2" fill="#6fd0ff" />
    </>
  ),
  album: (
    <>
      <path
        d="M8 12c5-2.5 10.5-2.5 16 0 5.5-2.5 11-2.5 16 0v24c-5-2.5-10.5-2.5-16 0-5.5-2.5-11-2.5-16 0V12Z"
        fill="#ffe08a"
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M24 12v24" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <path d="M13 19.5c1.8-.6 3.8-.7 5.8-.4M13 25c1.8-.6 3.8-.7 5.8-.4" stroke="#b98a2e" strokeWidth="2.6" strokeLinecap="round" />
      <path
        d="M32.5 24.5l1.7 3.1 3.4.6-2.4 2.5.5 3.4-3.2-1.6-3.2 1.6.5-3.4-2.4-2.5 3.4-.6Z"
        fill="#ff9ad0"
        stroke={INK}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
    </>
  ),
  lock: (
    <>
      <path d="M15 22v-5a9 9 0 0 1 18 0v5" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <rect x="10" y="21" width="28" height="20" rx="6" fill="#ffd45c" stroke={INK} strokeWidth="3" />
      <circle cx="24" cy="30" r="3.4" fill={INK} />
      <path d="M24 32.5v4" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
    </>
  ),
  install: (
    <>
      <rect x="9" y="5" width="30" height="38" rx="7" fill="#7fe3ff" stroke={INK} strokeWidth="3" />
      <path d="M24 12v15M17.5 21l6.5 6.5L30.5 21" fill="none" stroke={INK} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M17 36h14" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
    </>
  ),
  sun: (
    <>
      <circle cx="24" cy="24" r="9.5" fill="#ffd45c" stroke={INK} strokeWidth="3" />
      <path
        d="M24 6v4.5M24 37.5V42M6 24h4.5M37.5 24H42M11.3 11.3l3.2 3.2M33.5 33.5l3.2 3.2M36.7 11.3l-3.2 3.2M14.5 33.5l-3.2 3.2"
        fill="none"
        stroke={INK}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </>
  ),
  challenge: (
    <>
      <path d="M16 5h7l2.5 11h-12Z" fill="#7f9cff" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M25 5h7l1.5 11h-6.5Z" fill="#ff9ad0" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <circle cx="24" cy="29" r="12" fill="#ffd45c" stroke={INK} strokeWidth="3" />
      <path
        d="M24 22l2.2 4.4 4.8.7-3.5 3.4.8 4.8-4.3-2.3-4.3 2.3.8-4.8-3.5-3.4 4.8-.7Z"
        fill="#fff6d8"
        stroke={INK}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof ICONS;

type IconProps = {
  name: IconName;
  size?: number;
  className?: string;
};

export function Icon({ name, size = 24, className }: IconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      {ICONS[name]}
    </svg>
  );
}

type SpriteProps = {
  name: IconName;
  /** posição em coordenadas do viewBox do planeta (0..200) */
  x: number;
  y: number;
  size: number;
  className?: string;
};

/** Versão aninhável do ícone, para usar dentro do SVG do planeta. */
export function Sprite({ name, x, y, size, className }: SpriteProps) {
  return (
    <svg
      className={className}
      x={x}
      y={y}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      {ICONS[name]}
    </svg>
  );
}

/** Pássaro com asa animada (usado voando entre as ilhas). */
export function FlyingBird({ delay = 0, className }: { delay?: number; className?: string }) {
  return (
    <svg
      className={className}
      width="20"
      height="20"
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 29 4 23l2 10-4 7 12-3Z" fill="#4fa9dd" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <circle cx="24" cy="29" r="12" fill="#6fd0ff" stroke={INK} strokeWidth="3" />
      <g className="bird-wing" style={{ animationDelay: `${delay}s` }}>
        <path d="M17 28c4-2 9-1 12 3-4 4-10 4-13 0-1-1-1-2 1-3Z" fill="#4fa9dd" />
      </g>
      <circle cx="33" cy="18" r="8" fill="#6fd0ff" stroke={INK} strokeWidth="3" />
      <path d="M40 16l6 2.5L40 22Z" fill="#ffd45c" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <circle cx="35" cy="16" r="2.2" fill={INK} />
    </svg>
  );
}
