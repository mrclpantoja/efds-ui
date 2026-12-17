/** Regras da grade sem DOM: janela de virtualização, filtro/ordenação e formatação de células. */
import {
  asFilterRange,
  isEmptyFilter,
  isFilterCondition,
  isFilterConditions,
  matchColumnFilter,
  normalizeText,
  parseDate,
  parseNumber,
  sortByCriteria,
} from '@efds-ui/behavior/export';
import type {
  FilterCondition,
  FilterOperator,
  FilterValue,
  SortCriterion,
} from '@efds-ui/behavior/export';
import { fill } from './texts';
import type { DataGridColumn, DataGridRow, DataGridTexts } from './types';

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

// ---------- operadores de filtro ----------

const TEXT_OPERATORS: FilterOperator[] = [
  'contains',
  'notContains',
  'equals',
  'notEquals',
  'startsWith',
  'endsWith',
  'empty',
  'notEmpty',
];
const RANGE_OPERATORS: FilterOperator[] = [
  'eq',
  'ne',
  'gt',
  'gte',
  'lt',
  'lte',
  'between',
  'empty',
  'notEmpty',
];
const LIST_OPERATORS: FilterOperator[] = ['in', 'notIn', 'empty', 'notEmpty'];

/** Operadores oferecidos para a coluna: pelo tipo (ou `options`), restritos por `filterOperators`. */
export function operatorsFor(column: DataGridColumn): FilterOperator[] {
  const base =
    column.options && column.options.length > 0
      ? LIST_OPERATORS
      : isNumeric(column.type) || column.type === 'date'
        ? RANGE_OPERATORS
        : TEXT_OPERATORS;
  const allowed = column.filterOperators;
  if (!allowed || allowed.length === 0) return base;
  const list = allowed.filter((op) => base.includes(op));
  return list.length > 0 ? list : base;
}

/** Operador com que o filtro abre: `contains` em texto, `eq` em número/data, `in` em lista. */
export function defaultOperator(column: DataGridColumn): FilterOperator {
  return operatorsFor(column)[0] as FilterOperator;
}

/** O operador pede valor (um campo)? */
export const needsValue = (op: FilterOperator): boolean =>
  op !== 'empty' && op !== 'notEmpty' && op !== 'between' && op !== 'in' && op !== 'notIn';

/** Filtro do formato atual ou novo -> lista de condições e a ligação (para a interface e a descrição). */
export function toConditions(filter: FilterValue | undefined): {
  logic: 'and' | 'or';
  conditions: FilterCondition[];
} {
  if (filter === undefined || isEmptyFilter(filter)) return { logic: 'and', conditions: [] };
  if (typeof filter === 'string') {
    return { logic: 'and', conditions: [{ op: 'contains', value: filter.trim() }] };
  }
  if (Array.isArray(filter)) return { logic: 'and', conditions: [{ op: 'in', values: filter }] };
  if (isFilterConditions(filter)) {
    return {
      logic: filter.logic,
      conditions: filter.conditions.filter((c) => !isEmptyFilter(c)),
    };
  }
  if (isFilterCondition(filter)) return { logic: 'and', conditions: [filter] };
  const range = asFilterRange(filter) ?? {};
  const low = (range.gte ?? '') !== '';
  const high = (range.lte ?? '') !== '';
  if (low && high) {
    return { logic: 'and', conditions: [{ op: 'between', value: range.gte, value2: range.lte }] };
  }
  return {
    logic: 'and',
    conditions: [low ? { op: 'gte', value: range.gte } : { op: 'lte', value: range.lte }],
  };
}

function shownValue(column: DataGridColumn, raw: string | undefined, locale: string): string {
  const text = (raw ?? '').trim();
  if (column.type === 'date') {
    const stamp = parseDate(text);
    if (stamp !== null) return formatDate(new Date(stamp), locale);
  }
  return text;
}

function describeCondition(
  column: DataGridColumn,
  c: FilterCondition,
  texts: DataGridTexts,
  locale: string,
): string {
  const name = texts[`op_${c.op}` as keyof DataGridTexts];
  switch (c.op) {
    case 'empty':
    case 'notEmpty':
      return name;
    case 'between': {
      const min = shownValue(column, c.value, locale);
      const max = shownValue(column, c.value2, locale);
      if (min && max) return fill(texts.describeBetween, { min, max });
      return min ? `${texts.op_gte} ${min}` : `${texts.op_lte} ${max}`;
    }
    case 'in':
    case 'notIn': {
      const labels = (c.values ?? [])
        .filter((v) => v.trim() !== '')
        .map((v) => column.options?.find((o) => o.value === v)?.label ?? v);
      const shown = labels.slice(0, 3).join(', ');
      const rest = labels.length - 3;
      return `${name} ${rest > 0 ? `${shown} ${fill(texts.andMore, { count: rest })}` : shown}`;
    }
    default:
      return `${name} ${shownValue(column, c.value, locale)}`;
  }
}

