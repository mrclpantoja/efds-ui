import { format, getMessages } from '../core/config';
import { emit } from '../core/dom';
import { bindAll, type Behavior } from '../core/registry';
import { clampPercent } from '../image/compare-logic';

/**
 * Comparação antes e depois (`[data-eds-image-compare]`): um `<input type="range">` nativo sobre
 * as duas imagens. O JS só marca `data-ready` (as imagens se empilham), copia o valor para
 * `--_compare` (0 a 100, a posição da alça: a parcela do "antes", que fica do lado do início) e
 * escreve `aria-valuetext` ("Antes 60%, depois 40%").
 * Sem JS as duas imagens ficam lado a lado. Rótulos por `data-eds-before` e `data-eds-after`.
 * Evento (no contêiner): `eds:compare-change` `{ value }`.
 */
export const imageCompareBehavior: Behavior = {
  name: 'image-compare',
  selector: '[data-eds-image-compare]',
  bind(root) {
    const range = root.querySelector<HTMLInputElement>('input.eds-image-compare-range');
    if (!range) return;
    const ac = new AbortController();
    const addedLabel = !range.hasAttribute('aria-label') && !range.hasAttribute('aria-labelledby');
    if (addedLabel) range.setAttribute('aria-label', getMessages().compareLabel);

    const sync = (notify: boolean) => {
      const value = clampPercent(Number(range.value));
      root.style.setProperty('--_compare', String(value));
      range.setAttribute(
        'aria-valuetext',
        format(getMessages().compareValue, { before: value, after: 100 - value }),
      );
      if (notify) emit(root, 'compare-change', { value });
    };

    root.setAttribute('data-ready', '');
    sync(false);
    range.addEventListener('input', () => sync(true), { signal: ac.signal });
    range.addEventListener('change', () => sync(false), { signal: ac.signal });

    return () => {
      ac.abort();
      root.removeAttribute('data-ready');
      root.style.removeProperty('--_compare');
      range.removeAttribute('aria-valuetext');
      if (addedLabel) range.removeAttribute('aria-label');
    };
  },
};

export function initImageCompare(root: ParentNode = document): () => void {
  return bindAll(root, [imageCompareBehavior]);
}
