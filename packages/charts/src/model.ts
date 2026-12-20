import type {
  ChartBand,
  ChartData,
  ChartOptions,
  ChartPoint,
  ChartReferenceLine,
  ChartType,
} from './types';

/** Máximo de séries com cor própria: a paleta tem 8 passos, na ordem, sem ciclar. */
export const MAX_SERIES = 8;
/** Radar: até 3 séries e 8 critérios. */
export const MAX_RADAR_SERIES = 3;
export const MAX_RADAR_AXES = 8;
/** Mapa de calor: linhas (séries) sem cor própria. */
export const MAX_HEATMAP_ROWS = 60;
/** Árvore: acima disso, o resto vira "Outros". */
export const MAX_TREEMAP_ITEMS = 30;

/** Número a partir de texto pt-BR ou em inglês ("R$ 1.234,50", "1,234.5", "12%"). */
export function parseNumber(text: string): number | null {
  let t = text.replace(/[^\d,.\-−]/g, '').replace('−', '-');
  if (!t || t === '-') return null;
  const comma = t.lastIndexOf(',');
  const dot = t.lastIndexOf('.');
  if (comma >= 0 && dot >= 0) {
    // O último separador é o decimal.
    t = comma > dot ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  } else if (comma >= 0) {
    t = t.replace(',', '.');
  } else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) {
    t = t.replace(/\./g, '');
  }
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

function cleanValue(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string') return parseNumber(v);
  return null;
}

/** Quantas séries cada tipo aceita (a paleta tem 8 passos; o mapa de calor não usa cor por série). */
export function seriesLimit(type?: ChartType): number {
  if (type === 'heatmap') return MAX_HEATMAP_ROWS;
  if (type === 'radar') return MAX_RADAR_SERIES;
  if (type === 'gauge' || type === 'funnel' || type === 'waterfall' || type === 'treemap') return 1;
  return MAX_SERIES;
}

function cleanPoint(p: unknown): ChartPoint | null {
  if (!p || typeof p !== 'object') return null;
  const o = p as Record<string, unknown>;
  const x = cleanValue(o.x);
  const y = cleanValue(o.y);
  if (x === null || y === null) return null;
  const size = cleanValue(o.size);
  return {
    x,
    y,
    ...(size !== null && size > 0 ? { size } : {}),
    ...(typeof o.label === 'string' && o.label ? { label: o.label } : {}),
  };
}

/** Garante a forma: textos, valores numéricos ou `null`, mesmo tamanho nas séries, no máximo 8 séries (por tipo). */
export function normalizeData(input: unknown, type?: ChartType): ChartData {
  const raw = (input ?? {}) as Partial<ChartData>;
  let categories = Array.isArray(raw.categories) ? raw.categories.map(String) : [];
  if (type === 'radar') categories = categories.slice(0, MAX_RADAR_AXES);
  const first = Array.isArray(raw.series) ? raw.series[0] : undefined;
  // Indicador: um valor só; sem categoria, o nome da série faz o papel dela.
  if (type === 'gauge' && !categories.length && first)
    categories = [typeof first.name === 'string' ? first.name : 'Valor'];
  const list = Array.isArray(raw.series) ? raw.series : [];
  const series = list.slice(0, seriesLimit(type)).map((s, i) => {
    const name = s && typeof s.name === 'string' ? s.name : `Série ${i + 1}`;
    if (s && Array.isArray(s.points)) {
      return {
        name,
        values: [] as (number | null)[],
        points: s.points.map(cleanPoint).filter((p): p is ChartPoint => p !== null),
      };
    }
    return {
      name,
      values: categories.map((_, c) => cleanValue(s?.values?.[c])),
      ...(s?.kind === 'line' || s?.kind === 'bar' ? { kind: s.kind } : {}),
    };
  });
  return { categories, series };
}

/** Linhas de referência válidas (valor numérico e rótulo). */
export function cleanReferenceLines(input: unknown): ChartReferenceLine[] {
  if (!Array.isArray(input)) return [];
  const out: ChartReferenceLine[] = [];
  for (const r of input) {
    const value = cleanValue((r as Record<string, unknown> | null)?.value);
    if (value === null) continue;
    const label = (r as { label?: unknown }).label;
    out.push({ value, label: typeof label === 'string' ? label : '' });
  }
  return out;
}

const TONES = ['success', 'warning', 'danger', 'neutral'];

/** Faixas do gauge válidas, ordenadas por início. */
export function cleanBands(input: unknown): ChartBand[] {
  if (!Array.isArray(input)) return [];
  const out: ChartBand[] = [];
  for (const b of input) {
    const o = (b ?? {}) as Record<string, unknown>;
    const from = cleanValue(o.from);
    const to = cleanValue(o.to);
    if (from === null || to === null || to <= from) continue;
    out.push({
      from,
      to,
      label: typeof o.label === 'string' ? o.label : '',
      tone: TONES.includes(o.tone as string) ? (o.tone as ChartBand['tone']) : 'neutral',
    });
  }
  return out.sort((a, b) => a.from - b.from);
}

