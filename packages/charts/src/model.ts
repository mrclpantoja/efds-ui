import type { ChartData, ChartType } from './types';

/** Máximo de séries com cor própria: a paleta tem 8 passos, na ordem, sem ciclar. */
export const MAX_SERIES = 8;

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

/** Garante a forma: textos, valores numéricos ou `null`, mesmo tamanho nas séries, no máximo 8 séries. */
export function normalizeData(input: unknown): ChartData {
  const raw = (input ?? {}) as Partial<ChartData>;
  const categories = Array.isArray(raw.categories) ? raw.categories.map(String) : [];
  const list = Array.isArray(raw.series) ? raw.series : [];
  const series = list.slice(0, MAX_SERIES).map((s, i) => ({
    name: s && typeof s.name === 'string' ? s.name : `Série ${i + 1}`,
    values: categories.map((_, c) => cleanValue(s?.values?.[c])),
  }));
  return { categories, series };
}

/** Rosca: mais de 8 partes viram 7 + "Outros" (neutro; nunca uma nona cor). */
export function foldSlices(
  data: ChartData,
  otherLabel: string,
): { data: ChartData; other: number } {
  const source = data.series[0];
  if (!source) return { data: { categories: [], series: [] }, other: -1 };
  const slices = data.categories.map((c, i) => ({ c, v: Math.max(0, source.values[i] ?? 0) }));
  let other = -1;
  if (slices.length > MAX_SERIES) {
    const rest = slices.splice(MAX_SERIES - 1);
    slices.push({ c: otherLabel, v: rest.reduce((sum, s) => sum + s.v, 0) });
    other = slices.length - 1;
  }
  return {
    data: {
      categories: slices.map((s) => s.c),
      series: [{ name: source.name, values: slices.map((s) => s.v) }],
    },
    other,
  };
}

export function lengthOf(type: ChartType, data: ChartData): number {
  return type === 'donut' ? data.categories.length : data.series.length;
}

/** Fonte dos dados: `<script type="application/json" data-eds-chart-data>` dentro do elemento. */
export function readJson(el: HTMLElement): ChartData | null {
  const script = el.querySelector<HTMLScriptElement>('script[data-eds-chart-data]');
  if (!script?.textContent) return null;
  try {
    return normalizeData(JSON.parse(script.textContent));
  } catch {
    return null;
  }
}

/** Fonte alternativa: uma `<table>` (1ª coluna = categorias, demais = séries; `td[data-value]` vence o texto). */
export function readTable(table: HTMLTableElement): ChartData | null {
  const headRow = table.tHead?.rows[0] ?? table.rows[0];
  if (!headRow) return null;
  const names = [...headRow.cells].slice(1).map((c) => (c.textContent ?? '').trim());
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
  return normalizeData({
    categories,
    series: names.map((name, s) => ({ name, values: columns[s] })),
  });
}
