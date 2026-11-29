import { drawBar } from './draw-bar';
import { drawDonut } from './draw-donut';
import { drawLine, drawSparkline } from './draw-line';
import { seriesClass, type DrawContext, type Plot } from './draw';
import { createFormatter, type Formatter } from './format';
import { fill, getLocale, getTexts } from './messages';
import { foldSlices, normalizeData } from './model';
import { num, patternDefs, shapePath, svg, textureFor } from './svg';
import type { ChartData, ChartInstance, ChartOptions, ChartTexts } from './types';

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

const TYPE_TEXT = {
  bar: 'typeBar',
  line: 'typeLine',
  area: 'typeArea',
  donut: 'typeDonut',
  sparkline: 'typeSparkline',
} as const;

/** Liga um gráfico em `el` (um `<figure>` ou qualquer bloco). */
export function createChart(el: HTMLElement, options: ChartOptions): ChartInstance {
  registry.get(el)?.destroy();

  const uid = `eds-chart-${++counter}`;
  const original = el.innerHTML;
  const addedClasses = ['eds-chart'].filter((c) => !el.classList.contains(c));
  const hadRole = el.hasAttribute('role');
  let opts: ChartOptions = { ...options, data: normalizeData(options.data) };
  let texts: ChartTexts = getTexts(opts.texts);
  let fmt: Formatter = createFormatter(
    opts.locale ?? getLocale(),
    opts.format,
    opts.categoryFormat ?? 'text',
  );
  let prepared: { data: ChartData; other: number } = { data: opts.data, other: -1 };
  let plot: Plot | null = null;
  let svgEl: SVGSVGElement | null = null;
  let width = 0;
  let active: { i: number; s: number } | null = null;
  let observer: ResizeObserver | null = null;
  let tableOpen = false;

  const isSpark = () => opts.type === 'sparkline';
  const tableMode = () => opts.table ?? (isSpark() ? 'hidden' : 'button');

  // ---- Estrutura fixa ----
  const header = h('div', { class: 'eds-chart-header' });
  const legend = h('ul', { class: 'eds-chart-legend' });
  const plotEl = h('div', { class: 'eds-chart-plot' });
  const tooltip = h('div', { class: 'eds-chart-tooltip', 'aria-hidden': 'true', hidden: '' });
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
  const isEmpty = () => !opts.data.categories.length || !opts.data.series.length;

  function summary(): string {
    const type = texts[TYPE_TEXT[opts.type]];
    const title = opts.title ?? '';
    const { data } = opts;
    if (isEmpty()) return `${type}: ${title} ${texts.noData}`.replace(/\s+/g, ' ').trim();
    if (opts.type === 'donut') {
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
    return fill(texts.summary, {
      type,
      title,
      series: fill(ns === 1 ? texts.seriesOne : texts.seriesMany, { n: ns }),
      categories: fill(nc === 1 ? texts.categoriesOne : texts.categoriesMany, { n: nc }),
      max: fmt.value(mx?.v ?? 0),
      maxAt: mx?.at ?? '',
      min: fmt.value(mn?.v ?? 0),
      minAt: mn?.at ?? '',
    }).replace(/\s+/g, ' ');
  }

  function keyFor(s: number, other = false): SVGSVGElement {
    const cls = seriesClass(s, other);
    const key = svg('svg', {
      class: 'eds-chart-key',
      viewBox: '0 0 16 16',
      'aria-hidden': 'true',
      focusable: 'false',
    });
    if (opts.type === 'line') {
      key.append(
        svg('path', { class: `eds-chart-line ${cls}`, d: 'M0 8H16', 'data-dash': s % 4 }),
        svg('path', { class: `eds-chart-marker ${cls}`, d: shapePath(s, 8, 8, 4) }),
      );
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

  function buildLegend(): void {
    legend.replaceChildren();
    const { data } = opts;
    if (isSpark() || isEmpty()) {
      legend.hidden = true;
      return;
    }
    if (opts.type === 'donut') {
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
      legend.hidden = false;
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
    if (opts.type === 'donut') {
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
        ...data.series.map((s) => th(s.name, { class: 'eds-table-num' })),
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

  function render(): void {
    hide();
    svgEl?.remove();
    plotEl.querySelector('.eds-chart-empty')?.remove();
    plot = null;
    svgEl = null;
    if (isEmpty()) {
      plotEl.insertBefore(h('p', { class: 'eds-chart-empty' }, texts.noData), tooltip);
      return;
    }
    width = Math.max(120, measure());
    const m = prepared.data.series.length;
    const root = svg('svg', {
      class: 'eds-chart-svg',
      role: 'img',
      'aria-label': summary(),
      xmlns: 'http://www.w3.org/2000/svg',
    });
    root.append(patternDefs(uid, opts.type === 'donut' ? prepared.data.categories.length : m));
    const ctx: DrawContext = {
      svg: root,
      width,
      height: opts.height,
      data: prepared.data,
      fmt,
      uid,
      texts,
      horizontal: opts.type === 'bar' && opts.orientation === 'horizontal',
      stacked: !!opts.stacked && (opts.type === 'bar' || opts.type === 'area'),
      valueLabels: !!opts.valueLabels,
      min: opts.min,
      max: opts.max,
      otherIndex: prepared.other,
    };
    plot =
      opts.type === 'bar'
        ? drawBar(ctx)
        : opts.type === 'donut'
          ? drawDonut(ctx)
          : opts.type === 'sparkline'
            ? drawSparkline(ctx)
            : drawLine(ctx, opts.type);
    svgEl = root;
    plotEl.insertBefore(root, tooltip);
  }

  function rebuild(): void {
    texts = getTexts(opts.texts);
    fmt = createFormatter(opts.locale ?? getLocale(), opts.format, opts.categoryFormat ?? 'text');
    prepared =
      opts.type === 'donut' ? foldSlices(opts.data, texts.other) : { data: opts.data, other: -1 };
    el.dataset.type = opts.type;
    if (opts.patterns) el.setAttribute('data-patterns', '');
    else el.removeAttribute('data-patterns');
    const interactive = !isSpark() && !isEmpty();
    if (interactive) {
      plotEl.tabIndex = 0;
      plotEl.setAttribute('role', 'group');
      plotEl.setAttribute(
        'aria-label',
        opts.title ? `${opts.title}. ${texts.keyboardHint}` : texts.keyboardHint,
      );
    } else {
      plotEl.removeAttribute('tabindex');
      plotEl.removeAttribute('role');
      plotEl.removeAttribute('aria-label');
    }
    buildHeader();
    buildLegend();
    buildTable();
    render();
  }

  // ---- Dica e teclado ----
  function tipRows(i: number, s: number | null): HTMLElement {
    const { data } = prepared;
    const list = h('ul', { class: 'eds-chart-tooltip-rows' });
    if (opts.type === 'donut') {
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
    data.series.forEach((ser, k) => {
      const v = ser.values[i] ?? null;
      list.append(
        h(
          'li',
          { class: seriesClass(k), ...(k === s ? { 'data-active': '' } : {}) },
          keyFor(k),
          h('span', {}, ser.name),
          h('span', { class: 'eds-chart-tooltip-value' }, v === null ? '—' : fmt.value(v)),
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

  function announce(i: number, s: number): void {
    const { data } = prepared;
    const category = fmt.category(data.categories[i]!, false);
    let text: string;
    if (opts.type === 'donut') {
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
      text =
        data.series.length > 1
          ? fill(texts.pointStatusSeries, { category, series: data.series[s]!.name, value })
          : fill(texts.pointStatus, { category, value });
    }
    status.textContent = text;
  }

  function show(i: number, s: number | null, keyboard: boolean): void {
    if (!plot || i < 0) return;
    const { data } = prepared;
    const sIdx = s ?? active?.s ?? 0;
    active = { i, s: sIdx };
    plot.setActive(i, opts.type === 'donut' ? 0 : s === null && !keyboard ? null : sIdx);
    tooltip.replaceChildren(
      h('p', { class: 'eds-chart-tooltip-title' }, fmt.category(data.categories[i]!, false)),
      tipRows(i, s === null && !keyboard ? null : sIdx),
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
    active = null;
    watchOutside(false);
  }

  // Com o balão aberto: Esc o dispensa mesmo sem foco no gráfico (WCAG 1.4.13); um toque fora ou o
  // foco indo para outro lugar o fecha (no toque, levantar o dedo não fecha: dá tempo de ler).
  const doc = plotEl.ownerDocument;
  const onDocKey = (e: Event): void => {
    if ((e as KeyboardEvent).key === 'Escape' && !tooltip.hidden) hide();
  };
  const onDocPointer = (e: Event): void => {
    if (!(e.target instanceof Node) || !plotEl.contains(e.target)) hide();
  };
  const onDocFocus = (e: Event): void => {
    if (!(e.target instanceof Node) || !plotEl.contains(e.target)) hide();
  };
  let watching = false;
  function watchOutside(on: boolean): void {
    if (on === watching) return;
    watching = on;
    const act = on ? 'addEventListener' : 'removeEventListener';
    doc[act]('keydown', onDocKey, true);
    doc[act]('pointerdown', onDocPointer, true);
    doc[act]('focusin', onDocFocus, true);
  }

  function point(e: PointerEvent): void {
    if (!plot || !svgEl) return;
    const r = svgEl.getBoundingClientRect();
    const x = (e.clientX - r.left) * (width / (r.width || width));
    const y = (e.clientY - r.top) * (width / (r.width || width));
    const i = plot.catAt(x, y);
    if (i < 0) {
      hide();
      return;
    }
    const target = (e.target as Element | null)?.closest?.('[data-s]');
    const s = target ? Number(target.getAttribute('data-s')) : null;
    show(i, s, false);
  }

  plotEl.addEventListener('pointermove', point);
  plotEl.addEventListener('pointerdown', point);
  plotEl.addEventListener('pointerleave', (e) => {
    // Toque e caneta disparam `pointerleave` ao levantar o dedo: o balão fica até o próximo toque fora.
    if (e.pointerType !== 'mouse') return;
    if (document.activeElement !== plotEl) hide();
  });
  plotEl.addEventListener('blur', hide);
  plotEl.addEventListener('keydown', (e) => {
    if (!plot || e.altKey || e.ctrlKey || e.metaKey) return;
    const { data } = prepared;
    const n = data.categories.length;
    const m = data.series.length;
    const donut = opts.type === 'donut';
    const cur = active ?? { i: -1, s: 0 };
    let { i, s } = cur;
    const key = e.key;
    const axis = plot.axis;
    const catNext = axis === 'y' ? 'ArrowDown' : 'ArrowRight';
    const catPrev = axis === 'y' ? 'ArrowUp' : 'ArrowLeft';
    const serNext = axis === 'y' ? 'ArrowRight' : 'ArrowDown';
    const serPrev = axis === 'y' ? 'ArrowLeft' : 'ArrowUp';
    const move = (from: number, dir: number): number => {
      let k = from + dir;
      while (donut && k >= 0 && k < n && (data.series[0]!.values[k] ?? 0) <= 0) k += dir;
      return Math.max(0, Math.min(n - 1, k));
    };
    if (key === 'Escape') {
      if (!tooltip.hidden) {
        hide();
        e.preventDefault();
      }
      return;
    }
    if (key === catNext || (axis === 'ring' && key === serNext))
      i = i < 0 ? move(-1, 1) : move(i, 1);
    else if (key === catPrev || (axis === 'ring' && key === serPrev))
      i = i < 0 ? move(-1, 1) : move(i, -1);
    else if (!donut && key === serNext) s = Math.min(m - 1, s + 1);
    else if (!donut && key === serPrev) s = Math.max(0, s - 1);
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
  el.replaceChildren(header, legend, plotEl, actions, tableBox, status);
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

  const instance: ChartInstance = {
    element: el,
    get options() {
      return opts;
    },
    update(data, next = {}) {
      opts = { ...opts, ...next, data: normalizeData(data) };
      clearTimeout(animateTimer);
      el.removeAttribute('data-animate');
      rebuild();
    },
    destroy() {
      watchOutside(false);
      observer?.disconnect();
      clearTimeout(animateTimer);
      el.innerHTML = original;
      el.classList.remove(...addedClasses);
      for (const a of ['data-type', 'data-patterns', 'data-animate', 'aria-labelledby'])
        el.removeAttribute(a);
      if (!hadRole) el.removeAttribute('role');
      registry.delete(el);
    },
  };
  registry.set(el, instance);
  return instance;
}
