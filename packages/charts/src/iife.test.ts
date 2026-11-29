import { describe, expect, it } from 'vitest';

describe('window.EDS.charts (IIFE)', () => {
  it('sobrevive à atribuição do behavior e expõe EDS.chart', async () => {
    delete (window as unknown as { EDS?: unknown }).EDS;
    document.body.innerHTML = '';
    await import('./iife');
    const w = window as unknown as {
      EDS?: { charts?: { createChart: unknown }; chart?: unknown; toast?: unknown };
    };
    expect(w.EDS?.charts?.createChart).toBeTypeOf('function');
    expect(w.EDS?.chart).toBeTypeOf('function');
    // O que o `var EDS = (function () {...})()` do behavior faz no escopo global.
    (0, eval)('var EDS = { toast: 1 };');
    expect(w.EDS?.toast).toBe(1);
    expect(w.EDS?.charts?.createChart).toBeTypeOf('function');
    expect(w.EDS?.chart).toBeTypeOf('function');
  });
});
