/**
 * DataGrid: grade por dados (não por DOM existente), com virtualização de linhas e o padrão APG Grid.
 * O JS só monta elementos com as classes `.eds-datagrid*` do core e grava geometria em custom
 * properties (`--_dg-*`); nenhuma cor, espaço ou raio passa por aqui.
 */
import {
  createViewsModel,
  emptyTableQuery,
  getLocale,
  isEmptyFilter,
  parseDate,
  normalizeViewName,
  parseNumber,
  pickViewState,
  sanitizeViewState,
  toTableSearchParams,
  viewMatches,
} from '@efds-ui/behavior/export';
import type {
  ExportData,
  ExportFormat,
  ExportOptions,
  ViewPart,
  ViewResult,
  ViewState,
} from '@efds-ui/behavior/export';
import {
  aggregateAll,
  aggregateName,
  allGroupPaths,
  buildGroupedView,
  buildView,
  cycleSort,
  defaultOperator,
  describeFilter,
  editText,
  formatCell,
  formatTotal,
  isNumeric,
  GROUP_SEP,
  groupKey,
  MAX_GROUP_LEVELS,
  needsValue,
  operatorsFor,
  parseEdited,
  scrollForRow,
  toConditions,
  windowRange,
} from './model';
import type { GroupOptions, ViewItem } from './model';
import {
  COLUMN_OVERSCAN,
  VIRTUAL_COLUMN_THRESHOLD,
  scrollLeftForColumn,
  visibleColumns,
} from './columns-window';
import { Heights, variablePage, variableScrollForRow, variableWindow } from './heights';
import { extendStep, nextDataRow, rangeBetween } from './range';
import { addColumns, addDefaults, addDraft, collectAddValues, tempRowId } from './row-add';
import { createViewsPanel } from './views-ui';
import type { ViewsPanel } from './views-ui';
import {
  collectIssues,
  hasIssues,
  mergeSaved,
  noIssues,
  normalizeRowErrors,
  rowDiff,
} from './row-edit';
import type { RowIssues } from './row-edit';
import {
  boxState,
  createSelection,
  groupMembers,
  headerState,
  isSelected,
  offersAll,
  replaceIds,
  resetSelection,
  selectEverything,
  selectedCount,
  setMany,
  toSelection,
  toggleOne,
} from './selection';
import { defaultTexts, fill } from './texts';
import type {
  DataGrid,
  DataGridBulkAction,
  DataGridBulkActionDetail,
  DataGridColumn,
  DataGridCopyDetail,
  DataGridEditDetail,
  DataGridRowAddDetail,
  DataGridRowEditDetail,
  DataGridSelectChangeDetail,
  DataGridSelection,
  DataGridGroupDetail,
  DataGridGroupToggleDetail,
  DataGridOptions,
  DataGridRow,
  DataGridState,
  DataGridTexts,
  FilterCondition,
  FilterOperator,
  FilterValue,
  SortCriterion,
  TableQuery,
} from './types';

const SVG = 'http://www.w3.org/2000/svg';
const FALLBACK_ROWS = 12;
const DEFAULT_WIDTH = 160;
const MIN_WIDTH = 72;
const RESIZE_STEP = 16;
/** Id interno da linha nova enquanto ela está aberta (nunca colide com o de uma linha de dados). */
const NEW_ID = '\u0000novo';

type FormatModule = { exportFile: (data: ExportData, options?: ExportOptions) => string };
const FORMAT_LOADERS: Record<ExportFormat, () => Promise<FormatModule>> = {
  csv: () => import('@efds-ui/behavior/export/csv'),
  xlsx: () => import('@efds-ui/behavior/export/xlsx'),
  json: () => import('@efds-ui/behavior/export/json'),
  pdf: () => import('@efds-ui/behavior/export/pdf'),
};

type Display = { kind: 'select' } | { kind: 'data'; def: DataGridColumn; all: number };

interface Prefs {
  order?: string[];
  hidden?: string[];
  widths?: Record<string, number>;
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  attrs: Record<string, string> = {},
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  return node;
}

function svg(className: string, paths: string[]): SVGSVGElement {
  const node = document.createElementNS(SVG, 'svg');
  node.setAttribute('viewBox', '0 0 16 16');
  node.setAttribute('aria-hidden', 'true');
  node.setAttribute('class', className);
  for (const d of paths) {
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', d);
    node.append(path);
  }
  return node;
}

const CHEVRON = 'M6 3.5 10.5 8 6 12.5';
const CLOSE_X = 'M4 4l8 8M12 4l-8 8';

let counter = 0;

