import calmWebm from '../assets/audio/jardim-estelar.webm';
import calmMp3 from '../assets/audio/jardim-estelar.mp3';
import pulseWebm from '../assets/audio/pulso-do-jardim.webm';
import pulseMp3 from '../assets/audio/pulso-do-jardim.mp3';
import { getAudioContext } from './sfx';

/**
 * Trilha sonora do World Bloom Idle (Web Audio, loop sem costura).
 *
 * As duas músicas vieram do projeto irmão Ponto Cego (geradas por código em
 * `tools/audio/gen_audio.py` — `music_menu` e `music_range`), recodificadas para WebM/Opus
 * (principal) e MP3 (fallback):
 *  - `jardim-estelar` (calma): pads Am9→Fmaj7→Dm9→Em7, sinos esparsos e pulso grave suave;
 *  - `pulso-do-jardim` (pulso): mais rítmica (96 BPM), entra em crossfade quando há Frenesi ou
 *    evento cósmico ativo (buffTime > 0) e volta para a calma quando o buff termina.
 *
 * Política de autoplay: só começa depois de um gesto do usuário (`unlockMusic` em pointerdown/
 * keydown), com a aba visível, a preferência "Música" ligada e o volume geral > 0. Pausa
 * (fade-out) quando a aba fica oculta. `data-music` no <html> reflete o estado (útil p/ QA/CSS).
 */
export type MusicMood = 'calm' | 'pulse';

type Track = { key: MusicMood; sources: [string, string] };

const TRACKS: Track[] = [
  { key: 'calm', sources: [calmWebm, calmMp3] },
  { key: 'pulse', sources: [pulseWebm, pulseMp3] },
];

/** Condição pura para a música estar tocando (testada em music.test.ts). */
export function shouldPlayMusic(opts: {
  enabled: boolean;
  unlocked: boolean;
  hidden: boolean;
  volume: number;
}): boolean {
  return opts.enabled && opts.unlocked && !opts.hidden && opts.volume > 0;
}

/** Volume geral (0..1) aplicado à trilha; valores inválidos viram 1. */
export function normalizeMusicVolume(value: number): number {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 1;
}

/** Mixagem relativa: a trilha fica por trás dos efeitos sonoros. */
const MUSIC_MIX = 0.55;
const PULSE_MIX = 0.95;
const FADE_IN = 0.9;
const FADE_OUT = 0.45;

let enabled = false;
let unlocked = false;
let hidden = typeof document !== 'undefined' ? document.visibilityState === 'hidden' : false;
let volume = 1;
let mood: MusicMood = 'calm';

let master: GainNode | null = null;
const buffers: Partial<Record<MusicMood, AudioBuffer>> = {};
const players: Partial<Record<MusicMood, { src: AudioBufferSourceNode; gain: GainNode }>> = {};
let loading = false;
let stopTimer: number | null = null;

function setAttr(value: 'off' | MusicMood): void {
  try {
    if (typeof document !== 'undefined') document.documentElement.dataset.music = value;
  } catch {
    // DOM indisponível: ignora
  }
}

setAttr('off');

function trackMix(key: MusicMood): number {
  return key === 'pulse' ? PULSE_MIX : 1;
}

function applyMood(instant = false): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  for (const t of TRACKS) {
    const p = players[t.key];
    if (!p) continue;
    const target = t.key === mood ? trackMix(t.key) : 0;
    try {
      p.gain.gain.cancelScheduledValues(ctx.currentTime);
      p.gain.gain.setTargetAtTime(target, ctx.currentTime, instant ? 0.05 : 0.9);
    } catch {
      p.gain.gain.value = target;
    }
  }
}

async function decodeTrack(ctx: AudioContext, track: Track): Promise<AudioBuffer | null> {
  for (const url of track.sources) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const arr = await res.arrayBuffer();
      const buf = await ctx.decodeAudioData(arr);
      if (buf && buf.duration > 0) return buf;
    } catch {
      // formato recusado (ex.: Opus em navegador antigo): tenta o próximo (MP3)
    }
  }
  return null;
}

