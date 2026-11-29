/**
 * Entrada para <script src defer>: mescla a API em `window.EDS.charts` e `window.EDS.chart(el)` (sem apagar o
 * `EDS` do `@efds-ui/behavior`, em qualquer ordem de carga) e liga os `[data-eds-chart]`.
 * `data-eds-manual` na tag: não liga sozinho (chame `EDS.charts.initCharts()`).
 */
import { initCharts } from './auto';
import * as api from './index';

export * from './index';

function attach(target: Record<string, unknown>): void {
  target.charts = api;
  target.chart = api.chart;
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
        // Objeto congelado: a API segue em window.EDSCharts.
      }
    },
  });
}

install();

const script = document.currentScript;
const manual = script instanceof HTMLScriptElement && script.hasAttribute('data-eds-manual');
if (!manual) {
  const start = () => {
    initCharts(document);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
}