/** Índices de saldo da cascata: inteiros únicos dentro das categorias. */
export function cleanTotals(input: unknown, count: number): number[] {
  if (!Array.isArray(input)) return [];
  const set = new Set<number>();
  for (const v of input) {
    const n = typeof v === 'number' ? v : Number(v);
    if (Number.isInteger(n) && n >= 0 && n < count) set.add(n);
  }
  return [...set].sort((a, b) => a - b);
}

export interface Parts {
  data: ChartData;
  /** Índice da parte "Outros" (-1 se não houver). */
  other: number;
  /** Posição de cada parte nos dados recebidos (-1 em "Outros"); ausente quando nada muda de lugar. */
  source?: number[];
}

/**
 * Partes de um todo (rosca, pizza, árvore): mais de `limit` viram `limit - 1` + "Outros" (neutro; nunca uma cor a
 * mais). Com `sort`, as partes ficam da maior para a menor (e "Outros" por último).
 */
export function foldSlices(
  data: ChartData,
  otherLabel: string,
  limit = MAX_SERIES,
  sort = false,
): Parts {
  const source = data.series[0];
  if (!source) return { data: { categories: [], series: [] }, other: -1 };
  const slices = data.categories.map((c, i) => ({
    c,
    v: Math.max(0, source.values[i] ?? 0),
    at: i,
  }));
  if (sort) slices.sort((a, b) => b.v - a.v);
  let other = -1;
  if (slices.length > limit) {
    const rest = slices.splice(limit - 1);
    slices.push({ c: otherLabel, v: rest.reduce((sum, s) => sum + s.v, 0), at: -1 });
    other = slices.length - 1;
  }
  return {
    data: {
      categories: slices.map((s) => s.c),
      series: [{ name: source.name, values: slices.map((s) => s.v) }],
    },
    other,
    source: slices.map((s) => s.at),
  };
}

const PARTS_TYPES: ChartType[] = ['donut', 'pie', 'treemap'];

/** Tipos cujas marcas são partes de um todo (uma série, uma marca por categoria). */
export function isParts(type: ChartType): boolean {
  return PARTS_TYPES.includes(type);
}

export function lengthOf(type: ChartType, data: ChartData): number {
  return isParts(type) ? data.categories.length : data.series.length;
}

/** Fonte dos dados: `<script type="application/json" data-eds-chart-data>` dentro do elemento. */
export function readJson(el: HTMLElement, type?: ChartType): ChartData | null {
  const parsed = parseScript(el);
  return parsed ? normalizeData(parsed, type) : null;
}

function parseScript(el: HTMLElement): Record<string, unknown> | null {
  const script = el.querySelector<HTMLScriptElement>('script[data-eds-chart-data]');
  if (!script?.textContent) return null;
  try {
    const parsed: unknown = JSON.parse(script.textContent);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Opções que vêm no mesmo objeto JSON dos dados: `referenceLines`, `bands`, `totals`, `target`, `min`, `max`. */
export function readJsonOptions(el: HTMLElement): Partial<ChartOptions> {
  const raw = parseScript(el);
  if (!raw) return {};
  const out: Partial<ChartOptions> = {};
  if (Array.isArray(raw.referenceLines))
    out.referenceLines = cleanReferenceLines(raw.referenceLines);
  if (Array.isArray(raw.bands)) out.bands = cleanBands(raw.bands);
  if (Array.isArray(raw.totals)) out.totals = raw.totals.map(Number);
  for (const key of ['target', 'min', 'max'] as const) {
    const v = cleanValue(raw[key]);
    if (v !== null) out[key] = v;
  }
  return out;
}

/** Fonte alternativa: uma `<table>` (1ª coluna = categorias, demais = séries; `td[data-value]` vence o texto). */
export function readTable(table: HTMLTableElement, type?: ChartType): ChartData | null {
  const headRow = table.tHead?.rows[0] ?? table.rows[0];
  if (!headRow) return null;
  const heads = [...headRow.cells].slice(1);
  const names = heads.map((c) => (c.textContent ?? '').trim());
  const kinds = heads.map((c) => c.getAttribute('data-eds-kind'));
  const body = table.tBodies.length
    ? [...table.tBodies].flatMap((b) => [...b.rows])
    : [...table.rows].slice(1);
  const categories: string[] = [];
  const columns: (number | null)[][] = names.map(() => []);
  for (const row of body) {
    const cells = [...row.cells];
    if (!cells.length) continue;
    categories.push((cells[0]!.getAttribute('data-value') ?? cells[0]!.textContent ?? '').trim());
    names.forEach((_, s) => {
      const cell = cells[s + 1];
      const text = cell?.getAttribute('data-value') ?? cell?.textContent ?? '';
      columns[s]!.push(parseNumber(text));
    });
  }
  if (!categories.length || !names.length) return null;
  return normalizeData(
    {
      categories,
      series: names.map((name, s) => ({ name, values: columns[s], kind: kinds[s] ?? undefined })),
    },
    type,
  );
}

/** Índices das linhas `tr[data-eds-total]` do corpo (cascata). */
export function readTableTotals(table: HTMLTableElement): number[] {
  const body = table.tBodies.length
    ? [...table.tBodies].flatMap((b) => [...b.rows])
    : [...table.rows].slice(1);
  const out: number[] = [];
  body.forEach((row, i) => {
    if (row.cells.length && row.hasAttribute('data-eds-total')) out.push(i);
  });
  return out;
}