function cleanup(): void {
  for (const t of TRACKS) {
    const p = players[t.key];
    if (!p) continue;
    try {
      p.src.stop();
    } catch {
      // já parado
    }
    try {
      p.src.disconnect();
      p.gain.disconnect();
    } catch {
      // ignora
    }
    delete players[t.key];
  }
  if (master) {
    try {
      master.disconnect();
    } catch {
      // ignora
    }
    master = null;
  }
  stopTimer = null;
  setAttr('off');
}

function stop(immediate = false): void {
  if (!master) {
    setAttr('off');
    return;
  }
  const ctx = getAudioContext();
  if (ctx) {
    try {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0.0001, ctx.currentTime, immediate ? 0.04 : FADE_OUT / 3);
    } catch {
      master.gain.value = 0.0001;
    }
  }
  setAttr('off');
  if (stopTimer != null) window.clearTimeout(stopTimer);
  stopTimer = window.setTimeout(() => cleanup(), immediate ? 90 : 700);
}

async function start(): Promise<void> {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (stopTimer != null) {
    window.clearTimeout(stopTimer);
    stopTimer = null;
  }
  if (!master) {
    if (loading) return;
    master = ctx.createGain();
    master.gain.value = 0.0001;
    master.connect(ctx.destination);
    loading = true;
    try {
      for (const t of TRACKS) {
        if (!buffers[t.key]) {
          const buf = await decodeTrack(ctx, t);
          if (buf) buffers[t.key] = buf;
        }
      }
    } finally {
      loading = false;
    }
    // a preferência pode ter mudado durante o decode (aba oculta, música desligada...)
    if (!shouldPlayMusic({ enabled, unlocked, hidden, volume }) || !master) {
      cleanup();
      return;
    }
    // nenhum formato decodificou (navegador sem WebM/Opus e sem MP3): desiste em silêncio
    if (!buffers.calm && !buffers.pulse) {
      cleanup();
      return;
    }
    const startAt = ctx.currentTime + 0.08;
    for (const t of TRACKS) {
      const buf = buffers[t.key];
      if (!buf) continue;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const g = ctx.createGain();
      g.gain.value = t.key === mood ? trackMix(t.key) : 0;
      src.connect(g);
      g.connect(master);
      try {
        src.start(startAt);
      } catch {
        // contexto fechado: ignora
      }
      players[t.key] = { src, gain: g };
    }
  }
  if (!master) {
    setAttr('off');
    return;
  }
  const target = MUSIC_MIX * volume;
  try {
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(target, ctx.currentTime, FADE_IN / 3);
  } catch {
    master.gain.value = target;
  }
  applyMood(true);
  setAttr(mood);
}

function sync(): void {
  if (shouldPlayMusic({ enabled, unlocked, hidden, volume })) void start();
  else stop();
}

/** Liga/desliga a música nas Configurações. */
export function setMusicEnabled(value: boolean): void {
  if (enabled === value) return;
  enabled = value;
  sync();
}

/** Volume geral (o mesmo slider dos efeitos): 0 pausa a trilha. */
export function setMusicVolume(value: number): void {
  const next = normalizeMusicVolume(value);
  if (next === volume) return;
  volume = next;
  sync();
}

/** Aba oculta pausa a trilha; ao voltar, retoma se estiver tudo ligado. */
export function setMusicHidden(value: boolean): void {
  if (hidden === value) return;
  hidden = value;
  sync();
}

/** Primeiro gesto do usuário destrava o AudioContext (política de autoplay dos navegadores). */
export function unlockMusic(): void {
  if (unlocked) return;
  unlocked = true;
  sync();
}

/** Trilha calma (padrão) ou pulso (Frenesi/evento cósmico ativo), em crossfade. */
export function setMusicMood(next: MusicMood): void {
  if (mood === next) return;
  mood = next;
  applyMood();
  if (master) setAttr(mood);
}

/** Estado interno para QA/testes (não usado pela UI). */
export function getMusicDebugState(): {
  enabled: boolean;
  unlocked: boolean;
  hidden: boolean;
  volume: number;
  mood: MusicMood;
  loaded: MusicMood[];
  playing: MusicMood[];
} {
  return {
    enabled,
    unlocked,
    hidden,
    volume,
    mood,
    loaded: TRACKS.filter((t) => !!buffers[t.key]).map((t) => t.key),
    playing: TRACKS.filter((t) => !!players[t.key]).map((t) => t.key),
  };
}
