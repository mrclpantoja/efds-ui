/**
 * Consulta da Table (página, tamanho, ordenação, busca e filtros por coluna) e o seu formato de
 * URL, sem DOM: o behavior (tabela remota) e o `@efds-ui/react` (`useTableQuery`) usam o mesmo.
 *
 * `?page=2&size=25&sort=cliente,-total&q=ana&filter[situacao]=pago&filter[total][gte]=100`
 */
import type { FilterCondition, FilterOperator, FilterValue, SortCriterion } from './data';
import {
  FILTER_OPERATORS,
  isEmptyFilter,
  isFilterCondition,
  isFilterConditions,
  parseNumber,
} from './data';
import { getTableConfig } from './table-config';

export interface TableQuery {
  /** Base 1. */
  page: number;
  size: number;
  /** Ordem = prioridade. */
  sort: SortCriterion[];
  filters: Record<string, FilterValue>;
  /** Busca geral. */
  q: string;
}

/** Formato de lista na URL: `repeat` = `filter[x]=a&filter[x]=b`; `brackets` = `filter[x][]=a&filter[x][]=b`. */
export type TableArrayFormat = 'repeat' | 'brackets';

/** Nomes dos parâmetros da URL (`data-eds-table-params` renomeia) e o formato de lista. */
export interface TableQueryParams {
  page: string;
  size: string;
  sort: string;
  q: string;
  filter: string;
  /** Padrão: o de `configure({ table })`, senão `repeat`. A leitura aceita os dois. */
  arrayFormat?: TableArrayFormat;
}

export const DEFAULT_QUERY_PARAMS: TableQueryParams = {
  page: 'page',
  size: 'size',
  sort: 'sort',
  q: 'q',
  filter: 'filter',
};

export function emptyTableQuery(size = 0): TableQuery {
  return { page: 1, size, sort: [], filters: {}, q: '' };
}

const escapeRe = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const positive = (text: string | null, fallback: number): number => {
  const n = Number(text);
  return text !== null && Number.isInteger(n) && n > 0 ? n : fallback;
};

interface GroupDraft {
  logic: 'and' | 'or';
  items: Map<number, FilterCondition>;
}

const draft = (map: Map<string, GroupDraft>, key: string): GroupDraft => {
  let item = map.get(key);
  if (!item) {
    item = { logic: 'and', items: new Map() };
    map.set(key, item);
  }
  return item;
};

const isOperator = (text: string | undefined): text is FilterOperator =>
  FILTER_OPERATORS.includes(text as FilterOperator);

/**
 * Lista na URL: vírgula separa; no próprio valor, `%` vira `%25` e vírgula vira `%2C` antes de
 * juntar (o `%` também, para um "%2C" literal do dado voltar igual).
 */
const joinList = (items: readonly string[]): string =>
  items.map((item) => item.replaceAll('%', '%25').replaceAll(',', '%2C')).join(',');
const splitList = (text: string): string[] =>
  text.split(',').map((item) => item.replace(/%2C|%25/g, (m) => (m === '%2C' ? ',' : '%')));

/** Limite numérico com vírgula decimal ("1,5") sai com ponto, para não colidir com o separador. */
const plain = (text: string): string => {
  const n = text.includes(',') ? parseNumber(text) : null;
  return n === null ? text : String(n);
};

function readCondition(op: FilterOperator, raw: string): FilterCondition | null {
  switch (op) {
    case 'empty':
    case 'notEmpty':
      return { op };
    case 'between': {
      const [low = '', high = ''] = splitList(raw);
      return low === '' && high === '' ? null : { op, value: low, value2: high };
    }
    case 'in':
    case 'notIn': {
      const values = splitList(raw).filter((v) => v !== '');
      return values.length > 0 ? { op, values } : null;
    }
    default:
      return raw === '' ? null : { op, value: raw };
  }
}

function writeCondition(condition: FilterCondition): string {
  switch (condition.op) {
    case 'empty':
    case 'notEmpty':
      return '1';
    case 'between':
      return joinList([plain(condition.value ?? ''), plain(condition.value2 ?? '')]);
    case 'in':
    case 'notIn':
      return joinList(condition.values ?? []);
    default:
      return (condition.value ?? '').trim();
  }
}

