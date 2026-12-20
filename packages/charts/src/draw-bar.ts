import {
  drawReferenceLines,
  fitScale,
  gapTo,
  labelStep,
  nearestIndex,
  seriesClass,
  type DrawContext,
  type Plot,
} from './draw';
import { extent, linear, stackCategory } from './scale';
import { estimateWidth, num, rectPath, svg, textureFor, type Corners } from './svg';

const RADIUS = 4;

/** Barras (vertical/horizontal, agrupadas ou empilhadas). */
export function drawBar(ctx: DrawContext): Plot {
  const { svg: root, width, data, fmt, uid, horizontal, stacked } = ctx;
  const n = data.categories.length;
  const m = data.series.length;
  const rows = data.series.map((s) => s.values);
  const [lo0, hi0] = extent(rows, stacked, true);
  const refs = ctx.percent ? [] : ctx.referenceLines;
  const lo = Math.min(lo0, ...refs.map((r) => r.value));
  const hi = Math.max(hi0, ...refs.map((r) => r.value));
  const catLabels = data.categories.map((c) => fmt.category(c, true));
  const wantLabels = ctx.valueLabels && !stacked;

  const catW = Math.min(
    Math.max(...catLabels.map((c) => estimateWidth(c)), 0) + 12,
    Math.max(80, width * 0.4),
  );
  const right = horizontal && wantLabels ? 56 : 12;
  const top = horizontal ? (refs.length ? 22 : 8) : wantLabels ? 22 : 10;
  const bottom = 26;
  const rowH = stacked ? 30 : Math.max(30, m * 20 + 10);
  const height = horizontal ? top + bottom + n * rowH : (ctx.height ?? 280);
  // Eixo de valores: densidade de marcas pela largura estimada dos rótulos (horizontal) ou pela altura.
  const axisLeft = horizontal ? Math.max(40, catW) : 32;
  const scale = fitScale(
    ctx.min ?? lo,
    ctx.max ?? hi,
    horizontal ? Math.max(1, width - axisLeft - right) : Math.max(1, height - top - bottom),
    (t, mx) => fmt.axis(t, mx),
    horizontal,
  );
  const tickLabels = scale.ticks.map((t) => fmt.axis(t, scale.max));
  const tickW = Math.max(...tickLabels.map((t) => estimateWidth(t))) + 12;
  const left = horizontal ? axisLeft : Math.max(32, tickW);
  const iw = Math.max(1, width - left - right);
  const ih = Math.max(1, height - top - bottom);
  root.setAttribute('viewBox', `0 0 ${num(width)} ${num(height)}`);
  root.setAttribute('height', num(height));

  const vpos = horizontal
    ? linear(scale.min, scale.max, left, left + iw)
    : linear(scale.min, scale.max, top + ih, top);
  const band = (horizontal ? ih : iw) / Math.max(1, n);
  const groupW = Math.min(band * 0.72, stacked || m === 1 ? 56 : m * 44);
  const gap = m > 1 && !stacked ? 3 : 0;
  const barW = stacked ? groupW : (groupW - gap * (m - 1)) / Math.max(1, m);

  const cursor = svg('rect', { class: 'eds-chart-cursor', 'data-kind': 'band' });
  root.append(cursor);

  // Grade e eixo de valores.
  scale.ticks.forEach((t, k) => {
    const p = vpos(t);
    if (horizontal) {
      root.append(
        svg('line', { class: 'eds-chart-grid', x1: num(p), x2: num(p), y1: top, y2: top + ih }),
        svg(
          'text',
          { class: 'eds-chart-tick', x: num(p), y: top + ih + 16, 'text-anchor': 'middle' },
          tickLabels[k]!,
        ),
      );
    } else {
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
    }
  });

  // Rótulos de categoria.
  const step = labelStep(catLabels, horizontal ? 20 : band);
  catLabels.forEach((label, i) => {
    if (!horizontal && i % step) return;
    const c = (horizontal ? top : left) + band * (i + 0.5);
    if (horizontal) {
      const max = left - 10;
      const text =
        estimateWidth(label) > max
          ? `${label.slice(0, Math.max(1, Math.floor(max / 7) - 1))}…`
          : label;
      const el = svg(
        'text',
        {
          class: 'eds-chart-tick',
          x: left - 8,
          y: num(c),
          'text-anchor': 'end',
          'dominant-baseline': 'central',
        },
        text,
      );
      if (text !== label) el.append(svg('title', {}, label));
      root.append(el);
    } else {
      root.append(
        svg(
          'text',
          { class: 'eds-chart-tick', x: num(c), y: top + ih + 18, 'text-anchor': 'middle' },
          label,
        ),
      );
    }
  });

  const zero = vpos(Math.max(scale.min, Math.min(0, scale.max)));
  root.append(
    horizontal
      ? svg('line', {
          class: 'eds-chart-baseline',
          x1: num(zero),
          x2: num(zero),
          y1: top,
          y2: top + ih,
        })
      : svg('line', {
          class: 'eds-chart-baseline',
          x1: left,
          x2: left + iw,
          y1: num(zero),
          y2: num(zero),
        }),
  );

  const marks: (SVGElement | undefined)[][] = data.categories.map(() =>
    data.series.map(() => undefined),
  );
  const ends: number[][] = data.categories.map(() => data.series.map(() => zero));
  const layer = svg('g');
  root.append(layer);

  const addBar = (
    i: number,
    s: number,
    c0: number,
    th: number,
    a: number,
    b: number,
    round: boolean,
  ) => {
    const pa = vpos(a);
    const pb = vpos(b);
    const len = Math.abs(pb - pa);
    if (len < 0.5) return;
    const positive = b >= a;
    const x = horizontal ? Math.min(pa, pb) : c0;
    const y = horizontal ? c0 : Math.min(pa, pb);
    const w = horizontal ? len : th;
    const h = horizontal ? th : len;
    const corners: Corners = !round
      ? [false, false, false, false]
      : horizontal
        ? positive
          ? [false, true, true, false]
          : [true, false, false, true]
        : positive
          ? [true, true, false, false]
          : [false, false, true, true];
    const d = rectPath(x, y, w, h, RADIUS, corners);
    const bar = svg('path', {
      class: `eds-chart-bar ${seriesClass(s)}`,
      d,
      'data-i': i,
      'data-s': s,
    });
    layer.append(bar);
    const tex = textureFor(uid, s);
    if (tex)
      layer.append(
        svg('path', { class: `eds-chart-texture ${seriesClass(s)}`, d, fill: tex, stroke: 'none' }),
      );
    marks[i]![s] = bar;
    ends[i]![s] = pb;
    if (wantLabels) {
      const text = fmt.value(data.series[s]!.values[i]!);
      layer.append(
        horizontal
          ? svg(
              'text',
              {
                class: 'eds-chart-value-label',
                x: num(positive ? pb + 6 : pb - 6),
                y: num(c0 + th / 2),
                'text-anchor': positive ? 'start' : 'end',
                'dominant-baseline': 'central',
              },
              text,
            )
          : svg(
              'text',
              {
                class: 'eds-chart-value-label',
                x: num(c0 + th / 2),
                y: num(positive ? pb - 6 : pb + 14),
                'text-anchor': 'middle',
              },
              text,
            ),
      );
    }
  };

  for (let i = 0; i < n; i++) {
    const start = (horizontal ? top : left) + band * i + (band - groupW) / 2;
    if (stacked) {
      const col = data.series.map((s) => s.values[i] ?? null);
      for (const seg of stackCategory(col))
        addBar(i, seg.s, start, groupW, seg.from, seg.to, seg.outer);
    } else {
      data.series.forEach((s, k) => {
        const v = s.values[i];
        if (v === null || v === undefined) return;
        addBar(i, k, start + k * (barW + gap), barW, 0, v, true);
      });
    }
  }

  drawReferenceLines(root, refs, vpos, { left, top, iw, ih, horizontal }, fmt);

  let active: SVGElement | null = null;
  return {
    height,
    axis: horizontal ? 'y' : 'x',
    catAt(x, y) {
      const along = horizontal ? y - top : x - left;
      const across = horizontal ? x - left : y - top;
      const span = horizontal ? iw : ih;
      if (along < 0 || along >= band * n || across < -4 || across > span + 4) return -1;
      return Math.floor(along / band);
    },
    seriesNear(i, x, y) {
      const along = horizontal ? y : x;
      const across = horizontal ? x : y;
      const dist: (number | null)[] = data.series.map(() => null);
      if (stacked) {
        // Empilhada: o segmento mais próximo na altura do clique.
        for (const seg of stackCategory(data.series.map((s) => s.values[i] ?? null)))
          dist[seg.s] = gapTo(across, vpos(seg.from), vpos(seg.to));
      } else {
        // Lado a lado: a barra da mesma coluna, mesmo com o clique acima dela.
        const start = (horizontal ? top : left) + band * i + (band - groupW) / 2;
        data.series.forEach((s, k) => {
          if ((s.values[i] ?? null) === null) return;
          dist[k] = Math.abs(along - (start + k * (barW + gap) + barW / 2));
        });
      }
      return nearestIndex(dist);
    },
    anchor(i, s) {
      const c = (horizontal ? top : left) + band * (i + 0.5);
      const ends2 = stacked ? ends[i]!.filter((_, k) => marks[i]![k]) : [ends[i]![s]!];
      const far = horizontal ? Math.max(...ends2, zero) : Math.min(...ends2, zero);
      return horizontal ? { x: far, y: c } : { x: c, y: far };
    },
    setActive(i, s) {
      active?.removeAttribute('data-active');
      active = null;
      if (i === null) {
        cursor.removeAttribute('data-visible');
        return;
      }
      const start = (horizontal ? top : left) + band * i;
      if (horizontal) {
        cursor.setAttribute('x', String(left));
        cursor.setAttribute('width', num(iw));
        cursor.setAttribute('y', num(start));
        cursor.setAttribute('height', num(band));
      } else {
        cursor.setAttribute('x', num(start));
        cursor.setAttribute('width', num(band));
        cursor.setAttribute('y', String(top));
        cursor.setAttribute('height', num(ih));
      }
      cursor.setAttribute('data-visible', '');
      const mark = s === null ? undefined : marks[i]![s];
      if (mark) {
        mark.setAttribute('data-active', '');
        active = mark;
      }
    },
  };
}