/**
 * Texto do filtro **sem o nome da coluna** ("maior que 100 ou vazio", "entre 10 e 50", "é um de
 * AP, PA"). O nome da coluna vem do chamador, para não repetir em "Valor: Valor maior que…".
 */
export function describeFilter(
  column: DataGridColumn,
  filter: FilterValue,
  texts: DataGridTexts,
  locale = 'pt-BR',
): string {
  const { logic, conditions } = toConditions(filter);
  const join = logic === 'or' ? texts.joinOr : texts.joinAnd;
  return conditions.map((c) => describeCondition(column, c, texts, locale)).join(` ${join} `);
}

// ---------- agregações ----------

const AGGREGATE_NAMES = ['sum', 'avg', 'min', 'max', 'count'] as const;

const filled = (value: unknown): boolean =>
  value !== null && value !== undefined && String(value).trim() !== '';

/** Número de um valor (data vira timestamp quando a coluna é de data). */
function aggregateNumber(column: DataGridColumn, value: unknown): number | null {
  if (column.type === 'date') {
    if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.getTime();
    return typeof value === 'string' ? parseDate(value.trim()) : null;
  }
  return toNumber(value);
}

/** Total da coluna sobre as linhas; `null` = vazio. `count` conta não vazios; os demais ignoram vazios. */
export function aggregate(column: DataGridColumn, rows: readonly DataGridRow[]): unknown {
  const kind = column.aggregate;
  if (!kind) return null;
  const values = rows.map((r) => r[column.key]);
  if (typeof kind === 'function') return kind(values, [...rows]);
  if (kind === 'count') return values.filter(filled).length;
  const numbers: number[] = [];
  for (const v of values) {
    const n = filled(v) ? aggregateNumber(column, v) : null;
    if (n !== null) numbers.push(n);
  }
  if (kind === 'sum') return numbers.reduce((a, b) => a + b, 0);
  if (numbers.length === 0) return null;
  if (kind === 'avg') return numbers.reduce((a, b) => a + b, 0) / numbers.length;
  // Laço, não `Math.min(...numbers)`: o espalhamento estoura a pilha a partir de ~125 mil valores.
  let result = numbers[0] as number;
  for (const n of numbers) if (kind === 'min' ? n < result : n > result) result = n;
  return column.type === 'date' ? new Date(result) : result;
}

/** Totais das colunas com `aggregate`, por chave. */
export function aggregateAll(
  columns: readonly DataGridColumn[],
  rows: readonly DataGridRow[],
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const c of columns) if (c.aggregate) out[c.key] = aggregate(c, rows);
  return out;
}

/** Nome da agregação para o prefixo oculto ("Soma"); função própria usa `aggregateLabel`. */
export function aggregateName(column: DataGridColumn, texts: DataGridTexts): string {
  const kind = column.aggregate;
  if (typeof kind === 'string' && (AGGREGATE_NAMES as readonly string[]).includes(kind)) {
    return texts[`agg_${kind}` as keyof DataGridTexts];
  }
  return column.aggregateLabel ?? '';
}

/** Texto do total da coluna: `format` e tipo da coluna; `count` é sempre um número comum. */
export function formatTotal(
  column: DataGridColumn,
  value: unknown,
  locale: string,
  currency: string,
): string {
  if (value === null || value === undefined || value === '') return '';
  if (column.aggregateFormat) return column.aggregateFormat(value);
  if (column.aggregate === 'count') {
    const n = toNumber(value);
    return n === null ? String(value) : new Intl.NumberFormat(locale).format(n);
  }
  // Sem o `format` da coluna: ele recebe a linha inteira, e um total não tem linha.
  return formatCell({ ...column, format: undefined }, { [column.key]: value }, locale, currency);
}

// ---------- agrupamento ----------

export const MAX_GROUP_LEVELS = 3;
/** Separador dos valores no caminho do grupo. */
export const GROUP_SEP = '\u001f';