export function createDataGrid(root: HTMLElement, options: DataGridOptions): DataGrid {
  const uid = `eds-dg-${++counter}`;
  const texts: DataGridTexts = { ...defaultTexts, ...options.texts };
  const locale = options.locale ?? getLocale();
  const currency = options.currency ?? 'BRL';
  const overscan = options.overscan ?? 6;
  const pageSize = Math.max(1, options.pageSize ?? 100);
  const selectable = options.selectable === true;
  const copyEnabled = options.copy !== false;
  const showPosition = options.position !== false;
  const remote = options.source !== undefined;
  const originalChildren = Array.from(root.childNodes);
  const originalClass = root.getAttribute('class');
  const rootDir = () => getComputedStyle(root).direction;

  // ---------- estado ----------
  let defs: DataGridColumn[] = [];
  const widths = new Map<string, number>();
  const hidden = new Set<string>();
  let order: string[] = [];
  let sort: SortCriterion[] = [];
  let filters: Record<string, FilterValue> = {};
  let search = '';
  const groupsOpen = options.groupsExpanded !== false;
  let groupBy: string[] = [];
  const collapsed = new Set<string>();
  /** Lista plana (grupos e linhas) quando agrupado; `null` sem agrupamento. */
  let items: ViewItem[] | null = null;
  let localTotals: Record<string, unknown> | null = null;
  let remoteTotals: Record<string, unknown> | null = null;
  /** Anúncio que substitui a contagem quando o primeiro bloco remoto chegar. */
  let pendingSay: (() => string) | null = null;
  const sel = createSelection();
  /** Ids das linhas de cada grupo (local, com `selectable`); refeito a cada `buildItems`. */
  let groupIdCache: Map<string, string[]> | null = null;
  let bulkActions: DataGridBulkAction[] = [...(options.bulkActions ?? [])];
  let bulkBusy = false;
  let bulkToken = 0;
  let bulkError: HTMLElement | null = null;
  /** Fala acrescentada à próxima anunciada (ex.: seleção limpa porque a consulta mudou). */
  let noteForNext = '';
  /** O mesmo aviso, visível ao lado da contagem até a próxima mudança de seleção. */
  let resetNote = '';
  /** "Selecionar todas" já foi oferecida em voz alta nesta seleção. */
  let offerSaid = false;
  const editRow = options.editMode === 'row';
  let rows: DataGridRow[] = [];
  let view: DataGridRow[] = [];
  const ids = new WeakMap<object, string>();
  const autoHeight = options.rowHeight === 'auto';
  const fixedRowHeight = typeof options.rowHeight === 'number' ? options.rowHeight : 0;
  let rowH = fixedRowHeight;
  // Altura variável (`rowHeight: 'auto'`): medidas por id e as posições numa árvore de Fenwick.
  const heights = new Heights();
  const measured = new Map<string, number>();
  let measuredSum = 0;
  let estimate = 0;
  let heightsView: unknown = null;
  let heightsItems: unknown = null;
  let heightsVersion = -1;
  let blocksVersion = 0;
  let heightsDirty = true;
  let lastViewportWidth = 0;
  let rowObserver: ResizeObserver | null = null;
  // Colunas virtuais: `null` = todas desenhadas.
  let colSet: Set<number> | null = null;
  let colSig = '';
  let onlyCols: Set<number> | null = null;
  let active = { row: 0, col: 0 };
  type Editor = HTMLInputElement | HTMLSelectElement;
  interface CellEdit {
    row: number;
    col: number;
    id: string;
    key: string;
    cell: HTMLElement;
    input: Editor;
    /** Texto com que o editor abriu: diz se a pessoa mudou algo quando os dados são trocados. */
    initial: string;
    done: boolean;
    saving: boolean;
    failed: boolean;
    token: number;
  }
  let editing: CellEdit | null = null;
  /** Edição por linha: o rascunho (texto por chave de coluna) vive aqui, fora do DOM. */
  let rowEdit: {
    id: string;
    base: DataGridRow;
    index: number;
    draft: Map<string, string>;
    inputs: Map<string, Editor>;
    saving: boolean;
    token: number;
    /** Linha nova (`addRow`): fica fora da vista, no topo, e ainda não existe nos dados. */
    isNew: boolean;
  } | null = null;
  /** Âncora do intervalo (Shift): o id da última linha marcada ou desmarcada sem Shift. */
  let anchorId: string | null = null;
  /** O `click` na caixa (que traz o Shift) vem antes do `change`: guarda para o `change` ler. */
  let shiftPending = false;
  /** Linha nova aberta (no cabeçalho, abaixo dos títulos). */
  let addRowEl: HTMLElement | null = null;
  let viewsPanel: ViewsPanel | null = null;
  let editSerial = 0;
  let saveTimer = 0;
  let savingShown = false;
  /** Quantas remoções de linha estão em curso: o `blur` que elas provocam não grava. */
  let rebuilding = 0;
  let deferredRefresh = false;
  let destroyed = false;
  // Remoto
  let blocks = new Map<number, DataGridRow[]>();
  const pending = new Set<number>();
  let remoteTotal: number | null = null;
  let totalKnown = true;
  let generation = 0;
  let controller: AbortController | null = null;
  let failed = false;
  let popOwner: HTMLElement | null = null;
  let popReturn: HTMLElement | null = null;
  let searchTimer = 0;
  let announceTimer = 0;
  let dragCancel: (() => void) | null = null;
  /** Linha a reativar quando o bloco 0 chegar depois de "Tentar de novo" (-1: nenhuma). */
  let restoreRow = -1;

  // ---------- esqueleto ----------
  root.replaceChildren();
  root.classList.add('eds-datagrid');
  root.setAttribute('data-eds-datagrid-ready', '');
  if (fixedRowHeight) root.style.setProperty('--eds-datagrid-row-height', `${fixedRowHeight}px`);
  if (autoHeight) root.setAttribute('data-row-height', 'auto');

  const toolbar = el('div', 'eds-datagrid-toolbar');
  const searchInput = el('input', 'eds-input eds-input-sm eds-datagrid-search', {
    type: 'search',
    'aria-label': texts.search,
    placeholder: texts.searchPlaceholder,
    autocomplete: 'off',
  });
  const countText = el('span', 'eds-datagrid-count', { 'aria-hidden': 'true' });
  const positionText = el('span', 'eds-datagrid-count eds-datagrid-position', {
    'aria-hidden': 'true',
  });
  const actions = el('div', 'eds-datagrid-actions');
  const colsButton = el('button', 'eds-button eds-button-secondary eds-button-sm', {
    type: 'button',
    'aria-haspopup': 'dialog',
    'aria-expanded': 'false',
  });
  colsButton.textContent = texts.columns;
  const groupButton = el(
    'button',
    'eds-button eds-button-secondary eds-button-sm eds-datagrid-group-btn',
    { type: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': 'false' },
  );
  groupButton.textContent = texts.group;
  groupButton.hidden = true;
  const addButton = el(
    'button',
    'eds-button eds-button-secondary eds-button-sm eds-datagrid-add-btn',
    {
      type: 'button',
    },
  );
  addButton.textContent = texts.addRow;
  const viewsButton = el(
    'button',
    'eds-button eds-button-secondary eds-button-sm eds-datagrid-views-btn',
    { type: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': 'false' },
  );
  viewsButton.textContent = texts.views;
  if (options.addRow !== true) addButton.hidden = true;
  if (options.views === undefined) viewsButton.hidden = true;
  actions.append(groupButton, colsButton, viewsButton, addButton);
  const exportButtons: HTMLButtonElement[] = [];
  for (const format of options.exportFormats ?? []) {
    const button = el('button', 'eds-button eds-button-ghost eds-button-sm', { type: 'button' });
    button.textContent = `${texts.export} ${format.toUpperCase()}`;
    button.addEventListener('click', () => {
      void exportNow(format);
    });
    exportButtons.push(button);
    actions.append(button);
  }
  toolbar.append(searchInput, countText);
  if (showPosition) toolbar.append(positionText);
  toolbar.append(actions);
  if (options.toolbar !== false) root.append(toolbar);
  const filtersBar = el('div', 'eds-datagrid-filters', {
    role: 'group',
    'aria-label': texts.activeFilters,
  });

  const viewport = el('div', 'eds-datagrid-viewport');
  const grid = el('div', 'eds-datagrid-grid', {
    role: 'grid',
    'aria-label': options.label ?? texts.label,
  });
  const head = el('div', 'eds-datagrid-head', { role: 'rowgroup' });
  const headRow = el('div', 'eds-datagrid-row eds-datagrid-head-row', {
    role: 'row',
    'aria-rowindex': '1',
  });
  head.append(headRow);
  const body = el('div', 'eds-datagrid-body', { role: 'rowgroup' });
  const foot = el('div', 'eds-datagrid-foot', { role: 'rowgroup' });
  const footRow = el('div', 'eds-datagrid-row eds-datagrid-total', { role: 'row' });
  foot.append(footRow);
  grid.append(head, body);
  const overlay = el('div', 'eds-datagrid-overlay');
  overlay.hidden = true;
  viewport.append(grid, overlay);
  const status = el('div', 'eds-visually-hidden', { role: 'status', 'aria-live': 'polite' });
  const pop = el('div', 'eds-datagrid-pop', { role: 'dialog' });
  pop.hidden = true;
  // Barra de lote: depois do viewport, oculta até haver seleção.
  const bulkBar = el('div', 'eds-table-bulk eds-datagrid-bulk', {
    role: 'group',
    'aria-label': texts.bulkLabel,
  });
  bulkBar.hidden = true;
  const bulkCount = el('p', 'eds-table-bulk-count');
  const bulkAllButton = el('button', 'eds-button eds-button-ghost eds-button-sm', {
    type: 'button',
  });
  bulkAllButton.hidden = true;
  const bulkBox = el('div', 'eds-table-bulk-actions');
  const bulkClear = el('button', 'eds-button eds-button-ghost eds-button-sm', { type: 'button' });
  bulkClear.textContent = texts.clearSelection;
  bulkBar.append(bulkCount, bulkAllButton, bulkBox, bulkClear);
  // Barra de edição: só existe com a linha (ou uma célula com erro) em edição.
  const editBar = el('div', 'eds-datagrid-edit', { role: 'group' });
  const editTitle = el('p', 'eds-datagrid-edit-title');
  const editActions = el('div', 'eds-datagrid-edit-actions');
  const editSave = el('button', 'eds-button eds-button-primary eds-button-sm', { type: 'button' });
  editSave.textContent = texts.save;
  const editCancel = el('button', 'eds-button eds-button-secondary eds-button-sm', {
    type: 'button',
  });
  editCancel.textContent = texts.cancel;
  editActions.append(editSave, editCancel);
  const editErrors = el('ul', 'eds-datagrid-edit-errors');
  const editGeneral = el('p', 'eds-error');
  editBar.append(editTitle, editActions);
  root.append(viewport, status, pop);

  if (selectable) grid.setAttribute('aria-multiselectable', 'true');

  const headCells: HTMLElement[] = [];
  const rowEls = new Map<number, HTMLElement>();

  // ---------- utilidades ----------
  const emit = <T>(name: string, detail: T, cancelable = false): boolean =>
    root.dispatchEvent(
      new CustomEvent(`eds:datagrid-${name}`, { bubbles: true, cancelable, detail }),
    );

  function announce(text: string): void {
    if (noteForNext) {
      text = `${text} ${noteForNext}`;
      noteForNext = '';
    }
    clearTimeout(announceTimer);
    announceTimer = window.setTimeout(() => {
      status.textContent = text;
    }, 60);
  }

  const viewsModel = options.views
    ? createViewsModel(options.views, (detail) => emit('view-change', detail))
    : null;

  function column(key: string): DataGridColumn | undefined {
    return defs.find((c) => c.key === key);
  }

  function shownColumns(): DataGridColumn[] {
    const list = order.map(column).filter((c): c is DataGridColumn => !!c && !hidden.has(c.key));
    return [
      ...list.filter((c) => c.pin === 'start'),
      ...list.filter((c) => !c.pin),
      ...list.filter((c) => c.pin === 'end'),
    ];
  }

  function displays(): Display[] {
    const list: Display[] = selectable ? [{ kind: 'select' }] : [];
    for (const def of shownColumns()) {
      list.push({ kind: 'data', def, all: order.indexOf(def.key) + (selectable ? 2 : 1) });
    }
    return list;
  }

  const widthOf = (def: DataGridColumn): number =>
    widths.get(def.key) ?? def.width ?? DEFAULT_WIDTH;
  const minOf = (def: DataGridColumn): number => def.minWidth ?? MIN_WIDTH;
  const selectWidth = (): number => Math.max(rowH, 44);

  function idOf(row: DataGridRow, index = -1): string {
    const known = ids.get(row);
    if (known !== undefined) return known;
    const rid = options.rowId;
    let id: string;
    if (typeof rid === 'function') id = rid(row, index);
    else if (typeof rid === 'string') id = String(row[rid]);
    else id = row.id !== undefined && row.id !== null ? String(row.id) : String(index);
    ids.set(row, id);
    return id;
  }

  /** Nome da caixa de seleção: o do autor, senão o valor da primeira coluna visível, senão a posição. */
  function rowLabelText(row: DataGridRow, index: number): string {
    if (options.rowLabel) return String(options.rowLabel(row, index) ?? '').trim();
    const first = shownColumns()[0];
    return first ? formatCell(first, row, locale, currency).trim() : '';
  }

  function rowName(row: DataGridRow, index: number): string {
    const label = rowLabelText(row, index);
    return label
      ? fill(texts.selectRowNamed, { label })
      : fill(texts.selectRow, { row: index + 1 });
  }

  /** Linhas de dados da vista filtrada (sem as linhas de grupo). */
  const dataCount = (): number => (remote ? count() : view.length);

  /** Itens da vista: linhas de dados e, com agrupamento, as linhas de grupo. */
  function count(): number {
    return remote ? (remoteTotal ?? 0) : items ? items.length : view.length;
  }

  function rowAt(i: number): DataGridRow | undefined {
    if (i < 0) return undefined;
    if (items) {
      const item = items[i];
      return item?.kind === 'row' ? item.row : undefined;
    }
    if (!remote) return view[i];
    return blocks.get(Math.floor(i / pageSize))?.[i % pageSize];
  }

  function groupAt(i: number): Extract<ViewItem, { kind: 'group' }> | undefined {
    const item = i >= 0 ? items?.[i] : undefined;
    return item?.kind === 'group' ? item : undefined;
  }

  /** Posição da linha entre as linhas de dados (sem grupos). */
  function dataIndex(i: number): number {
    const item = items?.[i];
    return item?.kind === 'row' ? item.index : i;
  }

  /** Ordem da linha entre as linhas de dados na ordem exibida (grupos não contam). */
  function rowOrdinal(i: number): number {
    if (!items) return i;
    let n = 0;
    for (let k = 0; k < i; k++) if (items[k]?.kind === 'row') n++;
    return n;
  }

  const totalsOn = (): boolean => options.totals !== false && defs.some((c) => !!c.aggregate);
  const hasFoot = (): boolean =>
    totalsOn() && count() > 0 && (remote ? remoteTotals !== null : true);
  /** Última linha navegável: a de total, quando existe, é a última. */
  const lastIndex = (): number => count() - 1 + (hasFoot() ? 1 : 0);
  const groupable = (c: DataGridColumn): boolean => c.groupable !== false;

  function loadedRows(): DataGridRow[] {
    if (!remote) return view;
    const out: DataGridRow[] = [];
    for (const key of [...blocks.keys()].sort((a, b) => a - b))
      out.push(...(blocks.get(key) ?? []));
    return out;
  }

  // ---------- medidas ----------
  function measure(): void {
    if (fixedRowHeight) {
      rowH = fixedRowHeight;
      return;
    }
    const probe = el('div', 'eds-datagrid-row eds-datagrid-probe', { 'aria-hidden': 'true' });
    body.append(probe);
    const h = probe.getBoundingClientRect().height;
    probe.remove();
    rowH = h > 0 ? h : rowH || 44;
  }

  const viewportHeight = (): number => viewport.clientHeight || rowH * FALLBACK_ROWS;
  const bodyHeight = (): number =>
    Math.max(
      0,
      viewportHeight() - rowH - (addRowEl?.isConnected ? rowH : 0) - (foot.isConnected ? rowH : 0),
    );

  /** A célula da coluna `col` da linha, achada por `data-col` (nem toda coluna precisa estar desenhada). */
  function cellOf(holder: Element | null | undefined, col: number): HTMLElement | null {
    if (!holder) return null;
    const direct = holder.children[col];
    if (direct instanceof HTMLElement && direct.dataset.col === String(col)) return direct;
    for (const child of Array.from(holder.children)) {
      if (child instanceof HTMLElement && child.dataset.col === String(col)) return child;
    }
    return null;
  }

  // ---------- altura variável ----------
  function heightKey(i: number): string | null {
    const g = groupAt(i);
    if (g) return `g:${g.path}`;
    const row = rowAt(i);
    return row ? `r:${idOf(row, i)}` : null;
  }

  const averageHeight = (): number => (measured.size > 0 ? measuredSum / measured.size : rowH);

  /** Executa `fn` e compensa a rolagem para a primeira linha visível ficar onde estava. */
  function keepAnchor(fn: () => void): void {
    const at = heights.length > 0 ? heights.indexAt(viewport.scrollTop) : -1;
    const offset = at >= 0 ? viewport.scrollTop - heights.top(at) : 0;
    fn();
    if (at < 0) return;
    const next = heights.top(Math.min(at, heights.length - 1)) + offset;
    if (Math.abs(next - viewport.scrollTop) >= 1) viewport.scrollTop = Math.max(0, next);
  }

  /** Refaz as posições se as linhas mudaram (ordem, filtro, grupos, blocos remotos). */
  function syncHeights(n: number): void {
    if (!autoHeight) return;
    if (
      !heightsDirty &&
      heights.length === n &&
      heightsView === view &&
      heightsItems === items &&
      heightsVersion === blocksVersion
    )
      return;
    estimate = averageHeight() || rowH;
    keepAnchor(() => {
      heights.reset(n, (i) => {
        const key = heightKey(i);
        return (key ? measured.get(key) : undefined) ?? estimate;
      });
    });
    heightsDirty = false;
    heightsView = view;
    heightsItems = items;
    heightsVersion = blocksVersion;
  }

  function resetMeasures(): void {
    measured.clear();
    measuredSum = 0;
    heightsDirty = true;
  }

  function placeRows(): void {
    if (!autoHeight) return;
    body.style.setProperty('--_dg-body-h', `${heights.total}px`);
    for (const [i, node] of rowEls) node.style.setProperty('--_dg-top', `${heights.top(i)}px`);
  }

  /** Mede as linhas desenhadas e corrige as posições; devolve se algo mudou. */
  function measureRendered(): boolean {
    if (!autoHeight) return false;
    const updates: [number, string, number][] = [];
    for (const [i, node] of rowEls) {
      if (node.hasAttribute('data-loading')) continue;
      const key = heightKey(i);
      if (!key) continue;
      const h = node.getBoundingClientRect().height;
      if (!(h > 0)) continue;
      const prev = measured.get(key);
      if (prev !== undefined && Math.abs(prev - h) < 0.5) continue;
      updates.push([i, key, h]);
    }
    if (updates.length === 0) return false;
    keepAnchor(() => {
      for (const [i, key, h] of updates) {
        measuredSum += h - (measured.get(key) ?? 0);
        measured.set(key, h);
        heights.set(i, h);
      }
    });
    // A média das medidas mudou muito: as linhas ainda não medidas passam a usá-la.
    const avg = averageHeight();
    if (estimate > 0 && Math.abs(avg - estimate) / estimate > 0.15) heightsDirty = true;
    placeRows();
    return true;
  }

  // ---------- colunas virtuais ----------
  const wants = (index: number, always = -1): boolean =>
    onlyCols ? onlyCols.has(index) : !colSet || colSet.has(index) || index === always;

  function displaySizes(list: Display[]): number[] {
    return list.map((d) => (d.kind === 'select' ? selectWidth() : widthOf(d.def)));
  }

  /** Recalcula as colunas desenhadas; devolve se a lista mudou. */
  function refreshCols(): boolean {
    const virtual = options.virtualColumns ?? shownColumns().length > VIRTUAL_COLUMN_THRESHOLD;
    let next: Set<number> | null = null;
    if (virtual) {
      const list = displays();
      const forced = new Set<number>([active.col]);
      list.forEach((d, i) => {
        if ((d.kind === 'select' ? 'start' : d.def.pin) !== undefined) forced.add(i);
      });
      if (editing) forced.add(editing.col);
      next = new Set(
        visibleColumns(
          displaySizes(list),
          Math.abs(viewport.scrollLeft),
          viewport.clientWidth,
          forced,
          COLUMN_OVERSCAN,
        ),
      );
    }
    const sig = next ? [...next].join(',') : '';
    if (sig === colSig && (next === null) === (colSet === null)) return false;
    colSet = next;
    colSig = sig;
    return true;
  }

  function stampCells(holder: Element): void {
    for (const child of Array.from(holder.children)) {
      if (!(child instanceof HTMLElement) || child.dataset.col === undefined) continue;
      if (colSet) child.style.setProperty('--_dg-c', String(Number(child.dataset.col) + 1));
      else child.style.removeProperty('--_dg-c');
    }
  }

  function insertCell(holder: HTMLElement, cell: HTMLElement): void {
    const col = Number(cell.dataset.col);
    const next = Array.from(holder.children).find(
      (c) => c instanceof HTMLElement && Number(c.dataset.col) > col,
    );
    holder.insertBefore(cell, next ?? null);
  }

  /** Põe e tira células das linhas já desenhadas, para a lista de colunas desenhadas. */
  function syncColumns(): void {
    root.toggleAttribute('data-virtual-cols', colSet !== null);
    const list = displays();
    const labelAt = list.findIndex((d) => d.kind === 'data');
    const editAt = rowEdit && !rowEdit.isNew ? editRowIndex() : -1;
    const holders: [HTMLElement, 'head' | 'row' | 'group', number][] = [[headRow, 'head', -1]];
    for (const [i, node] of rowEls) {
      if (i === editAt) continue;
      holders.push([node, node.classList.contains('eds-datagrid-group') ? 'group' : 'row', i]);
    }
    for (const [holder, kind, i] of holders) {
      const present = new Set<number>();
      for (const child of Array.from(holder.children)) {
        if (!(child instanceof HTMLElement)) continue;
        const col = Number(child.dataset.col);
        const keep =
          !colSet ||
          colSet.has(col) ||
          (kind === 'group' && col === labelAt) ||
          child.contains(document.activeElement);
        if (keep) present.add(col);
        else child.remove();
      }
      const missing = new Set<number>();
      list.forEach((_, col) => {
        if (present.has(col)) return;
        if (!colSet || colSet.has(col) || (kind === 'group' && col === labelAt)) missing.add(col);
      });
      if (missing.size > 0) {
        onlyCols = missing;
        try {
          const temp = kind === 'head' ? el('div') : makeRow(i);
          if (kind === 'head') buildHeadCells(temp);
          for (const cell of Array.from(temp.children)) {
            if (cell instanceof HTMLElement) insertCell(holder, cell);
          }
        } finally {
          onlyCols = null;
        }
      }
    }
    headCells.splice(0, headCells.length, ...(Array.from(headRow.children) as HTMLElement[]));
    for (const [holder] of holders) stampCells(holder);
    if (foot.isConnected) syncFoot();
    applyLayout();
    updateTabStops();
    if (selectable) syncSelection();
  }

  function ensureColumnVisible(col: number): void {
    const list = displays();
    const d = list[col];
    if (!d) return;
    // Coluna fixa já está à vista, a não ser que o refluxo tenha desligado a fixação.
    const pinned = d.kind === 'select' ? 'start' : d.def.pin;
    if (pinned && !grid.hasAttribute('data-pin-disabled')) return;
    const pad = (name: string): number =>
      Number.parseFloat(viewport.style.getPropertyValue(name)) || 0;
    const from = Math.abs(viewport.scrollLeft);
    const to = scrollLeftForColumn(
      displaySizes(list),
      col,
      from,
      viewport.clientWidth,
      pad('--_dg-pin-start-size'),
      pad('--_dg-pin-end-size'),
    );
    // Da direita para a esquerda a rolagem é negativa.
    if (to !== from) viewport.scrollLeft = rootDir() === 'rtl' ? -to : to;
  }

  // ---------- layout das colunas ----------
  function applyLayout(): void {
    const list = displays();
    const sizes = list.map((d) => (d.kind === 'select' ? selectWidth() : widthOf(d.def)));
    grid.style.setProperty('--_dg-cols', sizes.map((s) => `${s}px`).join(' '));
    grid.style.setProperty('--_dg-width', `${sizes.reduce((a, b) => a + b, 0)}px`);
    // Fixas: deslocamento = soma das larguras das fixas anteriores do mesmo lado.
    let start = 0;
    let startCount = 0;
    const offsets: (number | null)[] = list.map(() => null);
    const pinOf = (d: Display) => (d.kind === 'select' ? 'start' : d.def.pin);
    list.forEach((d, i) => {
      if (pinOf(d) === 'start') {
        offsets[i] = start;
        start += sizes[i] ?? 0;
        startCount = i + 1;
      }
    });
    let end = 0;
    let firstEnd = -1;
    for (let i = list.length - 1; i >= 0; i--) {
      if (pinOf(list[i] as Display) === 'end') {
        offsets[i] = end;
        end += sizes[i] ?? 0;
        firstEnd = i;
      }
    }
    // Reflow (1.4.10): fixas acima de 60% da largura deixam de fixar.
    const avail = viewport.clientWidth;
    const disabled = avail > 0 && start + end > avail * 0.6;
    grid.toggleAttribute('data-pin-disabled', disabled);
    viewport.style.setProperty('--_dg-pin-start-size', `${disabled ? 0 : start}px`);
    viewport.style.setProperty('--_dg-pin-end-size', `${disabled ? 0 : end}px`);
    for (const cell of grid.querySelectorAll<HTMLElement>('[data-col]')) {
      const index = Number(cell.dataset.col);
      const entry = list[index];
      if (!entry) continue;
      const side = pinOf(entry);
      const offset = offsets[index];
      if (side && offset !== null && offset !== undefined) {
        cell.dataset.pin = side;
        cell.style.setProperty('--_dg-pin', `${offset}px`);
        cell.toggleAttribute(
          'data-pin-edge',
          side === 'start' ? index === startCount - 1 : index === firstEnd,
        );
      } else {
        delete cell.dataset.pin;
        cell.style.removeProperty('--_dg-pin');
        cell.removeAttribute('data-pin-edge');
      }
    }
    applyGroupSpans(list, disabled);
  }

  /**
   * O rótulo do grupo cobre as células vazias seguintes (`--_dg-span`) até a primeira com subtotal
   * ou com outro estado de fixação; as cobertas ficam no DOM e na navegação por setas.
   */
  function applyGroupSpans(list: Display[], reflow: boolean): void {
    const pinOf = (d: Display) => (reflow ? undefined : d.kind === 'select' ? 'start' : d.def.pin);
    const at = list.findIndex((d) => d.kind === 'data');
    for (const node of rowEls.values()) {
      if (!node.classList.contains('eds-datagrid-group')) continue;
      for (const cell of Array.from(node.children) as HTMLElement[]) {
        cell.removeAttribute('data-covered');
        cell.style.removeProperty('--_dg-col');
        cell.style.removeProperty('--_dg-span');
      }
      const label = at < 0 ? null : cellOf(node, at);
      if (!label) continue;
      let span = 1;
      for (; at + span < list.length; span++) {
        const next = list[at + span] as Display;
        if (next.kind !== 'data' || next.def.aggregate) break;
        if (pinOf(next) !== pinOf(list[at] as Display)) break;
      }
      label.style.setProperty('--_dg-col', String(at + 1));
      label.style.setProperty('--_dg-span', String(span));
      for (let k = 1; k < span; k++) {
        const covered = cellOf(node, at + k);
        covered?.setAttribute('data-covered', '');
        covered?.style.setProperty('--_dg-col', String(at + k + 1));
      }
    }
  }

  // ---------- cabeçalho ----------
  function sortState(key: string): { direction?: SortCriterion['direction']; order: number } {
    const i = sort.findIndex((c) => c.key === key);
    return i < 0 ? { order: 0 } : { direction: sort[i]?.direction, order: i + 1 };
  }

  function buildHeadCells(target: HTMLElement): void {
    const list = displays();
    list.forEach((d, index) => {
      if (!wants(index)) return;
      if (d.kind === 'select') {
        const cell = el('div', 'eds-datagrid-cell eds-datagrid-hcell eds-datagrid-select', {
          role: 'columnheader',
          'aria-colindex': '1',
          'data-col': String(index),
        });
        const label = el('label', 'eds-check');
        const box = el('input', 'eds-checkbox', {
          type: 'checkbox',
          tabindex: '-1',
          'aria-label': texts.selectAll,
          'data-eds-select-all': '',
        });
        label.append(box);
        cell.append(label);
        target.append(cell);
        return;
      }
      const def = d.def;
      const st = sortState(def.key);
      const cell = el('div', 'eds-datagrid-cell eds-datagrid-hcell', {
        role: 'columnheader',
        'aria-colindex': String(d.all),
        'data-col': String(index),
        'data-key': def.key,
      });
      if (isNumeric(def.type)) cell.classList.add('eds-datagrid-num');
      if (def.sortable !== false) {
        cell.dataset.sortable = '';
        cell.setAttribute('aria-sort', st.order === 1 && st.direction ? st.direction : 'none');
        if (st.order > 0) cell.dataset.sortDir = st.direction;
      }
      const label = el('span', 'eds-datagrid-hlabel');
      label.textContent = def.label;
      cell.append(label);
      if (def.sortable !== false) {
        const icon = svg('eds-datagrid-sort-icon', []);
        const up = document.createElementNS(SVG, 'path');
        up.setAttribute('d', 'M4.5 6.5 8 3l3.5 3.5');
        up.setAttribute('class', 'eds-datagrid-sort-up');
        const down = document.createElementNS(SVG, 'path');
        down.setAttribute('d', 'M4.5 9.5 8 13l3.5-3.5');
        down.setAttribute('class', 'eds-datagrid-sort-down');
        icon.append(up, down);
        cell.append(icon);
        if (st.order > 0 && sort.length > 1) {
          const num = el('span', 'eds-datagrid-sort-order');
          num.textContent = String(st.order);
          const hint = el('span', 'eds-visually-hidden');
          hint.textContent = `, ${fill(texts.sortOrder, { order: st.order })}`;
          cell.append(num, hint);
        }
      }
      if (def.filterable !== false) {
        const filtered = !isEmptyFilter(filters[def.key]);
        const button = el('button', 'eds-datagrid-filter-btn', {
          type: 'button',
          tabindex: '-1',
          'aria-haspopup': 'dialog',
          'aria-expanded': 'false',
          'aria-label': filtered
            ? fill(texts.filterActive, {
                column: def.label,
                description: describeFilter(def, filters[def.key] as FilterValue, texts, locale),
              })
            : fill(texts.filter, { column: def.label }),
        });
        if (filtered) button.dataset.active = '';
        button.append(svg('eds-datagrid-filter-icon', ['M2.5 3h11L9.3 8v4.5l-2.6 1.2V8z']));
        cell.append(button);
      }
      if (def.resizable !== false) {
        cell.append(el('span', 'eds-datagrid-resizer', { 'aria-hidden': 'true' }));
      }
      target.append(cell);
    });
    stampCells(target);
  }

  function buildHead(): void {
    refreshCols();
    root.toggleAttribute('data-virtual-cols', colSet !== null);
    headRow.replaceChildren();
    buildHeadCells(headRow);
    headCells.splice(0, headCells.length, ...(Array.from(headRow.children) as HTMLElement[]));
    grid.setAttribute('aria-colcount', String(order.length + (selectable ? 1 : 0)));
    applyLayout();
    updateTabStops();
    syncSelection();
    if (rowEdit?.isNew) mountAddRow();
    syncViewsButton();
  }

  // ---------- linhas ----------
  function makeGroupRow(i: number, g: Extract<ViewItem, { kind: 'group' }>): HTMLElement {
    const node = el('div', 'eds-datagrid-row eds-datagrid-group', {
      role: 'row',
      'aria-rowindex': String(i + 2),
      'aria-level': String(g.level),
      'aria-expanded': String(g.expanded),
      'aria-posinset': String(g.posinset),
      'aria-setsize': String(g.setsize),
      'data-index': String(i),
      'data-level': String(g.level),
    });
    node.style.setProperty('--_dg-row', String(i));
    node.style.setProperty('--_dg-level', String(g.level - 1));
    const gridEditable = defs.some((c) => c.editable);
    let labelDone = false;
    const labelAt = displays().findIndex((d) => d.kind === 'data');
    displays().forEach((d, index) => {
      if (!wants(index, labelAt)) return;
      const cell = el('div', 'eds-datagrid-cell', { role: 'gridcell', 'data-col': String(index) });
      if (d.kind === 'select') {
        cell.classList.add('eds-datagrid-select');
        cell.setAttribute('aria-colindex', '1');
        const label = el('label', 'eds-check');
        const box = el('input', 'eds-checkbox', {
          type: 'checkbox',
          tabindex: '-1',
          'aria-label': fill(texts.selectGroup, { label: g.label, rows: rowsText(g.count) }),
        });
        const state = groupBox(g.path);
        box.checked = state.checked;
        box.indeterminate = state.indeterminate;
        label.append(box);
        cell.append(label);
      } else {
        cell.setAttribute('aria-colindex', String(d.all));
        if (gridEditable) cell.setAttribute('aria-readonly', 'true');
        if (!labelDone) {
          labelDone = true;
          cell.classList.add('eds-datagrid-group-label');
          const icon = el('span', 'eds-datagrid-group-icon');
          icon.append(svg('eds-datagrid-group-chevron', [CHEVRON]));
          const name = el('span', 'eds-datagrid-group-name');
          name.textContent = g.label;
          const total = el('span', 'eds-datagrid-group-count');
          total.textContent = `(${g.count.toLocaleString(locale)})`;
          cell.append(icon, name, total);
        } else {
          if (isNumeric(d.def.type)) cell.classList.add('eds-datagrid-num');
          if (d.def.aggregate) fillTotal(cell, d.def, g.totals[d.def.key], false);
        }
      }
      node.append(cell);
    });
    stampCells(node);
    return node;
  }

  /** Total na célula: prefixo oculto com o nome da agregação, para não soar como valor de linha. */
  function fillTotal(
    cell: HTMLElement,
    def: DataGridColumn,
    value: unknown,
    general: boolean,
  ): void {
    const text = formatTotal(def, value, locale, currency);
    const name = aggregateName(def, texts);
    const prefix = general
      ? name
        ? fill(texts.totalAggregate, { aggregate: name.toLowerCase() })
        : `${texts.total}:`
      : name;
    if (general || name) {
      const hidden = el('span', 'eds-visually-hidden');
      hidden.textContent = general ? `${prefix} ` : `${prefix}: `;
      cell.append(hidden);
    }
    const span = el('span', 'eds-datagrid-text');
    span.textContent = text;
    cell.append(span);
  }

  function makeRow(i: number): HTMLElement {
    const g = groupAt(i);
    if (g) return makeGroupRow(i, g);
    const row = rowAt(i);
    const item = items?.[i];
    const node = el('div', 'eds-datagrid-row', {
      role: 'row',
      'aria-rowindex': String(i + 2),
      'data-index': String(i),
    });
    if (item?.kind === 'row') {
      node.setAttribute('aria-level', String(item.level));
      node.setAttribute('aria-posinset', String(item.posinset));
      node.setAttribute('aria-setsize', String(item.setsize));
      node.style.setProperty('--_dg-level', String(item.level - 1));
    }
    node.style.setProperty('--_dg-row', String(i));
    if (!row) {
      node.dataset.loading = '';
      node.setAttribute('aria-busy', 'true');
    } else if (selectable) {
      node.setAttribute('aria-selected', isSelected(sel, idOf(row, i)) ? 'true' : 'false');
    }
    const gridEditable = defs.some((c) => c.editable);
    const full = !!(row && rowEdit && !rowEdit.isNew && idOf(row, i) === rowEdit.id);
    displays().forEach((d, index) => {
      if (!full && !wants(index)) return;
      const cell = el('div', 'eds-datagrid-cell', {
        role: 'gridcell',
        'data-col': String(index),
      });
      if (d.kind === 'select') {
        cell.classList.add('eds-datagrid-select');
        cell.setAttribute('aria-colindex', '1');
        if (row) {
          const label = el('label', 'eds-check');
          const box = el('input', 'eds-checkbox', {
            type: 'checkbox',
            tabindex: '-1',
            'aria-label': rowName(row, dataIndex(i)),
          });
          box.checked = isSelected(sel, idOf(row, i));
          label.append(box);
          cell.append(label);
        }
      } else {
        cell.setAttribute('aria-colindex', String(d.all));
        if (isNumeric(d.def.type)) cell.classList.add('eds-datagrid-num');
        if (autoHeight && d.def.wrap) cell.dataset.wrap = '';
        if (row) {
          const text = el('span', 'eds-datagrid-text');
          text.textContent = formatCell(d.def, row, locale, currency);
          cell.append(text);
          if (d.def.editable) cell.dataset.editable = '';
          else if (gridEditable) cell.setAttribute('aria-readonly', 'true');
        }
      }
      node.append(cell);
    });
    stampCells(node);
    if (row && rowEdit && idOf(row, i) === rowEdit.id) decorateEditRow(node, row);
    return node;
  }

  /** Linha de total geral: fixa no fim, navegável, só leitura. */
  function syncFoot(): void {
    if (!hasFoot()) {
      if (foot.isConnected) foot.remove();
      return;
    }
    const had = foot.contains(document.activeElement);
    if (!foot.isConnected) grid.append(foot);
    footRow.dataset.index = String(count());
    footRow.setAttribute('aria-rowindex', String(count() + 2));
    footRow.replaceChildren();
    const totals = remote ? remoteTotals : localTotals;
    const gridEditable = defs.some((c) => c.editable);
    let first = true;
    displays().forEach((d, index) => {
      if (!wants(index, first ? index : -1)) {
        if (d.kind === 'data') first = false;
        return;
      }
      const cell = el('div', 'eds-datagrid-cell', { role: 'gridcell', 'data-col': String(index) });
      if (d.kind === 'select') {
        cell.classList.add('eds-datagrid-select');
        cell.setAttribute('aria-colindex', '1');
      } else {
        cell.setAttribute('aria-colindex', String(d.all));
        if (isNumeric(d.def.type)) cell.classList.add('eds-datagrid-num');
        if (gridEditable) cell.setAttribute('aria-readonly', 'true');
        if (d.def.aggregate) fillTotal(cell, d.def, totals?.[d.def.key], true);
        else if (first) {
          const span = el('span', 'eds-datagrid-text');
          span.textContent = texts.total;
          cell.append(span);
        }
        first = false;
      }
      footRow.append(cell);
    });
    stampCells(footRow);
    applyLayout();
    updateTabStops();
    if (had) focusActive();
  }

  function updateTabStops(): void {
    const stop = (cell: Element | null | undefined, on: boolean) => {
      if (cell instanceof HTMLElement) cell.tabIndex = on ? 0 : -1;
    };
    for (const cell of headCells) stop(cell, false);
    for (const node of rowEls.values())
      for (const cell of Array.from(node.children)) stop(cell, false);
    for (const cell of Array.from(footRow.children)) stop(cell, false);
    // Editando a linha, Tab percorre os campos e a barra: nenhuma célula é parada de Tab.
    if (!rowEdit) stop(cellAt(active.row, active.col), true);
  }

  function cellAt(row: number, col: number): HTMLElement | null {
    const holder =
      row < 0 ? headRow : foot.isConnected && row === count() ? footRow : rowEls.get(row);
    return cellOf(holder, col);
  }

  function render(pass = 0): void {
    if (destroyed) return;
    const n = count();
    const colsChanged = refreshCols();
    syncHeights(n);
    body.style.setProperty('--_dg-count', String(n));
    body.toggleAttribute('data-empty', n === 0);
    grid.setAttribute(
      'aria-rowcount',
      remote && !totalKnown ? '-1' : String(n + 1 + (hasFoot() ? 1 : 0)),
    );
    if (hasFoot() !== foot.isConnected) syncFoot();
    else if (foot.isConnected) {
      footRow.dataset.index = String(n);
      footRow.setAttribute('aria-rowindex', String(n + 2));
    }
    const w = autoHeight
      ? variableWindow(heights, viewport.scrollTop, bodyHeight(), overscan)
      : windowRange(viewport.scrollTop, bodyHeight(), rowH, n, overscan);
    const needed = new Set<number>();
    for (let i = w.first; i <= w.last; i++) needed.add(i);
    if (active.row >= 0 && active.row < n) needed.add(active.row);
    const editAt = editRowIndex();
    if (editAt >= 0 && editAt < n) needed.add(editAt);
    if (editing && editing.row < n) needed.add(editing.row);
    for (const [i, node] of rowEls) {
      if (!needed.has(i)) {
        rowObserver?.unobserve(node);
        node.remove();
        rowEls.delete(i);
      }
    }
    const sorted = [...needed].sort((a, b) => a - b);
    let ref: ChildNode | null = body.firstChild;
    for (const i of sorted) {
      let node = rowEls.get(i);
      if (!node) {
        node = makeRow(i);
        rowEls.set(i, node);
        rowObserver?.observe(node);
        body.insertBefore(node, ref);
      } else if (node === ref) ref = ref.nextSibling;
      else body.insertBefore(node, ref);
    }
    if (colsChanged) syncColumns();
    else applyLayout();
    placeRows();
    updateTabStops();
    paintOverlay(n);
    // Medidas novas mudam as posições: refaz a janela (no máximo 3 passadas).
    if (autoHeight && measureRendered() && pass < 3) {
      render(pass + 1);
      return;
    }
    if (remote) requestBlocks(w.first, w.last);
    countText.textContent = countMessage(dataCount());
    updatePosition();
    for (const button of exportButtons) button.disabled = n === 0;
  }

  /** Posição visível da célula ativa; o leitor de tela já tem aria-rowindex/rowcount. */
  function updatePosition(): void {
    if (!showPosition) return;
    const n = count();
    if (active.row < 0 || n === 0 || (remote && remoteTotal === null)) {
      positionText.textContent = '';
      return;
    }
    if (active.row >= n) {
      positionText.textContent = texts.total;
      return;
    }
    const group = groupAt(active.row);
    if (group) {
      positionText.textContent = fill(texts.groupPosition, { label: group.label });
      return;
    }
    positionText.textContent = fill(totalKnown ? texts.position : texts.positionOpen, {
      row: (rowOrdinal(active.row) + 1).toLocaleString(locale),
      total: (items ? view.length : n).toLocaleString(locale),
    });
  }

  function rebuildRows(): void {
    const had = grid.contains(document.activeElement) && !editing;
    const editKey = rowEdit
      ? ([...rowEdit.inputs].find(([, input]) => input === document.activeElement)?.[0] ?? null)
      : null;
    const cellEdit = editing && !editing.saving ? captureCell(editing) : null;
    rebuilding++;
    try {
      for (const node of rowEls.values()) node.remove();
    } finally {
      rebuilding--;
    }
    rowEls.clear();
    if (cellEdit) endCell(cellEdit.state);
    clampActive();
    render();
    syncFoot();
    if (cellEdit) {
      restoreCell(cellEdit);
      return;
    }
    if (editKey !== null) rowEdit?.inputs.get(editKey)?.focus({ preventScroll: true });
    else if (had) focusActive();
  }

  function paintOverlay(n: number): void {
    const loading = remote && (pending.size > 0 || (remoteTotal === null && !failed));
    grid.toggleAttribute('aria-busy', loading);
    if (failed) {
      // Monta a mensagem uma vez: o role=alert anuncia ao entrar, não a cada rolagem.
      if (!overlay.hidden && overlay.dataset.state === 'error') return;
      overlay.hidden = false;
      overlay.dataset.state = 'error';
      overlay.replaceChildren();
      const text = el('p', 'eds-datagrid-message', { role: 'alert' });
      text.textContent = texts.error;
      const retry = el('button', 'eds-button eds-button-secondary eds-button-sm', {
        type: 'button',
      });
      retry.textContent = texts.retry;
      retry.addEventListener('click', () => {
        reloadRemote(true);
        // O botão sai do DOM: o destino é a célula ativa ou, se ela ainda não existe, o
        // cabeçalho da coluna ativa; quando os dados chegam, a posição lógica volta.
        focusActive();
      });
      overlay.append(text, retry);
      return;
    }
    if (n === 0) {
      overlay.hidden = false;
      overlay.dataset.state = 'empty';
      overlay.replaceChildren();
      const text = el('p', 'eds-datagrid-message');
      text.textContent = remote && remoteTotal === null ? texts.loading : texts.empty;
      overlay.append(text);
      return;
    }
    overlay.hidden = true;
    delete overlay.dataset.state;
  }

  function countMessage(n: number): string {
    if (remote && remoteTotal === null) return '';
    const base =
      n === 0
        ? texts.rowsNone
        : n === 1
          ? texts.rowsOne
          : fill(texts.rowsMany, { count: n.toLocaleString(locale) });
    if (hasSelection()) return `${base} ${selectionMessage()}`;
    return resetNote ? `${base} ${resetNote}` : base;
  }

  /** Total em que `all` se apoia: o do servidor (remoto, conhecido). */
  const selTotal = (): number => (remote ? (remoteTotal ?? 0) : view.length);
  const selCount = (): number => selectedCount(sel, selTotal());
  const hasSelection = (): boolean => selCount() > 0;

  /** Marcadas entre as linhas visíveis (filtradas e carregadas): é o que o cabeçalho e a contagem mostram. */
  function visibleSelected(): number {
    let n = 0;
    for (const row of loadedRows()) if (isSelected(sel, idOf(row))) n++;
    return n;
  }

  function selectionMessage(): string {
    if (sel.all) {
      const total = selTotal().toLocaleString(locale);
      return sel.excluded.size === 0
        ? fill(texts.allSelected, { total })
        : fill(texts.allSelectedExcept, { count: selCount().toLocaleString(locale), total });
    }
    const count = visibleSelected();
    return count === sel.ids.size
      ? count === 1
        ? texts.selectedCountOne
        : fill(texts.selectedCount, { count })
      : fill(texts.selectedInView, { count, total: sel.ids.size });
  }

  // ---------- dados ----------
  function clampActive(): void {
    const last = lastIndex();
    const cols = displays().length;
    active.col = Math.max(0, Math.min(active.col, cols - 1));
    active.row = Math.max(-1, Math.min(active.row, last));
    if (count() === 0) active.row = -1;
  }

  function currentQuery(page = 1): TableQuery {
    const q = emptyTableQuery(pageSize);
    q.page = page;
    q.sort = sort.map((c) => ({ ...c }));
    q.filters = { ...filters };
    q.q = search.trim();
    return q;
  }

  /** Remoto: recarregar com a linha ou a célula em edição apagaria o digitado; espera o fim dela. */
  function reloadOrDefer(): void {
    if (rowEdit || editing) deferredRefresh = true;
    else reloadRemote();
  }

  /** Recarga adiada pela edição de célula, depois que o foco já chegou ao novo lugar. */
  function flushDeferred(): void {
    if (destroyed || !deferredRefresh || rowEdit || editing) return;
    const had = grid.contains(document.activeElement);
    reloadRemote(had);
    if (had) focusActive();
  }

  function recompute(announceCount = true): void {
    if (remote) {
      reloadOrDefer();
      return;
    }
    const keep = items || groupBy.length > 0 ? captureActive() : null;
    computeLocal();
    if (keep) restoreActive(keep);
    rebuildRows();
    syncSelection();
    if (announceCount) announce(countMessage(view.length));
  }

  function groupOptions(): GroupOptions {
    return { locale, currency, sort, texts };
  }

  function buildItems(): void {
    groupIdCache = null;
    items =
      groupBy.length > 0 && !remote
        ? buildGroupedView(view, defs, groupBy, collapsed, groupOptions())
        : null;
    grid.setAttribute('role', items ? 'treegrid' : 'grid');
  }

  /** Filtro, busca, ordenação, agrupamento e totais (modo local). */
  function computeLocal(): void {
    view = buildView(rows, shownColumns(), { sort, filters, search }, locale);
    for (const [i, row] of view.entries()) idOf(row, i);
    localTotals = totalsOn() ? aggregateAll(defs, view) : null;
    buildItems();
  }

  interface ActiveMark {
    id?: string;
    path?: string;
    /** Grupos ancestrais, do mais próximo ao topo. */
    chain: string[];
    foot: boolean;
  }

  const ancestorsOf = (path: string): string[] => {
    const parts = path.split(GROUP_SEP);
    const out: string[] = [];
    for (let n = parts.length - 1; n >= 1; n--) out.push(parts.slice(0, n).join(GROUP_SEP));
    return out;
  };

  /**
   * Linha que foi parar num grupo fechado (ex.: edição da coluna agrupada): a linha do grupo mais
   * fundo que estiver visível no caminho dela; `-1` se nenhum.
   */
  function groupIndexOf(row: DataGridRow): number {
    if (!items) return -1;
    const parts: string[] = [];
    for (const key of groupBy) {
      const def = column(key);
      if (!def) break;
      const id = groupKey(def, row[key]);
      parts.push(id === '' ? '\u0000' : id);
    }
    for (let n = parts.length; n >= 1; n--) {
      const path = parts.slice(0, n).join(GROUP_SEP);
      const at = items.findIndex((it) => it.kind === 'group' && it.path === path);
      if (at >= 0) return at;
    }
    return -1;
  }

  function captureActive(): ActiveMark | null {
    const r = active.row;
    if (r < 0 || count() === 0) return null;
    if (r >= count()) return { chain: [], foot: true };
    const group = groupAt(r);
    if (group) return { path: group.path, chain: ancestorsOf(group.path), foot: false };
    const row = rowAt(r);
    if (!row) return null;
    const item = items?.[r];
    let chain: string[] = [];
    if (item?.kind === 'row') {
      for (let k = r - 1; k >= 0; k--) {
        const candidate = items?.[k];
        if (candidate?.kind === 'group' && candidate.level === item.level - 1) {
          chain = [candidate.path, ...ancestorsOf(candidate.path)];
          break;
        }
      }
    }
    return { id: idOf(row), chain, foot: false };
  }

  /** A célula ativa acompanha a mesma linha ou grupo; se sumiu, vai ao grupo pai ou à linha mais próxima. */
  function restoreActive(mark: ActiveMark): void {
    if (mark.foot) {
      active.row = Number.MAX_SAFE_INTEGER;
      return;
    }
    const at = (test: (item: ViewItem) => boolean): number => (items ? items.findIndex(test) : -1);
    let found = -1;
    if (mark.id !== undefined) {
      const id = mark.id;
      found = items
        ? at((it) => it.kind === 'row' && idOf(it.row) === id)
        : view.findIndex((r) => idOf(r) === id);
    } else if (mark.path !== undefined) {
      const path = mark.path;
      found = at((it) => it.kind === 'group' && it.path === path);
    }
    for (const path of mark.chain) {
      if (found >= 0) break;
      found = at((it) => it.kind === 'group' && it.path === path);
    }
    if (found >= 0) active.row = found;
  }

  async function requestJson(url: string, query: TableQuery, signal: AbortSignal) {
    const target = new URL(url, document.baseURI);
    for (const [name, value] of toTableSearchParams(query)) target.searchParams.append(name, value);
    const response = await fetch(target, { signal, headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(String(response.status));
    const json = (await response.json()) as unknown;
    const list = Array.isArray(json)
      ? json
      : ((json as Record<string, unknown>).rows ??
        (json as Record<string, unknown>).data ??
        (json as Record<string, unknown>).items ??
        []);
    const total = Array.isArray(json) ? undefined : (json as Record<string, unknown>).total;
    const totals = Array.isArray(json) ? undefined : (json as Record<string, unknown>).totals;
    return {
      rows: list as DataGridRow[],
      total: typeof total === 'number' ? total : undefined,
      totals:
        totals && typeof totals === 'object' && !Array.isArray(totals)
          ? (totals as Record<string, unknown>)
          : undefined,
    };
  }

  function reloadRemote(keepPosition = false): void {
    restoreRow = keepPosition ? (active.row >= 0 ? active.row : restoreRow) : -1;
    controller?.abort();
    controller = new AbortController();
    generation++;
    blocks = new Map();
    blocksVersion++;
    pending.clear();
    remoteTotal = null;
    remoteTotals = null;
    totalKnown = true;
    failed = false;
    deferredRefresh = false;
    viewport.scrollTop = 0;
    rebuilding++;
    try {
      for (const node of rowEls.values()) node.remove();
    } finally {
      rebuilding--;
    }
    rowEls.clear();
    // Recarga que não pôde esperar: sem a célula na tela, a edição acaba (senão nenhuma outra abriria).
    if (editing && !editing.saving) {
      endCell(editing);
      announce(texts.editCancelled);
    }
    active.row = -1;
    render();
    void loadBlock(0);
  }

  function requestBlocks(first: number, last: number): void {
    if (failed || remoteTotal === null || last < first) return;
    for (let b = Math.floor(first / pageSize); b <= Math.floor(last / pageSize); b++) {
      if (!blocks.has(b) && !pending.has(b)) void loadBlock(b);
    }
  }

  async function loadBlock(block: number): Promise<void> {
    if (!options.source || pending.has(block) || blocks.has(block)) return;
    const mine = generation;
    const signal = (controller ??= new AbortController()).signal;
    pending.add(block);
    paintOverlay(count());
    try {
      const query = currentQuery(block + 1);
      const source = options.source;
      const result =
        typeof source === 'string'
          ? await requestJson(source, query, signal)
          : await source(query, signal);
      if (mine !== generation || destroyed) return;
      pending.delete(block);
      blocks.set(block, result.rows);
      blocksVersion++;
      const known = result.total;
      const base = block * pageSize;
      totalKnown = known !== undefined;
      const short = result.rows.length < pageSize;
      remoteTotal =
        known ??
        (short
          ? base + result.rows.length
          : Math.max(base + result.rows.length + pageSize, remoteTotal ?? 0));
      result.rows.forEach((row, i) => idOf(row, base + i));
      if (result.totals) remoteTotals = result.totals;
      // A linha de espera trocada pela real não pode levar o foco junto.
      let lostFocus = false;
      for (const [i, node] of [...rowEls]) {
        if (Math.floor(i / pageSize) === block) {
          if (node.contains(document.activeElement)) lostFocus = true;
          node.remove();
          rowEls.delete(i);
        }
      }
      clampActive();
      render();
      syncFoot();
      if (lostFocus) focusActive();
      syncSelection();
      if (block === 0 && restoreRow >= 0) {
        const target = restoreRow;
        restoreRow = -1;
        if (target < count()) moveTo(target, active.col, root.contains(document.activeElement));
      }
      if (block === 0) {
        const say = pendingSay;
        pendingSay = null;
        announce(say ? say() : countMessage(count()));
      }
      emit('load', { block, rows: result.rows.length, total: remoteTotal });
    } catch (error) {
      if (mine !== generation || destroyed) return;
      if (signal.aborted || (error instanceof DOMException && error.name === 'AbortError')) return;
      pending.delete(block);
      failed = true;
      render();
      emit('error', { error });
    }
  }

  function refresh(): void {
    resetAllScope(true);
    recompute(false);
  }

  // ---------- seleção ----------
  /** Seleção travada: aguardando o servidor (lote) ou editando a linha. */
  const selectionLocked = (): boolean => bulkBusy || rowEdit !== null;

  /** Recusa uma mudança de seleção: devolve as caixas ao estado real e diz o motivo. */
  function refuseSelection(): void {
    syncSelection();
    announce(rowEdit ? texts.editPending : texts.bulkWorking);
  }

  /** Ids das linhas de um grupo (também dos subgrupos e de grupos fechados). */
  function groupIds(path: string): string[] {
    if (!groupIdCache) {
      groupIdCache = new Map();
      for (const [key, list] of groupMembers(view, defs, groupBy)) {
        groupIdCache.set(
          key,
          list.map((r) => idOf(r)),
        );
      }
    }
    return groupIdCache.get(path) ?? [];
  }

  const groupBox = (path: string) => boxState(sel, groupIds(path));

  function syncSelection(): void {
    if (!selectable) return;
    for (const [i, node] of rowEls) {
      const group = groupAt(i);
      if (group) {
        const box = node.querySelector<HTMLInputElement>('input.eds-checkbox');
        if (box) {
          const state = groupBox(group.path);
          box.checked = state.checked;
          box.indeterminate = state.indeterminate;
        }
        continue;
      }
      const row = rowAt(i);
      if (!row) continue;
      const on = isSelected(sel, idOf(row, i));
      node.setAttribute('aria-selected', on ? 'true' : 'false');
      const box = node.querySelector<HTMLInputElement>('input.eds-checkbox');
      if (box) box.checked = on;
    }
    const all = headRow.querySelector<HTMLInputElement>('[data-eds-select-all]');
    if (all) {
      const state = headerState(
        sel,
        loadedRows().map((r) => idOf(r)),
      );
      all.checked = state.checked;
      all.indeterminate = state.indeterminate;
    }
    countText.textContent = countMessage(dataCount());
    syncBulk();
  }

  function selectionDetail(): DataGridSelection {
    return toSelection(sel, selTotal(), () => currentQuery());
  }

  /** Id da linha na posição `i`: `null` se é grupo, `undefined` se ainda não carregou (remoto). */
  function rangeIdAt(i: number): string | null | undefined {
    if (groupAt(i)) return null;
    const row = rowAt(i);
    return row ? idOf(row, i) : remote ? undefined : null;
  }

  /** Fala do intervalo remoto com linhas ainda não carregadas. */
  function gapNote(missing: number): string | undefined {
    if (missing <= 0 || sel.all) return undefined;
    return fill(texts.rangeGap, {
      count: visibleSelected().toLocaleString(locale),
      missing: missing.toLocaleString(locale),
    });
  }

  /** Marca (ou desmarca) da âncora até a linha `i`. `false` se a âncora não está na vista (age como clique comum). */
  function selectRange(i: number, on: boolean): boolean {
    const at = anchorId !== null ? indexOfId(anchorId) : -1;
    if (at < 0) return false;
    const range = rangeBetween(at, i, rangeIdAt);
    setMany(sel, range.ids, on, selTotal());
    syncSelection();
    emitSelection(gapNote(on ? range.missing : 0));
    return true;
  }

  function toggleRow(i: number, shift = false): void {
    const row = rowAt(i);
    if (!row) return;
    if (selectionLocked()) {
      refuseSelection();
      return;
    }
    const id = idOf(row, i);
    if (shift && anchorId !== null && anchorId !== id && selectRange(i, !isSelected(sel, id))) {
      return;
    }
    toggleOne(sel, id, selTotal());
    anchorId = id;
    syncSelection();
    emitSelection();
  }

  /** Shift+↑/↓: estende (ou encolhe) a seleção uma linha por vez, a partir da linha onde começou. */
  let extendFrom: string | null = null;
  function extendSelection(row: number, col: number, dir: 1 | -1): void {
    if (selectionLocked()) {
      refuseSelection();
      return;
    }
    const target = nextDataRow(row, dir, count() - 1, (k) => !!groupAt(k));
    if (target < 0) return;
    const current = rowAt(row);
    if (!current) {
      moveTo(target, col);
      return;
    }
    let from = extendFrom !== null ? indexOfId(extendFrom) : -1;
    if (from < 0) {
      extendFrom = idOf(current, row);
      from = row;
    }
    let note: string | undefined;
    if (extendStep(from, row, target) === 'shrink') {
      setMany(sel, [idOf(current, row)], false, selTotal());
    } else {
      const range = rangeBetween(from, target, rangeIdAt);
      setMany(sel, range.ids, true, selTotal());
      note = gapNote(range.missing);
    }
    moveTo(target, col);
    syncSelection();
    emitSelection(note);
  }

  function toggleAll(): void {
    if (selectionLocked()) {
      refuseSelection();
      return;
    }
    if (sel.all) {
      resetSelection(sel);
    } else {
      const loaded = loadedRows();
      const every = loaded.length > 0 && loaded.every((r) => isSelected(sel, idOf(r)));
      setMany(
        sel,
        loaded.map((r) => idOf(r)),
        !every,
        selTotal(),
      );
    }
    syncSelection();
    emitSelection();
  }

  function toggleGroupSelection(path: string): void {
    if (selectionLocked()) {
      refuseSelection();
      return;
    }
    const state = groupBox(path);
    // Grupo parcial: marca todas as linhas.
    setMany(sel, groupIds(path), !state.checked, selTotal());
    syncSelection();
    emitSelection();
  }

  /** O servidor tem mais linhas que as marcadas, e a barra oferece marcar todas. */
  const offering = (): boolean =>
    selectAllOn() &&
    offersAll(
      sel,
      loadedRows().map((r) => idOf(r)),
      remoteTotal,
    );

  function emitSelection(note?: string): void {
    resetNote = '';
    clearBulkError();
    const offer = bulkOn() && offering();
    const hint =
      offer && !offerSaid
        ? ` ${fill(texts.selectAllOffer, { total: (remoteTotal ?? 0).toLocaleString(locale) })}`
        : '';
    offerSaid = offer;
    announce(note ?? selectionMessage() + hint);
    emit<DataGridSelectChangeDetail>('select-change', {
      selected: [...sel.ids],
      // Em "todos os resultados" a contagem é a da consulta, nunca só a parte carregada.
      count: sel.all ? selCount() : visibleSelected(),
      total: dataCount(),
      selection: selectionDetail(),
    });
  }

  const selectAllOn = (): boolean =>
    remote &&
    remoteTotal !== null &&
    totalKnown &&
    (options.selectAllResults ?? bulkActions.length > 0);

  function selectAllResultsNow(): boolean {
    if (!selectable || !selectAllOn() || (remoteTotal ?? 0) === 0 || selectionLocked()) {
      return false;
    }
    selectEverything(sel);
    syncSelection();
    emitSelection();
    return true;
  }

  function clearSelectionUser(): void {
    if (selectionLocked()) return;
    resetSelection(sel);
    syncSelection();
    announce(texts.selectionCleared);
    emit<DataGridSelectChangeDetail>('select-change', {
      selected: [],
      count: 0,
      total: dataCount(),
      selection: selectionDetail(),
    });
  }

  /** Trava de segurança: com "todos os resultados", mudar a consulta limpa a seleção. */
  function resetAllScope(reload = false): void {
    resetNote = '';
    if (!sel.all) return;
    resetSelection(sel);
    noteForNext = resetNote = reload ? texts.selectionResetReload : texts.selectionReset;
    syncSelection();
    emit<DataGridSelectChangeDetail>('select-change', {
      selected: [],
      count: 0,
      total: dataCount(),
      selection: selectionDetail(),
    });
  }

  // ---------- barra de lote ----------
  const bulkOn = (): boolean =>
    selectable && (bulkActions.length > 0 || options.selectAllResults === true);

  function buildBulkActions(): void {
    bulkBox.replaceChildren();
    for (const action of bulkActions) {
      const button = el(
        'button',
        `eds-button eds-button-sm ${action.tone === 'danger' ? 'eds-button-danger' : 'eds-button-secondary'}`,
        { type: 'button' },
      );
      button.textContent = action.label;
      button.dataset.action = action.id;
      bulkBox.append(button);
    }
  }

  function syncBulk(): void {
    if (!bulkOn()) {
      if (bulkBar.isConnected) bulkBar.remove();
      return;
    }
    if (!bulkBar.isConnected) {
      viewport.after(bulkBar);
      buildBulkActions();
    }
    const focused = document.activeElement;
    const had = bulkBar.contains(focused);
    const show = hasSelection() && !rowEdit;
    bulkBar.hidden = !show;
    if (show) {
      bulkCount.textContent = selectionMessage();
      bulkAllButton.hidden = !offering();
      bulkAllButton.textContent = fill(texts.selectAllResults, {
        total: (remoteTotal ?? 0).toLocaleString(locale),
      });
    }
    for (const b of [bulkAllButton, bulkClear, ...Array.from(bulkBox.children)]) {
      if (bulkBusy) b.setAttribute('aria-disabled', 'true');
      else b.removeAttribute('aria-disabled');
    }
    if (bulkBusy) bulkBar.setAttribute('aria-busy', 'true');
    else bulkBar.removeAttribute('aria-busy');
    if (had && focused instanceof HTMLElement && (bulkBar.hidden || focused.hidden)) {
      // O botão focado sumiu: o foco vai a "Limpar seleção", ou à célula ativa se a barra sumiu.
      // Nunca a uma ação do app: um Enter repetido a executaria sobre todos os resultados.
      if (bulkBar.hidden) focusActive();
      else bulkClear.focus({ preventScroll: true });
    }
  }

  function clearBulkError(): void {
    bulkError?.remove();
    bulkError = null;
  }

  function markedRows(): DataGridRow[] {
    // "Todos os resultados": as carregadas são só uma parte; entregá-las convidaria ao erro.
    if (sel.all) return [];
    const list = remote ? loadedRows() : rows;
    return list.filter((r) => isSelected(sel, idOf(r))).map((r) => ({ ...r }));
  }

  function runBulk(id: string): void {
    const action = bulkActions.find((a) => a.id === id);
    if (!action || bulkBusy || rowEdit || !hasSelection()) return;
    clearBulkError();
    let promise: Promise<unknown> | null = null;
    const detail: DataGridBulkActionDetail = {
      action: action.id,
      selection: selectionDetail(),
      rows: markedRows(),
      respondWith(p) {
        promise = p;
      },
    };
    if (!emit('bulk-action', detail, true)) return;
    const pending = promise as Promise<unknown> | null;
    if (!pending) return;
    const token = ++bulkToken;
    bulkBusy = true;
    syncBulk();
    const working = window.setTimeout(() => {
      if (!destroyed && bulkBusy) announce(texts.bulkWorking);
    }, 500);
    const unlock = (): void => {
      clearTimeout(working);
      bulkBusy = false;
      syncBulk();
    };
    pending.then(
      (result) => {
        if (destroyed || token !== bulkToken) return;
        unlock();
        // `false`: a pessoa desistiu na confirmação; só destrava.
        if (result === false) return;
        resetSelection(sel);
        syncSelection();
        announce(texts.bulkDone);
        emit<DataGridSelectChangeDetail>('select-change', {
          selected: [],
          count: 0,
          total: dataCount(),
          selection: selectionDetail(),
        });
        if (remote) {
          // O bloco novo anuncia a contagem; a fala do lote vai no lugar dela.
          pendingSay = () => texts.bulkDone;
          reloadOrDefer();
        }
      },
      (error: unknown) => {
        if (destroyed || token !== bulkToken) return;
        unlock();
        const message =
          error instanceof Error && error.message.trim() !== '' ? error.message : texts.bulkFailed;
        bulkError = el('p', 'eds-error', { role: 'alert' });
        bulkError.textContent = message;
        bulkBar.append(bulkError);
      },
    );
  }

  bulkBar.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    const button = target.closest<HTMLElement>('button');
    if (!button || !bulkBar.contains(button)) return;
    if (button.getAttribute('aria-disabled') === 'true') return;
    if (button === bulkAllButton) {
      clearBulkError();
      selectAllResultsNow();
    } else if (button === bulkClear) {
      clearBulkError();
      clearSelectionUser();
    } else if (button.dataset.action !== undefined) runBulk(button.dataset.action);
  });

  // ---------- ordenação e filtro ----------
  function applySort(next: SortCriterion[]): void {
    sort = next;
    buildHead();
    emit('sort', { sort: sort.map((c) => ({ ...c })) });
    recompute(false);
    announce(sortMessage());
  }

  function sortMessage(): string {
    if (sort.length === 0) return texts.sortCleared;
    return sort
      .map((c) =>
        fill(texts.sortedBy, {
          column: column(c.key)?.label ?? c.key,
          direction: c.direction === 'ascending' ? texts.ascending : texts.descending,
        }),
      )
      .join(' ');
  }

  function applyFilters(next: Record<string, FilterValue>, say?: () => string): void {
    if (JSON.stringify(next) !== JSON.stringify(filters)) resetAllScope();
    filters = next;
    buildHead();
    syncChips();
    emit('filter', { filters: { ...filters }, search });
    if (!say) {
      recompute();
      return;
    }
    recompute(false);
    if (remote) pendingSay = say;
    else announce(say());
  }

  // ---------- chips dos filtros ativos ----------
  function activeFilterKeys(): string[] {
    return order.filter((key) => !isEmptyFilter(filters[key]) && !!column(key));
  }

  function syncChips(): void {
    if (options.toolbar === false || options.filterChips === false) return;
    const keys = activeFilterKeys();
    if (keys.length === 0) {
      filtersBar.remove();
      return;
    }
    const list = el('ul');
    for (const key of keys) {
      const def = column(key) as DataGridColumn;
      const item = el('li');
      const chip = el('span', 'eds-chip');
      chip.append(
        document.createTextNode(
          fill(texts.filterChip, {
            column: def.label,
            description: describeFilter(def, filters[key] as FilterValue, texts, locale),
          }),
        ),
      );
      const remove = el('button', 'eds-datagrid-chip-remove', {
        type: 'button',
        'data-key': key,
        'aria-label': fill(texts.removeFilter, { column: def.label }),
      });
      remove.append(svg('eds-datagrid-chip-icon', [CLOSE_X]));
      remove.addEventListener('click', () => removeChip(key));
      chip.append(remove);
      item.append(chip);
      list.append(item);
    }
    const clearAll = el('button', 'eds-button eds-button-ghost eds-button-sm', { type: 'button' });
    clearAll.textContent = texts.clearFilters;
    clearAll.addEventListener('click', clearAllFilters);
    filtersBar.replaceChildren(list, clearAll);
    if (!filtersBar.isConnected) root.insertBefore(filtersBar, viewport);
  }

  function focusAfterChip(candidates: (string | null)[]): void {
    for (const key of candidates) {
      if (key === null) continue;
      const target = filterButtonOf(key);
      if (target) {
        target.focus({ preventScroll: true });
        return;
      }
    }
    focusActive();
  }

  function removeChip(key: string): void {
    const keys = activeFilterKeys();
    const at = keys.indexOf(key);
    const next = { ...filters };
    delete next[key];
    const def = column(key);
    applyFilters(next, () =>
      fill(texts.filterRemoved, { column: def?.label ?? key, rows: rowsText(dataCount()) }),
    );
    const neighbour = keys[at + 1] ?? keys[at - 1];
    // Pela propriedade, não por seletor: a chave da coluna pode ter aspas ou barra invertida.
    const button = neighbour
      ? (Array.from(filtersBar.querySelectorAll<HTMLElement>('.eds-datagrid-chip-remove')).find(
          (b) => b.dataset.key === neighbour,
        ) ?? null)
      : null;
    if (button) button.focus({ preventScroll: true });
    else focusAfterChip([key]);
  }

  function clearAllFilters(): void {
    const keys = activeFilterKeys();
    applyFilters({}, () => fill(texts.filtersCleared, { rows: rowsText(dataCount()) }));
    focusAfterChip(keys);
  }

  // ---------- agrupamento ----------
  const groupableColumns = (): DataGridColumn[] =>
    order.map(column).filter((c): c is DataGridColumn => !!c && groupable(c));

  function sanitizeGroupBy(keys: readonly string[]): string[] {
    const out: string[] = [];
    for (const key of keys) {
      const def = column(key);
      if (def && groupable(def) && !out.includes(key)) out.push(key);
    }
    if (out.length > MAX_GROUP_LEVELS) {
      console.warn(`[efDS.ui] DataGrid: agrupamento limitado a ${MAX_GROUP_LEVELS} níveis.`);
      out.length = MAX_GROUP_LEVELS;
    }
    return out;
  }

  function syncGroupButton(): void {
    groupButton.hidden = remote || options.groupable === false || groupableColumns().length === 0;
  }

  const groupsText = (n: number): string =>
    n === 0
      ? texts.groupsCountNone
      : n === 1
        ? texts.groupsCountOne
        : fill(texts.groupsCountMany, { count: n.toLocaleString(locale) });

  function groupedMessage(): string {
    if (groupBy.length === 0) return texts.ungrouped;
    const names = groupBy.map((key) => column(key)?.label ?? key);
    const joined =
      typeof Intl.ListFormat === 'function'
        ? new Intl.ListFormat(locale, { style: 'long', type: 'conjunction' }).format(names)
        : names.join(', ');
    const top = items?.filter((it) => it.kind === 'group' && it.level === 1).length ?? 0;
    return fill(texts.groupedBy, { columns: joined, groups: groupsText(top) });
  }

  /** Recalcula a lista plana mantendo a célula ativa; `say` anuncia depois. */
  function regroup(say?: string): void {
    const keep = items || groupBy.length > 0 ? captureActive() : null;
    buildItems();
    if (keep) restoreActive(keep);
    rebuildRows();
    if (say) announce(say);
  }

  function closeAllGroups(): void {
    collapsed.clear();
    for (const path of allGroupPaths(view, defs, groupBy, groupOptions())) collapsed.add(path);
  }

  /** `user`: veio do popover (anuncia e emite o evento); pela API fica quieto, como `setSort`. */
  function setGroupByInternal(keys: readonly string[], user: boolean): void {
    if (remote) {
      if (keys.length > 0) {
        console.warn('[efDS.ui] DataGrid: agrupamento só funciona no modo local.');
      }
      return;
    }
    const next = sanitizeGroupBy(keys);
    if (next.join() === groupBy.join()) return;
    const keep = captureActive();
    groupBy = next;
    collapsed.clear();
    buildItems();
    if (!groupsOpen && next.length > 0) {
      closeAllGroups();
      buildItems();
    }
    if (keep) restoreActive(keep);
    rebuildRows();
    syncViewsButton();
    if (user) {
      announce(groupedMessage());
      emit<DataGridGroupDetail>('group', { groupBy: [...groupBy] });
    }
  }

  function toggleGroup(path: string): void {
    if (rowEdit) {
      announce(texts.editPending);
      return;
    }
    const open = collapsed.has(path);
    if (open) collapsed.delete(path);
    else collapsed.add(path);
    regroup();
    const group = items?.find((it) => it.kind === 'group' && it.path === path);
    if (group?.kind === 'group') {
      announce(
        open
          ? fill(texts.groupOpened, { label: group.label, rows: rowsText(group.count) })
          : fill(texts.groupClosed, { label: group.label }),
      );
    }
    emit<DataGridGroupToggleDetail>('group-toggle', { path, expanded: open });
  }

  function setAllGroups(open: boolean): void {
    if (groupBy.length === 0) return;
    if (open) collapsed.clear();
    else closeAllGroups();
    regroup(open ? texts.allOpened : texts.allClosed);
  }

  function openGroupPop(): void {
    if (!pop.hidden && popOwner === groupButton) {
      closePop();
      return;
    }
    openPop(groupButton, groupButton, texts.groupTitle, groupButton);
    const form = el('form', 'eds-datagrid-pop-form', { novalidate: '' });
    const title = el('p', 'eds-datagrid-pop-title');
    title.textContent = texts.groupTitle;
    form.append(title);
    const selects: HTMLSelectElement[] = [];
    const shapes: string[] = [];
    for (let level = 0; level < MAX_GROUP_LEVELS; level++) {
      const wrap = el('div', 'eds-datagrid-pop-field');
      const id = `${uid}-group-${level + 1}`;
      const label = el('label', 'eds-label', { for: id });
      label.textContent = fill(texts.groupLevel, { level: level + 1 });
      const select = el('select', 'eds-select eds-select-sm', { id });
      wrap.append(label, select);
      form.append(wrap);
      selects.push(select);
      shapes.push('');
    }
    const refresh = (): void => {
      const chosen: string[] = [];
      selects.forEach((select, i) => {
        const blocked = i > 0 && !(selects[i - 1] as HTMLSelectElement).value;
        const current = blocked ? '' : select.value;
        const available = groupableColumns().filter((c) => !chosen.includes(c.key));
        const shape = available.map((c) => c.key).join('|');
        if (shape !== shapes[i]) {
          shapes[i] = shape;
          select.replaceChildren();
          const none = el('option');
          none.value = '';
          none.textContent = texts.groupNone;
          select.append(none);
          for (const c of available) {
            const option = el('option');
            option.value = c.key;
            option.textContent = c.label;
            select.append(option);
          }
        }
        select.value = available.some((c) => c.key === current) ? current : '';
        select.disabled = blocked;
        if (select.value) chosen.push(select.value);
      });
    };
    groupBy.forEach((key, i) => {
      const select = selects[i];
      if (!select) return;
      refresh();
      select.value = key;
    });
    refresh();
    for (const select of selects) select.addEventListener('change', refresh);
    const bulk = el('div', 'eds-datagrid-pop-actions');
    const expand = el('button', 'eds-button eds-button-ghost eds-button-sm', { type: 'button' });
    expand.textContent = texts.expandAll;
    const collapse = el('button', 'eds-button eds-button-ghost eds-button-sm', { type: 'button' });
    collapse.textContent = texts.collapseAll;
    const syncBulk = (): void => {
      for (const b of [expand, collapse]) {
        if (groupBy.length === 0) b.setAttribute('aria-disabled', 'true');
        else b.removeAttribute('aria-disabled');
      }
    };
    syncBulk();
    expand.addEventListener('click', () => {
      if (groupBy.length > 0) setAllGroups(true);
    });
    collapse.addEventListener('click', () => {
      if (groupBy.length > 0) setAllGroups(false);
    });
    bulk.append(expand, collapse);
    const buttons = el('div', 'eds-datagrid-pop-actions');
    const apply = el('button', 'eds-button eds-button-primary eds-button-sm', { type: 'submit' });
    apply.textContent = texts.apply;
    const remove = el('button', 'eds-button eds-button-ghost eds-button-sm', { type: 'button' });
    remove.textContent = texts.groupRemove;
    buttons.append(apply, remove);
    form.append(bulk, buttons);
    const finish = (keys: string[]): void => {
      closePop(false);
      setGroupByInternal(keys, true);
      groupButton.focus({ preventScroll: true });
    };
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      finish(selects.map((s) => s.value).filter((v) => v !== ''));
    });
    remove.addEventListener('click', () => finish([]));
    form.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target instanceof HTMLSelectElement) e.preventDefault();
    });
    pop.replaceChildren(form);
    placePop(groupButton);
    selects[0]?.focus();
  }

  // ---------- foco e teclado ----------
  function focusActive(): void {
    cellAt(active.row, active.col)?.focus({ preventScroll: true });
  }

  function ensureVisible(row: number): void {
    if (row >= count()) row = count() - 1;
    if (row < 0) {
      viewport.scrollTop = 0;
      return;
    }
    if (!autoHeight) {
      viewport.scrollTop = scrollForRow(row, viewport.scrollTop, bodyHeight(), rowH);
      return;
    }
    // Rola, mede, corrige: a medida real de linhas acima pode mudar a posição (no máximo 3 vezes).
    if (row >= heights.length) {
      syncHeights(count());
    }
    for (let k = 0; k < 3; k++) {
      const target = variableScrollForRow(heights, row, viewport.scrollTop, bodyHeight());
      if (Math.abs(target - viewport.scrollTop) < 1) break;
      viewport.scrollTop = target;
      render();
    }
  }

  function moveTo(row: number, col: number, focus = true): void {
    const last = lastIndex();
    const cols = displays().length;
    if (cols === 0) return;
    active = {
      row: Math.max(-1, Math.min(row, last)),
      col: Math.max(0, Math.min(col, cols - 1)),
    };
    if (count() === 0) active.row = -1;
    ensureVisible(active.row);
    ensureColumnVisible(active.col);
    render();
    if (focus) focusActive();
  }

  function pageRows(from = active.row, dir: 1 | -1 = 1): number {
    if (autoHeight && heights.length > 0) return variablePage(heights, from, bodyHeight(), dir);
    return Math.max(1, Math.floor(bodyHeight() / rowH));
  }

  function onKeydown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement;
    if (addRowEl?.contains(target)) return;
    if (editing && editing.cell.contains(target)) return;
    if (target.closest('.eds-datagrid-editor')) return;
    const cell = target.closest<HTMLElement>('[role="gridcell"], [role="columnheader"]');
    if (!cell || !grid.contains(cell)) return;
    const key = event.key;
    // Só o modificador: não é comando, nem encerra a sequência de Shift+seta.
    if (key === 'Shift' || key === 'Control' || key === 'Alt' || key === 'Meta') return;
    if (copyEnabled && (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey) {
      if (key === 'c' || key === 'C') {
        if (copyFromGrid(cell)) event.preventDefault();
        return;
      }
    }
    const onWidget = target !== cell;
    if (onWidget && (key === 'Enter' || key === ' ')) {
      if (target instanceof HTMLButtonElement || target instanceof HTMLInputElement) return;
    }
    const col = Number(cell.dataset.col);
    const holder = cell.parentElement as HTMLElement;
    const row = holder === headRow ? -1 : Number(holder.dataset.index);
    const rtl = rootDir() === 'rtl';
    const forward = rtl ? 'ArrowLeft' : 'ArrowRight';
    const back = rtl ? 'ArrowRight' : 'ArrowLeft';
    const n = lastIndex() + 1;
    const cols = displays().length;
    const d = displays()[col];
    const groupRow = row >= 0 ? groupAt(row) : undefined;
    const mod = event.ctrlKey || event.metaKey;
    // Editando a linha, o cabeçalho, a seleção e os grupos ficam sem efeito.
    const locked = rowEdit !== null;
    let handled = true;

    if (
      row === -1 &&
      !locked &&
      event.altKey &&
      (key === 'ArrowLeft' || key === 'ArrowRight') &&
      d?.kind === 'data'
    ) {
      const dir = key === forward ? 1 : -1;
      resizeBy(d.def, dir * RESIZE_STEP * (event.shiftKey ? 5 : 1));
    } else if (
      row === -1 &&
      !locked &&
      d?.kind === 'data' &&
      ((event.altKey && key === 'ArrowDown') || key === 'F4')
    ) {
      openFilter(d.def, cell);
    } else if (
      row === -1 &&
      !locked &&
      mod &&
      event.shiftKey &&
      (key === 'ArrowLeft' || key === 'ArrowRight') &&
      d?.kind === 'data'
    ) {
      moveColumn(d.def, key === forward ? 1 : -1);
    } else if (
      selectable &&
      event.shiftKey &&
      !mod &&
      !event.altKey &&
      !locked &&
      row >= 0 &&
      row < count() &&
      (key === 'ArrowDown' || key === 'ArrowUp')
    ) {
      extendSelection(row, col, key === 'ArrowDown' ? 1 : -1);
    } else if (key === forward) moveTo(row, col + 1);
    else if (key === back) moveTo(row, col - 1);
    else if (key === 'ArrowDown') moveTo(row + 1, col);
    else if (key === 'ArrowUp') moveTo(row - 1, col);
    else if (key === 'Home') moveTo(mod ? -1 : row, 0);
    else if (key === 'End') moveTo(mod ? n - 1 : row, cols - 1);
    else if (key === 'PageDown') moveTo(row + pageRows(row), col);
    else if (key === 'PageUp') moveTo(row - pageRows(row, -1), col);
    else if (key === 'a' && mod && selectable) toggleAllOn();
    else if (key === 'F2' && row >= 0) startEdit(row, col);
    else if (groupRow && (key === 'Enter' || key === ' ')) {
      if (d?.kind === 'select') toggleGroupSelection(groupRow.path);
      else toggleGroup(groupRow.path);
    } else if (key === 'Enter' || key === ' ') {
      if (row === -1) {
        if (locked) handled = false;
        else if (d?.kind === 'select') toggleAll();
        else if (d?.kind === 'data' && d.def.sortable !== false) {
          applySort(cycleSort(sort, d.def.key, event.shiftKey));
          queueMicrotask(focusActive);
        }
      } else if (d?.kind === 'select' || (key === ' ' && selectable)) {
        toggleRow(row, event.shiftKey);
      } else if (key === 'Enter') startEdit(row, col);
      else handled = false;
    } else handled = false;
    // Qualquer outra tecla (ou clique) encerra a sequência de Shift+seta.
    if (!(event.shiftKey && (key === 'ArrowDown' || key === 'ArrowUp'))) extendFrom = null;
    if (handled) event.preventDefault();
  }

  // ---------- copiar ----------
  const cleanTsv = (value: string): string => value.replace(/[\t\r\n]+/g, ' ');

  /** Copia as selecionadas (visíveis) ou a célula ativa. Devolve se tratou o atalho. */
  function copyFromGrid(cell: HTMLElement): boolean {
    const focused = document.activeElement;
    if (
      focused instanceof HTMLInputElement ||
      focused instanceof HTMLSelectElement ||
      focused instanceof HTMLTextAreaElement ||
      (focused instanceof HTMLElement && focused.isContentEditable)
    )
      return false;
    // Texto selecionado à mão: o copiar nativo cuida dele.
    if ((window.getSelection?.()?.toString() ?? '') !== '') return false;
    const cols = shownColumns();
    if (cols.length === 0) return false;
    const line = (r: DataGridRow) =>
      cols.map((c) => cleanTsv(formatCell(c, r, locale, currency))).join('\t');
    const picked = selectable ? loadedRows().filter((r) => isSelected(sel, idOf(r))) : [];
    let list: DataGridRow[];
    let scope: 'selection' | 'cell';
    let text: string;
    if (picked.length > 0) {
      list = picked;
      scope = 'selection';
      text = picked.map(line).join('\n');
    } else {
      const holder = cell.parentElement as HTMLElement;
      const row = holder === headRow ? undefined : rowAt(Number(holder.dataset.index));
      if (!row) return false;
      const d = displays()[Number(cell.dataset.col)];
      list = [row];
      scope = 'cell';
      text = d?.kind === 'data' ? cleanTsv(formatCell(d.def, row, locale, currency)) : line(row);
    }
    const detail: DataGridCopyDetail = {
      scope,
      rows: list.map((r) => ({ ...r })),
      columns: cols.map((c) => c.key),
      text,
    };
    if (!emit('copy', detail, true)) return true;
    // Remoto: marcadas em blocos ainda não carregados não entram no texto; a fala diz.
    const missing = scope === 'selection' && remote ? selCount() - list.length : 0;
    const count = list.length.toLocaleString(locale);
    const message =
      scope === 'cell'
        ? texts.copiedCell
        : missing > 0
          ? fill(texts.copiedPartial, { count, missing: missing.toLocaleString(locale) })
          : list.length === 1
            ? texts.copiedOne
            : fill(texts.copiedMany, { count });
    void writeClipboard(detail.text).then((ok) => {
      if (!destroyed) announce(ok ? message : texts.copyFailed);
    });
    return true;
  }

  async function writeClipboard(text: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Sem a API assíncrona (contexto inseguro, permissão): tenta o caminho antigo, calado.
    }
    const holder = document.activeElement;
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.setAttribute('aria-hidden', 'true');
    area.tabIndex = -1;
    area.style.position = 'fixed';
    area.style.insetBlockStart = '0';
    area.style.opacity = '0';
    document.body.append(area);
    let ok = false;
    try {
      area.select();
      ok = typeof document.execCommand === 'function' && document.execCommand('copy');
    } catch {
      ok = false;
    }
    area.remove();
    if (holder instanceof HTMLElement) holder.focus({ preventScroll: true });
    return ok;
  }

  function toggleAllOn(): void {
    if (selectionLocked()) {
      refuseSelection();
      return;
    }
    setMany(
      sel,
      loadedRows().map((r) => idOf(r)),
      true,
      selTotal(),
    );
    syncSelection();
    emitSelection();
  }

  function onFocusIn(event: FocusEvent): void {
    const cell = (event.target as HTMLElement).closest<HTMLElement>(
      '[role="gridcell"], [role="columnheader"]',
    );
    if (!cell || !grid.contains(cell) || addRowEl?.contains(cell)) return;
    const holder = cell.parentElement as HTMLElement;
    const row = holder === headRow ? -1 : Number(holder.dataset.index);
    const col = Number(cell.dataset.col);
    if (row === active.row && col === active.col) return;
    active = { row, col };
    updateTabStops();
    updatePosition();
  }

  /** Toque ou caneta numa célula que já era a ativa: abre a edição (o duplo toque disputa com o zoom). */
  let tapped: HTMLElement | null = null;

  function onClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    const cell = target.closest<HTMLElement>('[role="gridcell"], [role="columnheader"]');
    if (!cell || !grid.contains(cell) || addRowEl?.contains(cell)) return;
    const holder = cell.parentElement as HTMLElement;
    const row = holder === headRow ? -1 : Number(holder.dataset.index);
    const col = Number(cell.dataset.col);
    const d = displays()[col];
    if (target.closest('.eds-datagrid-resizer')) return;
    // A célula de seleção (linha, grupo ou cabeçalho) age só pela caixa (evento `change`).
    if (d?.kind === 'select') {
      // O `change` que vem a seguir não traz o Shift: guarda-se o do clique.
      shiftPending = event.shiftKey && target instanceof HTMLInputElement;
      return;
    }
    extendFrom = null;
    // Editando a linha, o cabeçalho é ignorado.
    if (rowEdit && row === -1) {
      announce(texts.editPending);
      return;
    }
    const clicked = row >= 0 ? groupAt(row) : undefined;
    if (clicked) {
      toggleGroup(clicked.path);
      return;
    }
    const filterButton = target.closest<HTMLElement>('.eds-datagrid-filter-btn');
    if (filterButton && d?.kind === 'data') {
      openFilter(d.def, cell, filterButton);
      return;
    }
    if (row === -1 && d?.kind === 'data' && d.def.sortable !== false) {
      active = { row, col };
      applySort(cycleSort(sort, d.def.key, event.shiftKey));
      focusActive();
      return;
    }
    if (tapped === cell && row >= 0) startEdit(row, col);
    tapped = null;
  }

  function onChange(event: Event): void {
    const box = event.target;
    if (!(box instanceof HTMLInputElement) || box.type !== 'checkbox' || !grid.contains(box))
      return;
    const holder = box.closest<HTMLElement>('[role="row"]');
    if (!holder) return;
    const shift = shiftPending;
    shiftPending = false;
    if (holder === headRow) toggleAll();
    else {
      const index = Number(holder.dataset.index);
      const group = groupAt(index);
      if (group) toggleGroupSelection(group.path);
      else toggleRow(index, shift);
    }
  }

  function onDblClick(event: MouseEvent): void {
    const cell = (event.target as HTMLElement).closest<HTMLElement>('[role="gridcell"]');
    if (!cell || !grid.contains(cell) || addRowEl?.contains(cell)) return;
    const holder = cell.parentElement as HTMLElement;
    startEdit(Number(holder.dataset.index), Number(cell.dataset.col));
  }

  // ---------- colunas: tamanho, ordem, visibilidade ----------
  function savePrefs(): void {
    syncViewsButton();
    if (!options.preferencesKey) return;
    try {
      const prefs: Prefs = {
        order: [...order],
        hidden: [...hidden],
        widths: Object.fromEntries(widths),
      };
      localStorage.setItem(options.preferencesKey, JSON.stringify(prefs));
    } catch {
      // Armazenamento indisponível: a grade segue sem lembrar.
    }
  }

  function loadPrefs(): void {
    if (!options.preferencesKey) return;
    try {
      const raw = localStorage.getItem(options.preferencesKey);
      if (!raw) return;
      const prefs = JSON.parse(raw) as Prefs;
      if (Array.isArray(prefs.order)) {
        const known = prefs.order.filter((k) => defs.some((c) => c.key === k));
        order = [...known, ...order.filter((k) => !known.includes(k))];
      }
      if (Array.isArray(prefs.hidden)) {
        hidden.clear();
        for (const k of prefs.hidden) if (defs.some((c) => c.key === k)) hidden.add(k);
      }
      for (const [k, v] of Object.entries(prefs.widths ?? {})) {
        if (typeof v === 'number' && defs.some((c) => c.key === k)) widths.set(k, v);
      }
    } catch {
      // Preferências inválidas são ignoradas.
    }
  }

  function setWidth(def: DataGridColumn, value: number): number {
    const next = Math.max(minOf(def), Math.round(value));
    widths.set(def.key, next);
    if (autoHeight) resetMeasures();
    // Com colunas virtuais, a largura nova muda quais colunas cabem na janela.
    if (refreshCols()) syncColumns();
    else applyLayout();
    return next;
  }

  function resizeBy(def: DataGridColumn, delta: number): void {
    if (def.resizable === false) return;
    const next = setWidth(def, widthOf(def) + delta);
    savePrefs();
    announce(fill(texts.resized, { column: def.label, width: next }));
    emit('column-change', { action: 'resize', key: def.key, width: next });
  }

  function moveColumn(def: DataGridColumn, delta: 1 | -1): void {
    const list = shownColumns();
    const at = list.indexOf(def);
    const other = list[at + delta];
    if (!other || other.pin !== def.pin) return;
    const a = order.indexOf(def.key);
    const b = order.indexOf(other.key);
    [order[a], order[b]] = [order[b] as string, order[a] as string];
    savePrefs();
    buildHead();
    rebuildRows();
    const col = displays().findIndex((d) => d.kind === 'data' && d.def.key === def.key);
    active = { row: -1, col };
    focusActive();
    announce(
      fill(texts.moved, { column: def.label, position: at + delta + 1, count: list.length }),
    );
    emit('column-change', {
      action: 'move',
      key: def.key,
      order: shownColumns().map((c) => c.key),
    });
  }

  function setHidden(def: DataGridColumn, off: boolean): void {
    if (off) hidden.add(def.key);
    else hidden.delete(def.key);
    savePrefs();
    buildHead();
    rebuildRows();
    announce(fill(off ? texts.columnHidden : texts.columnShown, { column: def.label }));
    emit('column-change', { action: off ? 'hide' : 'show', key: def.key });
    if (!remote && (search !== '' || sort.length > 0)) recompute(false);
  }

  /** Shift+clique na caixa não pode selecionar texto da página. */
  function onMouseDown(event: MouseEvent): void {
    const cell = (event.target as HTMLElement).closest<HTMLElement>('.eds-datagrid-select');
    if (!event.shiftKey || !cell) return;
    // Evita selecionar o texto da página; o foco, que o navegador daria, é dado aqui.
    event.preventDefault();
    if (cell.matches('[role="gridcell"]')) cell.focus({ preventScroll: true });
  }

  function onPointerDown(event: PointerEvent): void {
    const touched = (event.target as HTMLElement).closest<HTMLElement>('[role="gridcell"]');
    tapped =
      touched && event.pointerType !== 'mouse' && touched === document.activeElement
        ? touched
        : null;
    const handle = (event.target as HTMLElement).closest<HTMLElement>('.eds-datagrid-resizer');
    if (!handle || event.button > 0 || rowEdit) return;
    const cell = handle.closest<HTMLElement>('[role="columnheader"]');
    const def = column(cell?.dataset.key ?? '');
    if (!cell || !def) return;
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = widthOf(def);
    const sign = rootDir() === 'rtl' ? -1 : 1;
    cell.dataset.resizing = '';
    const move = (e: PointerEvent) => setWidth(def, startWidth + sign * (e.clientX - startX));
    const stop = () => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
      delete cell.dataset.resizing;
      dragCancel = null;
    };
    const up = () => {
      stop();
      savePrefs();
      announce(fill(texts.resized, { column: def.label, width: widthOf(def) }));
      emit('column-change', { action: 'resize', key: def.key, width: widthOf(def) });
    };
    dragCancel?.();
    dragCancel = stop;
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
  }

  // ---------- popups (filtro e painel de colunas) ----------
  function closePop(restore = true): void {
    if (pop.hidden) return;
    pop.hidden = true;
    pop.replaceChildren();
    viewsPanel = null;
    popOwner?.setAttribute('aria-expanded', 'false');
    const back = popReturn;
    popOwner = null;
    popReturn = null;
    if (restore) back?.focus({ preventScroll: true });
  }

  function placePop(anchor: HTMLElement): void {
    const a = anchor.getBoundingClientRect();
    const r = root.getBoundingClientRect();
    const width = pop.offsetWidth;
    let x = a.left - r.left;
    if (width > 0) x = Math.max(0, Math.min(x, r.width - width));
    pop.style.setProperty('--_dg-pop-x', `${x}px`);
    pop.style.setProperty('--_dg-pop-y', `${a.bottom - r.top}px`);
  }

  function openPop(anchor: HTMLElement, owner: HTMLElement, label: string, ret: HTMLElement): void {
    closePop(false);
    pop.setAttribute('aria-label', label);
    pop.hidden = false;
    popOwner = owner;
    popReturn = ret;
    owner.setAttribute('aria-expanded', 'true');
    placePop(anchor);
  }

  // ---------- filtro da coluna (operadores e E/OU) ----------
  const rowsText = (n: number): string =>
    n === 0
      ? texts.rowsCountNone
      : n === 1
        ? texts.rowsCountOne
        : fill(texts.rowsCountMany, { count: n.toLocaleString(locale) });

  function filterButtonOf(key: string): HTMLElement | null {
    const head = headCells.find((c) => c.dataset.key === key);
    return head?.querySelector<HTMLElement>('.eds-datagrid-filter-btn') ?? null;
  }

  /** Um campo só com `value` vira o formato antigo do filtro (servidores que só o conhecem seguem valendo). */
  function simplify(c: FilterCondition): FilterValue {
    switch (c.op) {
      case 'contains':
        return c.value ?? '';
      case 'in':
        return c.values ?? [];
      case 'gte':
        return { gte: c.value ?? '' };
      case 'lte':
        return { lte: c.value ?? '' };
      case 'between': {
        const range: { gte?: string; lte?: string } = {};
        if (c.value) range.gte = c.value;
        if (c.value2) range.lte = c.value2;
        return range;
      }
      default:
        return c;
    }
  }

  interface CondField {
    wrap: HTMLElement;
    input: HTMLInputElement;
    label: HTMLElement;
  }
  interface CondUI {
    node: HTMLElement;
    op: HTMLSelectElement;
    opLabel: HTMLElement;
    opHint: HTMLElement;
    opWrap: HTMLElement;
    one: CondField;
    from: CondField;
    to: CondField;
    list: HTMLFieldSetElement | null;
    remove: HTMLButtonElement;
  }

  let condSerial = 0;

  function openFilter(def: DataGridColumn, cell: HTMLElement, returnTo: HTMLElement = cell): void {
    if (def.filterable === false) return;
    active = { row: -1, col: Number(cell.dataset.col) };
    const ownerButton = cell.querySelector<HTMLElement>('.eds-datagrid-filter-btn') ?? cell;
    openPop(cell, ownerButton, fill(texts.filterTitle, { column: def.label }), returnTo);
    const ops = operatorsFor(def);
    const hasOptions = (def.options?.length ?? 0) > 0;
    const numeric = isNumeric(def.type);
    const isDate = def.type === 'date';
    const isList = (op: string): boolean => op === 'in' || op === 'notIn';
    const current = toConditions(filters[def.key]);
    const initial = current.conditions.slice(0, 2);
    // A interface mostra até 2; as demais (vindas de setFilters ou da URL) continuam valendo.
    const extras = current.conditions.slice(2);
    const initialLogic = current.logic;
    const form = el('form', 'eds-datagrid-pop-form', { novalidate: '' });
    const title = el('p', 'eds-datagrid-pop-title');
    title.textContent = fill(texts.filterTitle, { column: def.label });
    form.append(title);
    const conds: CondUI[] = [];

    const field = (id: string, labelText: string): CondField => {
      const wrap = el('div', 'eds-datagrid-pop-field');
      const label = el('label', 'eds-label', { for: id });
      label.textContent = labelText;
      const input = el('input', 'eds-input eds-input-sm', {
        type: isDate ? 'date' : 'text',
        id,
        autocomplete: 'off',
      });
      if (numeric) input.inputMode = 'decimal';
      wrap.append(label, input);
      return { wrap, input, label };
    };

    const makeCond = (seed: FilterCondition | null): CondUI => {
      const n = ++condSerial;
      const base = `${uid}-c${n}`;
      const node = el('div', 'eds-datagrid-pop-condition', { role: 'group' });
      const opWrap = el('div', 'eds-datagrid-pop-field');
      const opLabel = el('label', 'eds-label', { for: `${base}-op` });
      opLabel.append(document.createTextNode(texts.operator));
      const opHint = el('span', 'eds-visually-hidden');
      opLabel.append(opHint);
      const op = el('select', 'eds-select eds-select-sm', { id: `${base}-op` });
      const list = seed && !ops.includes(seed.op) ? [...ops, seed.op] : ops;
      for (const name of list) {
        const option = el('option');
        option.value = name;
        option.textContent = texts[`op_${name}` as keyof DataGridTexts];
        op.append(option);
      }
      op.value = seed?.op ?? defaultOperator(def);
      opWrap.append(opLabel, op);
      const one = field(`${base}-v`, texts.value);
      const from = field(`${base}-from`, texts.valueFrom);
      const to = field(`${base}-to`, texts.valueTo);
      let box: HTMLFieldSetElement | null = null;
      if (hasOptions) {
        box = el('fieldset', 'eds-datagrid-pop-field');
        const legend = el('legend', 'eds-label');
        legend.textContent = def.label;
        box.append(legend);
        for (const option of def.options ?? []) {
          const label = el('label', 'eds-check');
          const check = el('input', 'eds-checkbox', { type: 'checkbox' });
          check.value = option.value;
          check.checked = seed?.values?.includes(option.value) ?? false;
          const text = el('span');
          text.textContent = option.label;
          label.append(check, text);
          box.append(label);
        }
      }
      const remove = el('button', 'eds-button eds-button-ghost eds-button-sm', { type: 'button' });
      if (seed) {
        one.input.value = seed.value ?? (!hasOptions ? (seed.values ?? []).join(', ') : '');
        from.input.value = seed.value ?? '';
        to.input.value = seed.value2 ?? '';
      }
      node.append(opWrap, one.wrap, from.wrap, to.wrap);
      if (box) node.append(box);
      const ui: CondUI = { node, op, opLabel, opHint, opWrap, one, from, to, list: box, remove };
      showFor(ui);
      let previous = op.value;
      op.addEventListener('change', () => {
        // O valor digitado acompanha o operador quando o tipo de campo continua o mesmo.
        if (previous !== 'between' && op.value === 'between' && from.input.value === '') {
          from.input.value = one.input.value;
        } else if (previous === 'between' && op.value !== 'between' && one.input.value === '') {
          one.input.value = from.input.value;
        }
        previous = op.value;
        showFor(ui);
      });
      remove.addEventListener('click', () => removeCond(ui));
      return ui;
    };

    function showFor(ui: CondUI): void {
      const op = ui.op.value;
      const listField = isList(op) && !hasOptions;
      ui.one.wrap.hidden = !(needsValue(op as FilterOperator) || listField);
      ui.from.wrap.hidden = op !== 'between';
      ui.to.wrap.hidden = op !== 'between';
      if (ui.list) ui.list.hidden = !isList(op);
    }

    const logicSet = el('fieldset', 'eds-datagrid-pop-logic');
    const legend = el('legend', 'eds-visually-hidden');
    legend.textContent = texts.logic;
    logicSet.append(legend);
    const radios: Record<'and' | 'or', HTMLInputElement> = {
      and: el('input', 'eds-radio', { type: 'radio', name: `${uid}-logic`, value: 'and' }),
      or: el('input', 'eds-radio', { type: 'radio', name: `${uid}-logic`, value: 'or' }),
    };
    for (const kind of ['and', 'or'] as const) {
      const label = el('label', 'eds-check');
      const text = el('span');
      text.textContent = texts[kind];
      label.append(radios[kind], text);
      logicSet.append(label);
    }
    radios[initialLogic].checked = true;

    const addButton = el(
      'button',
      'eds-button eds-button-ghost eds-button-sm eds-datagrid-pop-add',
      {
        type: 'button',
      },
    );
    addButton.textContent = texts.addCondition;
    const buttons = el('div', 'eds-datagrid-pop-actions');
    const apply = el('button', 'eds-button eds-button-primary eds-button-sm', { type: 'submit' });
    apply.textContent = texts.apply;
    const clear = el('button', 'eds-button eds-button-ghost eds-button-sm', { type: 'button' });
    clear.textContent = texts.clear;
    buttons.append(apply, clear);

    function relabel(): void {
      const two = conds.length === 2;
      conds.forEach((ui, i) => {
        ui.node.setAttribute('aria-label', fill(texts.condition, { n: i + 1 }));
        ui.opHint.textContent = two && i === 1 ? `, ${fill(texts.condition, { n: 2 })}` : '';
        ui.remove.textContent = fill(texts.removeCondition, { n: i + 1 });
        if (two) ui.node.append(ui.remove);
        else ui.remove.remove();
      });
    }

    function addCond(): void {
      if (conds.length >= 2) return;
      const ui = makeCond(null);
      conds.push(ui);
      conds[0]?.node.after(logicSet);
      logicSet.after(ui.node);
      addButton.remove();
      relabel();
      announce(fill(texts.conditionAdded, { n: 2 }));
      ui.op.focus();
    }

    function removeCond(ui: CondUI): void {
      const at = conds.indexOf(ui);
      if (at < 0 || conds.length < 2) return;
      conds.splice(at, 1);
      ui.node.remove();
      logicSet.remove();
      buttons.before(addButton);
      relabel();
      announce(texts.conditionRemoved);
      clearErrors();
      if (at === 1) addButton.focus();
      else conds[0]?.op.focus();
    }

    function clearErrors(): void {
      for (const error of form.querySelectorAll('p.eds-error')) error.remove();
      for (const node of form.querySelectorAll('[aria-invalid]')) {
        node.removeAttribute('aria-invalid');
        node.removeAttribute('aria-describedby');
      }
    }

    let errorSerial = 0;
    function fail(target: HTMLElement, host: HTMLElement, message: string, n: number): void {
      const error = el('p', 'eds-error', { id: `${uid}-err${++errorSerial}` });
      error.textContent = conds.length > 1 ? fill(texts.conditionError, { n, message }) : message;
      host.append(error);
      target.setAttribute('aria-invalid', 'true');
      target.setAttribute('aria-describedby', error.id);
    }

    const stamp = (text: string): number | null => parseNumber(text) ?? parseDate(text);

    /** Lê e valida uma condição; `blank` = sem valor; `bad` = primeiro campo com erro. */
    function readCond(
      ui: CondUI,
      n: number,
    ): { cond: FilterCondition | null; bad: HTMLElement | null } {
      const op = ui.op.value as FilterOperator;
      if (op === 'empty' || op === 'notEmpty') return { cond: { op }, bad: null };
      let bad: HTMLElement | null = null;
      const typed = (f: CondField, optional: boolean): string | null => {
        const raw = f.input.value.trim();
        if (raw === '') {
          if (isDate && f.input.validity.badInput) {
            fail(f.input, f.wrap, texts.invalidDate, n);
            bad ??= f.input;
          }
          return optional ? '' : null;
        }
        if (numeric) {
          const value = parseNumber(raw);
          if (value === null) {
            fail(f.input, f.wrap, texts.invalidNumber, n);
            bad ??= f.input;
            return null;
          }
          return String(value);
        }
        return raw;
      };
      if (op === 'between') {
        const low = typed(ui.from, true);
        const high = typed(ui.to, true);
        if (bad) return { cond: null, bad };
        if (!low && !high) return conds.length > 1 ? needValue(ui, n) : { cond: null, bad: null };
        if (!low || !high) {
          const missing = !low ? ui.from : ui.to;
          fail(missing.input, missing.wrap, texts.needBothLimits, n);
          return { cond: null, bad: missing.input };
        }
        const a = stamp(low);
        const b = stamp(high);
        if (a !== null && b !== null && a > b) {
          fail(ui.to.input, ui.to.wrap, texts.limitsInverted, n);
          return { cond: null, bad: ui.to.input };
        }
        return { cond: { op, value: low, value2: high }, bad: null };
      }
      if (isList(op)) {
        const values = hasOptions
          ? Array.from(
              ui.list?.querySelectorAll<HTMLInputElement>('input:checked') ?? [],
              (c) => c.value,
            )
          : ui.one.input.value
              .split(',')
              .map((v) => v.trim())
              .filter((v) => v !== '');
        if (values.length === 0)
          return conds.length > 1 ? needValue(ui, n) : { cond: null, bad: null };
        return { cond: { op, values }, bad: null };
      }
      const value = typed(ui.one, true);
      if (bad) return { cond: null, bad };
      if (!value) return conds.length > 1 ? needValue(ui, n) : { cond: null, bad: null };
      return { cond: { op, value }, bad: null };
    }

    function needValue(
      ui: CondUI,
      n: number,
    ): { cond: FilterCondition | null; bad: HTMLElement | null } {
      const op = ui.op.value;
      const target = op === 'between' ? ui.from : isList(op) && hasOptions ? null : ui.one;
      const input = target?.input ?? ui.list?.querySelector<HTMLInputElement>('input') ?? ui.op;
      fail(input, target?.wrap ?? ui.list ?? ui.opWrap, texts.needValue, n);
      return { cond: null, bad: input };
    }

    const commit = (cleared: boolean): void => {
      clearErrors();
      const had = !isEmptyFilter(filters[def.key]);
      const next = { ...filters };
      let value: FilterValue | null = null;
      if (!cleared) {
        const results = conds.map((ui, i) => readCond(ui, i + 1));
        const bad = results.find((r) => r.bad)?.bad;
        if (bad) {
          const already = document.activeElement === bad;
          bad.focus();
          // Foco já no campo: o leitor não relê a descrição nova, então a fala leva o erro.
          const message = form.querySelector(`#${bad.getAttribute('aria-describedby') ?? ''}`);
          if (already && message?.textContent) announce(message.textContent);
          return;
        }
        const list = results.map((r) => r.cond).filter((c): c is FilterCondition => c !== null);
        if (list.length > 0) list.push(...extras);
        if (list.length === 1 && conds.length === 1) value = simplify(list[0] as FilterCondition);
        else if (list.length > 1) {
          value = { logic: radios.or.checked ? 'or' : 'and', conditions: list };
        }
      }
      if (value === null || isEmptyFilter(value)) delete next[def.key];
      else next[def.key] = value;
      closePop(false);
      const final = next[def.key];
      const say =
        final !== undefined
          ? () =>
              fill(texts.filterApplied, {
                column: def.label,
                description: describeFilter(def, final, texts, locale),
                rows: rowsText(dataCount()),
              })
          : had
            ? () => fill(texts.filterRemoved, { column: def.label, rows: rowsText(dataCount()) })
            : undefined;
      applyFilters(next, say);
      (filterButtonOf(def.key) ?? cellAt(active.row, active.col))?.focus({ preventScroll: true });
    };

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      commit(false);
    });
    form.addEventListener('keydown', (e) => {
      const target = e.target;
      if (
        e.key === 'Enter' &&
        (target instanceof HTMLSelectElement ||
          (target instanceof HTMLInputElement &&
            (target.type === 'checkbox' || target.type === 'radio')))
      ) {
        e.preventDefault();
      }
    });
    clear.addEventListener('click', () => commit(true));
    addButton.addEventListener('click', addCond);

    const seeds: (FilterCondition | null)[] = initial.length > 0 ? initial : [null];
    for (const seed of seeds) conds.push(makeCond(seed));
    form.append(conds[0]?.node as HTMLElement);
    if (conds.length === 2) {
      form.append(logicSet, (conds[1] as CondUI).node);
    } else form.append(addButton);
    if (extras.length > 0) {
      const note = el('p', 'eds-datagrid-pop-note');
      note.textContent =
        extras.length === 1
          ? texts.hiddenConditionsOne
          : fill(texts.hiddenConditionsMany, { count: extras.length });
      form.append(note);
    }
    form.append(buttons);
    relabel();
    pop.replaceChildren(form);
    placePop(cell);
    conds[0]?.op.focus();
  }

  function openColumns(): void {
    if (!pop.hidden && popOwner === colsButton) {
      closePop();
      return;
    }
    openPop(colsButton, colsButton, texts.columnsTitle, colsButton);
    const title = el('p', 'eds-datagrid-pop-title');
    title.textContent = texts.columnsTitle;
    const list = el('ul', 'eds-datagrid-pop-list');
    for (const def of order.map(column)) {
      if (!def) continue;
      const item = el('li');
      const label = el('label', 'eds-check');
      const box = el('input', 'eds-checkbox', { type: 'checkbox' });
      box.checked = !hidden.has(def.key);
      const text = el('span');
      text.textContent = def.label;
      box.addEventListener('change', () => {
        // Nunca esconde a última coluna.
        if (!box.checked && shownColumns().length <= 1) {
          box.checked = true;
          return;
        }
        setHidden(def, !box.checked);
        placePop(colsButton);
      });
      label.append(box, text);
      item.append(label);
      list.append(item);
    }
    pop.replaceChildren(title, list);
    placePop(colsButton);
    pop.querySelector<HTMLElement>('input')?.focus();
  }

  pop.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closePop();
    }
  });
  const onDocPointer = (event: Event): void => {
    if (pop.hidden) return;
    const target = event.target as Node;
    if (pop.contains(target) || popOwner?.contains(target)) return;
    closePop(false);
  };
  // Sair do popup com Tab o fecha: aberto, cobriria a grade, e o Esc já não o alcança.
  pop.addEventListener('focusout', (event) => {
    const to = event.relatedTarget;
    if (!(to instanceof Node) || pop.hidden) return;
    if (pop.contains(to) || popOwner?.contains(to)) return;
    closePop(false);
  });
  colsButton.addEventListener('click', openColumns);
  addButton.addEventListener('click', () => {
    startAddRow();
  });
  viewsButton.addEventListener('click', openViews);
  groupButton.addEventListener('click', openGroupPop);
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = window.setTimeout(
      () => {
        if (search !== searchInput.value) resetAllScope();
        search = searchInput.value;
        emit('filter', { filters: { ...filters }, search });
        recompute();
        syncViewsButton();
      },
      remote ? 250 : 150,
    );
  });

  // ---------- edição ----------
  function makeEditor(def: DataGridColumn, text: string): Editor {
    const kind =
      def.editor ?? (def.type === 'date' ? 'date' : isNumeric(def.type) ? 'number' : 'text');
    let input: Editor;
    if (kind === 'select') {
      const select = el('select', 'eds-select eds-select-sm');
      for (const option of def.options ?? []) {
        const node = el('option');
        node.value = option.value;
        node.textContent = option.label;
        select.append(node);
      }
      select.value = text;
      input = select;
    } else {
      const field = el('input', 'eds-input eds-input-sm', {
        type: kind === 'date' ? 'date' : 'text',
        autocomplete: 'off',
      });
      if (kind === 'number') field.inputMode = 'decimal';
      field.value = text;
      input = field;
    }
    input.setAttribute('aria-label', fill(texts.edit, { column: def.label }));
    input.classList.add('eds-datagrid-editor');
    return input;
  }

  /** Gravando: o campo não aceita mais mudança, mas mantém o foco. */
  function lockEditor(input: Editor, on: boolean): void {
    if (input instanceof HTMLInputElement) input.readOnly = on;
    if (on) input.setAttribute('aria-disabled', 'true');
    else input.removeAttribute('aria-disabled');
  }

  function locateRow(id: string): { row: DataGridRow; at: number; block: number } | null {
    if (remote) {
      for (const [block, list] of blocks) {
        const at = list.findIndex((r) => idOf(r) === id);
        if (at >= 0) return { row: list[at] as DataGridRow, at, block };
      }
      return null;
    }
    const at = rows.findIndex((r) => idOf(r) === id);
    return at >= 0 ? { row: rows[at] as DataGridRow, at, block: -1 } : null;
  }

  /** Posição da linha na vista atual (com grupos, na lista plana); `-1` se não está nela. */
  function indexOfId(id: string): number {
    if (remote) {
      for (const [block, list] of blocks) {
        const at = list.findIndex((r) => idOf(r) === id);
        if (at >= 0) return block * pageSize + at;
      }
      return -1;
    }
    if (items) return items.findIndex((it) => it.kind === 'row' && idOf(it.row) === id);
    return view.findIndex((r) => idOf(r) === id);
  }

  function editRowIndex(): number {
    if (!rowEdit || rowEdit.isNew) return -1;
    const known = rowAt(rowEdit.index);
    if (known && idOf(known) === rowEdit.id) return rowEdit.index;
    rowEdit.index = indexOfId(rowEdit.id);
    return rowEdit.index;
  }

  function dropRowNode(index: number): void {
    const node = rowEls.get(index);
    rebuilding++;
    try {
      node?.remove();
    } finally {
      rebuilding--;
    }
    rowEls.delete(index);
  }

  /** Grava na linha (local ou no bloco carregado) e refaz o que depende dela. */
  function applyPatch(id: string, make: (row: DataGridRow) => DataGridRow): void {
    const found = locateRow(id);
    if (!found) return;
    const copy = make(found.row);
    ids.set(copy, id);
    if (remote) {
      const list = blocks.get(found.block);
      if (list) list[found.at] = copy;
      dropRowNode(found.block * pageSize + found.at);
      render();
      return;
    }
    const wasActive = active.row >= 0 && rowAt(active.row) === found.row;
    const keep = wasActive ? null : captureActive();
    rows[found.at] = copy;
    computeLocal();
    if (wasActive) {
      let moved = items
        ? items.findIndex((it) => it.kind === 'row' && it.row === copy)
        : view.indexOf(copy);
      if (moved < 0 && items) moved = groupIndexOf(copy);
      if (moved >= 0) active.row = moved;
    } else if (keep) restoreActive(keep);
    rebuildRows();
  }

  // ---- barra de edição ----
  let bar: {
    label: string;
    fields: Map<string, Editor>;
    issues: RowIssues;
    /** Edição de célula: a barra só fica com erro ou gravando. */
    cell: boolean;
  } | null = null;

  const savingNow = (): boolean => !!(rowEdit?.saving || editing?.saving);

  function paintBar(): void {
    if (!bar) return;
    editBar.setAttribute('aria-label', bar.label);
    editTitle.textContent = savingShown ? `${bar.label}. ${texts.saving}` : bar.label;
    const general = bar.issues.general.join(' ');
    if (general === '') editGeneral.remove();
    else {
      if (editGeneral.textContent !== general) editGeneral.textContent = general;
      if (!editGeneral.isConnected) editActions.after(editGeneral);
    }
    editErrors.replaceChildren();
    let n = 0;
    for (const [key, input] of bar.fields) {
      if (!bar.issues.fields.has(key)) {
        input.removeAttribute('aria-invalid');
        input.removeAttribute('aria-describedby');
      }
    }
    for (const [key, message] of bar.issues.fields) {
      const input = bar.fields.get(key);
      const id = `${uid}-ee${++n}`;
      const item = el('li', undefined, { id });
      const button = el('button', 'eds-datagrid-edit-error', { type: 'button' });
      button.textContent = fill(texts.fieldError, {
        column: column(key)?.label ?? key,
        message,
      });
      button.addEventListener('click', () => input?.focus());
      item.append(button);
      editErrors.append(item);
      input?.setAttribute('aria-invalid', 'true');
      input?.setAttribute('aria-describedby', id);
    }
    if (n === 0) editErrors.remove();
    else if (!editErrors.isConnected) editBar.append(editErrors);
    for (const button of [editSave, editCancel]) {
      if (savingNow()) button.setAttribute('aria-disabled', 'true');
      else button.removeAttribute('aria-disabled');
    }
    if (savingNow()) editBar.setAttribute('aria-busy', 'true');
    else editBar.removeAttribute('aria-busy');
    if (!editBar.isConnected) viewport.after(editBar);
  }

  function hideBar(): void {
    if (bar) {
      for (const input of bar.fields.values()) {
        input.removeAttribute('aria-invalid');
        input.removeAttribute('aria-describedby');
      }
    }
    bar = null;
    const had = editBar.contains(document.activeElement);
    editBar.remove();
    editErrors.remove();
    editGeneral.remove();
    editBar.removeAttribute('aria-busy');
    clearTimeout(saveTimer);
    savingShown = false;
    if (had) focusActive();
  }

  function showIssues(
    issues: RowIssues,
    label: string,
    fields: Map<string, Editor>,
    cell: boolean,
  ) {
    bar = { label, fields, issues, cell };
    paintBar();
    const parts = [...issues.fields].map(([key, message]) =>
      fill(texts.fieldError, { column: column(key)?.label ?? key, message }),
    );
    announce([...parts, ...issues.general].join(' '));
    // Só leva o foco ao campo se a pessoa ainda está na grade (ou na barra).
    if (root.contains(document.activeElement)) {
      for (const key of issues.fields.keys()) {
        const input = fields.get(key);
        if (input) {
          input.focus({ preventScroll: true });
          break;
        }
      }
    }
  }

  /** Apagou o erro de um campo ao editá-lo. */
  function clearFieldIssue(key: string): void {
    if (!bar || !bar.issues.fields.delete(key)) return;
    if (bar.cell && !hasIssues(bar.issues) && !savingShown) hideBar();
    else paintBar();
  }

  /** "Salvando…" na barra só depois de 500 ms (evita piscar em respostas rápidas). */
  function armSavingText(label: string, fields: Map<string, Editor>, cell: boolean): void {
    clearTimeout(saveTimer);
    savingShown = false;
    saveTimer = window.setTimeout(() => {
      if (destroyed || !savingNow()) return;
      savingShown = true;
      if (!bar) bar = { label, fields, issues: noIssues(), cell };
      paintBar();
      announce(texts.saving);
    }, 500);
  }

  editSave.addEventListener('click', () => {
    if (editSave.getAttribute('aria-disabled') === 'true') return;
    if (rowEdit) saveRowEdit();
    else finishEdit(true, true);
  });
  editCancel.addEventListener('click', () => {
    if (editCancel.getAttribute('aria-disabled') === 'true') return;
    if (rowEdit) cancelRowEdit();
    else finishEdit(false, true);
  });
  editBar.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || savingNow()) return;
    event.preventDefault();
    event.stopPropagation();
    if (rowEdit) cancelRowEdit();
    else finishEdit(false, true);
  });

  // ---- edição de uma célula ----
  function startEdit(row: number, col: number): void {
    const d = displays()[col];
    const data = rowAt(row);
    if (!d || d.kind !== 'data' || !d.def.editable || !data) return;
    if (editRow) {
      startRowEdit(row, col, data, d.def);
      return;
    }
    if (editing) return;
    const initial = editText(d.def, data[d.def.key]);
    const state = openCell(row, col, data, d.def, initial, initial);
    if (!state) return;
    state.input.focus();
    if (state.input instanceof HTMLInputElement && state.input.type === 'text')
      state.input.select();
  }

  /** Põe o editor na célula, sem mexer no foco. */
  function openCell(
    row: number,
    col: number,
    data: DataGridRow,
    def: DataGridColumn,
    text: string,
    initial: string,
  ): CellEdit | null {
    const cell = cellAt(row, col);
    if (!cell) return null;
    const input = makeEditor(def, text);
    cell.dataset.editing = '';
    cell.replaceChildren(input);
    const state: CellEdit = {
      row,
      col,
      id: idOf(data, row),
      key: def.key,
      cell,
      input,
      initial,
      done: false,
      saving: false,
      failed: false,
      token: 0,
    };
    editing = state;
    (input as HTMLElement).addEventListener('keydown', (e: KeyboardEvent) => {
      if (state.saving) {
        if (e.key !== 'Tab') e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        finishEdit(true, true);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        finishEdit(false, true);
      } else e.stopPropagation();
    });
    input.addEventListener('input', () => {
      state.failed = false;
      clearFieldIssue(def.key);
    });
    input.addEventListener('blur', () => {
      // Linhas refeitas por baixo do editor (ou a espera do servidor) não gravam.
      if (rebuilding > 0 || editing !== state || state.done || state.saving || state.failed) return;
      if (!state.cell.isConnected) return;
      finishEdit(true, false);
    });
    return state;
  }

  /** Fim da edição de célula: solta o estado e a barra e faz a recarga que esperava por ela. */
  function endCell(state: CellEdit): void {
    state.done = true;
    state.saving = false;
    if (editing === state) editing = null;
    hideBar();
    if (deferredRefresh) setTimeout(flushDeferred);
  }

  interface CellDraft {
    state: CellEdit;
    focused: boolean;
    caret: [number, number] | null;
    issues: RowIssues | null;
  }

  /** O que a pessoa tem aberto na célula, para reabrir depois de refazer as linhas. */
  function captureCell(state: CellEdit): CellDraft {
    const { input } = state;
    return {
      state,
      focused: input === document.activeElement,
      caret:
        input instanceof HTMLInputElement && input.selectionStart !== null
          ? [input.selectionStart, input.selectionEnd ?? input.selectionStart]
          : null,
      issues: bar?.cell ? bar.issues : null,
    };
  }

  /** Reabre o editor na mesma linha e coluna; se uma delas saiu da vista, a edição acaba e é dito. */
  function restoreCell(draft: CellDraft): void {
    const old = draft.state;
    const { key } = old;
    const row = indexOfId(old.id);
    const col = displays().findIndex((d) => d.kind === 'data' && d.def.key === key);
    const data = row >= 0 ? rowAt(row) : undefined;
    const def = column(key);
    if (!data || col < 0 || !def?.editable) {
      announce(texts.editLost);
      if (draft.focused) focusActive();
      return;
    }
    active = { row, col };
    render();
    // Campo que a pessoa não mudou acompanha o valor novo; o digitado fica.
    const initial = editText(def, data[key]);
    const text = old.input.value === old.initial ? initial : old.input.value;
    const state = openCell(row, col, data, def, text, initial);
    if (!state) return;
    state.failed = old.failed;
    if (draft.focused) {
      state.input.focus({ preventScroll: true });
      if (draft.caret && state.input instanceof HTMLInputElement) {
        state.input.setSelectionRange(...draft.caret);
      }
    }
    if (draft.issues) {
      bar = {
        label: fill(texts.editingRow, { label: def.label }),
        fields: new Map([[key, state.input]]),
        issues: draft.issues,
        cell: true,
      };
      paintBar();
    }
  }

  /** Fecha a edição de célula sem gravar, devolvendo o texto. */
  function closeCell(state: CellEdit, def: DataGridColumn, refocus: boolean) {
    endCell(state);
    if (state.cell.isConnected) {
      const data = locateRow(state.id)?.row ?? rowAt(state.row);
      state.cell.removeAttribute('data-editing');
      const text = el('span', 'eds-datagrid-text');
      text.textContent = data ? formatCell(def, data, locale, currency) : '';
      state.cell.replaceChildren(text);
    }
    if (refocus) focusActive();
  }

  function finishEdit(commit: boolean, refocus: boolean): void {
    const state = editing;
    if (!state || state.done || state.saving) return;
    const d = displays()[state.col];
    const data = rowAt(state.row);
    if (!d || d.kind !== 'data' || !data) {
      endCell(state);
      return;
    }
    const def = d.def;
    if (commit) {
      const value = parseEdited(def, state.input.value);
      const message = value === undefined ? texts.required : (def.validate?.(value, data) ?? null);
      if (message) {
        const issues = noIssues();
        issues.fields.set(def.key, message);
        bar = null;
        showIssues(
          issues,
          fill(texts.editingRow, { label: def.label }),
          new Map([[def.key, state.input]]),
          true,
        );
        if (refocus) state.input.focus();
        return;
      }
      const previous = data[def.key];
      if (String(value ?? '') !== editText(def, previous)) {
        let promise: Promise<unknown> | null = null;
        const detail: DataGridEditDetail = {
          rowId: state.id,
          key: def.key,
          value,
          previous,
          row: data,
          respondWith(p) {
            promise = p;
          },
        };
        state.saving = true;
        const accepted = emit('edit', detail, true);
        state.saving = false;
        if (!accepted) {
          closeCell(state, def, refocus);
          return;
        }
        const pending = promise as Promise<unknown> | null;
        if (pending) {
          saveCell(state, def, value, pending);
          return;
        }
        endCell(state);
        applyPatch(state.id, (r) => ({ ...r, [def.key]: value }));
        settleCell(state, def);
        announce(fill(texts.edited, { column: def.label }));
        if (refocus) focusActive();
        return;
      }
    }
    closeCell(state, def, refocus);
  }

  /** O editor sobrou no DOM (a linha não foi refeita): volta o texto. */
  function settleCell(state: CellEdit, def: DataGridColumn): void {
    if (!state.cell.isConnected || !state.cell.hasAttribute('data-editing')) return;
    const data = locateRow(state.id)?.row;
    state.cell.removeAttribute('data-editing');
    const text = el('span', 'eds-datagrid-text');
    text.textContent = data ? formatCell(def, data, locale, currency) : '';
    state.cell.replaceChildren(text);
  }

  function saveCell(
    state: CellEdit,
    def: DataGridColumn,
    value: unknown,
    promise: Promise<unknown>,
  ): void {
    const token = ++editSerial;
    state.token = token;
    state.saving = true;
    state.failed = false;
    lockEditor(state.input, true);
    const node = state.cell.parentElement;
    node?.setAttribute('aria-busy', 'true');
    const label = fill(texts.editingRow, { label: def.label });
    const fields = new Map([[def.key, state.input]]);
    armSavingText(label, fields, true);
    const stale = (): boolean => destroyed || editing !== state || state.token !== token;
    promise.then(
      (result) => {
        if (stale()) return;
        node?.removeAttribute('aria-busy');
        const had = root.contains(document.activeElement);
        endCell(state);
        applyPatch(state.id, (r) => mergeSaved(r, { [def.key]: value }, result));
        settleCell(state, def);
        announce(fill(texts.edited, { column: def.label }));
        if (had) focusActive();
      },
      (error: unknown) => {
        if (stale()) return;
        node?.removeAttribute('aria-busy');
        state.saving = false;
        state.failed = true;
        clearTimeout(saveTimer);
        savingShown = false;
        const issues = normalizeRowErrors(error, [def.key], texts.saveFailed);
        if (!state.input.isConnected) {
          // A linha foi refeita durante a espera: sem editor para mostrar o erro.
          endCell(state);
          announce([...issues.fields.values(), ...issues.general].join(' '));
          return;
        }
        lockEditor(state.input, false);
        bar = null;
        showIssues(issues, label, fields, true);
      },
    );
  }

  // ---- edição por linha ----
  const editableColumns = (): DataGridColumn[] =>
    rowEdit?.isNew ? addColumns(shownColumns()) : shownColumns().filter((c) => c.editable);

  function rowDirty(): boolean {
    return !!rowEdit && rowDiff(editableColumns(), rowEdit.base, rowEdit.draft).keys.length > 0;
  }

  /** Dados novos para a linha em edição: só o que a pessoa mudou continua diferente da base. */
  function rebaseRowEdit(state: NonNullable<typeof rowEdit>, base: DataGridRow): void {
    for (const [key, text] of state.draft) {
      const def = column(key);
      if (def && text === editText(def, state.base[key])) {
        state.draft.set(key, editText(def, base[key]));
      }
    }
    state.base = base;
  }

  function lockRowFields(on: boolean): void {
    if (!rowEdit) return;
    for (const input of rowEdit.inputs.values()) lockEditor(input, on);
    const index = editRowIndex();
    const node = rowEdit.isNew ? addRowEl : index >= 0 ? rowEls.get(index) : undefined;
    if (on) node?.setAttribute('aria-busy', 'true');
    else node?.removeAttribute('aria-busy');
  }

  function wireRowEditor(input: Editor, key: string): void {
    const sync = (): void => {
      // O `change` ao sair do campo repete o valor: apagar o erro aqui tiraria a mensagem no meio do clique nela.
      if (!rowEdit || rowEdit.draft.get(key) === input.value) return;
      if (rowEdit.saving) {
        // O `select` não tem readonly: desfaz a troca feita por toque durante a gravação.
        input.value = rowEdit.draft.get(key) ?? '';
        return;
      }
      rowEdit.draft.set(key, input.value);
      clearFieldIssue(key);
    };
    input.addEventListener('input', sync);
    input.addEventListener('change', sync);
    input.addEventListener('mousedown', (e) => {
      if (rowEdit?.saving) e.preventDefault();
    });
    (input as HTMLElement).addEventListener('keydown', (e: KeyboardEvent) => {
      if (rowEdit?.saving) {
        if (e.key !== 'Tab') e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        saveRowEdit();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        cancelRowEdit();
      } else e.stopPropagation();
    });
  }

  /** Troca o texto das células editáveis pelos campos, com o rascunho. */
  function decorateEditRow(node: HTMLElement, row: DataGridRow): void {
    const state = rowEdit;
    if (!state) return;
    state.inputs.clear();
    node.dataset.editing = '';
    displays().forEach((d, index) => {
      if (d.kind !== 'data' || !d.def.editable) return;
      const cell = cellOf(node, index);
      if (!cell) return;
      const input = makeEditor(
        d.def,
        state.draft.get(d.def.key) ?? editText(d.def, row[d.def.key]),
      );
      cell.dataset.editing = '';
      cell.replaceChildren(input);
      state.inputs.set(d.def.key, input);
      wireRowEditor(input, d.def.key);
    });
    if (state.saving) {
      for (const input of state.inputs.values()) lockEditor(input, true);
      node.setAttribute('aria-busy', 'true');
    }
    if (bar) bar.fields = state.inputs;
    if (bar) paintBar();
  }

  function rowTitle(row: DataGridRow, index: number): string {
    return (
      rowLabelText(row, dataIndex(index)) ||
      fill(texts.positionOpen, { row: (rowOrdinal(index) + 1).toLocaleString(locale) })
    );
  }

  function startRowEdit(row: number, col: number, data: DataGridRow, def: DataGridColumn): void {
    const id = idOf(data, row);
    if (rowEdit) {
      if (rowEdit.id === id) {
        rowEdit.inputs.get(def.key)?.focus();
        return;
      }
      if (rowEdit.saving) return;
      if (rowDirty()) {
        announce(texts.editPending);
        return;
      }
      endRowEdit(false);
    }
    const draft = new Map<string, string>();
    for (const c of editableColumns()) draft.set(c.key, editText(c, data[c.key]));
    rowEdit = {
      id,
      base: data,
      index: row,
      draft,
      inputs: new Map(),
      saving: false,
      token: 0,
      isNew: false,
    };
    active = { row, col };
    toolbar.setAttribute('inert', '');
    filtersBar.setAttribute('inert', '');
    dropRowNode(row);
    bar = null;
    bar = {
      label: fill(texts.editingRow, { label: rowTitle(data, row) }),
      fields: rowEdit.inputs,
      issues: noIssues(),
      cell: false,
    };
    render();
    paintBar();
    syncBulk();
    const input = rowEdit.inputs.get(def.key);
    // Primeiro a barra, depois o campo: cabendo os dois na janela, ficam os dois; senão vale o campo.
    editBar.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    input?.focus();
    if (input instanceof HTMLInputElement && input.type === 'text') input.select();
    announce(`${bar.label}. ${texts.editRowHint}`);
  }

  /** Sai da edição da linha (sem gravar nem anunciar); `refocus` devolve o foco à célula. */
  function endRowEdit(refocus: boolean): void {
    const state = rowEdit;
    if (!state) return;
    const index = editRowIndex();
    rowEdit = null;
    toolbar.removeAttribute('inert');
    filtersBar.removeAttribute('inert');
    hideBar();
    if (state.isNew) unmountAddRow();
    if (index >= 0) {
      dropRowNode(index);
      render();
    }
    syncBulk();
    if (refocus) {
      if (index >= 0) active.row = index;
      focusActive();
    }
    if (deferredRefresh) {
      deferredRefresh = false;
      if (remote) reloadRemote();
    }
  }

  function cancelRowEdit(): void {
    if (!rowEdit || rowEdit.saving) return;
    const wasNew = rowEdit.isNew;
    endRowEdit(!wasNew);
    if (wasNew) {
      // Cancelar a inclusão devolve o foco ao botão que a abriu.
      addButton.focus({ preventScroll: true });
      announce(texts.addCancelled);
    } else announce(texts.editCancelled);
  }

  function saveRowEdit(): void {
    const state = rowEdit;
    if (!state || state.saving || destroyed) return;
    if (state.isNew) {
      saveAddRow(state);
      return;
    }
    const cols = editableColumns();
    const diff = rowDiff(cols, state.base, state.draft);
    if (diff.keys.length === 0) {
      // Sem alteração: fecha sem evento.
      endRowEdit(true);
      return;
    }
    const issues = collectIssues(cols, state.base, diff, options.validateRow, texts.required);
    if (hasIssues(issues)) {
      showIssues(issues, bar?.label ?? '', state.inputs, false);
      return;
    }
    let promise: Promise<unknown> | null = null;
    const detail: DataGridRowEditDetail = {
      rowId: state.id,
      values: diff.values,
      previous: diff.previous,
      row: state.base,
      respondWith(p) {
        promise = p;
      },
    };
    // `preventDefault`: a linha continua em edição (o app já mostrou o motivo).
    if (!emit('row-edit', detail, true)) return;
    const pending = promise as Promise<unknown> | null;
    if (pending) saveRow(state, diff.values, pending);
    else finishRowSave(state, diff.values, undefined);
  }

  function finishRowSave(
    state: NonNullable<typeof rowEdit>,
    values: Record<string, unknown>,
    result: unknown,
  ): void {
    if (state.isNew) {
      finishAdd(state, values, result);
      return;
    }
    const had = root.contains(document.activeElement);
    state.saving = false;
    endRowEdit(false);
    applyPatch(state.id, (r) => mergeSaved(r, values, result));
    const at = indexOfId(state.id);
    const saved = locateRow(state.id)?.row ?? state.base;
    announce(fill(texts.rowSaved, { label: rowTitle(saved, Math.max(at, 0)) }));
    if (at >= 0) active.row = at;
    if (had) focusActive();
  }

  function saveRow(
    state: NonNullable<typeof rowEdit>,
    values: Record<string, unknown>,
    promise: Promise<unknown>,
  ): void {
    const token = ++editSerial;
    state.token = token;
    state.saving = true;
    lockRowFields(true);
    armSavingText(bar?.label ?? '', state.inputs, false);
    paintBar();
    const stale = (): boolean => destroyed || rowEdit !== state || state.token !== token;
    promise.then(
      (result) => {
        if (stale()) return;
        finishRowSave(state, values, result);
      },
      (error: unknown) => {
        if (stale()) return;
        state.saving = false;
        clearTimeout(saveTimer);
        savingShown = false;
        lockRowFields(false);
        const keys = editableColumns().map((c) => c.key);
        showIssues(
          normalizeRowErrors(error, keys, texts.saveFailed),
          bar?.label ?? '',
          state.inputs,
          false,
        );
      },
    );
  }

  // ---- linha nova ----
  function unmountAddRow(): void {
    addRowEl?.remove();
    addRowEl = null;
  }

  /** Monta a linha nova no cabeçalho (fixa no topo), com o rascunho. Refaz se as colunas mudarem. */
  function mountAddRow(): void {
    const state = rowEdit;
    if (!state?.isNew) return;
    const focused = document.activeElement;
    const focusedKey = [...state.inputs].find(([, input]) => input === focused)?.[0] ?? null;
    unmountAddRow();
    state.inputs.clear();
    const cols = addColumns(shownColumns());
    const node = el('div', 'eds-datagrid-row eds-datagrid-add-row', {
      role: 'row',
      'aria-label': texts.newRow,
      'data-editing': '',
    });
    displays().forEach((d, index) => {
      const cell = el('div', 'eds-datagrid-cell', { role: 'gridcell', 'data-col': String(index) });
      if (d.kind === 'select') {
        cell.classList.add('eds-datagrid-select');
        cell.setAttribute('aria-colindex', '1');
        cell.setAttribute('aria-readonly', 'true');
      } else {
        cell.setAttribute('aria-colindex', String(d.all));
        if (isNumeric(d.def.type)) cell.classList.add('eds-datagrid-num');
        if (cols.includes(d.def)) {
          const input = makeEditor(d.def, state.draft.get(d.def.key) ?? '');
          cell.dataset.editing = '';
          cell.append(input);
          state.inputs.set(d.def.key, input);
          wireRowEditor(input, d.def.key);
        } else cell.setAttribute('aria-readonly', 'true');
      }
      node.append(cell);
    });
    stampCells(node);
    head.append(node);
    addRowEl = node;
    applyLayout();
    if (state.saving) lockRowFields(true);
    if (bar) bar.fields = state.inputs;
    if (bar) paintBar();
    if (focusedKey !== null) state.inputs.get(focusedKey)?.focus({ preventScroll: true });
  }

  function startAddRow(given?: Record<string, unknown>): boolean {
    if (destroyed) return false;
    const cols = addColumns(shownColumns());
    if (cols.length === 0) return false;
    if (rowEdit) {
      if (rowEdit.isNew) {
        [...rowEdit.inputs.values()][0]?.focus();
        return true;
      }
      if (rowEdit.saving) return false;
      if (rowDirty()) {
        announce(texts.editPending);
        return false;
      }
      endRowEdit(false);
    }
    if (editing || bulkBusy) {
      announce(texts.editPending);
      return false;
    }
    closePop(false);
    // Todas as colunas: `defaultValue` vale também na que a pessoa não edita.
    const defaults = addDefaults(defs, given);
    rowEdit = {
      id: NEW_ID,
      base: defaults,
      index: -1,
      draft: addDraft(cols, defaults),
      inputs: new Map(),
      saving: false,
      token: 0,
      isNew: true,
    };
    toolbar.setAttribute('inert', '');
    filtersBar.setAttribute('inert', '');
    bar = { label: texts.newRow, fields: rowEdit.inputs, issues: noIssues(), cell: false };
    mountAddRow();
    render();
    paintBar();
    syncBulk();
    const first = [...rowEdit.inputs.values()][0];
    editBar.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    first?.focus();
    if (first instanceof HTMLInputElement && first.type === 'text') first.select();
    announce(`${texts.newRow}. ${texts.newRowHint}`);
    return true;
  }

  function saveAddRow(state: NonNullable<typeof rowEdit>): void {
    const cols = addColumns(shownColumns());
    const out = collectAddValues(
      cols,
      state.base,
      state.draft,
      options.validateRow,
      texts.required,
    );
    if (hasIssues(out.issues)) {
      showIssues(out.issues, bar?.label ?? texts.newRow, state.inputs, false);
      return;
    }
    let promise: Promise<unknown> | null = null;
    const detail: DataGridRowAddDetail = {
      values: { ...out.values },
      respondWith(p) {
        promise = p;
      },
    };
    // `preventDefault`: a linha continua aberta (o app já mostrou o motivo).
    if (!emit('row-add', detail, true)) return;
    const pending = promise as Promise<unknown> | null;
    if (pending) saveRow(state, out.values, pending);
    else finishAdd(state, out.values, undefined);
  }

  /** Abre os grupos que escondem a linha (ela entrou nos dados e passa no filtro). */
  function openGroupsOf(row: DataGridRow): void {
    const parts: string[] = [];
    for (const key of groupBy) {
      const def = column(key);
      if (!def) break;
      const id = groupKey(def, row[key]);
      parts.push(id === '' ? '\u0000' : id);
      collapsed.delete(parts.join(GROUP_SEP));
    }
  }

  function finishAdd(
    state: NonNullable<typeof rowEdit>,
    values: Record<string, unknown>,
    result: unknown,
  ): void {
    state.saving = false;
    // O recarregamento do remoto é feito aqui: não vale deixar o adiado rodar também.
    deferredRefresh = false;
    endRowEdit(false);
    if (remote) {
      pendingSay = () => texts.rowAdded;
      // "Todos os resultados" não pode passar a incluir a linha recém-criada.
      resetAllScope(true);
      reloadRemote();
      addButton.focus({ preventScroll: true });
      return;
    }
    const merged = mergeSaved({}, values, result);
    const rid = options.rowId;
    const keyName = typeof rid === 'string' ? rid : 'id';
    let id: string | undefined =
      typeof rid === 'function'
        ? result && typeof result === 'object'
          ? rid(merged, rows.length)
          : undefined
        : merged[keyName] !== undefined && merged[keyName] !== null
          ? String(merged[keyName])
          : undefined;
    if (id === undefined) {
      if (result && typeof result === 'object') {
        console.warn('[efDS.ui] DataGrid: a linha devolvida em respondWith precisa trazer o id.');
      }
      id = options.createRowId?.() ?? tempRowId();
      if (typeof rid !== 'function') merged[keyName] = id;
    }
    ids.set(merged, id);
    rows.push(merged);
    computeLocal();
    let at = items
      ? items.findIndex((it) => it.kind === 'row' && it.row === merged)
      : view.indexOf(merged);
    if (at < 0 && items && view.includes(merged)) {
      openGroupsOf(merged);
      buildItems();
      at = items ? items.findIndex((it) => it.kind === 'row' && it.row === merged) : -1;
    }
    const col = Math.max(
      0,
      displays().findIndex((d) => d.kind === 'data'),
    );
    if (at >= 0) active = { row: at, col };
    rebuildRows();
    syncSelection();
    if (at >= 0) {
      ensureVisible(at);
      render();
      focusActive();
      announce(texts.rowAdded);
    } else {
      addButton.focus({ preventScroll: true });
      announce(texts.rowAddedHidden);
    }
  }

  // ---------- visões salvas ----------
  const viewInclude = options.views?.include;

  /** O estado de fábrica da grade: o que "Voltar ao padrão" restaura. */
  function defaultViewState(): ViewState {
    return {
      search: '',
      filters: {},
      sort: [],
      groupBy: remote ? [] : [...(options.groupBy ?? [])],
      order: defs.map((c) => c.key),
      hidden: defs.filter((c) => c.hidden).map((c) => c.key),
      widths: {},
    };
  }

  const captureView = (): ViewState => ({
    search,
    filters: { ...filters },
    sort: sort.map((c) => ({ ...c })),
    groupBy: [...groupBy],
    order: [...order],
    hidden: [...hidden],
    widths: Object.fromEntries(widths),
  });

  /** A visão atual é da pessoa e o estado de agora difere dela. */
  function viewModified(): boolean {
    const name = viewsModel?.current() ?? null;
    const view = name === null ? undefined : viewsModel?.find(name);
    return !!view && !viewMatches(captureView(), view.state, viewInclude);
  }

  function syncViewsButton(): void {
    if (!viewsModel) return;
    const name = viewsModel.current();
    const text =
      name === null
        ? texts.views
        : fill(texts.viewCurrent, {
            name: viewModified() ? fill(texts.viewModified, { name }) : name,
          });
    if (viewsButton.textContent !== text) viewsButton.textContent = text;
  }

  /** Aplica as partes incluídas de uma visão; colunas que não existem mais são ignoradas. */
  function applyViewState(raw: ViewState, say: string | null): void {
    const st = pickViewState(
      sanitizeViewState(
        raw,
        defs.map((c) => c.key),
      ),
      viewInclude,
    );
    const was = JSON.stringify([filters, search, sort]);
    if (st.search !== undefined) {
      search = st.search;
      searchInput.value = search;
    }
    if (st.filters !== undefined) {
      filters = Object.fromEntries(
        Object.entries(st.filters).filter(([, value]) => !isEmptyFilter(value)),
      );
    }
    if (st.sort !== undefined) sort = st.sort.map((c) => ({ ...c }));
    if (JSON.stringify([filters, search, sort]) !== was) resetAllScope();
    if (st.order !== undefined)
      order = [...st.order, ...order.filter((k) => !st.order?.includes(k))];
    if (st.hidden !== undefined) {
      hidden.clear();
      for (const key of st.hidden) hidden.add(key);
      // Nunca esconde todas as colunas.
      if (shownColumns().length === 0 && order[0] !== undefined) hidden.delete(order[0]);
    }
    if (st.widths !== undefined) {
      widths.clear();
      for (const [key, value] of Object.entries(st.widths)) {
        const def = column(key);
        if (def) widths.set(key, Math.max(minOf(def), Math.round(value)));
      }
    }
    if (st.groupBy !== undefined && !remote) {
      groupBy = sanitizeGroupBy(st.groupBy);
      collapsed.clear();
    }
    buildHead();
    syncChips();
    savePrefs();
    recompute(false);
    if (!remote && !groupsOpen && groupBy.length > 0) {
      closeAllGroups();
      regroup();
    }
    if (st.sort !== undefined) emit('sort', { sort: sort.map((c) => ({ ...c })) });
    if (st.search !== undefined || st.filters !== undefined) {
      emit('filter', { filters: { ...filters }, search });
    }
    if (st.groupBy !== undefined) emit<DataGridGroupDetail>('group', { groupBy: [...groupBy] });
    if (st.order !== undefined || st.hidden !== undefined || st.widths !== undefined) {
      emit('column-change', { action: 'view', key: '', order: shownColumns().map((c) => c.key) });
    }
    if (say !== null) {
      if (remote) pendingSay = () => `${say} ${countMessage(count())}`;
      else announce(`${say} ${countMessage(dataCount())}`);
    }
  }

  /** `name` `null` volta ao padrão. `quiet`: sem fala nem evento (aplicação inicial). */
  function applyView(name: string | null, quiet = false): boolean {
    if (!viewsModel) return false;
    if (rowEdit || editing) {
      announce(texts.editPending);
      return false;
    }
    const view = name === null ? null : viewsModel.find(name);
    if (name !== null && !view) return false;
    applyViewState(
      view ? view.state : defaultViewState(),
      quiet ? null : view ? fill(texts.viewApplied, { name: view.name }) : texts.viewResetDone,
    );
    viewsModel.select(view ? view.name : null);
    syncViewsButton();
    if (!quiet) {
      emit('view-change', {
        name: viewsModel.current(),
        views: viewsModel.list(),
        reason: view ? 'apply' : 'reset',
      });
    }
    return true;
  }

  const viewResult = (result: ViewResult, say: () => string): boolean => {
    if (!result.ok) return false;
    syncViewsButton();
    announce(say());
    return true;
  };

  function openViews(): void {
    if (!viewsModel) return;
    if (!pop.hidden && popOwner === viewsButton) {
      closePop();
      return;
    }
    openPop(viewsButton, viewsButton, texts.viewsTitle, viewsButton);
    const model = viewsModel;
    model.reload();
    viewsPanel = createViewsPanel({
      texts,
      uid,
      list: () => model.list(),
      current: () => model.current(),
      canUpdate: () => {
        const name = model.current();
        return name !== null && !model.find(name)?.preset && viewModified();
      },
      storedNote: () => {
        if (!options.views?.storageKey || options.views.onChange) return null;
        const has = (part: ViewPart) => !viewInclude || viewInclude.includes(part);
        if (has('filters')) return has('search') ? texts.viewsStored : texts.viewsStoredFilters;
        return has('search') ? texts.viewsStoredSearch : texts.viewsStoredPlain;
      },
      apply: (name) => {
        if (applyView(name)) closePop();
      },
      save(name) {
        const result = model.save(name, captureView());
        viewResult(result, () => fill(texts.viewSaved, { name: model.current() ?? name }));
        return result;
      },
      update() {
        const result = model.update(captureView());
        viewResult(result, () => fill(texts.viewUpdated, { name: model.current() ?? '' }));
        return result;
      },
      rename(from, to) {
        const result = model.rename(from, to);
        viewResult(result, () => fill(texts.viewRenamed, { name: normalizeViewName(to) }));
        return result;
      },
      remove(name) {
        const result = model.remove(name);
        viewResult(result, () => fill(texts.viewDeleted, { name }));
        return result;
      },
      place: () => placePop(viewsButton),
    });
    pop.replaceChildren(viewsPanel.root);
    placePop(viewsButton);
    viewsPanel.focus();
  }

  // ---------- exportação ----------
  async function exportNow(format: ExportFormat, extra: ExportOptions = {}): Promise<string> {
    // Só o gerador do formato pedido é carregado (import dinâmico por subcaminho); o `/export`
    // inteiro entra estático só pelas regras de dados, então o carregamento sob demanda vale no ESM.
    const { exportFile } = await FORMAT_LOADERS[format]();
    const cols = shownColumns();
    const totals = remote ? remoteTotals : localTotals;
    const loaded = loadedRows();
    // Remoto: o total do servidor é de toda a consulta; só entra se o arquivo tiver todas as linhas.
    const complete = !remote || (totalKnown && loaded.length === remoteTotal);
    const totalRow: Record<string, unknown> | null =
      format !== 'json' && options.exportTotals !== false && totals && hasFoot() && complete
        ? (() => {
            const out: Record<string, unknown> = {};
            let first = true;
            for (const c of cols) {
              const value = totals[c.key] ?? null;
              if (c.aggregate) out[c.key] = c.aggregateFormat ? c.aggregateFormat(value) : value;
              else if (first) out[c.key] = texts.total;
              first = false;
            }
            return out;
          })()
        : null;
    const name = exportFile(
      {
        columns: cols.map((c) => ({ key: c.key, label: c.label, type: c.type })),
        rows: loaded
          .map((r) => {
            const out: Record<string, unknown> = {};
            for (const c of cols) out[c.key] = c.format ? c.format(r[c.key], r) : r[c.key];
            return out;
          })
          .concat(totalRow ? [totalRow] : []),
      },
      { ...options.exportOptions, ...extra },
    );
    announce(fill(texts.exported, { file: name }));
    return name;
  }

  // ---------- ligações ----------
  const onScroll = (): void => render();
  viewport.addEventListener('scroll', onScroll, { passive: true });
  root.addEventListener('keydown', onKeydown);
  root.addEventListener('focusin', onFocusIn);
  root.addEventListener('click', onClick);
  root.addEventListener('change', onChange);
  root.addEventListener('dblclick', onDblClick);
  root.addEventListener('pointerdown', onPointerDown);
  root.addEventListener('mousedown', onMouseDown);
  document.addEventListener('pointerdown', onDocPointer);
  const observer =
    typeof ResizeObserver === 'function'
      ? new ResizeObserver(() => {
          if (destroyed) return;
          // Mudou a largura: o texto quebra em outros pontos, então as medidas antigas não valem.
          if (autoHeight && viewport.clientWidth !== lastViewportWidth) {
            lastViewportWidth = viewport.clientWidth;
            resetMeasures();
          }
          render();
        })
      : null;
  observer?.observe(viewport);
  lastViewportWidth = viewport.clientWidth;
  if (autoHeight && typeof ResizeObserver === 'function') {
    rowObserver = new ResizeObserver(() => {
      if (!destroyed) render();
    });
  }

  // ---------- inicialização ----------
  function setDefs(next: DataGridColumn[]): void {
    defs = next;
    order = next.map((c) => c.key);
    hidden.clear();
    for (const c of next) if (c.hidden) hidden.add(c.key);
    widths.clear();
    loadPrefs();
  }

  function setRows(next: readonly DataGridRow[]): void {
    rows = [...next];
    rows.forEach((row, i) => idOf(row, i));
  }

  setDefs(options.columns);
  if (options.data) setRows(options.data);
  if (remote && (options.groupBy?.length ?? 0) > 0) {
    console.warn('[efDS.ui] DataGrid: agrupamento só funciona no modo local.');
  }
  if (!remote) groupBy = sanitizeGroupBy(options.groupBy ?? []);
  syncGroupButton();
  measure();
  buildHead();
  syncChips();
  if (remote) reloadRemote();
  else {
    recompute(false);
    if (!groupsOpen && groupBy.length > 0) {
      closeAllGroups();
      regroup();
    }
  }
  clampActive();
  updateTabStops();
  if (viewsModel && options.views?.initial) applyView(options.views.initial, true);

  return {
    element: root,
    setData(next) {
      setRows(next);
      if (!remote) {
        if (rowEdit && !rowEdit.isNew) {
          // O rascunho continua se a linha ainda existe; senão a edição acaba e a resposta atrasada é ignorada.
          const kept = rows.find((r) => idOf(r) === rowEdit?.id);
          if (kept) rebaseRowEdit(rowEdit, kept);
          else {
            endRowEdit(false);
            announce(texts.editLost);
          }
        }
        recompute(false);
      }
    },
    setColumns(next) {
      if (rowEdit) endRowEdit(false);
      setDefs(next);
      sort = sort.filter((c) => !!column(c.key));
      groupBy = sanitizeGroupBy(groupBy);
      syncGroupButton();
      buildHead();
      syncChips();
      // Colunas novas não esperam a edição de célula: as linhas desenhadas são das antigas.
      if (remote) reloadRemote();
      else recompute(false);
    },
    refresh,
    setSort(next) {
      sort = next.map((c) => ({ ...c }));
      buildHead();
      recompute(false);
    },
    setFilters(next) {
      if (JSON.stringify(next) !== JSON.stringify(filters)) resetAllScope();
      filters = { ...next };
      buildHead();
      syncChips();
      recompute(false);
    },
    setGroupBy(keys) {
      setGroupByInternal(keys, false);
    },
    expandAll() {
      setAllGroups(true);
    },
    collapseAll() {
      setAllGroups(false);
    },
    setSearch(text) {
      if (text !== search) resetAllScope();
      search = text;
      searchInput.value = text;
      recompute(false);
      syncViewsButton();
    },
    getSelection: () => [...sel.ids],
    setSelection(next) {
      replaceIds(sel, next);
      syncSelection();
    },
    getSelectionState: selectionDetail,
    clearSelection() {
      resetSelection(sel);
      syncSelection();
    },
    selectAllResults() {
      selectAllResultsNow();
    },
    setBulkActions(next) {
      bulkActions = next.map((a) => ({ ...a }));
      buildBulkActions();
      syncBulk();
    },
    startAddRow,
    getViews: () => viewsModel?.list() ?? [],
    getCurrentView: () => viewsModel?.current() ?? null,
    applyView: (name) => applyView(name),
    saveView(name) {
      if (!viewsModel) return false;
      return viewResult(viewsModel.save(name, captureView()), () =>
        fill(texts.viewSaved, { name: viewsModel.current() ?? name }),
      );
    },
    renameView(from, to) {
      if (!viewsModel) return false;
      return viewResult(viewsModel.rename(from, to), () =>
        fill(texts.viewRenamed, { name: normalizeViewName(to) }),
      );
    },
    removeView(name) {
      if (!viewsModel) return false;
      return viewResult(viewsModel.remove(name), () => fill(texts.viewDeleted, { name }));
    },
    setViews(list) {
      viewsModel?.setOwn(list);
      syncViewsButton();
      viewsPanel?.refresh();
    },
    getState(): DataGridState {
      return {
        sort: sort.map((c) => ({ ...c })),
        filters: { ...filters },
        search,
        selection: [...sel.ids],
        total: dataCount(),
        columns: shownColumns().map((c) => c.key),
        widths: Object.fromEntries(shownColumns().map((c) => [c.key, widthOf(c)])),
        groupBy: [...groupBy],
        collapsed: [...collapsed],
      };
    },
    scrollToRow(index) {
      ensureVisible(Math.max(0, Math.min(index, count() - 1)));
      render();
    },
    focusCell(row, col) {
      moveTo(row, col);
    },
    export: exportNow,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      controller?.abort();
      dragCancel?.();
      clearTimeout(searchTimer);
      clearTimeout(announceTimer);
      clearTimeout(saveTimer);
      observer?.disconnect();
      rowObserver?.disconnect();
      document.removeEventListener('pointerdown', onDocPointer);
      root.removeEventListener('keydown', onKeydown);
      root.removeEventListener('focusin', onFocusIn);
      root.removeEventListener('click', onClick);
      root.removeEventListener('change', onChange);
      root.removeEventListener('dblclick', onDblClick);
      root.removeEventListener('pointerdown', onPointerDown);
      root.removeEventListener('mousedown', onMouseDown);
      root.replaceChildren(...originalChildren);
      root.removeAttribute('data-eds-datagrid-ready');
      root.style.removeProperty('--eds-datagrid-row-height');
      root.removeAttribute('data-row-height');
      if (originalClass === null) root.removeAttribute('class');
      else root.setAttribute('class', originalClass);
    },
  };
}
