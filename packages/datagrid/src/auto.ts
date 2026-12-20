/**
 * Liga `[data-eds-datagrid]` no HTML. Colunas e linhas vêm de um `<script type="application/json">`
 * dentro do elemento (`{ "columns": [...], "rows": [...] }`) ou, no modo remoto, `data-eds-source`
 * traz a URL e o JSON só as colunas. Atributos: `data-eds-label`, `-selectable`, `-row-id`,
 * `-page-size`, `-export` (formatos separados por vírgula), `-preferences` (chave do localStorage),
 * `-toolbar="false"`, `-group-by` (colunas separadas por vírgula), `-groups-collapsed`, `-groupable`,
 * `-totals`, `-export-totals`, `-filter-chips`, `-edit-mode="row"`, `-select-all-results`, `-add-row`
 * (botão "Nova linha"), `-views="chave"` (visões salvas no navegador), `-views-include` (partes:
 * `search,filters,sort,group,columns`) e `-views-initial`. Ações em lote vão no JSON
 * (`"bulkActions": [{ "id", "label", "tone" }]`) e visões fixas em `"views": { "presets": [...] }`.
 */
import { createDataGrid } from './grid';
import type { ViewPart, ViewsConfig } from '@efds-ui/behavior/export';
import type {
  DataGrid,
  DataGridBulkAction,
  DataGridColumn,
  DataGridOptions,
  DataGridRow,
} from './types';

const instances = new WeakMap<Element, DataGrid>();

const flag = (el: HTMLElement, name: string, fallback: boolean): boolean => {
  const value = el.getAttribute(name);
  if (value === null) return fallback;
  return value !== 'false' && value !== 'off';
};

interface Payload {
  columns?: DataGridColumn[];
  rows?: DataGridRow[];
  bulkActions?: DataGridBulkAction[];
  views?: ViewsConfig;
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
  const groupBy = (el.getAttribute('data-eds-group-by') ?? '')
    .split(',')
    .map((k) => k.trim())
    .filter((k) => k !== '');
  const viewsKey = el.getAttribute('data-eds-views');
  const viewParts = (el.getAttribute('data-eds-views-include') ?? '')
    .split(',')
    .map((p) => p.trim())
    .filter((p): p is ViewPart => ['search', 'filters', 'sort', 'group', 'columns'].includes(p));
  const views: ViewsConfig | undefined =
    viewsKey || payload.views
      ? {
          ...payload.views,
          storageKey: viewsKey || payload.views?.storageKey,
          include: viewParts.length > 0 ? viewParts : payload.views?.include,
          initial: el.getAttribute('data-eds-views-initial') ?? payload.views?.initial,
        }
      : undefined;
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
    groupBy: groupBy.length > 0 ? groupBy : undefined,
    groupsExpanded: !flag(el, 'data-eds-groups-collapsed', false),
    groupable: flag(el, 'data-eds-groupable', true),
    totals: flag(el, 'data-eds-totals', true),
    exportTotals: flag(el, 'data-eds-export-totals', true),
    filterChips: flag(el, 'data-eds-filter-chips', true),
    bulkActions: payload.bulkActions,
    editMode: el.getAttribute('data-eds-edit-mode') === 'row' ? 'row' : undefined,
    addRow: flag(el, 'data-eds-add-row', false),
    rowHeight: el.getAttribute('data-eds-row-height') === 'auto' ? 'auto' : undefined,
    virtualColumns: el.hasAttribute('data-eds-virtual-columns')
      ? flag(el, 'data-eds-virtual-columns', true)
      : undefined,
    views,
    selectAllResults: el.hasAttribute('data-eds-select-all-results')
      ? flag(el, 'data-eds-select-all-results', true)
      : undefined,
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
