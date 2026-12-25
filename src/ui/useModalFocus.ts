import { useEffect, useRef } from 'react';
import { MODAL_FOCUSABLE_SELECTOR, nextFocusIndex } from './modalFocus';

/**
 * Prende o foco do teclado dentro de um modal:
 * - ao abrir, foca o elemento com `data-autofocus` (ou o primeiro focável);
 * - Tab/Shift+Tab circulam pelos controles do modal, sem escapar para o HUD/loja atrás;
 * - ao fechar, devolve o foco ao elemento que abriu o modal (se ainda existir).
 *
 * Ligue o ref devolvido no elemento `role="dialog"` e dê `tabIndex={-1}` nele
 * para servir de fallback quando não há nenhum controle focável.
 */
export function useModalFocus<T extends HTMLElement>() {
  const containerRef = useRef<T>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const focusable = () =>
      Array.from(container.querySelectorAll<HTMLElement>(MODAL_FOCUSABLE_SELECTOR)).filter(
        (el) =>
          el.getAttribute('aria-hidden') !== 'true' &&
          (el.offsetWidth > 0 || el.offsetHeight > 0 || el.getClientRects().length > 0),
      );

    const initial =
      container.querySelector<HTMLElement>('[data-autofocus]') ?? focusable()[0] ?? container;
    initial.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const items = focusable();
      if (items.length === 0) {
        event.preventDefault();
        container.focus({ preventScroll: true });
        return;
      }
      const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const currentIndex = active ? items.indexOf(active) : -1;
      const next = items[nextFocusIndex(currentIndex, items.length, event.shiftKey)];
      if (next) {
        event.preventDefault();
        next.focus({ preventScroll: true });
      }
    };

    container.addEventListener('keydown', onKeyDown);
    return () => {
      container.removeEventListener('keydown', onKeyDown);
      if (previouslyFocused?.isConnected) previouslyFocused.focus({ preventScroll: true });
    };
  }, []);

  return containerRef;
}
