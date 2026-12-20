/**
 * Visões salvas da Table avançada e do DataGrid: o que uma visão guarda (filtros, busca, ordenação,
 * agrupamento, ordem, largura e visibilidade das colunas), as regras de nome, a leitura segura do
 * armazenamento e o modelo da lista (presets fixos + visões da pessoa). Sem DOM: a interface do
 * painel é de cada componente.
 *
 * LGPD: filtro e busca podem conter dado pessoal (um CPF, um nome). O armazenamento fica sempre
 * desligado até o autor informar `storageKey` ou uma lista própria, e `include` permite deixar
 * `search` e `filters` de fora do que é guardado.
 */
import { FILTER_OPERATORS, isEmptyFilter } from './data';
import type { FilterCondition, FilterValue, SortCriterion } from './data';

/** Partes de uma visão; `include` escolhe quais entram. */
export type ViewPart = 'search' | 'filters' | 'sort' | 'group' | 'columns';

export const VIEW_PARTS: readonly ViewPart[] = ['search', 'filters', 'sort', 'group', 'columns'];

/** Estado guardado. Uma chave ausente é "não guardado": aplicar a visão não mexe nessa parte. */
export interface ViewState {
  search?: string;
  filters?: Record<string, FilterValue>;
  sort?: SortCriterion[];
  groupBy?: string[];
  /** Todas as colunas, na ordem. */
  order?: string[];
  hidden?: string[];
  /** Larguras ajustadas pela pessoa (px). */
  widths?: Record<string, number>;
}

export interface SavedView {
  name: string;
  state: ViewState;
  /** Visão fixa do app: não se renomeia nem se exclui. */
  preset?: boolean;
}

export type ViewChangeReason = 'apply' | 'save' | 'update' | 'rename' | 'delete' | 'reset';

export interface ViewChangeDetail {
  /** Visão atual depois da mudança (`null` = nenhuma / padrão). */
  name: string | null;
  /** Lista completa: presets primeiro, depois as da pessoa. */
  views: SavedView[];
  reason: ViewChangeReason;
}

export interface ViewsConfig {
  /** Guarda a lista da pessoa no `localStorage` (`eds:views:<chave>`). Sem chave nem lista, nada é guardado. */
  storageKey?: string;
  /** Lista da pessoa vinda do app (servidor). Com `onChange`, o app é quem guarda. */
  list?: readonly SavedView[];
  /** Chamado a cada mudança da lista da pessoa (salvar, atualizar, renomear, excluir). */
  onChange?: (list: SavedView[], detail: ViewChangeDetail) => void;
  /** Visões fixas do app. */
  presets?: readonly SavedView[];
  /** Partes que uma visão guarda e aplica (padrão todas). */
  include?: readonly ViewPart[];
  /** Nome da visão aplicada ao iniciar. */
  initial?: string;
}

export const MAX_VIEW_NAME = 60;
export const VIEWS_VERSION = 1;
const STORAGE_PREFIX = 'eds:views:';

export type ViewNameError = 'empty' | 'long' | 'duplicate';

/** Corta as bordas e junta espaços repetidos. */
export const normalizeViewName = (name: string): string => name.replace(/\s+/g, ' ').trim();

/** Nome válido? Único sem diferenciar caixa entre presets e visões; `ignore` é o nome que está sendo renomeado. */
export function checkViewName(
  name: string,
  all: readonly SavedView[],
  ignore?: string,
): ViewNameError | null {
  const clean = normalizeViewName(name);
  if (clean === '') return 'empty';
  if (clean.length > MAX_VIEW_NAME) return 'long';
  const key = clean.toLocaleLowerCase();
  const skip = ignore === undefined ? null : normalizeViewName(ignore).toLocaleLowerCase();
  for (const view of all) {
    const other = view.name.toLocaleLowerCase();
    if (other === key && other !== skip) return 'duplicate';
  }
  return null;
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const strings = (v: unknown): string[] | undefined =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : undefined;

/**
 * Lê o texto guardado (JSON). Inválido, de outra versão ou com formato inesperado equivale a lista
 * vazia; entradas ruins são descartadas uma a uma. Aceita `{ v, views }` ou um array puro.
 */
export function parseViews(raw: string | null | undefined): SavedView[] {
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  const list = Array.isArray(parsed)
    ? parsed
    : isRecord(parsed) && (parsed.v === undefined || parsed.v === VIEWS_VERSION)
      ? parsed.views
      : null;
  if (!Array.isArray(list)) return [];
  const out: SavedView[] = [];
  for (const entry of list) {
    if (!isRecord(entry) || typeof entry.name !== 'string' || !isRecord(entry.state)) continue;
    const name = normalizeViewName(entry.name);
    if (name === '' || name.length > MAX_VIEW_NAME) continue;
    if (out.some((v) => v.name.toLocaleLowerCase() === name.toLocaleLowerCase())) continue;
    out.push({ name, state: cleanState(entry.state) });
  }
  return out;
}

export const serializeViews = (list: readonly SavedView[]): string =>
  JSON.stringify({
    v: VIEWS_VERSION,
    views: list.filter((v) => !v.preset).map((v) => ({ name: v.name, state: v.state })),
  });

const optionalText = (v: unknown): boolean => v === undefined || typeof v === 'string';
const isTextList = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === 'string');

