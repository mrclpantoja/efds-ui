import { fill } from './messages';
import { fitScale, seriesClass, type DrawContext, type Plot } from './draw';
import { linear } from './scale';
import { estimateWidth, num, shapePath, svg, textureFor } from './svg';
import type { ChartPoint } from './types';

const MARKER_R = 5;
const BUBBLE_MIN = 6;
const BUBBLE_MAX = 22;

export interface ScatterItem {
  s: number;
  /** Posição do ponto dentro da série. */
  k: number;
  p: ChartPoint;
}

/** Todos os pontos em ordem de x (depois y): é a ordem das setas. */
export function scatterOrder(ctx: Pick<DrawContext, 'data'>): ScatterItem[] {
  const out: ScatterItem[] = [];
  ctx.data.series.forEach((ser, s) => (ser.points ?? []).forEach((p, k) => out.push({ s, k, p })));
  return out.sort((a, b) => a.p.x - b.p.x || a.p.y - b.p.y || a.s - b.s || a.k - b.k);
}

/** Dispersão; com `size` nos pontos, bolhas (área proporcional ao tamanho). */
export function drawScatter(ctx: DrawContext): Plot {
  const { svg: root, width, fmt, xfmt, uid, texts } = ctx;
  const items = scatterOrder(ctx);
  const sizes = items.map((o) => o.p.size).filter((v): v is number => v !== undefined);
  const bubble = sizes.length > 0;
  const smin = Math.min(...sizes);
  const smax = Math.max(...sizes);
  const radius = (p: ChartPoint): number => {
    if (!bubble) return MARKER_R;
    if (p.size === undefined) return BUBBLE_MIN;
    const t = smax === smin ? 0.5 : (p.size - smin) / (smax - smin);
    return BUBBLE_MIN + Math.sqrt(t) * (BUBBLE_MAX - BUBBLE_MIN);
  };

  const height = ctx.height ?? 300;
  const top = 16 + (bubble ? BUBBLE_MAX / 2 : 0);
  const bottom = 26 + (ctx.xLabel ? 20 : 0);
  const xs = items.map((o) => o.p.x);
  const ys = items.map((o) => o.p.y);
  const yScale = fitScale(
    ctx.min ?? Math.min(...ys),
    ctx.max ?? Math.max(...ys),
    Math.max(1, height - top - bottom),
    (t, mx) => fmt.axis(t, mx),
    false,
  );
  const yTicks = yScale.ticks.map((t) => fmt.axis(t, yScale.max));
  const left =
    Math.max(32, Math.max(...yTicks.map((t) => estimateWidth(t))) + 12) + (ctx.yLabel ? 18 : 0);
  const right = 16 + (bubble ? BUBBLE_MAX / 2 : 0);
  const iw = Math.max(1, width - left - right);
  const ih = Math.max(1, height - top - bottom);
  const xScale = fitScale(Math.min(...xs), Math.max(...xs), iw, (t, mx) => xfmt.axis(t, mx), true);
  root.setAttribute('viewBox', `0 0 ${num(width)} ${num(height)}`);
  root.setAttribute('height', num(height));

  const px = linear(xScale.min, xScale.max, left, left + iw);
  const py = linear(yScale.min, yScale.max, top + ih, top);

  yScale.ticks.forEach((t, k) => {
    root.append(
      svg('line', {
        class: 'eds-chart-grid',
        x1: left,
        x2: left + iw,
        y1: num(py(t)),
        y2: num(py(t)),
      }),
      svg(
        'text',
        {
          class: 'eds-chart-tick',
          x: left - 8,
          y: num(py(t)),
          'text-anchor': 'end',
          'dominant-baseline': 'central',
        },
        yTicks[k]!,
      ),
    );
  });
  xScale.ticks.forEach((t) => {
    root.append(
      svg('line', {
        class: 'eds-chart-grid',
        x1: num(px(t)),
        x2: num(px(t)),
        y1: top,
        y2: top + ih,
      }),
      svg(
        'text',
        { class: 'eds-chart-tick', x: num(px(t)), y: top + ih + 18, 'text-anchor': 'middle' },
        xfmt.axis(t, xScale.max),
      ),
    );
  });
  root.append(
    svg('line', {
      class: 'eds-chart-baseline',
      x1: left,
      x2: left + iw,
      y1: top + ih,
      y2: top + ih,
    }),
    svg('line', { class: 'eds-chart-baseline', x1: left, x2: left, y1: top, y2: top + ih }),
  );
  if (ctx.xLabel)
    root.append(
      svg(
        'text',
        {
          class: 'eds-chart-axis-label',
          x: num(left + iw / 2),
          y: top + ih + 38,
          'text-anchor': 'middle',
        },
        ctx.xLabel,
      ),
    );
  if (ctx.yLabel)
    root.append(
      svg(
        'text',
        {
          class: 'eds-chart-axis-label',
          transform: `translate(12 ${num(top + ih / 2)}) rotate(-90)`,
          'text-anchor': 'middle',
        },
        ctx.yLabel,
      ),
    );

  const layer = svg('g');
  root.append(layer);
  const marks: SVGElement[] = [];
  const pos = items.map((o) => ({ x: px(o.p.x), y: py(o.p.y), r: radius(o.p) }));
  // Bolhas grandes primeiro: as pequenas ficam por cima.
  const paint = items.map((_, o) => o);
  if (bubble) paint.sort((a, b) => pos[b]!.r - pos[a]!.r);
  for (const o of paint) {
    const { s } = items[o]!;
    const { x, y, r } = pos[o]!;
    const cls = seriesClass(s);
    if (bubble) {
      const mark = svg('circle', {
        class: `eds-chart-bubble ${cls}`,
        cx: num(x),
        cy: num(y),
        r: num(r),
        'data-i': o,
        'data-s': s,
      });
      layer.append(mark);
      const tex = textureFor(uid, s);
      if (tex)
        layer.append(
          svg('circle', {
            class: `eds-chart-texture ${cls}`,
            cx: num(x),
            cy: num(y),
            r: num(r),
            fill: tex,
            stroke: 'none',
          }),
        );
      marks[o] = mark;
    } else {
      const mark = svg('path', {
        class: `eds-chart-marker ${cls}`,
        d: shapePath(s, x, y, r),
        'data-i': o,
        'data-s': s,
      });
      layer.append(mark);
      marks[o] = mark;
    }
  }

  const nameOf = (o: number): string => {
    const it = items[o]!;
    return it.p.label ?? fill(texts.pointName, { n: it.k + 1 });
  };
  let active: SVGElement | null = null;
  return {
    height,
    axis: 'x',
    hit(x, y) {
      let best = -1;
      let bestD = Infinity;
      pos.forEach((q, o) => {
        const d = Math.hypot(q.x - x, q.y - y);
        if (d <= Math.max(q.r + 8, 18) && d < bestD) {
          best = o;
          bestD = d;
        }
      });
      return best < 0 ? null : { i: best, s: items[best]!.s };
    },
    catAt(x, y) {
      return this.hit!(x, y, null)?.i ?? -1;
    },
    anchor(i) {
      const q = pos[i];
      return q ? { x: q.x, y: q.y - q.r } : { x: left, y: top };
    },
    setActive(i) {
      active?.removeAttribute('data-active');
      active = i === null ? null : (marks[i] ?? null);
      active?.setAttribute('data-active', '');
    },
    nav(key, cur) {
      const last = items.length - 1;
      let o = cur?.i ?? -1;
      if (key === 'ArrowRight' || key === 'ArrowDown') o = o < 0 ? 0 : Math.min(last, o + 1);
      else if (key === 'ArrowLeft' || key === 'ArrowUp') o = o < 0 ? 0 : Math.max(0, o - 1);
      else if (key === 'Home') o = 0;
      else if (key === 'End') o = last;
      else return null;
      return { i: o, s: items[o]!.s };
    },
    tip(i) {
      const it = items[i]!;
      const rows: { label: string; value: string; series?: number }[] = [];
      if (ctx.data.series.length > 1)
        rows.push({ label: ctx.data.series[it.s]!.name, value: '', series: it.s });
      rows.push(
        { label: ctx.xLabel || texts.axisX, value: xfmt.value(it.p.x) },
        { label: ctx.yLabel || texts.axisY, value: fmt.value(it.p.y) },
      );
      if (it.p.size !== undefined)
        rows.push({ label: texts.sizeLabel, value: fmt.value(it.p.size) });
      return { title: nameOf(i), rows };
    },
    status(i) {
      const it = items[i]!;
      const text = fill(texts.pointStatusScatter, {
        series: ctx.data.series[it.s]!.name,
        point: nameOf(i),
        xLabel: ctx.xLabel || texts.axisX,
        x: xfmt.value(it.p.x),
        yLabel: ctx.yLabel || texts.axisY,
        y: fmt.value(it.p.y),
      });
      return it.p.size === undefined
        ? text
        : `${text} ${texts.sizeLabel}: ${fmt.value(it.p.size)}.`;
    },
    select(i) {
      const it = items[i]!;
      return {
        category: it.p.label ?? '',
        categoryIndex: it.k,
        series: ctx.data.series[it.s]!.name,
        seriesIndex: it.s,
        value: it.p.y,
        point: { ...it.p },
      };
    },
  };
}
