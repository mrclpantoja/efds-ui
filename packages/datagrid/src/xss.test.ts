import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { findInjections, XSS_TEXTS } from '../../behavior/src/test-utils/xss';
import { createDataGrid } from './grid';
import type { DataGrid, DataGridOptions } from './types';

/** Segurança: célula, cabeçalho, grupo, total e visão mostram o dado como texto. */
const win = window as unknown as { __xss?: number };
let host: HTMLElement;
let grid: DataGrid | null = null;

const clean = () => {
  expect(findInjections(document)).toEqual([]);
  expect(win.__xss).toBeUndefined();
};
const norm = (value: string | null | undefined) => (value ?? '').replace(/\s+/g, ' ').trim();
const shows = (text: string) => expect(norm(document.body.textContent)).toContain(norm(text));
function mount(text: string, options: Partial<DataGridOptions> = {}): DataGrid {
  grid = createDataGrid(host, {
    label: text,
    columns: [
      { key: 'nome', label: text, editable: true },
      {
        key: 'tipo',
        label: 'Tipo',
        editor: 'select',
        editable: true,
        options: [{ value: text, label: text }],
      },
      {
        key: 'valor',
        label: 'Valor',
        type: 'number',
        aggregate: 'sum',
        aggregateFormat: () => text,
      },
    ],
    data: [
      { id: text, nome: text, tipo: text, valor: 1 },
      { id: 2, nome: 'b', tipo: 'c', valor: 2 },
    ],
    selectable: true,
    ...options,
  });
  return grid;
}

beforeEach(() => {
  localStorage.clear();
  host = document.createElement('div');
  document.body.append(host);
});
afterEach(() => {
  grid?.destroy();
  grid = null;
  document.body.innerHTML = '';
  localStorage.clear();
  delete win.__xss;
});

describe.each(XSS_TEXTS)('%s', (text) => {
  it('célula, cabeçalho, total e ação em lote', () => {
    mount(text, { totals: true, bulkActions: [{ id: text, label: text }] });
    grid?.setSelection([text]);
    shows(text);
    clean();
  });

  it('linha de grupo', () => {
    mount(text, { groupBy: ['tipo'] });
    shows(text);
    clean();
  });

  it('visão salva no navegador', () => {
    mount(text, { views: { storageKey: 'x' } });
    // O nome da visão tem limite de 60 caracteres.
    const name = text.slice(0, 60).trim();
    expect(grid?.saveView(name)).toBe(true);
    (host.querySelector('.eds-datagrid-views-btn') as HTMLButtonElement).click();
    const pop = host.querySelector<HTMLElement>('.eds-datagrid-pop') as HTMLElement;
    expect(norm(pop.textContent)).toContain(norm(name));
    clean();
  });
});
