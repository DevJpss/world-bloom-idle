// Utilitários puros de foco para modais acessíveis por teclado.
export const MODAL_FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Índice do próximo elemento focável ao apertar Tab/Shift+Tab dentro de um modal.
 * - `count <= 0` → -1 (nada focável).
 * - foco fora do modal (`current < 0`) → primeiro (Tab) ou último (Shift+Tab).
 * - dá a volta nas pontas (último → primeiro, primeiro → último).
 */
export function nextFocusIndex(current: number, count: number, shift: boolean): number {
  if (count <= 0) return -1;
  if (current < 0 || current >= count) return shift ? count - 1 : 0;
  return shift ? (current - 1 + count) % count : (current + 1) % count;
}
