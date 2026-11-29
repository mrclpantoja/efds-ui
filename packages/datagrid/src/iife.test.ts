import { describe, expect, it } from 'vitest';

/** Ordem de carga dos dois scripts: `var EDS = …` do behavior no escopo global. */
describe('window.EDS.datagrid (IIFE)', () => {
  it('datagrid primeiro, behavior depois: o datagrid sobrevive à atribuição do behavior', async () => {
    delete (window as unknown as { EDS?: unknown }).EDS;
    document.body.innerHTML = '';
    await import('./iife');
    const w = window as unknown as {
      EDS?: { datagrid?: { createDataGrid: unknown }; toast?: unknown };
    };
    expect(w.EDS?.datagrid?.createDataGrid).toBeTypeOf('function');
    // O que o `var EDS = (function () {...})()` do behavior faz no escopo global.
    (0, eval)('var EDS = { toast: 1 };');
    expect(w.EDS?.toast).toBe(1);
    expect(w.EDS?.datagrid?.createDataGrid).toBeTypeOf('function');
  });
});