/** Lê a consulta de uma query string (`?a=1`, `a=1` ou `URLSearchParams`). */
export function parseTableQuery(
  search: string | URLSearchParams,
  params: Partial<TableQueryParams> = {},
  defaults: { size?: number } = {},
): TableQuery {
  const names = { ...DEFAULT_QUERY_PARAMS, ...params };
  const source = typeof search === 'string' ? new URLSearchParams(search) : search;
  const query = emptyTableQuery(defaults.size ?? 0);
  query.page = positive(source.get(names.page), 1);
  query.size = positive(source.get(names.size), query.size);
  query.q = (source.get(names.q) ?? '').trim();
  const sort = source.get(names.sort);
  if (sort) {
    for (const part of sort.split(',')) {
      const raw = part.trim();
      if (raw === '' || raw === '-') continue;
      const descending = raw.startsWith('-');
      const key = descending ? raw.slice(1) : raw;
      if (!query.sort.some((c) => c.key === key)) {
        query.sort.push({ key, direction: descending ? 'descending' : 'ascending' });
      }
    }
  }
  const pattern = new RegExp(`^${escapeRe(names.filter)}\\[([^\\]]+)\\]((?:\\[[^\\]]*\\])*)$`);
  const texts = new Map<string, string[]>();
  const single = new Map<string, FilterCondition>();
  const grouped = new Map<string, GroupDraft>();
  for (const [name, value] of source.entries()) {
    const match = pattern.exec(name);
    if (!match) continue;
    const key = match[1] as string;
    const segments = Array.from((match[2] as string).matchAll(/\[([^\]]*)\]/g), (m) => m[1] ?? '');
    const first = segments[0];
    const bound = first === 'gte' || first === 'lte' ? first : null;
    if (segments.length === 0 || (segments.length === 1 && first === '')) {
      if (value === '') continue;
      const list = texts.get(key) ?? [];
      list.push(value);
      texts.set(key, list);
      continue;
    }
    if (segments.length === 1 && bound) {
      const current = query.filters[key];
      const range =
        current && typeof current === 'object' && !Array.isArray(current) ? current : {};
      if (value !== '') (range as Record<string, string>)[bound] = value;
      if (!isEmptyFilter(range)) query.filters[key] = range;
      continue;
    }
    if (segments.length === 1 && first === 'logic') {
      draft(grouped, key).logic = value === 'or' ? 'or' : 'and';
      continue;
    }
    if (segments.length === 1 && isOperator(first)) {
      const condition = readCondition(first, value);
      if (condition && !single.has(key)) single.set(key, condition);
      continue;
    }
    if (segments.length === 2 && /^\d+$/.test(first ?? '') && isOperator(segments[1])) {
      const condition = readCondition(segments[1], value);
      if (condition) draft(grouped, key).items.set(Number(first), condition);
    }
  }
  for (const [key, list] of texts) {
    query.filters[key] = list.length === 1 ? (list[0] as string) : list;
  }
  for (const [key, condition] of single) query.filters[key] = condition;
  for (const [key, group] of grouped) {
    const conditions = [...group.items.entries()].sort((a, b) => a[0] - b[0]).map((e) => e[1]);
    if (conditions.length > 0) query.filters[key] = { logic: group.logic, conditions };
  }
  return query;
}

/**
 * Escreve a consulta como query string. `page` 1 e `size` 0 não saem; vazios não saem.
 * Seleção múltipla repete a chave (`filter[x]=a&filter[x]=b`) ou, com `arrayFormat: 'brackets'`,
 * usa colchetes (`filter[x][]=a&filter[x][]=b`, o que o PHP lê como lista).
 */
export function toTableSearchParams(
  query: TableQuery,
  params: Partial<TableQueryParams> = {},
): URLSearchParams {
  const names = { ...DEFAULT_QUERY_PARAMS, ...params };
  const brackets = (names.arrayFormat ?? getTableConfig().arrayFormat) === 'brackets';
  const out = new URLSearchParams();
  if (query.page > 1) out.set(names.page, String(query.page));
  if (query.size > 0) out.set(names.size, String(query.size));
  if (query.sort.length > 0) {
    out.set(
      names.sort,
      query.sort.map((c) => (c.direction === 'descending' ? '-' : '') + c.key).join(','),
    );
  }
  if (query.q.trim() !== '') out.set(names.q, query.q.trim());
  for (const [key, value] of Object.entries(query.filters)) {
    if (isEmptyFilter(value)) continue;
    const base = `${names.filter}[${key}]`;
    if (typeof value === 'string') out.append(base, value.trim());
    else if (Array.isArray(value)) {
      for (const item of value) out.append(brackets ? `${base}[]` : base, item);
    } else if (isFilterConditions(value)) {
      out.append(`${base}[logic]`, value.logic);
      value.conditions
        .filter((c) => !isEmptyFilter(c))
        .forEach((c, i) => out.append(`${base}[${i}][${c.op}]`, writeCondition(c)));
    } else if (isFilterCondition(value)) {
      out.append(`${base}[${value.op}]`, writeCondition(value));
    } else {
      if (value.gte) out.append(`${base}[gte]`, value.gte);
      if (value.lte) out.append(`${base}[lte]`, value.lte);
    }
  }
  return out;
}

/** Nomes (da URL) que pertencem à consulta: para trocar só eles numa URL existente. */
export function isQueryParam(name: string, params: Partial<TableQueryParams> = {}): boolean {
  const names = { ...DEFAULT_QUERY_PARAMS, ...params };
  return (
    name === names.page ||
    name === names.size ||
    name === names.sort ||
    name === names.q ||
    name.startsWith(`${names.filter}[`)
  );
}

/** Aplica a consulta a uma URL absoluta: troca os parâmetros da consulta e mantém os outros. */
export function applyQueryToUrl(
  href: string,
  query: TableQuery,
  params: Partial<TableQueryParams> = {},
  anchor?: string | null,
): string {
  const url = new URL(href);
  const keep = new URLSearchParams();
  for (const [name, value] of url.searchParams) {
    if (!isQueryParam(name, params)) keep.append(name, value);
  }
  for (const [name, value] of toTableSearchParams(query, params)) keep.append(name, value);
  url.search = keep.toString();
  if (anchor) url.hash = anchor;
  return url.toString();
}
