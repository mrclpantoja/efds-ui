/**
 * Liga `[data-eds-datagrid]` no HTML. Colunas e linhas vêm de um `<script type="application/json">`
 * dentro do elemento (`{ "columns": [...], "rows": [...] }`) ou, no modo remoto, `data-eds-source`
 * traz a URL e o JSON só as colunas. Atributos: `data-eds-label`, `-selectable`, `-row-id`,
 * `-page-size`, `-export` (formatos separados por vírgula), `-preferences` (chave do localStorage),
 * `-toolbar="false"`.
 */
import { createDataGrid } from './grid';
import type { DataGrid, DataGridColumn, DataGridOptions, DataGridRow } from './types';

const instances = new WeakMap<Element, DataGrid>();

const flag = (el: HTMLElement, name: string, fallback: boolean): boolean => {
  const value = el.getAttribute(name);
  if (value === null) return fallback;
  return value !== 'false' && value !== 'off';
};

interface Payload {
  columns?: DataGridColumn[];
  rows?: DataGridRow[];
}

function readPayload(el: HTMLElement): Payload {
  const script = el.querySelector<HTMLScriptElement>('script[type="application/json"]');
  if (!script?.textContent) return {};
  try {
    const parsed = JSON.parse(script.textContent) as unknown;
    return Array.isArray(parsed) ? { rows: parsed as DataGridRow[] } : (parsed as Payload);
  } catch {
    return {};
  }
}

/** Cria a grade de um elemento (ou devolve a que já existe). */
export function initDataGrid(el: HTMLElement, overrides: Partial<DataGridOptions> = {}): DataGrid {
  const existing = instances.get(el);
  if (existing) return existing;
  const payload = readPayload(el);
  const source = el.getAttribute('data-eds-source');
  const size = Number(el.getAttribute('data-eds-page-size'));
  const formats = (el.getAttribute('data-eds-export') ?? '')
    .split(',')
    .map((f) => f.trim())
    .filter((f): f is 'csv' | 'json' | 'xlsx' | 'pdf' =>
      ['csv', 'json', 'xlsx', 'pdf'].includes(f),
    );
  const options: DataGridOptions = {
    columns: payload.columns ?? [],
    data: source ? undefined : (payload.rows ?? []),
    source: source ?? undefined,
    pageSize: size > 0 ? size : undefined,
    rowId: el.getAttribute('data-eds-row-id') ?? undefined,
    label: el.getAttribute('data-eds-label') ?? undefined,
    selectable: flag(el, 'data-eds-selectable', false),
    toolbar: flag(el, 'data-eds-toolbar', true),
    exportFormats: formats.length > 0 ? formats : undefined,
    preferencesKey: el.getAttribute('data-eds-preferences') ?? undefined,
    ...overrides,
  };
  const grid = createDataGrid(el, options);
  instances.set(el, grid);
  return grid;
}

/** Liga todos os `[data-eds-datagrid]` ainda sem grade dentro de `root`. */
export function initDataGrids(root: ParentNode = document): DataGrid[] {
  const out: DataGrid[] = [];
  for (const el of root.querySelectorAll<HTMLElement>('[data-eds-datagrid]')) {
    if (el.hasAttribute('data-eds-datagrid-ready')) continue;
    out.push(initDataGrid(el));
  }
  return out;
}

/** A grade já ligada ao elemento, se houver. */
export function getDataGrid(el: Element): DataGrid | undefined {
  return instances.get(el);
}

export function forgetDataGrid(el: Element): void {
  instances.delete(el);
}
