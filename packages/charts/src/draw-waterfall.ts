import { fill } from './messages';
import { fitScale, labelStep, seriesClass, type DrawContext, type Plot } from './draw';
import { linear } from './scale';
import { estimateWidth, num, rectPath, svg, textureFor } from './svg';

/** Cada tipo de barra usa um passo da paleta: saldo = 1 (azul), saída = 2 (laranja), entrada = 3 (verde). */
export const WATERFALL_SLOT = { total: 0, down: 1, up: 2 } as const;
export type WaterfallKind = keyof typeof WATERFALL_SLOT;

export interface WaterfallStep {
  kind: WaterfallKind;
  from: number;
  to: number;
  /** Variação (ou o saldo, quando `kind` é `total`). */
  change: number;
  /** Saldo acumulado depois da barra. */
  balance: number;
}

/**
 * Passos da cascata: saldos (`totals`) são valores absolutos, desenhados desde o zero; os demais são variações sobre
 * o saldo corrente. Saldo sem valor assume o acumulado.
 */
export function waterfallSteps(values: (number | null)[], totals: number[]): WaterfallStep[] {
  const isTotal = new Set(totals);
  let run = 0;
  return values.map((v, i) => {
    if (isTotal.has(i)) {
      const to = v ?? run;
      run = to;
      return { kind: 'total', from: 0, to, change: to, balance: to };
    }
    const d = v ?? 0;
    const from = run;
    run += d;
    return { kind: d < 0 ? 'down' : 'up', from, to: run, change: d, balance: run };
  });
}

/** Texto com sinal escrito: `+1.200`, `−300` (menos tipográfico); saldo sem sinal. */
export function signed(step: WaterfallStep, value: (n: number) => string): string {
  if (step.kind === 'total' || step.change === 0) return value(step.change);
  return step.change > 0 ? `+${value(step.change)}` : `−${value(-step.change)}`;
}

