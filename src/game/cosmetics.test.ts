import { describe, expect, it } from 'vitest';
import {
  COSMETICS,
  getCosmeticDef,
  getUnlockedCosmetics,
  resolveEquippedCosmetic,
  sanitizeCosmeticId,
} from './cosmetics';

const progress = (lifetimeEssence: number, prestigeCount = 0) => ({ lifetimeEssence, prestigeCount });

describe('cosméticos do planeta (skins e acessórios)', () => {
  it('sempre há o visual natural e a cartola disponíveis desde o início', () => {
    const unlocked = getUnlockedCosmetics(progress(0)).map((c) => c.id);
    expect(unlocked).toEqual(['none', 'hat']);
    expect(new Set(COSMETICS.map((c) => c.id)).size).toBe(COSMETICS.length);
  });

  it('desbloqueia pelo progresso vitalício (não some no Renascer) e pela contagem de Renasceres', () => {
    expect(getUnlockedCosmetics(progress(999)).map((c) => c.id)).toEqual(['none', 'hat']);
    expect(getUnlockedCosmetics(progress(1000)).map((c) => c.id)).toContain('flower');
    expect(getUnlockedCosmetics(progress(1000)).map((c) => c.id)).not.toContain('bow');
    expect(getUnlockedCosmetics(progress(100_000)).map((c) => c.id)).toContain('bow');
    expect(getUnlockedCosmetics(progress(99_999)).map((c) => c.id)).not.toContain('bow');
    expect(getUnlockedCosmetics(progress(10_000_000)).map((c) => c.id)).toContain('shades');
    expect(getUnlockedCosmetics(progress(100_000_000_000)).map((c) => c.id)).toContain('halo');
    expect(getUnlockedCosmetics(progress(1e24)).map((c) => c.id)).toContain('helmet');
    expect(getUnlockedCosmetics(progress(1e24)).map((c) => c.id)).not.toContain('flowercrown');
    expect(getUnlockedCosmetics(progress(1e36)).map((c) => c.id)).toContain('flowercrown');

    // a coroa exige Renascer (independente da essência)
    expect(getUnlockedCosmetics(progress(1e24, 0)).map((c) => c.id)).not.toContain('crown');
    expect(getUnlockedCosmetics(progress(0, 1)).map((c) => c.id)).toContain('crown');
    // cachecol exige 5 Renasceres
    expect(getUnlockedCosmetics(progress(0, 4)).map((c) => c.id)).not.toContain('scarf');
    expect(getUnlockedCosmetics(progress(0, 5)).map((c) => c.id)).toContain('scarf');
    expect(getUnlockedCosmetics(progress(1e24, 4)).map((c) => c.id)).not.toContain('flowercrown');

    // com tudo desbloqueado, aparecem todos os cosméticos
    expect(getUnlockedCosmetics(progress(1e36, 5))).toHaveLength(COSMETICS.length);
  });

  it('sanitiza a escolha salva: id inválido vira "none"; cosmético bloqueado não é equipado', () => {
    expect(sanitizeCosmeticId('hat')).toBe('hat');
    expect(sanitizeCosmeticId('crown')).toBe('crown');
    expect(sanitizeCosmeticId('guarda-chuva')).toBe('none');
    expect(sanitizeCosmeticId(null)).toBe('none');
    expect(sanitizeCosmeticId(42)).toBe('none');
    expect(getCosmeticDef('nada').id).toBe('none');

    expect(resolveEquippedCosmetic('hat', progress(0))).toBe('hat');
    expect(resolveEquippedCosmetic('crown', progress(0, 0))).toBe('none');
    expect(resolveEquippedCosmetic('crown', progress(0, 1))).toBe('crown');
    expect(resolveEquippedCosmetic('helmet', progress(1e23, 1))).toBe('none');
    expect(resolveEquippedCosmetic('helmet', progress(1e24, 1))).toBe('helmet');
    expect(resolveEquippedCosmetic('???', progress(1e24, 1))).toBe('none');
    expect(resolveEquippedCosmetic('scarf', progress(0, 4))).toBe('none');
    expect(resolveEquippedCosmetic('scarf', progress(0, 5))).toBe('scarf');
    expect(resolveEquippedCosmetic('flowercrown', progress(1e35, 9))).toBe('none');
    expect(resolveEquippedCosmetic('flowercrown', progress(1e36, 9))).toBe('flowercrown');
  });
});
