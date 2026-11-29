/**
 * Entrada para <script src defer> (`eds-behavior-debug.js`): pendura `EDS.debug` e
 * `EDS.watchDebug` em `window.EDS` (sem apagar o `EDS` do behavior, em qualquer ordem de carga) e
 * varre a página quando ela termina de carregar. Só para desenvolvimento.
 * Na tag: `data-eds-debug="watch"` continua varrendo a cada mudança no DOM; `data-eds-manual` não varre
 * sozinho (chame `EDS.debug()`).
 */
import { debug, watchDebug } from './debug/debug';

export { debug, watchDebug };

function attach(target: Record<string, unknown>): void {
  target.debug = debug;
  target.watchDebug = watchDebug;
}

/** Pendura a API em `window.EDS`; se o behavior carregar depois, reaplica na atribuição. */
function install(): void {
  const descriptor = Object.getOwnPropertyDescriptor(window, 'EDS');
  if (descriptor && 'value' in descriptor) {
    if (descriptor.value && typeof descriptor.value === 'object') {
      attach(descriptor.value as Record<string, unknown>);
    }
    return;
  }
  if (descriptor) return;
  let current: Record<string, unknown> = {};
  attach(current);
  Object.defineProperty(window, 'EDS', {
    configurable: true,
    enumerable: true,
    get: () => current,
    set(next: unknown) {
      current = next && typeof next === 'object' ? (next as Record<string, unknown>) : {};
      try {
        attach(current);
      } catch {
        // Objeto congelado: a API segue em window.EDSDebug.
      }
    },
  });
}

install();

const script = document.currentScript;
const manual = script instanceof HTMLScriptElement && script.hasAttribute('data-eds-manual');
if (!manual) {
  // Depois do auto-init do behavior (também no DOMContentLoaded), para ver o DOM já montado.
  const start = () => {
    setTimeout(() => {
      if (script?.getAttribute('data-eds-debug') === 'watch') watchDebug(document);
      else debug(document);
    }, 0);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
}
