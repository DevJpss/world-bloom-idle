/**
 * Efeitos sonoros procedurais (Web Audio API) — sem arquivos externos.
 * O contexto só é criado/retomado dentro de um gesto do usuário (clique),
 * então funciona com as políticas de autoplay dos navegadores.
 */

export type SfxName =
  | 'click'
  | 'buy'
  | 'upgrade'
  | 'milestone'
  | 'achievement'
  | 'stage'
  | 'prestige'
  | 'orb'
  | 'wish';

let ctx: AudioContext | null = null;
let muted = false;
/** Volume geral dos efeitos (0 a 1); multiplica o volume de cada tom. */
let volume = 1;

export function setSfxMuted(value: boolean): void {
  muted = value;
}

/** Ajusta o volume geral dos efeitos (0 a 1; valores fora da faixa são limitados). */
export function setSfxVolume(value: number): void {
  volume = Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 1;
}

/** Compartilha o AudioContext com a trilha sonora (ui/music.ts). */
export function getAudioContext(): AudioContext | null {
  return getContext();
}

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      ctx = new Ctor();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
  return ctx;
}

function tone(
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType,
  level: number,
  endFreq?: number,
): void {
  const audio = getContext();
  if (!audio) return;
  try {
    const now = audio.currentTime + startOffset;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, level * volume), now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  } catch {
    // áudio indisponível: ignora silenciosamente
  }
}

export function playSfx(name: SfxName): void {
  if (muted || volume <= 0) return;
  switch (name) {
    case 'click': {
      const base = 520 + Math.random() * 140;
      tone(base, 0, 0.09, 'sine', 0.06, base * 1.35);
      break;
    }
    case 'buy': {
      tone(523.25, 0, 0.1, 'triangle', 0.08);
      tone(659.25, 0.07, 0.14, 'triangle', 0.07);
      break;
    }
    case 'upgrade': {
      tone(587.33, 0, 0.1, 'triangle', 0.08);
      tone(783.99, 0.08, 0.12, 'triangle', 0.07);
      tone(987.77, 0.16, 0.18, 'triangle', 0.06);
      break;
    }
    case 'milestone': {
      tone(659.25, 0, 0.11, 'triangle', 0.08);
      tone(880, 0.09, 0.14, 'triangle', 0.07);
      tone(1174.66, 0.18, 0.22, 'triangle', 0.06);
      break;
    }
    case 'achievement': {
      tone(523.25, 0, 0.12, 'square', 0.035);
      tone(659.25, 0.1, 0.12, 'square', 0.035);
      tone(783.99, 0.2, 0.12, 'square', 0.035);
      tone(1046.5, 0.3, 0.3, 'triangle', 0.07);
      break;
    }
    case 'stage': {
      tone(392, 0, 0.5, 'sine', 0.07);
      tone(523.25, 0.08, 0.5, 'sine', 0.07);
      tone(659.25, 0.16, 0.55, 'sine', 0.07);
      tone(783.99, 0.24, 0.7, 'sine', 0.06);
      break;
    }
    case 'prestige': {
      tone(196, 0, 0.9, 'sine', 0.08, 392);
      tone(523.25, 0.35, 0.5, 'sine', 0.07);
      tone(783.99, 0.45, 0.6, 'sine', 0.07);
      tone(1046.5, 0.55, 0.8, 'sine', 0.06);
      break;
    }
    case 'orb': {
      // sininho suave quando um Orbe de Desejo entra na cena (chama a atenção sem assustar)
      tone(1046.5, 0, 0.22, 'sine', 0.045);
      tone(1318.51, 0.11, 0.3, 'sine', 0.04);
      break;
    }
    case 'wish': {
      // arpejo cintilante ao coletar o orbe
      tone(659.25, 0, 0.16, 'triangle', 0.07);
      tone(830.61, 0.07, 0.16, 'triangle', 0.065);
      tone(987.77, 0.14, 0.18, 'triangle', 0.06);
      tone(1318.51, 0.21, 0.34, 'triangle', 0.065);
      tone(1975.53, 0.3, 0.36, 'sine', 0.035);
      break;
    }
  }
}