export type ViewItem =
  | {
      kind: 'group';
      path: string;
      /** 1 a 3. */
      level: number;
      key: string;
      value: unknown;
      label: string;
      /** Linhas de dados sob o grupo (inclui subgrupos). */
      count: number;
      expanded: boolean;
      totals: Record<string, unknown>;
      posinset: number;
      setsize: number;
    }
  | {
      kind: 'row';
      row: DataGridRow;
      /** Posição na vista sem grupos. */
      index: number;
      /** `aria-level` da linha: nível do grupo + 1. */
      level: number;
      posinset: number;
      setsize: number;
    };

/** Chave normalizada do valor de agrupamento: vazio = `''`; data pelo dia; o resto, o texto sem acento e caixa. */
export function groupKey(column: DataGridColumn, value: unknown): string {
  if (!filled(value)) return '';
  const day = (d: Date) => {
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  };
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? '' : day(value);
  if (column.type === 'date' && typeof value === 'string') {
    const stamp = parseDate(value.trim());
    return stamp === null ? normalizeText(value.trim()) : day(new Date(stamp));
  }
  // Sem acento e sem caixa, como o filtro: "Pago", "pago " e "Pagó" caem no mesmo grupo.
  return normalizeText(String(value).trim());
}

export interface GroupOptions {
  locale: string;
  currency: string;
  /** Ordenação da grade: a direção de uma coluna agrupada também ordena os grupos. */
  sort?: readonly SortCriterion[];
  texts: Pick<DataGridTexts, 'groupEmpty' | 'groupLabel'>;
}

/**
 * Lista plana (grupos e linhas) para a virtualização. `rows` já vem filtrada e ordenada; as linhas
 * ficam na ordem recebida dentro de cada grupo. Grupos pela chave (crescente, ou pela direção da
 * ordenação da coluna), vazio por último. `collapsed` guarda os caminhos dos grupos fechados.
 */
export function buildGroupedView(
  rows: readonly DataGridRow[],
  columns: readonly DataGridColumn[],
  groupBy: readonly string[],
  collapsed: ReadonlySet<string>,
  options: GroupOptions,
): ViewItem[] {
  const keys = groupBy
    .filter((key) => columns.some((c) => c.key === key))
    .slice(0, MAX_GROUP_LEVELS);
  const positions = new Map<DataGridRow, number>();
  rows.forEach((row, i) => positions.set(row, i));
  const out: ViewItem[] = [];

  const walk = (list: readonly DataGridRow[], depth: number, parent: string): void => {
    if (depth === keys.length) {
      list.forEach((row, i) =>
        out.push({
          kind: 'row',
          row,
          index: positions.get(row) ?? i,
          level: depth + 1,
          posinset: i + 1,
          setsize: list.length,
        }),
      );
      return;
    }
    const key = keys[depth] as string;
    const column = columns.find((c) => c.key === key) as DataGridColumn;
    const buckets = new Map<string, { value: unknown; rows: DataGridRow[] }>();
    for (const row of list) {
      const id = groupKey(column, row[key]);
      const bucket = buckets.get(id);
      if (bucket) bucket.rows.push(row);
      else buckets.set(id, { value: row[key], rows: [row] });
    }
    const direction = options.sort?.find((c) => c.key === key)?.direction ?? 'ascending';
    const entries = sortByCriteria(
      [...buckets.entries()],
      [{ key: 'k', direction }],
      (entry) => entry[0],
      options.locale,
    );
    entries.forEach(([id, bucket], i) => {
      const part = id === '' ? '\u0000' : id;
      const path = parent === '' && depth === 0 ? part : `${parent}${GROUP_SEP}${part}`;
      const display =
        id === ''
          ? options.texts.groupEmpty
          : column.groupFormat
            ? column.groupFormat(bucket.value)
            : formatCell(column, { [key]: bucket.value }, options.locale, options.currency);
      const expanded = !collapsed.has(path);
      out.push({
        kind: 'group',
        path,
        level: depth + 1,
        key: id,
        value: bucket.value,
        label: fill(options.texts.groupLabel, { column: column.label, value: display }),
        count: bucket.rows.length,
        expanded,
        totals: aggregateAll(columns, bucket.rows),
        posinset: i + 1,
        setsize: entries.length,
      });
      if (expanded) walk(bucket.rows, depth + 1, path);
    });
  };

  walk(rows, 0, '');
  return out;
}

/** Caminhos de todos os grupos (para "Recolher tudo"). */
export function allGroupPaths(
  rows: readonly DataGridRow[],
  columns: readonly DataGridColumn[],
  groupBy: readonly string[],
  options: GroupOptions,
): string[] {
  return buildGroupedView(rows, columns, groupBy, new Set(), options)
    .filter((item) => item.kind === 'group')
    .map((item) => (item as { path: string }).path);
}
