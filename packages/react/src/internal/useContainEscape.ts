import { useEffect, type KeyboardEvent, type RefObject } from 'react';
import { containLooseEscape } from '@efds-ui/behavior/internal';

/**
 * Esc dentro de um `<dialog>` não chega a quem ouve no `document` (painel de outra biblioteca por
 * baixo). Devolve o `onKeyDown` do diálogo: é um evento do React de propósito, porque um ouvinte
 * nativo no diálogo tiraria o Esc dos controles de dentro, que o React trata na raiz.
 */
export function useContainEscape(
  ref: RefObject<HTMLDialogElement | null>,
  onKeyDown?: (event: KeyboardEvent<HTMLDialogElement>) => void,
): (event: KeyboardEvent<HTMLDialogElement>) => void {
  useEffect(() => containLooseEscape(() => ref.current), [ref]);
  return (event) => {
    onKeyDown?.(event);
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    // Raiz do React no próprio `document` (Next.js): parar a propagação não alcança os vizinhos.
    const { nativeEvent } = event;
    if (nativeEvent.currentTarget === document) nativeEvent.stopImmediatePropagation();
  };
}
