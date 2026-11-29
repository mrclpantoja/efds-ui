/**
 * DataGrid: grade por dados (não por DOM existente), com virtualização de linhas e o padrão APG Grid.
 * O JS só monta elementos com as classes `.eds-datagrid*` do core e grava geometria em custom
 * properties (`--_dg-*`); nenhuma cor, espaço ou raio passa por aqui.
 */
import { emptyTableQuery, getLocale, toTableSearchParams } from '@efds-ui/behavior/export';
import type { ExportData, ExportFormat, ExportOptions } from '@efds-ui/behavior/export';
import {
  buildView,
  cycleSort,
  editText,
  formatCell,
  isNumeric,
  parseEdited,
  scrollForRow,
  windowRange,
} from './model';
import { defaultTexts, fill } from './texts';
import type {
  DataGrid,
  DataGridColumn,
  DataGridCopyDetail,
  DataGridEditDetail,
  DataGridOptions,
  DataGridRow,
  DataGridState,
  DataGridTexts,
  FilterValue,
  SortCriterion,
  TableQuery,
} from './types';

const SVG = 'http://www.w3.org/2000/svg';
const FALLBACK_ROWS = 12;
const DEFAULT_WIDTH = 160;
const MIN_WIDTH = 72;
const RESIZE_STEP = 16;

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
  const selection = new Set<string>();
  let rows: DataGridRow[] = [];
  let view: DataGridRow[] = [];
  const ids = new WeakMap<object, string>();
  let rowH = options.rowHeight ?? 0;
  let active = { row: 0, col: 0 };
  let editing: {
    row: number;
    col: number;
    cell: HTMLElement;
    input: HTMLInputElement | HTMLSelectElement;
    done: boolean;
  } | null = null;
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
  if (options.rowHeight)
    root.style.setProperty('--eds-datagrid-row-height', `${options.rowHeight}px`);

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
  actions.append(colsButton);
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
  grid.append(head, body);
  const overlay = el('div', 'eds-datagrid-overlay');
  overlay.hidden = true;
  viewport.append(grid, overlay);
  const status = el('div', 'eds-visually-hidden', { role: 'status', 'aria-live': 'polite' });
  const pop = el('div', 'eds-datagrid-pop', { role: 'dialog' });
  pop.hidden = true;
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
    clearTimeout(announceTimer);
    announceTimer = window.setTimeout(() => {
      status.textContent = text;
    }, 60);
  }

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
  function rowName(row: DataGridRow, index: number): string {
    let label = '';
    if (options.rowLabel) label = String(options.rowLabel(row, index) ?? '').trim();
    else {
      const first = shownColumns()[0];
      if (first) label = formatCell(first, row, locale, currency).trim();
    }
    return label
      ? fill(texts.selectRowNamed, { label })
      : fill(texts.selectRow, { row: index + 1 });
  }

  function count(): number {
    return remote ? (remoteTotal ?? 0) : view.length;
  }

  function rowAt(i: number): DataGridRow | undefined {
    if (i < 0) return undefined;
    if (!remote) return view[i];
    return blocks.get(Math.floor(i / pageSize))?.[i % pageSize];
  }

  function loadedRows(): DataGridRow[] {
    if (!remote) return view;
    const out: DataGridRow[] = [];
    for (const key of [...blocks.keys()].sort((a, b) => a - b))
      out.push(...(blocks.get(key) ?? []));
    return out;
  }

  // ---------- medidas ----------
  function measure(): void {
    if (options.rowHeight) {
      rowH = options.rowHeight;
      return;
    }
    const probe = el('div', 'eds-datagrid-row eds-datagrid-probe', { 'aria-hidden': 'true' });
    body.append(probe);
    const h = probe.getBoundingClientRect().height;
    probe.remove();
    rowH = h > 0 ? h : rowH || 44;
  }

  const viewportHeight = (): number => viewport.clientHeight || rowH * FALLBACK_ROWS;
  const bodyHeight = (): number => Math.max(0, viewportHeight() - rowH);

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
  }

  // ---------- cabeçalho ----------
  function sortState(key: string): { direction?: SortCriterion['direction']; order: number } {
    const i = sort.findIndex((c) => c.key === key);
    return i < 0 ? { order: 0 } : { direction: sort[i]?.direction, order: i + 1 };
  }

  function buildHead(): void {
    headRow.replaceChildren();
    headCells.length = 0;
    const list = displays();
    list.forEach((d, index) => {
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
        headRow.append(cell);
        headCells.push(cell);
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
        const filtered = filters[def.key] !== undefined && !isBlank(filters[def.key]);
        const button = el('button', 'eds-datagrid-filter-btn', {
          type: 'button',
          tabindex: '-1',
          'aria-haspopup': 'dialog',
          'aria-expanded': 'false',
          'aria-label': fill(filtered ? texts.filterActive : texts.filter, { column: def.label }),
        });
        if (filtered) button.dataset.active = '';
        button.append(svg('eds-datagrid-filter-icon', ['M2.5 3h11L9.3 8v4.5l-2.6 1.2V8z']));
        cell.append(button);
      }
      if (def.resizable !== false) {
        cell.append(el('span', 'eds-datagrid-resizer', { 'aria-hidden': 'true' }));
      }
      headRow.append(cell);
      headCells.push(cell);
    });
    grid.setAttribute('aria-colcount', String(order.length + (selectable ? 1 : 0)));
    applyLayout();
    updateTabStops();
    syncSelection();
  }

  const isBlank = (f: FilterValue | undefined): boolean => {
    if (f === undefined) return true;
    if (typeof f === 'string') return f.trim() === '';
    if (Array.isArray(f)) return f.length === 0;
    return !f.gte && !f.lte;
  };

  // ---------- linhas ----------
  function makeRow(i: number): HTMLElement {
    const row = rowAt(i);
    const node = el('div', 'eds-datagrid-row', {
      role: 'row',
      'aria-rowindex': String(i + 2),
      'data-index': String(i),
    });
    node.style.setProperty('--_dg-row', String(i));
    if (!row) {
      node.dataset.loading = '';
      node.setAttribute('aria-busy', 'true');
    } else if (selectable) {
      node.setAttribute('aria-selected', selection.has(idOf(row, i)) ? 'true' : 'false');
    }
    const gridEditable = defs.some((c) => c.editable);
    displays().forEach((d, index) => {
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
            'aria-label': rowName(row, i),
          });
          box.checked = selection.has(idOf(row, i));
          label.append(box);
          cell.append(label);
        }
      } else {
        cell.setAttribute('aria-colindex', String(d.all));
        if (isNumeric(d.def.type)) cell.classList.add('eds-datagrid-num');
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
    return node;
  }

  function updateTabStops(): void {
    const stop = (cell: Element | null | undefined, on: boolean) => {
      if (cell instanceof HTMLElement) cell.tabIndex = on ? 0 : -1;
    };
    for (const cell of headCells) stop(cell, false);
    for (const node of rowEls.values())
      for (const cell of Array.from(node.children)) stop(cell, false);
    stop(cellAt(active.row, active.col), true);
  }

  function cellAt(row: number, col: number): HTMLElement | null {
    const holder = row < 0 ? headRow : rowEls.get(row);
    const cell = holder?.children[col];
    return cell instanceof HTMLElement ? cell : null;
  }

  function render(): void {
    if (destroyed) return;
    const n = count();
    body.style.setProperty('--_dg-count', String(n));
    body.toggleAttribute('data-empty', n === 0);
    grid.setAttribute('aria-rowcount', remote && !totalKnown ? '-1' : String(n + 1));
    const w = windowRange(viewport.scrollTop, bodyHeight(), rowH, n, overscan);
    const needed = new Set<number>();
    for (let i = w.first; i <= w.last; i++) needed.add(i);
    if (active.row >= 0 && active.row < n) needed.add(active.row);
    for (const [i, node] of rowEls) {
      if (!needed.has(i)) {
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
        body.insertBefore(node, ref);
      } else if (node === ref) ref = ref.nextSibling;
      else body.insertBefore(node, ref);
    }
    applyLayout();
    updateTabStops();
    paintOverlay(n);
    if (remote) requestBlocks(w.first, w.last);
    countText.textContent = countMessage(n);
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
    positionText.textContent = fill(totalKnown ? texts.position : texts.positionOpen, {
      row: (active.row + 1).toLocaleString(locale),
      total: n.toLocaleString(locale),
    });
  }

  function rebuildRows(): void {
    const had = root.contains(document.activeElement) && !editing;
    for (const node of rowEls.values()) node.remove();
    rowEls.clear();
    clampActive();
    render();
    if (had) focusActive();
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
    return selection.size > 0 ? `${base} ${selectionMessage()}` : base;
  }

  /** Marcadas entre as linhas visíveis (filtradas e carregadas): é o que o cabeçalho e a contagem mostram. */
  function visibleSelected(): number {
    let n = 0;
    for (const row of loadedRows()) if (selection.has(idOf(row))) n++;
    return n;
  }

  function selectionMessage(): string {
    const count = visibleSelected();
    return count === selection.size
      ? fill(texts.selectedCount, { count })
      : fill(texts.selectedInView, { count, total: selection.size });
  }

  // ---------- dados ----------
  function clampActive(): void {
    const n = count();
    const cols = displays().length;
    active.col = Math.max(0, Math.min(active.col, cols - 1));
    active.row = Math.max(-1, Math.min(active.row, n - 1));
    if (n === 0) active.row = -1;
  }

  function currentQuery(page = 1): TableQuery {
    const q = emptyTableQuery(pageSize);
    q.page = page;
    q.sort = sort.map((c) => ({ ...c }));
    q.filters = { ...filters };
    q.q = search.trim();
    return q;
  }

  function recompute(announceCount = true): void {
    if (remote) {
      reloadRemote();
      return;
    }
    view = buildView(rows, shownColumns(), { sort, filters, search }, locale);
    for (const [i, row] of view.entries()) idOf(row, i);
    rebuildRows();
    syncSelection();
    if (announceCount) announce(countMessage(view.length));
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
    return {
      rows: list as DataGridRow[],
      total: typeof total === 'number' ? total : undefined,
    };
  }

  function reloadRemote(keepPosition = false): void {
    restoreRow = keepPosition ? (active.row >= 0 ? active.row : restoreRow) : -1;
    controller?.abort();
    controller = new AbortController();
    generation++;
    blocks = new Map();
    pending.clear();
    remoteTotal = null;
    totalKnown = true;
    failed = false;
    viewport.scrollTop = 0;
    for (const node of rowEls.values()) node.remove();
    rowEls.clear();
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
      if (lostFocus) focusActive();
      syncSelection();
      if (block === 0 && restoreRow >= 0) {
        const target = restoreRow;
        restoreRow = -1;
        if (target < count()) moveTo(target, active.col, root.contains(document.activeElement));
      }
      if (block === 0) announce(countMessage(count()));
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
    recompute(false);
  }

  // ---------- seleção ----------
  function syncSelection(): void {
    if (!selectable) return;
    for (const [i, node] of rowEls) {
      const row = rowAt(i);
      if (!row) continue;
      const on = selection.has(idOf(row, i));
      node.setAttribute('aria-selected', on ? 'true' : 'false');
      const box = node.querySelector<HTMLInputElement>('input.eds-checkbox');
      if (box) box.checked = on;
    }
    const all = headRow.querySelector<HTMLInputElement>('[data-eds-select-all]');
    if (all) {
      const loaded = loadedRows();
      const picked = loaded.filter((r) => selection.has(idOf(r))).length;
      all.checked = loaded.length > 0 && picked === loaded.length;
      all.indeterminate = picked > 0 && picked < loaded.length;
    }
    countText.textContent = countMessage(count());
  }

  function toggleRow(i: number): void {
    const row = rowAt(i);
    if (!row) return;
    const id = idOf(row, i);
    if (selection.has(id)) selection.delete(id);
    else selection.add(id);
    syncSelection();
    emitSelection();
  }

  function toggleAll(): void {
    const loaded = loadedRows();
    const every = loaded.length > 0 && loaded.every((r) => selection.has(idOf(r)));
    for (const row of loaded) {
      if (every) selection.delete(idOf(row));
      else selection.add(idOf(row));
    }
    syncSelection();
    emitSelection();
  }

  function emitSelection(): void {
    announce(selectionMessage());
    emit('select-change', {
      selected: [...selection],
      count: visibleSelected(),
      total: count(),
    });
  }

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

  function applyFilters(next: Record<string, FilterValue>): void {
    filters = next;
    buildHead();
    emit('filter', { filters: { ...filters }, search });
    recompute();
  }

  // ---------- foco e teclado ----------
  function focusActive(): void {
    cellAt(active.row, active.col)?.focus({ preventScroll: true });
  }

  function ensureVisible(row: number): void {
    if (row < 0) {
      viewport.scrollTop = 0;
      return;
    }
    viewport.scrollTop = scrollForRow(row, viewport.scrollTop, bodyHeight(), rowH);
  }

  function moveTo(row: number, col: number, focus = true): void {
    const n = count();
    const cols = displays().length;
    if (cols === 0) return;
    active = {
      row: Math.max(-1, Math.min(row, n - 1)),
      col: Math.max(0, Math.min(col, cols - 1)),
    };
    if (n === 0) active.row = -1;
    ensureVisible(active.row);
    render();
    if (focus) focusActive();
  }

  function pageRows(): number {
    return Math.max(1, Math.floor(bodyHeight() / rowH));
  }

  function onKeydown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement;
    if (editing && editing.cell.contains(target)) return;
    const cell = target.closest<HTMLElement>('[role="gridcell"], [role="columnheader"]');
    if (!cell || !grid.contains(cell)) return;
    const key = event.key;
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
    const n = count();
    const cols = displays().length;
    const d = displays()[col];
    const mod = event.ctrlKey || event.metaKey;
    let handled = true;

    if (
      row === -1 &&
      event.altKey &&
      (key === 'ArrowLeft' || key === 'ArrowRight') &&
      d?.kind === 'data'
    ) {
      const dir = key === forward ? 1 : -1;
      resizeBy(d.def, dir * RESIZE_STEP * (event.shiftKey ? 5 : 1));
    } else if (
      row === -1 &&
      d?.kind === 'data' &&
      ((event.altKey && key === 'ArrowDown') || key === 'F4')
    ) {
      openFilter(d.def, cell);
    } else if (
      row === -1 &&
      mod &&
      event.shiftKey &&
      (key === 'ArrowLeft' || key === 'ArrowRight') &&
      d?.kind === 'data'
    ) {
      moveColumn(d.def, key === forward ? 1 : -1);
    } else if (key === forward) moveTo(row, col + 1);
    else if (key === back) moveTo(row, col - 1);
    else if (key === 'ArrowDown') moveTo(row + 1, col);
    else if (key === 'ArrowUp') moveTo(row - 1, col);
    else if (key === 'Home') moveTo(mod ? -1 : row, 0);
    else if (key === 'End') moveTo(mod ? n - 1 : row, cols - 1);
    else if (key === 'PageDown') moveTo(row + pageRows(), col);
    else if (key === 'PageUp') moveTo(row - pageRows(), col);
    else if (key === 'a' && mod && selectable) toggleAllOn();
    else if (key === 'F2' && row >= 0) startEdit(row, col);
    else if (key === 'Enter' || key === ' ') {
      if (row === -1) {
        if (d?.kind === 'select') toggleAll();
        else if (d?.kind === 'data' && d.def.sortable !== false) {
          applySort(cycleSort(sort, d.def.key, event.shiftKey));
          queueMicrotask(focusActive);
        }
      } else if (d?.kind === 'select' || (key === ' ' && selectable)) {
        toggleRow(row);
      } else if (key === 'Enter') startEdit(row, col);
      else handled = false;
    } else handled = false;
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
    const picked = selectable ? loadedRows().filter((r) => selection.has(idOf(r))) : [];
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
    const missing = scope === 'selection' && remote ? selection.size - list.length : 0;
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
    for (const row of loadedRows()) selection.add(idOf(row));
    syncSelection();
    emitSelection();
  }

  function onFocusIn(event: FocusEvent): void {
    const cell = (event.target as HTMLElement).closest<HTMLElement>(
      '[role="gridcell"], [role="columnheader"]',
    );
    if (!cell || !grid.contains(cell)) return;
    const holder = cell.parentElement as HTMLElement;
    const row = holder === headRow ? -1 : Number(holder.dataset.index);
    const col = Number(cell.dataset.col);
    if (row === active.row && col === active.col) return;
    active = { row, col };
    updateTabStops();
    updatePosition();
  }

  function onClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    const cell = target.closest<HTMLElement>('[role="gridcell"], [role="columnheader"]');
    if (!cell || !grid.contains(cell)) return;
    const holder = cell.parentElement as HTMLElement;
    const row = holder === headRow ? -1 : Number(holder.dataset.index);
    const col = Number(cell.dataset.col);
    const d = displays()[col];
    if (target.closest('.eds-datagrid-resizer')) return;
    if (target instanceof HTMLInputElement && target.type === 'checkbox') return;
    if (target.closest('.eds-datagrid-filter-btn') && d?.kind === 'data') {
      openFilter(d.def, cell);
      return;
    }
    if (row === -1 && d?.kind === 'data' && d.def.sortable !== false) {
      active = { row, col };
      applySort(cycleSort(sort, d.def.key, event.shiftKey));
      focusActive();
    }
  }

  function onChange(event: Event): void {
    const box = event.target;
    if (!(box instanceof HTMLInputElement) || box.type !== 'checkbox' || !grid.contains(box))
      return;
    const holder = box.closest<HTMLElement>('[role="row"]');
    if (!holder) return;
    if (holder === headRow) toggleAll();
    else toggleRow(Number(holder.dataset.index));
  }

  function onDblClick(event: MouseEvent): void {
    const cell = (event.target as HTMLElement).closest<HTMLElement>('[role="gridcell"]');
    if (!cell || !grid.contains(cell)) return;
    const holder = cell.parentElement as HTMLElement;
    startEdit(Number(holder.dataset.index), Number(cell.dataset.col));
  }

  // ---------- colunas: tamanho, ordem, visibilidade ----------
  function savePrefs(): void {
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
    applyLayout();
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

  function onPointerDown(event: PointerEvent): void {
    const handle = (event.target as HTMLElement).closest<HTMLElement>('.eds-datagrid-resizer');
    if (!handle || event.button > 0) return;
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

  function openFilter(def: DataGridColumn, cell: HTMLElement): void {
    if (def.filterable === false) return;
    active = { row: -1, col: Number(cell.dataset.col) };
    const ownerButton = cell.querySelector<HTMLElement>('.eds-datagrid-filter-btn') ?? cell;
    openPop(cell, ownerButton, fill(texts.filterTitle, { column: def.label }), cell);
    const current = filters[def.key];
    const ranged = isNumeric(def.type) || def.type === 'date';
    const form = el('form', 'eds-datagrid-pop-form', { novalidate: '' });
    const title = el('p', 'eds-datagrid-pop-title');
    title.textContent = fill(texts.filterTitle, { column: def.label });
    form.append(title);
    const inputs: Record<string, HTMLInputElement> = {};
    const field = (name: string, label: string, value: string): HTMLInputElement => {
      const wrap = el('label', 'eds-datagrid-pop-field');
      const text = el('span', 'eds-label');
      text.textContent = label;
      const input = el('input', 'eds-input eds-input-sm', {
        type: def.type === 'date' ? 'date' : 'text',
        id: `${uid}-${name}`,
        autocomplete: 'off',
      });
      if (isNumeric(def.type)) input.inputMode = 'decimal';
      input.value = value;
      wrap.append(text, input);
      form.append(wrap);
      inputs[name] = input;
      return input;
    };
    let first: HTMLInputElement;
    if (ranged) {
      const range =
        current && typeof current === 'object' && !Array.isArray(current) ? current : {};
      first = field('gte', texts.from, range.gte ?? '');
      field('lte', texts.to, range.lte ?? '');
    } else {
      first = field('text', texts.contains, typeof current === 'string' ? current : '');
    }
    const buttons = el('div', 'eds-datagrid-pop-actions');
    const apply = el('button', 'eds-button eds-button-primary eds-button-sm', { type: 'submit' });
    apply.textContent = texts.apply;
    const clear = el('button', 'eds-button eds-button-ghost eds-button-sm', { type: 'button' });
    clear.textContent = texts.clear;
    buttons.append(apply, clear);
    form.append(buttons);
    pop.replaceChildren(form);
    const commit = (cleared: boolean) => {
      const next = { ...filters };
      const value: FilterValue = ranged
        ? { gte: inputs.gte?.value ?? '', lte: inputs.lte?.value ?? '' }
        : (inputs.text?.value ?? '');
      if (cleared || isBlank(value)) delete next[def.key];
      else next[def.key] = value;
      closePop(false);
      applyFilters(next);
      focusActive();
    };
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      commit(false);
    });
    clear.addEventListener('click', () => commit(true));
    placePop(cell);
    first.focus();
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
  colsButton.addEventListener('click', openColumns);
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = window.setTimeout(
      () => {
        search = searchInput.value;
        emit('filter', { filters: { ...filters }, search });
        recompute();
      },
      remote ? 250 : 150,
    );
  });

  // ---------- edição ----------
  function startEdit(row: number, col: number): void {
    const d = displays()[col];
    const data = rowAt(row);
    if (!d || d.kind !== 'data' || !d.def.editable || !data || editing) return;
    const cell = cellAt(row, col);
    if (!cell) return;
    const def = d.def;
    const kind =
      def.editor ?? (def.type === 'date' ? 'date' : isNumeric(def.type) ? 'number' : 'text');
    let input: HTMLInputElement | HTMLSelectElement;
    if (kind === 'select') {
      const select = el('select', 'eds-select eds-select-sm');
      for (const option of def.options ?? []) {
        const node = el('option');
        node.value = option.value;
        node.textContent = option.label;
        select.append(node);
      }
      select.value = editText(def, data[def.key]);
      input = select;
    } else {
      const field = el('input', 'eds-input eds-input-sm', {
        type: kind === 'date' ? 'date' : 'text',
        autocomplete: 'off',
      });
      if (kind === 'number') field.inputMode = 'decimal';
      field.value = editText(def, data[def.key]);
      input = field;
    }
    input.setAttribute('aria-label', fill(texts.edit, { column: def.label }));
    input.classList.add('eds-datagrid-editor');
    cell.dataset.editing = '';
    cell.replaceChildren(input);
    editing = { row, col, cell, input, done: false };
    input.focus();
    if (input instanceof HTMLInputElement && input.type === 'text') input.select();
    (input as HTMLElement).addEventListener('keydown', (e: KeyboardEvent) => {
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
    input.addEventListener('blur', () => {
      if (editing && !editing.done) finishEdit(true, false);
    });
  }

  function finishEdit(commit: boolean, refocus: boolean): void {
    const state = editing;
    if (!state || state.done) return;
    const d = displays()[state.col];
    const data = rowAt(state.row);
    if (!d || d.kind !== 'data' || !data) {
      editing = null;
      return;
    }
    const def = d.def;
    let changed = false;
    if (commit) {
      const raw = state.input.value;
      const value = parseEdited(def, raw);
      const message = value === undefined ? texts.required : (def.validate?.(value, data) ?? null);
      if (message) {
        state.input.setAttribute('aria-invalid', 'true');
        announce(message);
        if (refocus) state.input.focus();
        return;
      }
      const previous = data[def.key];
      state.done = true;
      editing = null;
      if (String(value ?? '') !== editText(def, previous)) {
        const detail: DataGridEditDetail = {
          rowId: idOf(data, state.row),
          key: def.key,
          value,
          previous,
          row: data,
        };
        changed = emit('edit', detail, true);
        if (changed) applyEdit(state.row, data, def.key, value);
        if (changed) announce(fill(texts.edited, { column: def.label }));
      }
    }
    state.done = true;
    editing = null;
    if (!changed) {
      state.cell.removeAttribute('data-editing');
      const text = el('span', 'eds-datagrid-text');
      text.textContent = formatCell(def, data, locale, currency);
      state.cell.replaceChildren(text);
    }
    if (refocus) focusActive();
  }

  function applyEdit(index: number, row: DataGridRow, key: string, value: unknown): void {
    const copy: DataGridRow = { ...row, [key]: value };
    ids.set(copy, idOf(row, index));
    if (remote) {
      const block = blocks.get(Math.floor(index / pageSize));
      if (block) block[index % pageSize] = copy;
      const node = rowEls.get(index);
      node?.remove();
      rowEls.delete(index);
      render();
      return;
    }
    const at = rows.indexOf(row);
    if (at >= 0) rows[at] = copy;
    view = buildView(rows, shownColumns(), { sort, filters, search }, locale);
    const moved = view.indexOf(copy);
    if (moved >= 0) active.row = moved;
    rebuildRows();
  }

  // ---------- exportação ----------
  async function exportNow(format: ExportFormat, extra: ExportOptions = {}): Promise<string> {
    // Só o gerador do formato pedido é carregado (import dinâmico por subcaminho); o `/export`
    // inteiro entra estático só pelas regras de dados, então o carregamento sob demanda vale no ESM.
    const { exportFile } = await FORMAT_LOADERS[format]();
    const cols = shownColumns();
    const name = exportFile(
      {
        columns: cols.map((c) => ({ key: c.key, label: c.label, type: c.type })),
        rows: loadedRows().map((r) => {
          const out: Record<string, unknown> = {};
          for (const c of cols) out[c.key] = c.format ? c.format(r[c.key], r) : r[c.key];
          return out;
        }),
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
  document.addEventListener('pointerdown', onDocPointer);
  const observer =
    typeof ResizeObserver === 'function'
      ? new ResizeObserver(() => {
          if (!destroyed) render();
        })
      : null;
  observer?.observe(viewport);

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
  measure();
  buildHead();
  if (remote) reloadRemote();
  else recompute(false);
  clampActive();
  updateTabStops();

  return {
    element: root,
    setData(next) {
      setRows(next);
      if (!remote) recompute(false);
    },
    setColumns(next) {
      setDefs(next);
      sort = sort.filter((c) => !!column(c.key));
      buildHead();
      recompute(false);
    },
    refresh,
    setSort(next) {
      sort = next.map((c) => ({ ...c }));
      buildHead();
      recompute(false);
    },
    setFilters(next) {
      filters = { ...next };
      buildHead();
      recompute(false);
    },
    setSearch(text) {
      search = text;
      searchInput.value = text;
      recompute(false);
    },
    getSelection: () => [...selection],
    setSelection(next) {
      selection.clear();
      for (const id of next) selection.add(String(id));
      syncSelection();
    },
    getState(): DataGridState {
      return {
        sort: sort.map((c) => ({ ...c })),
        filters: { ...filters },
        search,
        selection: [...selection],
        total: count(),
        columns: shownColumns().map((c) => c.key),
        widths: Object.fromEntries(shownColumns().map((c) => [c.key, widthOf(c)])),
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
      observer?.disconnect();
      document.removeEventListener('pointerdown', onDocPointer);
      root.removeEventListener('keydown', onKeydown);
      root.removeEventListener('focusin', onFocusIn);
      root.removeEventListener('click', onClick);
      root.removeEventListener('change', onChange);
      root.removeEventListener('dblclick', onDblClick);
      root.removeEventListener('pointerdown', onPointerDown);
      root.replaceChildren(...originalChildren);
      root.removeAttribute('data-eds-datagrid-ready');
      root.style.removeProperty('--eds-datagrid-row-height');
      if (originalClass === null) root.removeAttribute('class');
      else root.setAttribute('class', originalClass);
    },
  };
}