/** Cascata: saldo inicial, entradas, saídas e saldo final em barras flutuantes ligadas por conectores. */
export function drawWaterfall(ctx: DrawContext): Plot {
  const { svg: root, width, data, fmt, uid, texts } = ctx;
  const steps = waterfallSteps(data.series[0]?.values ?? [], ctx.totals);
  const n = steps.length;
  const catLabels = data.categories.map((c) => fmt.category(c, true));
  const top = 24;
  const height = ctx.height ?? 280;
  // Estreito: os nomes giram em vez de sumir, porque cada passo da cascata tem um nome próprio.
  const widest = Math.max(0, ...catLabels.map((l) => estimateWidth(l)));
  const tilted = n > 1 && widest + 8 > (width - 56) / n;
  const bottom = tilted ? Math.min(84, Math.ceil(widest * Math.SQRT1_2) + 22) : 26;
  const ends = steps.flatMap((s) => [s.from, s.to, 0]);
  const scale = fitScale(
    ctx.min ?? Math.min(...ends),
    ctx.max ?? Math.max(...ends),
    Math.max(1, height - top - bottom),
    (t, mx) => fmt.axis(t, mx),
    false,
  );
  const tickLabels = scale.ticks.map((t) => fmt.axis(t, scale.max));
  const left = Math.max(32, Math.max(...tickLabels.map((t) => estimateWidth(t))) + 12);
  const iw = Math.max(1, width - left - 12);
  const ih = Math.max(1, height - top - bottom);
  root.setAttribute('viewBox', `0 0 ${num(width)} ${num(height)}`);
  root.setAttribute('height', num(height));

  const vpos = linear(scale.min, scale.max, top + ih, top);
  const band = iw / Math.max(1, n);
  const barW = Math.min(band * 0.64, 56);
  const cx = (i: number) => left + band * (i + 0.5);

  const cursor = svg('rect', { class: 'eds-chart-cursor', 'data-kind': 'band' });
  root.append(cursor);
  scale.ticks.forEach((t, k) => {
    const p = vpos(t);
    root.append(
      svg('line', { class: 'eds-chart-grid', x1: left, x2: left + iw, y1: num(p), y2: num(p) }),
      svg(
        'text',
        {
          class: 'eds-chart-tick',
          x: left - 8,
          y: num(p),
          'text-anchor': 'end',
          'dominant-baseline': 'central',
        },
        tickLabels[k]!,
      ),
    );
  });
  // Inclinado, cada nome ocupa uma linha de texto na horizontal.
  const step = tilted ? Math.ceil(17 / Math.max(1, band)) : labelStep(catLabels, band);
  catLabels.forEach((label, i) => {
    if (i % step) return;
    root.append(
      svg(
        'text',
        tilted
          ? {
              class: 'eds-chart-tick',
              transform: `translate(${num(cx(i) + 4)} ${num(top + ih + 14)}) rotate(-45)`,
              'text-anchor': 'end',
            }
          : { class: 'eds-chart-tick', x: num(cx(i)), y: top + ih + 18, 'text-anchor': 'middle' },
        label,
      ),
    );
  });
  /** Com `min` ou `max` fixos, a barra para na borda do gráfico. */
  const inScale = (v: number) => Math.max(scale.min, Math.min(scale.max, v));
  const zero = vpos(Math.max(scale.min, Math.min(0, scale.max)));
  root.append(
    svg('line', {
      class: 'eds-chart-baseline',
      x1: left,
      x2: left + iw,
      y1: num(zero),
      y2: num(zero),
    }),
  );

  const layer = svg('g');
  root.append(layer);
  const marks: SVGElement[] = [];
  const tops: number[] = [];
  steps.forEach((st, i) => {
    const slot = WATERFALL_SLOT[st.kind];
    const ya = vpos(inScale(st.from));
    const yb = vpos(inScale(st.to));
    const len = Math.max(2, Math.abs(yb - ya));
    const y = Math.min(ya, yb) - (Math.abs(yb - ya) < 2 ? 1 : 0);
    tops[i] = y;
    const d = rectPath(
      cx(i) - barW / 2,
      y,
      barW,
      len,
      4,
      st.to >= st.from ? [true, true, false, false] : [false, false, true, true],
    );
    const bar = svg('path', {
      class: `eds-chart-bar ${seriesClass(slot)}`,
      d,
      'data-i': i,
      'data-s': 0,
    });
    layer.append(bar);
    const tex = textureFor(uid, slot);
    if (tex)
      layer.append(
        svg('path', {
          class: `eds-chart-texture ${seriesClass(slot)}`,
          d,
          fill: tex,
          stroke: 'none',
        }),
      );
    marks[i] = bar;
    const full = signed(st, fmt.value);
    // Sem espaço para o valor, fica só o sinal (a cor nunca vai sozinha); o valor está na dica e na tabela.
    const text =
      estimateWidth(full) <= band + 8
        ? full
        : st.kind === 'total' || st.change === 0
          ? ''
          : full[0]!;
    if (text)
      layer.append(
        svg(
          'text',
          { class: 'eds-chart-value-label', x: num(cx(i)), y: num(y - 6), 'text-anchor': 'middle' },
          text,
        ),
      );
    if (i < n - 1)
      layer.append(
        svg('line', {
          class: 'eds-chart-connector',
          x1: num(cx(i) + barW / 2),
          x2: num(cx(i + 1) - barW / 2),
          y1: num(vpos(inScale(st.balance))),
          y2: num(vpos(inScale(st.balance))),
        }),
      );
  });

  const kindText = (k: WaterfallKind) =>
    k === 'up' ? texts.waterfallUp : k === 'down' ? texts.waterfallDown : texts.waterfallTotal;
  let active: SVGElement | null = null;
  return {
    height,
    axis: 'x',
    catAt(x, y) {
      const along = x - left;
      if (along < 0 || along >= band * n || y < top - 20 || y > top + ih + 6) return -1;
      return Math.floor(along / band);
    },
    anchor: (i) => ({ x: cx(i), y: tops[i] ?? zero }),
    setActive(i) {
      active?.removeAttribute('data-active');
      active = null;
      if (i === null) {
        cursor.removeAttribute('data-visible');
        return;
      }
      cursor.setAttribute('x', num(left + band * i));
      cursor.setAttribute('width', num(band));
      cursor.setAttribute('y', String(top));
      cursor.setAttribute('height', num(ih));
      cursor.setAttribute('data-visible', '');
      active = marks[i] ?? null;
      active?.setAttribute('data-active', '');
    },
    tip(i) {
      const st = steps[i]!;
      return {
        title: fmt.category(data.categories[i]!, false),
        rows: [
          {
            label: kindText(st.kind),
            value: signed(st, fmt.value),
            series: WATERFALL_SLOT[st.kind],
          },
          { label: texts.waterfallBalance, value: fmt.value(st.balance) },
        ],
      };
    },
    status(i) {
      const st = steps[i]!;
      return fill(texts.pointStatusWaterfall, {
        category: fmt.category(data.categories[i]!, false),
        change: signed(st, fmt.value),
        balance: fmt.value(st.balance),
      });
    },
    select(i) {
      const st = steps[i]!;
      return {
        category: data.categories[i]!,
        categoryIndex: i,
        series: data.series[0]!.name,
        seriesIndex: 0,
        value: st.change,
      };
    },
  };
}