function isCondition(v: unknown): v is FilterCondition {
  return (
    isRecord(v) &&
    (FILTER_OPERATORS as readonly unknown[]).includes(v.op) &&
    optionalText(v.value) &&
    optionalText(v.value2) &&
    (v.values === undefined || isTextList(v.values))
  );
}

/** O texto guardado pode ter sido alterado: só passa filtro com a forma que o motor sabe ler. */
function isFilterValue(v: unknown): v is FilterValue {
  if (typeof v === 'string') return true;
  if (Array.isArray(v)) return isTextList(v);
  if (!isRecord(v)) return false;
  if ('conditions' in v) {
    return (
      (v.logic === 'and' || v.logic === 'or') &&
      Array.isArray(v.conditions) &&
      v.conditions.every(isCondition)
    );
  }
  return 'op' in v ? isCondition(v) : optionalText(v.gte) && optionalText(v.lte);
}

/** Copia só o que se reconhece, com os tipos certos. */
function cleanState(raw: Record<string, unknown>): ViewState {
  const out: ViewState = {};
  if (typeof raw.search === 'string') out.search = raw.search;
  if (isRecord(raw.filters)) {
    const filters: Record<string, FilterValue> = {};
    for (const [key, value] of Object.entries(raw.filters)) {
      if (isFilterValue(value)) filters[key] = value;
    }
    out.filters = filters;
  }
  if (Array.isArray(raw.sort)) {
    out.sort = raw.sort
      .filter(
        (c): c is SortCriterion =>
          isRecord(c) &&
          typeof c.key === 'string' &&
          (c.direction === 'ascending' || c.direction === 'descending'),
      )
      .map((c) => ({ key: c.key, direction: c.direction }));
  }
  const groupBy = strings(raw.groupBy);
  if (groupBy) out.groupBy = groupBy;
  const order = strings(raw.order);
  if (order) out.order = order;
  const hidden = strings(raw.hidden);
  if (hidden) out.hidden = hidden;
  if (isRecord(raw.widths)) {
    const widths: Record<string, number> = {};
    for (const [key, value] of Object.entries(raw.widths)) {
      if (typeof value === 'number' && Number.isFinite(value) && value > 0) widths[key] = value;
    }
    out.widths = widths;
  }
  return out;
}

/** Tira de uma visão tudo o que cita coluna que deixou de existir. */
export function sanitizeViewState(state: ViewState, known: readonly string[]): ViewState {
  const has = (key: string) => known.includes(key);
  const out: ViewState = {};
  if (state.search !== undefined) out.search = state.search;
  if (state.filters) {
    out.filters = {};
    for (const [key, value] of Object.entries(state.filters)) {
      if (has(key)) out.filters[key] = value;
    }
  }
  if (state.sort) out.sort = state.sort.filter((c) => has(c.key)).map((c) => ({ ...c }));
  if (state.groupBy) out.groupBy = state.groupBy.filter(has);
  if (state.order) out.order = state.order.filter(has);
  if (state.hidden) out.hidden = state.hidden.filter(has);
  if (state.widths) {
    out.widths = {};
    for (const [key, value] of Object.entries(state.widths)) {
      if (has(key)) out.widths[key] = value;
    }
  }
  return out;
}

const includes = (include: readonly ViewPart[] | undefined, part: ViewPart): boolean =>
  !include || include.includes(part);

/** As visões guardam filtros ou busca, que podem ter dado pessoal? (decide o texto do aviso) */
export const keepsPersonal = (include: readonly ViewPart[] | undefined): boolean =>
  includes(include, 'filters') || includes(include, 'search');

