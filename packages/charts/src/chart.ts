import { drawBar } from './draw-bar';
import { drawCombo } from './draw-combo';
import { drawDonut } from './draw-donut';
import { drawFunnel } from './draw-funnel';
import { drawGauge } from './draw-gauge';
import { drawHeatmap, heatScale } from './draw-heatmap';
import { drawLine, drawSparkline } from './draw-line';
import { drawMap, mapItems, mapScale, voidPattern, type MapItem } from './draw-map';
import { drawRadar } from './draw-radar';
import { drawScatter } from './draw-scatter';
import { drawTreemap } from './draw-treemap';
import { drawWaterfall } from './draw-waterfall';
import {
  percentFormatter,
  seqClass,
  seriesClass,
  type DrawContext,
  type Plot,
  type TipContent,
} from './draw';
import { createFormatter, type Formatter } from './format';
import { summaryFor, tableFor, type KindEnv } from './kinds';
import { onMap, resolveMap } from './maps';
import { fill, getLocale, getTexts } from './messages';
import {
  MAX_TREEMAP_ITEMS,
  cleanBands,
  cleanReferenceLines,
  cleanTotals,
  foldSlices,
  isParts,
  normalizeData,
  type Parts,
} from './model';
import { num, patternDefs, shapePath, svg, textureFor } from './svg';
import type {
  ChartData,
  ChartInstance,
  ChartMap,
  ChartOptions,
  ChartSelectDetail,
  ChartTexts,
  ChartType,
} from './types';

const registry = new WeakMap<HTMLElement, ChartInstance>();
let counter = 0;

export function getChart(el: HTMLElement): ChartInstance | undefined {
  return registry.get(el);
}

function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Record<string, string | undefined> = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (v !== undefined) el.setAttribute(k, v);
  el.append(...children);
  return el;
}

const TYPE_TEXT: Record<ChartType, keyof ChartTexts> = {
  bar: 'typeBar',
  line: 'typeLine',
  area: 'typeArea',
  donut: 'typeDonut',
  sparkline: 'typeSparkline',
  pie: 'typePie',
  combo: 'typeCombo',
  scatter: 'typeScatter',
  radar: 'typeRadar',
  gauge: 'typeGauge',
  funnel: 'typeFunnel',
  waterfall: 'typeWaterfall',
  heatmap: 'typeHeatmap',
  treemap: 'typeTreemap',
  map: 'typeMap',
};

/** Rosca e pizza: as setas percorrem as fatias em anel. */
const isRing = (type: ChartType) => type === 'donut' || type === 'pie';
/** Tipos que aceitam linhas de referência. */
const WITH_REFERENCE: ChartType[] = ['bar', 'line', 'area', 'combo'];

/** Frações por categoria (empilhado até 100%): negativos contam como zero. */
function toShares(data: ChartData): ChartData {
  const n = data.categories.length;
  const sums = Array.from({ length: n }, (_, i) =>
    data.series.reduce((a, s) => a + Math.max(0, s.values[i] ?? 0), 0),
  );
  return {
    categories: data.categories,
    series: data.series.map((s) => ({
      ...s,
      values: s.values.map((v, i) =>
        v === null ? null : sums[i]! ? Math.max(0, v) / sums[i]! : 0,
      ),
    })),
  };
}

/** Opções com os extras saneados (linhas, faixas, saldos). */
function sanitize(o: ChartOptions): ChartOptions {
  const out: ChartOptions = { ...o, data: normalizeData(o.data, o.type) };
  if (o.referenceLines) out.referenceLines = cleanReferenceLines(o.referenceLines);
  if (o.bands) out.bands = cleanBands(o.bands);
  if (o.totals) out.totals = cleanTotals(o.totals, out.data.categories.length);
  return out;
}

