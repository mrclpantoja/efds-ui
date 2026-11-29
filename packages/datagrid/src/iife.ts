/**
 * Entrada para <script src defer>: mescla a API em `window.EDS.datagrid` (sem apagar o `EDS` do
 * `@efds-ui/behavior`, em qualquer ordem de carga) e liga os `[data-eds-datagrid]`.
 * `data-eds-manual` na tag: não liga sozinho (chame `EDS.datagrid.initDataGrids()`).
 */
import { initDataGrids } from './auto';
import * as api from './index';

export * from './index';

type Host = { EDS?: Record<string, unknown> };

/** Pendura `datagrid` em `window.EDS`; se o behavior carregar depois, reaplica na atribuição. */
function install(): void {
  const w = window as unknown as Host;
  const descriptor = Object.getOwnPropertyDescriptor(window, 'EDS');
  if (descriptor && 'value' in descriptor) {
    if (descriptor.value && typeof descriptor.value === 'object') {
      (descriptor.value as Record<string, unknown>).datagrid = api;
    }
    return;
  }
  if (descriptor) return;
  let current: Record<string, unknown> = { datagrid: api };
  Object.defineProperty(window, 'EDS', {
    configurable: true,
    enumerable: true,
    get: () => current,
    set(next: unknown) {
      current = next && typeof next === 'object' ? (next as Record<string, unknown>) : {};
      try {
        current.datagrid = api;
      } catch {
        // Objeto congelado: a grade segue em window.EDSDataGrid.
      }
    },
  });
  void w;
}

install();

const script = document.currentScript;
const manual = script instanceof HTMLScriptElement && script.hasAttribute('data-eds-manual');
if (!manual) {
  const start = () => {
    initDataGrids(document);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
}
