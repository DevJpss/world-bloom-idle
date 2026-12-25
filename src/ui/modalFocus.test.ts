import { describe, expect, it } from 'vitest';
import { MODAL_FOCUSABLE_SELECTOR, nextFocusIndex } from './modalFocus';

describe('foco em modais (teclado)', () => {
  it('Tab avança e dá a volta do último para o primeiro', () => {
    expect(nextFocusIndex(0, 3, false)).toBe(1);
    expect(nextFocusIndex(1, 3, false)).toBe(2);
    expect(nextFocusIndex(2, 3, false)).toBe(0);
  });

  it('Shift+Tab volta e dá a volta do primeiro para o último', () => {
    expect(nextFocusIndex(0, 3, true)).toBe(2);
    expect(nextFocusIndex(2, 3, true)).toBe(1);
    expect(nextFocusIndex(1, 3, true)).toBe(0);
  });

  it('com um único controle focável, o foco fica nele', () => {
    expect(nextFocusIndex(0, 1, false)).toBe(0);
    expect(nextFocusIndex(0, 1, true)).toBe(0);
  });

  it('sem controles focáveis devolve -1; foco fora do modal entra pelo começo ou pelo fim', () => {
    expect(nextFocusIndex(-1, 0, false)).toBe(-1);
    expect(nextFocusIndex(0, 0, true)).toBe(-1);
    expect(nextFocusIndex(-1, 4, false)).toBe(0);
    expect(nextFocusIndex(-1, 4, true)).toBe(3);
    // índice obsoleto (maior que a lista atual) também é tratado como fora do modal
    expect(nextFocusIndex(9, 4, false)).toBe(0);
    expect(nextFocusIndex(9, 4, true)).toBe(3);
  });

  it('seletor de focáveis ignora tabindex=-1 e inclui botões/links/inputs', () => {
    expect(MODAL_FOCUSABLE_SELECTOR).toContain('button:not([disabled])');
    expect(MODAL_FOCUSABLE_SELECTOR).toContain('a[href]');
    expect(MODAL_FOCUSABLE_SELECTOR).toContain('[tabindex]:not([tabindex="-1"])');
  });
});
