import { describe, expect, it } from 'vitest';
import { normalizeMusicVolume, shouldPlayMusic } from './music';

describe('música (music.ts) — regras puras', () => {
  const base = { enabled: true, unlocked: true, hidden: false, volume: 1 };

  it('só toca com preferência ligada, gesto do usuário, aba visível e volume > 0', () => {
    expect(shouldPlayMusic(base)).toBe(true);
    expect(shouldPlayMusic({ ...base, enabled: false })).toBe(false);
    expect(shouldPlayMusic({ ...base, unlocked: false })).toBe(false);
    expect(shouldPlayMusic({ ...base, hidden: true })).toBe(false);
    expect(shouldPlayMusic({ ...base, volume: 0 })).toBe(false);
  });

  it('normaliza o volume geral para 0..1 (lixo vira 1)', () => {
    expect(normalizeMusicVolume(0.4)).toBe(0.4);
    expect(normalizeMusicVolume(-3)).toBe(0);
    expect(normalizeMusicVolume(9)).toBe(1);
    expect(normalizeMusicVolume(Number.NaN)).toBe(1);
    expect(normalizeMusicVolume(Number.POSITIVE_INFINITY)).toBe(1);
  });
});