/** Copia o estado deixando só as partes incluídas (o que se grava e o que se compara). */
export function pickViewState(state: ViewState, include?: readonly ViewPart[]): ViewState {
  const out: ViewState = {};
  if (includes(include, 'search') && state.search !== undefined) out.search = state.search;
  if (includes(include, 'filters') && state.filters) out.filters = { ...state.filters };
  if (includes(include, 'sort') && state.sort) out.sort = state.sort.map((c) => ({ ...c }));
  if (includes(include, 'group') && state.groupBy) out.groupBy = [...state.groupBy];
  if (includes(include, 'columns')) {
    if (state.order) out.order = [...state.order];
    if (state.hidden) out.hidden = [...state.hidden];
    if (state.widths) out.widths = { ...state.widths };
  }
  return out;
}

const sortedEntries = <T>(obj: Record<string, T> | undefined): [string, T][] =>
  Object.entries(obj ?? {}).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));

/** Forma canônica para comparar: ordem de chaves e vazios não contam. */
function canonical(state: ViewState, include?: readonly ViewPart[]): string {
  const s = pickViewState(state, include);
  return JSON.stringify({
    q: (s.search ?? '').trim(),
    f: sortedEntries(s.filters).filter(([, v]) => !isEmptyFilter(v)),
    s: (s.sort ?? []).map((c) => [c.key, c.direction]),
    g: s.groupBy ?? [],
    o: s.order ?? [],
    h: [...(s.hidden ?? [])].sort(),
    w: sortedEntries(s.widths),
  });
}

/** O estado atual é o mesmo da visão (nas partes incluídas)? Partes que a visão não guarda não contam. */
export function viewMatches(
  current: ViewState,
  view: ViewState,
  include?: readonly ViewPart[],
): boolean {
  const mine = pickViewState(view, include);
  const only: ViewState = {};
  if (mine.search !== undefined) only.search = current.search;
  if (mine.filters !== undefined) only.filters = current.filters;
  if (mine.sort !== undefined) only.sort = current.sort;
  if (mine.groupBy !== undefined) only.groupBy = current.groupBy;
  if (mine.order !== undefined) only.order = current.order;
  if (mine.hidden !== undefined) only.hidden = current.hidden;
  if (mine.widths !== undefined) only.widths = current.widths;
  return canonical(only, include) === canonical(mine, include);
}

/**
 * Modelo da lista: presets fixos + visões da pessoa, a visão atual e a persistência (armazenamento
 * local ou `onChange` do app). Cada mutação devolve `ok` ou o motivo da recusa.
 */
export type ViewResult = { ok: true } | { ok: false; error: ViewNameError | 'missing' | 'preset' };

export interface ViewsModel {
  /** Presets primeiro, depois as da pessoa. */
  list(): SavedView[];
  /** Só as da pessoa. */
  own(): SavedView[];
  find(name: string): SavedView | undefined;
  /** Nome da visão aplicada (`null` = padrão). */
  current(): string | null;
  /** Define a atual sem mexer na lista. */
  select(name: string | null): void;
  save(name: string, state: ViewState): ViewResult;
  /** Regrava o estado da visão atual (não vale para presets). */
  update(state: ViewState): ViewResult;
  rename(from: string, to: string): ViewResult;
  remove(name: string): ViewResult;
  /** Troca a lista da pessoa (modo controlado), sem chamar `onChange`. */
  setOwn(list: readonly SavedView[]): void;
  /** Relê a lista do navegador (outra aba pode ter mudado); não faz nada sem `storageKey`. */
  reload(): void;
  readonly include: readonly ViewPart[] | undefined;
  /** O armazenamento está ligado (chave ou lista do app): a interface avisa a pessoa. */
  readonly persists: boolean;
}

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** Lê as visões guardadas na chave (lista vazia se não há, está inválida ou o armazenamento falha). */
export function loadStoredViews(key: string): SavedView[] {
  try {
    return parseViews(storage()?.getItem(STORAGE_PREFIX + key));
  } catch {
    return [];
  }
}

/** Guarda a lista; `false` se o armazenamento falhou (as visões valem só nesta página). */
export function storeViews(key: string, list: readonly SavedView[]): boolean {
  try {
    const store = storage();
    if (!store) return false;
    store.setItem(STORAGE_PREFIX + key, serializeViews(list));
    return true;
  } catch {
    // Sem espaço ou bloqueado.
    return false;
  }
}

