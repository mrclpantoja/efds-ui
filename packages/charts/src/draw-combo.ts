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
import { extent, linear } from './scale';
import { estimateWidth, num, rectPath, shapePath, svg, textureFor } from './svg';

const RADIUS = 4;
const MARKER_R = 4;

/** Combo: séries `bar` agrupadas e séries `line` sobre um só eixo de valores (vertical). */
export function drawCombo(ctx: DrawContext): Plot {
  const { svg: root, width, data, fmt, uid } = ctx;
  const n = data.categories.length;
  const m = data.series.length;
  const kinds = data.series.map((s) => s.kind ?? 'bar');
  const barSlots = new Map<number, number>();
  kinds.forEach((k, s) => {
    if (k === 'bar') barSlots.set(s, barSlots.size);
  });
  const nb = barSlots.size;
  const refs = ctx.referenceLines;
  const [lo0, hi0] = extent(
    data.series.map((s) => s.values),
    false,
    true,
  );
  const lo = Math.min(lo0, ...refs.map((r) => r.value));
  const hi = Math.max(hi0, ...refs.map((r) => r.value));
  const catLabels = data.categories.map((c) => fmt.category(c, true));
  const top = 10;
  const bottom = 26;
  const height = ctx.height ?? 280;
  const scale = fitScale(
    ctx.min ?? lo,
    ctx.max ?? hi,
    Math.max(1, height - top - bottom),
    (t, mx) => fmt.axis(t, mx),
    false,
  );
  const tickLabels = scale.ticks.map((t) => fmt.axis(t, scale.max));
  const left = Math.max(32, Math.max(...tickLabels.map((t) => estimateWidth(t))) + 12);
  const right = 12;
  const iw = Math.max(1, width - left - right);
  const ih = Math.max(1, height - top - bottom);
  root.setAttribute('viewBox', `0 0 ${num(width)} ${num(height)}`);
  root.setAttribute('height', num(height));

  const vpos = linear(scale.min, scale.max, top + ih, top);
  const band = iw / Math.max(1, n);
  const groupW = Math.min(band * 0.72, nb <= 1 ? 56 : nb * 44);
  const gap = nb > 1 ? 3 : 0;
  const barW = nb ? (groupW - gap * (nb - 1)) / nb : 0;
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
  const step = labelStep(catLabels, band);
  catLabels.forEach((label, i) => {
    if (i % step) return;
    root.append(
      svg(
        'text',
        { class: 'eds-chart-tick', x: num(cx(i)), y: top + ih + 18, 'text-anchor': 'middle' },
        label,
      ),
    );
  });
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

  const marks: (SVGElement | undefined)[][] = data.categories.map(() =>
    data.series.map(() => undefined),
  );
  const ends: number[][] = data.categories.map(() => data.series.map(() => zero));
  const layer = svg('g');
  root.append(layer);

  // Barras primeiro, linhas por cima.
  data.series.forEach((ser, s) => {
    const slot = barSlots.get(s);
    if (slot === undefined) return;
    for (let i = 0; i < n; i++) {
      const v = ser.values[i];
      if (v === null || v === undefined) continue;
      const pb = vpos(v);
      const len = Math.abs(pb - zero);
      ends[i]![s] = pb;
      if (len < 0.5) continue;
      const x = left + band * i + (band - groupW) / 2 + slot * (barW + gap);
      const positive = v >= 0;
      const d = rectPath(
        x,
        Math.min(pb, zero),
        barW,
        len,
        RADIUS,
        positive ? [true, true, false, false] : [false, false, true, true],
      );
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
          svg('path', {
            class: `eds-chart-texture ${seriesClass(s)}`,
            d,
            fill: tex,
            stroke: 'none',
          }),
        );
      marks[i]![s] = bar;
    }
  });

  const showAll = n <= 24;
  data.series.forEach((ser, s) => {
    if (kinds[s] !== 'line') return;
    const runs: number[][] = [];
    let run: number[] = [];
    ser.values.forEach((v, i) => {
      if (v === null || v === undefined) {
        if (run.length) runs.push(run);
        run = [];
      } else run.push(i);
    });
    if (run.length) runs.push(run);
    const d = runs
      .map((r) =>
        r.map((i, k) => `${k ? 'L' : 'M'}${num(cx(i))} ${num(vpos(ser.values[i]!))}`).join(''),
      )
      .join('');
    if (d)
      layer.append(
        svg('path', {
          class: `eds-chart-line ${seriesClass(s)}`,
          d,
          'data-dash': s % 4,
          'data-s': s,
        }),
      );
    ser.values.forEach((v, i) => {
      if (v === null || v === undefined) return;
      const y = vpos(v);
      ends[i]![s] = y;
      const mk = svg('path', {
        class: `eds-chart-marker ${seriesClass(s)}`,
        d: shapePath(s, cx(i), y, MARKER_R),
        hidden: !showAll,
        'data-i': i,
        'data-s': s,
      });
      marks[i]![s] = mk;
      layer.append(mk);
    });
  });

  drawReferenceLines(root, refs, vpos, { left, top, iw, ih }, fmt);

  let active: { i: number; s: number | null } | null = null;
  const clear = () => {
    if (!active) return;
    for (let k = 0; k < m; k++) {
      const mk = marks[active.i]![k];
      if (!mk) continue;
      mk.removeAttribute('data-active');
      if (!showAll && kinds[k] === 'line') mk.setAttribute('hidden', '');
    }
    active = null;
  };
  return {
    height,
    axis: 'x',
    catAt(x, y) {
      const along = x - left;
      if (along < 0 || along >= band * n || y < top - 6 || y > top + ih + 6) return -1;
      return Math.floor(along / band);
    },
    seriesNear(i, x, y) {
      const start = left + band * i + (band - groupW) / 2;
      const has = (s: number) => (data.series[s]!.values[i] ?? null) !== null;
      const slotX = (s: number) => start + barSlots.get(s)! * (barW + gap);
      // Entre barras vale a coluna do clique; a vencedora disputa com os pontos das linhas.
      const bar = nearestIndex(
        kinds.map((k, s) => (k === 'bar' && has(s) ? Math.abs(x - (slotX(s) + barW / 2)) : null)),
      );
      return nearestIndex(
        kinds.map((k, s) => {
          if (!has(s)) return null;
          if (k === 'line') return Math.hypot(x - cx(i), y - ends[i]![s]!);
          if (s !== bar) return null;
          return Math.hypot(gapTo(x, slotX(s), slotX(s) + barW), gapTo(y, ends[i]![s]!, zero));
        }),
      );
    },
    anchor(i, s) {
      const far = ends[i]![s] ?? zero;
      return { x: cx(i), y: far };
    },
    setActive(i, s) {
      clear();
      if (i === null) {
        cursor.removeAttribute('data-visible');
        return;
      }
      cursor.setAttribute('x', num(left + band * i));
      cursor.setAttribute('width', num(band));
      cursor.setAttribute('y', String(top));
      cursor.setAttribute('height', num(ih));
      cursor.setAttribute('data-visible', '');
      for (let k = 0; k < m; k++) if (kinds[k] === 'line') marks[i]![k]?.removeAttribute('hidden');
      if (s !== null) marks[i]![s]?.setAttribute('data-active', '');
      active = { i, s };
    },
  };
}
