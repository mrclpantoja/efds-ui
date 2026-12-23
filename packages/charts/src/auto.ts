import { createChart, getChart } from './chart';
import { readJson, readJsonOptions, readTable, readTableTotals } from './model';
import type {
  CategoryFormat,
  ChartInstance,
  ChartOptions,
  ChartTableMode,
  ChartType,
} from './types';

const SELECTOR = '[data-eds-chart]';
const TYPES: ChartType[] = [
  'bar',
  'line',
  'area',
  'donut',
  'sparkline',
  'pie',
  'combo',
  'scatter',
  'radar',
  'gauge',
  'funnel',
  'waterfall',
  'heatmap',
  'treemap',
  'map',
];

const attr = (el: Element, name: string) => el.getAttribute(`data-eds-chart-${name}`);
const flag = (el: Element, name: string) => {
  const v = attr(el, name);
  return v !== null && v !== 'false';
};
const numeric = (el: Element, name: string) => {
  const v = attr(el, name);
  const n = v === null || v === '' ? NaN : Number(v);
  return Number.isFinite(n) ? n : undefined;
};

/** Formato numérico dos atributos `currency`, `percent`, `unit` e `decimals` (com prefixo `x-` para o eixo x). */
function formatFrom(el: Element, prefix: string): Intl.NumberFormatOptions | undefined {
  let format: Intl.NumberFormatOptions | undefined;
  const currency = attr(el, `${prefix}currency`);
  const unit = attr(el, `${prefix}unit`);
  const decimals = numeric(el, `${prefix}decimals`);
  if (currency) format = { style: 'currency', currency };
  else if (flag(el, `${prefix}percent`)) format = { style: 'percent', maximumFractionDigits: 1 };
  else if (unit) format = { style: 'unit', unit, maximumFractionDigits: 2 };
  if (decimals !== undefined) {
    format = { ...format, minimumFractionDigits: decimals, maximumFractionDigits: decimals };
  }
  return format;
}

/**
 * Lê as opções dos atributos `data-eds-chart*` (os dados vêm do `<script type="application/json"
 * data-eds-chart-data>` ou de uma `<table>` dentro do elemento) e cria o gráfico.
 * Devolve `null` se não houver tipo válido nem dados.
 */
export function createChartFromElement(el: HTMLElement): ChartInstance | null {
  const kind = el.getAttribute('data-eds-chart') as ChartType;
  if (!TYPES.includes(kind)) return null;
  const table = el.querySelector('table');
  const data = readJson(el, kind) ?? (table ? readTable(table, kind) : null);
  if (!data) return null;
  const title =
    attr(el, 'title') ??
    el.querySelector('figcaption')?.textContent?.trim() ??
    table?.caption?.textContent?.trim() ??
    undefined;

  const format = formatFrom(el, '');

  const xFormat = formatFrom(el, 'x-');
  const extras: Partial<ChartOptions> = readJsonOptions(el);
  if (!extras.totals && table) {
    const totals = readTableTotals(table);
    if (totals.length) extras.totals = totals;
  }
  const options: ChartOptions = {
    ...extras,
    type: kind,
    data,
    title: title || undefined,
    description: attr(el, 'description') ?? undefined,
    orientation: attr(el, 'orientation') === 'horizontal' ? 'horizontal' : 'vertical',
    stacked: attr(el, 'stacked') === 'percent' ? 'percent' : flag(el, 'stacked'),
    locale: attr(el, 'locale') ?? undefined,
    format,
    categoryFormat: (attr(el, 'category') as CategoryFormat | null) ?? 'text',
    height: numeric(el, 'height'),
    width: numeric(el, 'width'),
    table: (attr(el, 'table') as ChartTableMode | null) ?? undefined,
    valueLabels: flag(el, 'labels'),
    patterns: flag(el, 'patterns'),
    min: numeric(el, 'min') ?? extras.min,
    max: numeric(el, 'max') ?? extras.max,
    target: numeric(el, 'target') ?? extras.target,
    xLabel: attr(el, 'x-label') ?? undefined,
    yLabel: attr(el, 'y-label') ?? undefined,
    xFormat,
    map: attr(el, 'map') || undefined,
    scale: attr(el, 'scale') === 'quantile' ? 'quantile' : undefined,
    list: attr(el, 'list') !== 'false',
    selectable: flag(el, 'selectable'),
  };
  return createChart(el, options);
}

/** `EDS.chart(el)`: o gráfico já ligado em `el` ou, se faltar, o criado a partir dos atributos. */
export function chart(el: HTMLElement): ChartInstance | null {
  return getChart(el) ?? createChartFromElement(el);
}

/**
 * Liga todo `[data-eds-chart]` de `root` (e dos que entrarem depois). Devolve `destroy()`: desliga os
 * gráficos criados por esta chamada e para o observador.
 */
export function initCharts(root: ParentNode = document): () => void {
  const mine = new Set<HTMLElement>();
  const bind = (el: HTMLElement) => {
    if (getChart(el)) return;
    if (createChartFromElement(el)) mine.add(el);
  };
  const scan = (node: ParentNode) => {
    if (node instanceof HTMLElement && node.matches(SELECTOR)) bind(node);
    for (const el of node.querySelectorAll<HTMLElement>(SELECTOR)) bind(el);
  };
  scan(root);

  const observer = new MutationObserver((records) => {
    for (const record of records) {
      for (const added of record.addedNodes) if (added instanceof Element) scan(added);
    }
    for (const el of mine) {
      if (!el.isConnected) {
        getChart(el)?.destroy();
        mine.delete(el);
      }
    }
  });
  const base = root instanceof Document ? root.documentElement : (root as Node);
  observer.observe(base, { childList: true, subtree: true });

  return () => {
    observer.disconnect();
    for (const el of mine) getChart(el)?.destroy();
    mine.clear();
  };
}