export function createViewsModel(
  config: ViewsConfig,
  emit: (detail: ViewChangeDetail) => void = () => undefined,
): ViewsModel {
  const presets: SavedView[] = (config.presets ?? []).map((v) => ({
    name: normalizeViewName(v.name),
    state: cleanState(v.state as Record<string, unknown>),
    preset: true,
  }));
  let own: SavedView[] = config.list
    ? parseViews(JSON.stringify({ v: VIEWS_VERSION, views: config.list }))
    : config.storageKey
      ? loadStoredViews(config.storageKey)
      : [];
  const same = (a: string, b: string): boolean => a.toLocaleLowerCase() === b.toLocaleLowerCase();
  // Nome igual ao de um preset: o preset vence.
  const notPreset = (list: SavedView[]): SavedView[] =>
    list.filter((v) => !presets.some((p) => same(p.name, v.name)));
  own = notPreset(own);
  let current: string | null = null;
  /** A última gravação funcionou: só então o navegador sabe mais do que esta página. */
  let stored = true;

  const all = (): SavedView[] => [...presets, ...own];
  const persist = (reason: ViewChangeReason): void => {
    if (config.storageKey && !config.onChange) stored = storeViews(config.storageKey, own);
    config.onChange?.(
      own.map((v) => ({ name: v.name, state: v.state })),
      { name: current, views: all(), reason },
    );
    emit({ name: current, views: all(), reason });
  };
  const state = (s: ViewState): ViewState => pickViewState(s, config.include);
  /**
   * Antes de cada mudança, parte do que está no navegador: gravar a lista desta página por cima apagaria
   * o que outra aba salvou. `keep`: a visão em uso nesta ação continua, mesmo que outra aba a tenha excluído.
   */
  const reload = (keep?: string | null): void => {
    if (!config.storageKey || config.onChange || !stored) return;
    const mine = keep ? own.find((v) => v.name === keep) : undefined;
    own = notPreset(loadStoredViews(config.storageKey));
    if (mine && !own.some((v) => same(v.name, mine.name))) own = [...own, mine];
    if (current !== null && !all().some((v) => v.name === current)) current = null;
  };

  return {
    list: all,
    own: () => [...own],
    find: (name) => all().find((v) => v.name.toLocaleLowerCase() === name.toLocaleLowerCase()),
    current: () => current,
    select(name) {
      current = name === null ? null : (all().find((v) => v.name === name)?.name ?? null);
    },
    save(name, st) {
      reload();
      const error = checkViewName(name, all());
      if (error) return { ok: false, error };
      const clean = normalizeViewName(name);
      own = [...own, { name: clean, state: state(st) }];
      current = clean;
      persist('save');
      return { ok: true };
    },
    update(st) {
      reload(current);
      if (current === null) return { ok: false, error: 'missing' };
      const at = own.findIndex((v) => v.name === current);
      if (at < 0)
        return { ok: false, error: presets.some((p) => p.name === current) ? 'preset' : 'missing' };
      own = own.map((v, i) => (i === at ? { name: v.name, state: state(st) } : v));
      persist('update');
      return { ok: true };
    },
    rename(from, to) {
      reload(from);
      const at = own.findIndex((v) => v.name === from);
      if (at < 0)
        return { ok: false, error: presets.some((p) => p.name === from) ? 'preset' : 'missing' };
      const error = checkViewName(to, all(), from);
      if (error) return { ok: false, error };
      const clean = normalizeViewName(to);
      own = own.map((v, i) => (i === at ? { name: clean, state: v.state } : v));
      if (current === from) current = clean;
      persist('rename');
      return { ok: true };
    },
    remove(name) {
      reload(name);
      const at = own.findIndex((v) => v.name === name);
      if (at < 0)
        return { ok: false, error: presets.some((p) => p.name === name) ? 'preset' : 'missing' };
      own = own.filter((_, i) => i !== at);
      if (current === name) current = null;
      persist('delete');
      return { ok: true };
    },
    setOwn(list) {
      own = notPreset(parseViews(JSON.stringify({ v: VIEWS_VERSION, views: list })));
      if (current !== null && !all().some((v) => v.name === current)) current = null;
    },
    reload: () => reload(),
    include: config.include,
    persists: !!config.storageKey || !!config.list || !!config.onChange,
  };
}
