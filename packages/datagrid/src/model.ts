/** Regras da grade sem DOM: janela de virtualização, filtro/ordenação e formatação de células. */
import {
  isEmptyFilter,
  matchColumnFilter,
  normalizeText,
  parseDate,
  parseNumber,
  sortByCriteria,
} from '@efds-ui/behavior/export';
import type { FilterValue, SortCriterion } from '@efds-ui/behavior/export';
import type { DataGridColumn, DataGridRow } from './types';

export interface RowWindow {
  first: number;
  /** Inclusivo; `-1` quando não há linhas. */
  last: number;
}

/** Linhas a renderizar: as visíveis mais `overscan` acima e abaixo. */
export function windowRange(
  scrollTop: number,
  viewport: number,
  rowHeight: number,
  count: number,
  overscan: number,
): RowWindow {
  if (count <= 0 || rowHeight <= 0) return { first: 0, last: -1 };
  const top = Math.max(0, scrollTop);
  const first = Math.max(0, Math.floor(top / rowHeight) - overscan);
  const last = Math.min(
    count - 1,
    Math.ceil((top + Math.max(viewport, 0)) / rowHeight) + overscan - 1,
  );
  return { first: Math.min(first, count - 1), last };
}

/** Posição de rolagem mínima que deixa a linha inteira visível (`viewport` = área sem o cabeçalho). */
export function scrollForRow(
  index: number,
  scrollTop: number,
  viewport: number,
  rowHeight: number,
): number {
  const top = index * rowHeight;
  if (top < scrollTop) return top;
  if (top + rowHeight > scrollTop + viewport) return top + rowHeight - viewport;
  return scrollTop;
}

export function isNumeric(type: DataGridColumn['type']): boolean {
  return type === 'number' || type === 'currency' || type === 'percent';
}

/** Valor da célula: data em objeto `Date`, número ou texto; `undefined` vira vazio. */
export function cellValue(row: DataGridRow, key: string): unknown {
  return row[key];
}

/** Texto padrão da célula, pelo tipo da coluna e o locale. */
export function formatCell(
  column: DataGridColumn,
  row: DataGridRow,
  locale: string,
  currency: string,
): string {
  const value = row[column.key];
  if (column.format) return column.format(value, row);
  if (value === null || value === undefined || value === '') return '';
  if (value instanceof Date) return formatDate(value, locale);
  switch (column.type) {
    case 'number': {
      const n = toNumber(value);
      return n === null ? String(value) : new Intl.NumberFormat(locale).format(n);
    }
    case 'currency': {
      const n = toNumber(value);
      return n === null
        ? String(value)
        : new Intl.NumberFormat(locale, { style: 'currency', currency }).format(n);
    }
    case 'percent': {
      const n = toNumber(value);
      return n === null
        ? String(value)
        : `${new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(n)}%`;
    }
    case 'date': {
      const stamp = typeof value === 'string' ? parseDate(value.trim()) : null;
      return stamp === null ? String(value) : formatDate(new Date(stamp), locale);
    }
    default:
      return String(value);
  }
}

function formatDate(date: Date, locale: string): string {
  return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat(locale).format(date);
}

export function toNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string') return parseNumber(value.trim());
  return null;
}

/** Valor do editor (texto) -> valor da célula pelo tipo; `undefined` quando o texto não vale. */
export function parseEdited(column: DataGridColumn, text: string): unknown {
  const trimmed = text.trim();
  if (isNumeric(column.type) || column.editor === 'number') {
    if (trimmed === '') return null;
    return parseNumber(trimmed) ?? undefined;
  }
  return trimmed;
}

/** Valor da célula -> texto do editor. */
export function editText(column: DataGridColumn, value: unknown): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) {
    const p = (n: number) => String(n).padStart(2, '0');
    return `${value.getFullYear()}-${p(value.getMonth() + 1)}-${p(value.getDate())}`;
  }
  if (column.type === 'date' || column.editor === 'date') {
    const stamp = typeof value === 'string' ? parseDate(value.trim()) : null;
    if (stamp !== null) return editText(column, new Date(stamp));
  }
  return String(value);
}

/** Texto de uma linha para a busca geral: as colunas visíveis, sem acento e caixa. */
function searchText(row: DataGridRow, columns: readonly DataGridColumn[]): string {
  let out = '';
  for (const column of columns) {
    const value = row[column.key];
    if (value === null || value === undefined) continue;
    out += ` ${value instanceof Date ? formatDate(value, 'pt-BR') : String(value)}`;
  }
  return normalizeText(out);
}

export interface ViewQuery {
  sort: readonly SortCriterion[];
  filters: Readonly<Record<string, FilterValue>>;
  search: string;
}

/** Aplica busca geral, filtros por coluna e ordenação (modo local). Não altera `rows`. */
export function buildView(
  rows: readonly DataGridRow[],
  columns: readonly DataGridColumn[],
  query: ViewQuery,
  locale: string,
): DataGridRow[] {
  let view: readonly DataGridRow[] = rows;
  const active = Object.entries(query.filters).filter(([, f]) => !isEmptyFilter(f));
  const needle = normalizeText(query.search.trim());
  if (active.length > 0 || needle !== '') {
    view = view.filter((row) => {
      for (const [key, filter] of active) if (!matchColumnFilter(row[key], filter)) return false;
      return needle === '' || searchText(row, columns).includes(needle);
    });
  }
  return query.sort.length > 0
    ? sortByCriteria(view, query.sort, (row, key) => row[key], locale)
    : [...view];
}

/** Ciclo de ordenação de uma coluna: nenhuma -> crescente -> decrescente -> nenhuma. */
export function cycleSort(
  sort: readonly SortCriterion[],
  key: string,
  additive: boolean,
): SortCriterion[] {
  const current = sort.find((c) => c.key === key);
  const next: SortCriterion | null = !current
    ? { key, direction: 'ascending' }
    : current.direction === 'ascending'
      ? { key, direction: 'descending' }
      : null;
  if (!additive) return next ? [next] : [];
  const others = sort.filter((c) => c.key !== key);
  if (!next) return others;
  return current ? sort.map((c) => (c.key === key ? next : c)) : [...others, next];
}