/** Liga um gráfico em `el` (um `<figure>` ou qualquer bloco). */
export function createChart(el: HTMLElement, options: ChartOptions): ChartInstance {
  registry.get(el)?.destroy();

  const uid = `eds-chart-${++counter}`;
  const original = el.innerHTML;
  const addedClasses = ['eds-chart'].filter((c) => !el.classList.contains(c));
  const hadRole = el.hasAttribute('role');
  // As opções como vieram: sanear de novo a cópia já saneada perderia, por exemplo, os saldos (`totals`)
  // de uma cascata criada antes de os dados chegarem.
  let raw: ChartOptions = { ...options };
  let opts: ChartOptions = sanitize(raw);
  let texts: ChartTexts = getTexts(opts.texts);
  let fmt: Formatter = createFormatter(
    opts.locale ?? getLocale(),
    opts.format,
    opts.categoryFormat ?? 'text',
  );
  let xfmt: Formatter = fmt;
  let prepared: Parts = { data: opts.data, other: -1 };
  let plot: Plot | null = null;
  let svgEl: SVGSVGElement | null = null;
  let width = 0;
  let active: { i: number; s: number } | null = null;
  let observer: ResizeObserver | null = null;
  let tableOpen = false;
  let map: ChartMap | undefined;
  let items: MapItem[] = [];

  const isSpark = () => opts.type === 'sparkline';
  const tableMode = () => opts.table ?? (isSpark() ? 'hidden' : 'button');
  const percent = () => opts.stacked === 'percent' && (opts.type === 'bar' || opts.type === 'area');
  const bubble = () =>
    opts.type === 'scatter' &&
    opts.data.series.some((s) => (s.points ?? []).some((p) => p.size !== undefined));
  const kindOf = (s: number): 'bar' | 'line' => opts.data.series[s]?.kind ?? 'bar';
  const env = (): KindEnv => ({ opts, data: opts.data, fmt, xfmt, texts, map, items });

  // ---- Estrutura fixa ----
  const header = h('div', { class: 'eds-chart-header' });
  const legend = h('ul', { class: 'eds-chart-legend' });
  const plotEl = h('div', { class: 'eds-chart-plot' });
  const tooltip = h('div', { class: 'eds-chart-tooltip', 'aria-hidden': 'true', hidden: '' });
  const list = h('ol', { class: 'eds-chart-list', hidden: '' });
  const actions = h('p', { class: 'eds-chart-actions' });
  const tableBox = h('div', { class: 'eds-chart-table', id: `${uid}-table` });
  const status = h('p', { class: 'eds-chart-status eds-visually-hidden', role: 'status' });
  plotEl.append(tooltip);

  const tableButton = h('button', {
    type: 'button',
    class: 'eds-button eds-button-ghost eds-button-sm',
    'aria-controls': `${uid}-table`,
    'aria-expanded': 'false',
  });
  tableButton.addEventListener('click', () => {
    tableOpen = !tableOpen;
    syncTable();
  });

  function syncTable(): void {
    tableBox.hidden = tableMode() === 'button' && !tableOpen;
    tableButton.setAttribute('aria-expanded', String(tableOpen));
    tableButton.textContent = tableOpen ? texts.hideTable : texts.showTable;
  }

  // ---- Conteúdo derivado dos dados ----
  function isEmpty(): boolean {
    const { data } = opts;
    switch (opts.type) {
      case 'scatter':
        return !data.series.some((s) => (s.points ?? []).length);
      case 'gauge':
        return data.series[0]?.values[0] === null || data.series[0]?.values[0] === undefined;
      case 'radar':
        return data.categories.length < 3 || !data.series.length;
      case 'treemap':
        return !data.series[0]?.values.some((v) => (v ?? 0) > 0);
      default:
        return !data.categories.length || !data.series.length;
    }
  }

  const emptyText = () =>
    noMap()
      ? texts.mapMissing
      : opts.type === 'radar' && opts.data.series.length && opts.data.categories.length < 3
        ? texts.radarMin
        : texts.noData;

  /** Mapa cujo desenho ainda não chegou: lista e tabela aparecem, a área do gráfico avisa. */
  const noMap = () => opts.type === 'map' && !map;

  function summary(): string {
    const type =
      opts.type === 'scatter' && bubble() ? texts.typeBubble : texts[TYPE_TEXT[opts.type]];
    const title = opts.title ?? '';
    const { data } = opts;
    if (isEmpty()) return `${type}: ${title} ${emptyText()}`.replace(/\s+/g, ' ').trim();
    const extra = summaryFor(env(), type, title);
    if (extra !== null) return extra.replace(/\s+/g, ' ');
    if (isParts(opts.type)) {
      const src = data.series[0]!;
      const total = src.values.reduce<number>((a, v) => a + (v ?? 0), 0);
      let top = 0;
      src.values.forEach((v, i) => {
        if ((v ?? 0) > (src.values[top] ?? 0)) top = i;
      });
      return fill(texts.summaryDonut, {
        type,
        title,
        count: data.categories.length,
        total: fmt.value(total),
        top: fmt.category(data.categories[top]!, false),
        topValue: fmt.value(src.values[top] ?? 0),
        share: fmt.percent(total ? (src.values[top] ?? 0) / total : 0),
      }).replace(/\s+/g, ' ');
    }
    let max: { v: number; at: string } | null = null;
    let min: { v: number; at: string } | null = null;
    const many = data.series.length > 1;
    data.series.forEach((s) =>
      s.values.forEach((v, i) => {
        if (v === null) return;
        const at = fmt.category(data.categories[i]!, false) + (many ? `, ${s.name}` : '');
        if (!max || v > max.v) max = { v, at };
        if (!min || v < min.v) min = { v, at };
      }),
    );
    if (opts.type === 'sparkline') {
      const vals = (data.series[0]?.values ?? []).filter((v): v is number => v !== null);
      return fill(texts.summarySparkline, {
        type,
        title,
        first: fmt.value(vals[0] ?? 0),
        last: fmt.value(vals[vals.length - 1] ?? 0),
        min: fmt.value(Math.min(...vals)),
        max: fmt.value(Math.max(...vals)),
      }).replace(/\s+/g, ' ');
    }
    const mx = max as { v: number; at: string } | null;
    const mn = min as { v: number; at: string } | null;
    const ns = data.series.length;
    const nc = data.categories.length;
    let text = fill(texts.summary, {
      type,
      title,
      series: fill(ns === 1 ? texts.seriesOne : texts.seriesMany, { n: ns }),
      categories: fill(nc === 1 ? texts.categoriesOne : texts.categoriesMany, { n: nc }),
      max: fmt.value(mx?.v ?? 0),
      maxAt: mx?.at ?? '',
      min: fmt.value(mn?.v ?? 0),
      minAt: mn?.at ?? '',
    }).replace(/\s+/g, ' ');
    if (WITH_REFERENCE.includes(opts.type) && !percent())
      for (const r of opts.referenceLines ?? [])
        text +=
          ` ${fill(texts.referenceLine, { label: r.label, value: fmt.value(r.value) })}`.replace(
            /\s+/g,
            ' ',
          );
    return text;
  }

  /** Chave da legenda e da dica: forma e textura por série (a cor nunca vai sozinha). */
  function keyFor(s: number, other = false): SVGSVGElement {
    const cls = seriesClass(s, other);
    const key = svg('svg', {
      class: 'eds-chart-key',
      viewBox: '0 0 16 16',
      'aria-hidden': 'true',
      focusable: 'false',
    });
    const line =
      opts.type === 'line' ||
      opts.type === 'radar' ||
      (opts.type === 'combo' && kindOf(s) === 'line');
    if (line) {
      key.append(
        svg('path', { class: `eds-chart-line ${cls}`, d: 'M0 8H16', 'data-dash': s % 4 }),
        svg('path', { class: `eds-chart-marker ${cls}`, d: shapePath(s, 8, 8, 4) }),
      );
    } else if (opts.type === 'scatter' && !bubble()) {
      key.append(svg('path', { class: `eds-chart-marker ${cls}`, d: shapePath(s, 8, 8, 5) }));
    } else {
      key.append(
        svg('rect', { class: `eds-chart-swatch ${cls}`, x: 1, y: 1, width: 14, height: 14, rx: 3 }),
      );
      const tex = other ? null : textureFor(uid, s);
      if (tex)
        key.append(
          svg('rect', {
            class: 'eds-chart-key-texture eds-chart-texture',
            x: 1,
            y: 1,
            width: 14,
            height: 14,
            rx: 3,
            fill: tex,
          }),
        );
    }
    return key;
  }

  /** Legenda de escala (mapa de calor, árvore): degraus do menor ao maior. */
  function scaleLegend(low: number, high: number, negLow?: number): HTMLElement {
    const steps = svg('svg', {
      class: 'eds-chart-scale-steps',
      viewBox: negLow === undefined ? '0 0 80 14' : '0 0 160 14',
      'aria-hidden': 'true',
      focusable: 'false',
    });
    let x = 0;
    const add = (negative: boolean) => {
      const order = negative ? [4, 3, 2, 1, 0] : [0, 1, 2, 3, 4];
      for (const k of order) {
        steps.append(
          svg('rect', {
            class: `eds-chart-swatch ${seqClass(k, negative)}`,
            x,
            y: 1,
            width: 15,
            height: 12,
          }),
        );
        x += 16;
      }
    };
    if (negLow !== undefined) add(true);
    add(false);
    return h(
      'li',
      { class: 'eds-chart-scale' },
      h('span', {}, `${texts.scaleLow}: ${fmt.value(negLow === undefined ? low : -negLow)}`),
      steps as unknown as Node,
      h('span', {}, `${texts.scaleHigh}: ${fmt.value(high)}`),
    );
  }

  function buildLegend(): void {
    legend.replaceChildren();
    const { data } = opts;
    if (isSpark() || isEmpty()) {
      legend.hidden = true;
      return;
    }
    legend.classList.remove('eds-chart-legend-scale');
    legend.hidden = false;
    if (isRing(opts.type)) {
      const src = prepared.data.series[0]!;
      const total = src.values.reduce<number>((a, v) => a + (v ?? 0), 0);
      prepared.data.categories.forEach((c, i) => {
        const v = src.values[i] ?? 0;
        legend.append(
          h(
            'li',
            { class: seriesClass(i, i === prepared.other) },
            keyFor(i, i === prepared.other),
            h('span', {}, fmt.category(c, false)),
            h(
              'span',
              { class: 'eds-chart-legend-value' },
              `${fmt.value(v)} · ${fmt.percent(total ? v / total : 0)}`,
            ),
          ),
        );
      });
      return;
    }
    if (opts.type === 'heatmap') {
      const sc = heatScale(
        data.series.flatMap((s) => s.values),
        opts.min,
        opts.max,
      );
      legend.classList.add('eds-chart-legend-scale');
      legend.append(
        sc.diverging ? scaleLegend(sc.min, sc.max, sc.negMax) : scaleLegend(sc.min, sc.max),
      );
      return;
    }
    if (opts.type === 'map') {
      const sc = mapScale(items, opts.scale, opts.min, opts.max);
      const chip = (label: string, ...marks: Node[]) => {
        const key = svg('svg', {
          class: 'eds-chart-key',
          viewBox: '0 0 16 16',
          'aria-hidden': 'true',
          focusable: 'false',
        });
        key.append(...marks);
        return h('li', {}, key, h('span', {}, label));
      };
      const box = { x: 1, y: 1, width: 14, height: 14, rx: 3 };
      legend.classList.add('eds-chart-legend-scale');
      if (sc.ranges)
        for (const r of sc.ranges)
          legend.append(
            chip(
              r.from === r.to
                ? fmt.value(r.from)
                : fill(texts.mapRange, { from: fmt.value(r.from), to: fmt.value(r.to) }),
              svg('rect', { class: `eds-chart-swatch ${seqClass(r.step)}`, ...box }),
            ),
          );
      else if (sc.heat)
        legend.append(
          scaleLegend(sc.heat.min, sc.heat.max, sc.heat.diverging ? sc.heat.negMax : undefined),
        );
      if (items.some((o) => o.value === null)) {
        const id = `${uid}-void-key`;
        legend.append(
          chip(
            texts.mapNoData,
            voidPattern(id),
            svg('rect', { class: 'eds-chart-region-empty', fill: `url(#${id})`, ...box }),
          ),
        );
      }
      return;
    }
    if (opts.type === 'treemap') {
      // "Outros" é neutro e fica fora da escala de cor.
      const vals = prepared.data.series[0]!.values.map((v, i) =>
        i === prepared.other ? 0 : (v ?? 0),
      );
      legend.classList.add('eds-chart-legend-scale');
      legend.append(scaleLegend(0, Math.max(...vals)));
      return;
    }
    if (opts.type === 'gauge') {
      const bands = opts.bands ?? [];
      legend.hidden = !bands.length;
      bands.forEach((b, k) => {
        const key = svg('svg', {
          class: 'eds-chart-key',
          viewBox: '0 0 16 16',
          'aria-hidden': 'true',
          focusable: 'false',
        });
        key.append(
          svg('rect', {
            class: `eds-chart-swatch eds-chart-band-${b.tone}`,
            x: 1,
            y: 1,
            width: 14,
            height: 14,
            rx: 3,
          }),
        );
        const tex = textureFor(uid, k);
        if (tex)
          key.append(
            svg('rect', {
              class: 'eds-chart-key-texture eds-chart-texture',
              x: 1,
              y: 1,
              width: 14,
              height: 14,
              rx: 3,
              fill: tex,
            }),
          );
        legend.append(
          h(
            'li',
            { class: `eds-chart-band-${b.tone}` },
            key,
            h('span', {}, b.label),
            h(
              'span',
              { class: 'eds-chart-legend-value' },
              `${fmt.value(b.from)} – ${fmt.value(b.to)}`,
            ),
          ),
        );
      });
      return;
    }
    if (opts.type === 'waterfall') {
      const kinds: [number, string][] = [
        [2, texts.waterfallUp],
        [1, texts.waterfallDown],
        [0, texts.waterfallTotal],
      ];
      for (const [slot, label] of kinds)
        legend.append(h('li', { class: seriesClass(slot) }, keyFor(slot), h('span', {}, label)));
      return;
    }
    if (opts.type === 'funnel') {
      legend.hidden = true;
      return;
    }
    legend.hidden = data.series.length < 2;
    data.series.forEach((s, k) =>
      legend.append(h('li', { class: seriesClass(k) }, keyFor(k), h('span', {}, s.name))),
    );
  }

  function buildTable(): void {
    tableBox.replaceChildren();
    actions.replaceChildren();
    const mode = tableMode();
    if (mode === 'none' || isEmpty()) {
      tableBox.hidden = true;
      actions.hidden = true;
      return;
    }
    const { data } = opts;
    const caption = h(
      'caption',
      { class: 'eds-table-caption eds-visually-hidden' },
      fill(texts.tableCaption, { title: opts.title ?? texts.categoryHeader }),
    );
    const head = h('tr');
    const body = h('tbody');
    const th = (text: string, extra: Record<string, string> = {}) =>
      h('th', { scope: 'col', ...extra }, text);
    const value = (v: number | null, extra?: string) =>
      h(
        'td',
        { class: 'eds-table-num', ...(v === null ? {} : { 'data-value': String(v) }) },
        v === null ? '—' : fmt.value(v) + (extra ?? ''),
      );
    const model = tableFor(env());
    if (model) {
      head.append(
        ...model.head.map((c) =>
          th(c.text, { ...(c.num ? { class: 'eds-table-num' } : {}), ...(c.attrs ?? {}) }),
        ),
      );
      for (const r of model.rows)
        body.append(
          h(
            'tr',
            r.attrs ?? {},
            h('th', { scope: 'row' }, r.th),
            ...r.cells.map((c) =>
              h(
                'td',
                {
                  ...(c.num ? { class: 'eds-table-num' } : {}),
                  ...(c.value === undefined || c.value === null
                    ? {}
                    : { 'data-value': String(c.value) }),
                },
                c.text,
              ),
            ),
          ),
        );
    } else if (isParts(opts.type)) {
      const src = data.series[0]!;
      const total = src.values.reduce<number>((a, v) => a + (v ?? 0), 0);
      head.append(
        th(texts.categoryHeader),
        th(texts.valueHeader, { class: 'eds-table-num' }),
        th(texts.shareHeader, { class: 'eds-table-num' }),
      );
      data.categories.forEach((c, i) => {
        const v = src.values[i] ?? null;
        body.append(
          h(
            'tr',
            {},
            h('th', { scope: 'row' }, fmt.category(c, false)),
            value(v),
            h(
              'td',
              { class: 'eds-table-num' },
              v === null || !total ? '—' : fmt.percent(v / total),
            ),
          ),
        );
      });
    } else {
      head.append(
        th(texts.categoryHeader),
        ...data.series.map((s) =>
          th(s.name, {
            class: 'eds-table-num',
            ...(opts.type === 'combo' ? { 'data-eds-kind': s.kind ?? 'bar' } : {}),
          }),
        ),
      );
      data.categories.forEach((c, i) => {
        body.append(
          h(
            'tr',
            {},
            h('th', { scope: 'row' }, fmt.category(c, false)),
            ...data.series.map((s) => value(s.values[i] ?? null)),
          ),
        );
      });
    }
    const table = h('table', { class: 'eds-table' }, caption, h('thead', {}, head), body);
    tableBox.append(h('div', { class: 'eds-table-wrap' }, table));
    if (mode === 'button') {
      actions.hidden = false;
      actions.append(tableButton);
      syncTable();
    } else {
      actions.hidden = true;
      tableBox.hidden = false;
      tableBox.classList.add('eds-visually-hidden');
    }
    if (mode === 'button') tableBox.classList.remove('eds-visually-hidden');
  }

  /** Mapa: as áreas da maior para a menor, ligadas ao desenho nos dois sentidos. */
  function buildList(): void {
    list.replaceChildren();
    list.hidden = opts.type !== 'map' || opts.list === false || isEmpty();
    if (list.hidden) return;
    const sc = mapScale(items, opts.scale, opts.min, opts.max);
    items.forEach((o, i) => {
      const step = o.value === null ? null : sc.stepOf(o.value);
      // O espaço separa nome e valor no nome acessível do botão.
      const kids: (Node | string)[] = [
        h('span', {
          class: `eds-chart-list-key ${step ? seqClass(step.step, step.negative) : 'eds-chart-list-key-empty'}`,
          'aria-hidden': 'true',
        }),
        h('span', { class: 'eds-chart-list-name' }, o.name),
        ' ',
        h(
          'span',
          { class: 'eds-chart-list-value' },
          o.value === null ? texts.mapNoData : fmt.value(o.value),
        ),
      ];
      // Fora da sequência do Tab: pelo teclado, o gráfico já percorre as áreas com as setas.
      list.append(
        h(
          'li',
          { 'data-i': String(i) },
          opts.selectable
            ? h('button', { type: 'button', tabindex: '-1', class: 'eds-chart-list-item' }, ...kids)
            : h('span', { class: 'eds-chart-list-item' }, ...kids),
        ),
      );
    });
  }

  function markList(i: number | null): void {
    for (const li of list.children)
      li.toggleAttribute('data-active', i !== null && li.getAttribute('data-i') === String(i));
  }

  function buildHeader(): void {
    header.replaceChildren();
    if (opts.title)
      header.append(h('span', { class: 'eds-chart-title', id: `${uid}-title` }, opts.title));
    if (opts.description)
      header.append(
        h('span', { class: 'eds-chart-description', id: `${uid}-desc` }, opts.description),
      );
    header.hidden = !opts.title && !opts.description;
    // Sparkline vive dentro de outro bloco (um indicador): o título só vai para leitor de tela.
    header.classList.toggle('eds-visually-hidden', isSpark());
  }

  // ---- Desenho ----
  function measure(): number {
    if (isSpark()) return opts.width ?? 120;
    return opts.width ?? (Math.round(plotEl.getBoundingClientRect().width) || 480);
  }

  /** Quantos passos de textura o tipo usa (a 1ª série é lisa). */
  function patternCount(): number {
    if (isParts(opts.type) || isRing(opts.type)) return prepared.data.categories.length;
    if (opts.type === 'waterfall') return 3;
    if (opts.type === 'gauge') return (opts.bands ?? []).length;
    if (opts.type === 'heatmap' || opts.type === 'funnel' || opts.type === 'map') return 0;
    return prepared.data.series.length;
  }

  function render(): void {
    hide();
    svgEl?.remove();
    plotEl.querySelector('.eds-chart-empty')?.remove();
    plot = null;
    svgEl = null;
    if (isEmpty() || noMap()) {
      plotEl.insertBefore(h('p', { class: 'eds-chart-empty' }, emptyText()), tooltip);
      return;
    }
    width = Math.max(120, measure());
    const root = svg('svg', {
      class: 'eds-chart-svg',
      role: 'img',
      'aria-label': summary(),
      xmlns: 'http://www.w3.org/2000/svg',
    });
    root.append(patternDefs(uid, patternCount()));
    const share = percent();
    const ctx: DrawContext = {
      svg: root,
      width,
      height: opts.height,
      data: share ? toShares(prepared.data) : prepared.data,
      fmt: share ? percentFormatter(fmt) : fmt,
      uid,
      texts,
      horizontal: opts.type === 'bar' && opts.orientation === 'horizontal',
      stacked: !!opts.stacked && (opts.type === 'bar' || opts.type === 'area'),
      valueLabels: !!opts.valueLabels,
      min: share ? 0 : opts.min,
      max: share ? 1 : opts.max,
      otherIndex: prepared.other,
      type: opts.type,
      percent: share,
      referenceLines: WITH_REFERENCE.includes(opts.type) ? (opts.referenceLines ?? []) : [],
      xfmt,
      xLabel: opts.xLabel ?? '',
      yLabel: opts.yLabel ?? '',
      target: opts.target,
      bands: opts.bands ?? [],
      totals: opts.totals ?? [],
      map,
      items,
      scale: opts.scale ?? 'linear',
    };
    switch (opts.type) {
      case 'bar':
        plot = drawBar(ctx);
        break;
      case 'donut':
      case 'pie':
        plot = drawDonut(ctx);
        break;
      case 'sparkline':
        plot = drawSparkline(ctx);
        break;
      case 'line':
      case 'area':
        plot = drawLine(ctx, opts.type);
        break;
      case 'combo':
        plot = drawCombo(ctx);
        break;
      case 'scatter':
        plot = drawScatter(ctx);
        break;
      case 'radar':
        plot = drawRadar(ctx);
        break;
      case 'gauge':
        plot = drawGauge(ctx);
        break;
      case 'funnel':
        plot = drawFunnel(ctx);
        break;
      case 'waterfall':
        plot = drawWaterfall(ctx);
        break;
      case 'heatmap':
        plot = drawHeatmap(ctx);
        break;
      case 'treemap':
        plot = drawTreemap(ctx);
        break;
      case 'map':
        plot = drawMap(ctx);
        break;
    }
    svgEl = root;
    plotEl.insertBefore(root, tooltip);
  }

  function rebuild(): void {
    texts = getTexts(opts.texts);
    const locale = opts.locale ?? getLocale();
    fmt = createFormatter(locale, opts.format, opts.categoryFormat ?? 'text');
    xfmt = opts.xFormat ? createFormatter(locale, opts.xFormat, 'text') : fmt;
    map = opts.type === 'map' ? resolveMap(opts.map) : undefined;
    items = opts.type === 'map' ? mapItems(opts.data, map) : [];
    prepared = isRing(opts.type)
      ? foldSlices(opts.data, texts.other)
      : opts.type === 'treemap'
        ? foldSlices(opts.data, texts.other, MAX_TREEMAP_ITEMS, true)
        : { data: opts.data, other: -1 };
    el.dataset.type = opts.type;
    if (opts.patterns) el.setAttribute('data-patterns', '');
    else el.removeAttribute('data-patterns');
    const interactive = !isSpark() && !isEmpty() && !noMap();
    el.toggleAttribute('data-selectable', !!opts.selectable && interactive);
    if (interactive) {
      plotEl.tabIndex = 0;
      plotEl.setAttribute('role', 'group');
      const base = opts.type === 'map' ? texts.mapHint : texts.keyboardHint;
      const hint = opts.selectable ? `${base} ${texts.selectHint}` : base;
      plotEl.setAttribute('aria-label', opts.title ? `${opts.title}. ${hint}` : hint);
    } else {
      plotEl.removeAttribute('tabindex');
      plotEl.removeAttribute('role');
      plotEl.removeAttribute('aria-label');
    }
    buildHeader();
    buildLegend();
    buildList();
    buildTable();
    render();
  }

  // ---- Dica e teclado ----
  function tipFromContent(c: TipContent): HTMLElement {
    const list = h('ul', { class: 'eds-chart-tooltip-rows' });
    for (const r of c.rows) {
      const kids: (Node | string)[] = [];
      if (r.series !== undefined) kids.push(keyFor(r.series));
      kids.push(h('span', {}, r.label));
      if (r.value !== '') kids.push(h('span', { class: 'eds-chart-tooltip-value' }, r.value));
      list.append(
        h(
          'li',
          {
            ...(r.series !== undefined ? { class: seriesClass(r.series) } : {}),
            ...(r.active ? { 'data-active': '' } : {}),
          },
          ...kids,
        ),
      );
    }
    return list;
  }

  function tipRows(i: number, s: number | null): HTMLElement {
    const { data } = prepared;
    const list = h('ul', { class: 'eds-chart-tooltip-rows' });
    if (isRing(opts.type)) {
      const v = data.series[0]!.values[i] ?? 0;
      const total = data.series[0]!.values.reduce<number>((a, x) => a + (x ?? 0), 0);
      list.append(
        h(
          'li',
          { class: seriesClass(i, i === prepared.other), 'data-active': '' },
          keyFor(i, i === prepared.other),
          h('span', {}, fmt.value(v)),
          h('span', { class: 'eds-chart-tooltip-value' }, fmt.percent(total ? v / total : 0)),
        ),
      );
      return list;
    }
    const sum = data.series.reduce((a, ser) => a + Math.max(0, ser.values[i] ?? 0), 0);
    data.series.forEach((ser, k) => {
      const v = ser.values[i] ?? null;
      const text =
        v === null
          ? '—'
          : percent()
            ? `${fmt.value(v)} · ${fmt.percent(sum ? Math.max(0, v) / sum : 0)}`
            : fmt.value(v);
      list.append(
        h(
          'li',
          { class: seriesClass(k), ...(k === s ? { 'data-active': '' } : {}) },
          keyFor(k),
          h('span', {}, ser.name),
          h('span', { class: 'eds-chart-tooltip-value' }, text),
        ),
      );
    });
    if (opts.stacked && data.series.length > 1) {
      const total = data.series.reduce((a, ser) => a + (ser.values[i] ?? 0), 0);
      list.append(
        h(
          'li',
          {},
          h('span', {}, texts.total),
          h('span', { class: 'eds-chart-tooltip-value' }, fmt.value(total)),
        ),
      );
    }
    return list;
  }

  /** Escreve na região de status; texto repetido ganha um espaço, senão a região não é lida de novo. */
  function say(text: string): void {
    status.textContent = status.textContent === text ? `${text}\u00A0` : text;
  }

  function announce(i: number, s: number): void {
    if (plot?.status) {
      say(plot.status(i, s));
      return;
    }
    const { data } = prepared;
    const category = fmt.category(data.categories[i]!, false);
    let text: string;
    if (isRing(opts.type)) {
      const v = data.series[0]!.values[i] ?? 0;
      const total = data.series[0]!.values.reduce<number>((a, x) => a + (x ?? 0), 0);
      text = fill(texts.pointStatusSlice, {
        category,
        value: fmt.value(v),
        share: fmt.percent(total ? v / total : 0),
      });
    } else {
      const v = data.series[s]?.values[i] ?? null;
      const value = v === null ? '—' : fmt.value(v);
      if (percent() && v !== null) {
        const sum = data.series.reduce((a, ser) => a + Math.max(0, ser.values[i] ?? 0), 0);
        text = fill(texts.pointStatusShare, {
          category,
          series: data.series[s]!.name,
          value,
          share: fmt.percent(sum ? Math.max(0, v) / sum : 0),
        });
      } else
        text =
          data.series.length > 1
            ? fill(texts.pointStatusSeries, { category, series: data.series[s]!.name, value })
            : fill(texts.pointStatus, { category, value });
    }
    say(text);
  }

  function show(i: number, s: number | null, keyboard: boolean): void {
    if (!plot || i < 0) return;
    const { data } = prepared;
    const sIdx = s ?? active?.s ?? 0;
    active = { i, s: sIdx };
    plot.setActive(i, isRing(opts.type) ? 0 : s === null && !keyboard ? null : sIdx);
    markList(i);
    const custom = plot.tip?.(i, sIdx);
    tooltip.replaceChildren(
      ...(custom
        ? [h('p', { class: 'eds-chart-tooltip-title' }, custom.title), tipFromContent(custom)]
        : [
            h('p', { class: 'eds-chart-tooltip-title' }, fmt.category(data.categories[i]!, false)),
            tipRows(i, s === null && !keyboard ? null : sIdx),
          ]),
    );
    tooltip.hidden = false;
    const at = plot.anchor(i, sIdx);
    const box = plotEl.getBoundingClientRect().width || width;
    const tw = tooltip.offsetWidth;
    const th = tooltip.offsetHeight;
    let x = at.x + 14;
    if (x + tw > box) x = at.x - 14 - tw;
    x = Math.max(0, Math.min(x, Math.max(0, box - tw)));
    let y = at.y - th - 10;
    if (y < 0) y = at.y + 14;
    tooltip.style.setProperty('--_chart-tip-x', `${num(x)}px`);
    tooltip.style.setProperty('--_chart-tip-y', `${num(Math.max(0, y))}px`);
    watchOutside(true);
    if (keyboard) announce(i, sIdx);
  }

  function hide(): void {
    tooltip.hidden = true;
    plot?.setActive(null, null);
    markList(null);
    active = null;
    watchOutside(false);
  }

  /** Emite `eds:chart-select` com a marca (a lista filtrada fica por conta de quem escuta). */
  function emitSelect(i: number, s: number): void {
    if (!opts.selectable || !plot) return;
    let detail: ChartSelectDetail;
    if (plot.select) detail = plot.select(i, s);
    else {
      const { data } = prepared;
      const sIdx = isRing(opts.type) ? 0 : s;
      detail = {
        category: data.categories[i] ?? '',
        categoryIndex: i,
        series: data.series[sIdx]?.name ?? '',
        seriesIndex: sIdx,
        value: data.series[sIdx]?.values[i] ?? null,
      };
    }
    // Partes reordenadas ou somadas em "Outros": o índice é sempre o dos dados recebidos (-1 em "Outros").
    if (prepared.source) detail.categoryIndex = prepared.source[i] ?? -1;
    el.dispatchEvent(new CustomEvent('eds:chart-select', { detail, bubbles: true }));
  }

  // Com o balão aberto: Esc o dispensa mesmo sem foco no gráfico (WCAG 1.4.13); um toque fora ou o
  // foco indo para outro lugar o fecha (no toque, levantar o dedo não fecha: dá tempo de ler).
  const doc = plotEl.ownerDocument;
  const onDocKey = (e: Event): void => {
    if ((e as KeyboardEvent).key === 'Escape' && !tooltip.hidden) hide();
  };
  const outside = (e: Event): boolean =>
    !(e.target instanceof Node) || !(plotEl.contains(e.target) || list.contains(e.target));
  const onDocPointer = (e: Event): void => {
    if (outside(e)) hide();
  };
  const onDocFocus = onDocPointer;
  let watching = false;
  function watchOutside(on: boolean): void {
    if (on === watching) return;
    watching = on;
    const act = on ? 'addEventListener' : 'removeEventListener';
    doc[act]('keydown', onDocKey, true);
    doc[act]('pointerdown', onDocPointer, true);
    doc[act]('focusin', onDocFocus, true);
  }

  /** Marca sob o ponteiro: `s` é `null` quando só a categoria é conhecida. */
  function locate(e: MouseEvent): { i: number; s: number | null; x: number; y: number } | null {
    if (!plot || !svgEl) return null;
    const r = svgEl.getBoundingClientRect();
    const k = width / (r.width || width);
    const x = (e.clientX - r.left) * k;
    const y = (e.clientY - r.top) * k;
    const target = (e.target as Element | null)?.closest?.('[data-s]') ?? null;
    if (plot.hit) {
      const hit = plot.hit(x, y, target);
      return hit ? { i: hit.i, s: hit.s, x, y } : null;
    }
    const i = plot.catAt(x, y);
    if (i < 0) return null;
    return { i, s: target ? Number(target.getAttribute('data-s')) : null, x, y };
  }

  function point(e: PointerEvent): void {
    const at = locate(e);
    if (!at) {
      hide();
      return;
    }
    show(at.i, at.s, false);
  }

  plotEl.addEventListener('pointermove', point);
  plotEl.addEventListener('pointerdown', point);
  plotEl.addEventListener('click', (e) => {
    if (!opts.selectable) return;
    const at = locate(e);
    if (!at) return;
    // Fora de uma marca, vale a série mais próxima; sem dado na categoria, nada foi escolhido.
    const s = at.s ?? (plot?.seriesNear ? plot.seriesNear(at.i, at.x, at.y) : 0);
    if (s !== null) emitSelect(at.i, s);
  });
  plotEl.addEventListener('pointerleave', (e) => {
    // Toque e caneta disparam `pointerleave` ao levantar o dedo: o balão fica até o próximo toque fora.
    if (e.pointerType !== 'mouse') return;
    if (document.activeElement !== plotEl) hide();
  });
  plotEl.addEventListener('blur', hide);

  /** Item da lista do mapa sob o evento. */
  const itemAt = (e: Event): number => {
    const li = (e.target as Element | null)?.closest?.('li[data-i]');
    return li ? Number(li.getAttribute('data-i')) : -1;
  };
  const pointItem = (e: Event): void => {
    const i = itemAt(e);
    if (i >= 0 && i !== active?.i) show(i, 0, false);
  };
  list.addEventListener('pointermove', pointItem);
  list.addEventListener('pointerdown', pointItem);
  list.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse') hide();
  });
  list.addEventListener('click', (e) => {
    const i = itemAt(e);
    if (i >= 0) emitSelect(i, 0);
  });
  plotEl.addEventListener('keydown', (e) => {
    if (!plot || e.altKey || e.ctrlKey || e.metaKey) return;
    const { data } = prepared;
    const n = data.categories.length;
    const m = data.series.length;
    const ring = isRing(opts.type);
    const cur = active ?? { i: -1, s: 0 };
    let { i, s } = cur;
    const key = e.key;
    if (key === 'Escape') {
      if (!tooltip.hidden) {
        hide();
        e.preventDefault();
      }
      return;
    }
    if (key === 'Enter' || key === ' ') {
      if (opts.selectable && active) {
        e.preventDefault();
        emitSelect(active.i, active.s);
      }
      return;
    }
    if (plot.nav) {
      const next = plot.nav(key, active);
      if (!next) return;
      e.preventDefault();
      show(next.i, next.s, true);
      return;
    }
    const axis = plot.axis;
    const catNext = axis === 'y' ? 'ArrowDown' : 'ArrowRight';
    const catPrev = axis === 'y' ? 'ArrowUp' : 'ArrowLeft';
    const serNext = axis === 'y' ? 'ArrowRight' : 'ArrowDown';
    const serPrev = axis === 'y' ? 'ArrowLeft' : 'ArrowUp';
    // Sequência única (funil): as quatro setas percorrem as etapas.
    const line = axis === 'ring' || opts.type === 'funnel';
    const move = (from: number, dir: number): number => {
      let k = from + dir;
      while (ring && k >= 0 && k < n && (data.series[0]!.values[k] ?? 0) <= 0) k += dir;
      return Math.max(0, Math.min(n - 1, k));
    };
    if (key === catNext || (line && key === serNext)) i = i < 0 ? move(-1, 1) : move(i, 1);
    else if (key === catPrev || (line && key === serPrev)) i = i < 0 ? move(-1, 1) : move(i, -1);
    else if (!ring && key === serNext) s = Math.min(m - 1, s + 1);
    else if (!ring && key === serPrev) s = Math.max(0, s - 1);
    else if (key === 'Home') i = move(-1, 1);
    else if (key === 'End') i = move(n, -1);
    else return;
    if (i < 0) i = 0;
    e.preventDefault();
    show(i, s, true);
  });

  // ---- Montagem ----
  el.classList.add(...addedClasses);
  if (el.tagName !== 'FIGURE' && !hadRole) el.setAttribute('role', 'figure');
  el.replaceChildren(header, legend, plotEl, list, actions, tableBox, status);
  if (el.tagName !== 'FIGURE' && opts.title) el.setAttribute('aria-labelledby', `${uid}-title`);
  el.setAttribute('data-animate', '');
  rebuild();
  const animateTimer = setTimeout(() => el.removeAttribute('data-animate'), 1000);

  if (typeof ResizeObserver !== 'undefined' && opts.width === undefined && !isSpark()) {
    let first = true;
    observer = new ResizeObserver((entries) => {
      const w = Math.round(entries[0]?.contentRect.width ?? 0);
      if (first) {
        first = false;
        if (w === width) return;
      }
      if (w > 0 && w !== width && !isEmpty()) render();
    });
    observer.observe(plotEl);
  }

  // Mapa pedido pelo nome antes de o arquivo do desenho chegar: redesenha quando ele se registrar.
  const offMap = onMap(() => {
    if (noMap() && resolveMap(opts.map)) rebuild();
  });

  const instance: ChartInstance = {
    element: el,
    get options() {
      return opts;
    },
    update(data, next = {}) {
      raw = { ...raw, ...next, data };
      opts = sanitize(raw);
      clearTimeout(animateTimer);
      el.removeAttribute('data-animate');
      rebuild();
    },
    destroy() {
      watchOutside(false);
      offMap();
      observer?.disconnect();
      clearTimeout(animateTimer);
      el.innerHTML = original;
      el.classList.remove(...addedClasses);
      for (const a of [
        'data-type',
        'data-patterns',
        'data-animate',
        'data-selectable',
        'aria-labelledby',
      ])
        el.removeAttribute(a);
      if (!hadRole) el.removeAttribute('role');
      registry.delete(el);
    },
  };
  registry.set(el, instance);
  return instance;
}
