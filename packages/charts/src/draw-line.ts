import {
  drawReferenceLines,
  fitScale,
  labelStep,
  nearestIndex,
  seriesClass,
  type DrawContext,
  type Plot,
} from './draw';
import { extent, linear } from './scale';
import { estimateWidth, num, shapePath, svg, textureFor } from './svg';

const PAD = 8;
const MARKER_R = 4;

/** Afasta rótulos que se tocariam, mantendo a ordem vertical. */
export function spreadLabels(ys: number[], gap: number, min: number, max: number): number[] {
  const order = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y);
  for (let k = 0; k < order.length; k++) {
    const prev = order[k - 1];
    order[k]!.y = Math.max(order[k]!.y, prev ? prev.y + gap : min);
  }
  const over = (order[order.length - 1]?.y ?? 0) - max;
  if (over > 0) {
    for (let k = order.length - 1; k >= 0; k--) {
      const next = order[k + 1];
      order[k]!.y = Math.min(
        order[k]!.y - (k === order.length - 1 ? over : 0),
        next ? next.y - gap : max,
      );
    }
  }
  const out = ys.slice();
  for (const o of order) out[o.i] = o.y;
  return out;
}

/** Linhas e áreas (empilhadas ou não), com marcadores de formato por série e rótulos diretos. */
export function drawLine(ctx: DrawContext, kind: 'line' | 'area'): Plot {
  const { svg: root, width, data, fmt, uid, stacked } = ctx;
  const area = kind === 'area';
  const n = data.categories.length;
  const m = data.series.length;
  const rows = data.series.map((s) => s.values);
  const refs = ctx.percent ? [] : ctx.referenceLines;
  const refMin = Math.min(...refs.map((r) => r.value));
  const refMax = Math.max(...refs.map((r) => r.value));
  const [lo1, hi1] = extent(rows, area && stacked, true);
  const [dlo1, dhi1] = extent(rows, area && stacked, false);
  const lo = Math.min(lo1, refMin);
  const hi = Math.max(hi1, refMax);
  const dlo = Math.min(dlo1, refMin);
  const dhi = Math.max(dhi1, refMax);
  // Linha: o zero só entra quando os dados ficam perto dele (senão a variação some).
  const useZero = area || (dlo >= 0 && dlo <= dhi * 0.6);
  const scale = fitScale(
    ctx.min ?? (useZero ? lo : dlo),
    ctx.max ?? (useZero ? hi : dhi),
    Math.max(1, (ctx.height ?? 260) - 12 - 26),
    (t, mx) => fmt.axis(t, mx),
    false,
  );
  const tickLabels = scale.ticks.map((t) => fmt.axis(t, scale.max));
  const catLabels = data.categories.map((c) => fmt.category(c, true));

  const direct = m >= 2 && m <= 4 && width >= 420;
  const nameW = direct
    ? Math.min(130, Math.max(...data.series.map((s) => estimateWidth(s.name))) + 14)
    : 0;
  const left = Math.max(32, Math.max(...tickLabels.map((t) => estimateWidth(t))) + 12);
  const right = 14 + nameW;
  const top = 12;
  const bottom = 26;
  const height = ctx.height ?? 260;
  const iw = Math.max(1, width - left - right - PAD * 2);
  const ih = Math.max(1, height - top - bottom);
  root.setAttribute('viewBox', `0 0 ${num(width)} ${num(height)}`);
  root.setAttribute('height', num(height));

  const y = linear(scale.min, scale.max, top + ih, top);
  const xAt = (i: number) => (n === 1 ? left + PAD + iw / 2 : left + PAD + (iw * i) / (n - 1));
  const stepX = n > 1 ? iw / (n - 1) : iw;
  const base = y(Math.max(scale.min, Math.min(0, scale.max)));

  const cursor = svg('line', {
    class: 'eds-chart-cursor',
    'data-kind': 'line',
    y1: top,
    y2: top + ih,
  });
  root.append(cursor);
  scale.ticks.forEach((t, k) => {
    root.append(
      svg('line', {
        class: 'eds-chart-grid',
        x1: left,
        x2: left + iw + PAD * 2,
        y1: num(y(t)),
        y2: num(y(t)),
      }),
      svg(
        'text',
        {
          class: 'eds-chart-tick',
          x: left - 8,
          y: num(y(t)),
          'text-anchor': 'end',
          'dominant-baseline': 'central',
        },
        tickLabels[k]!,
      ),
    );
  });
  const step = labelStep(catLabels, stepX, 12, true);
  catLabels.forEach((label, i) => {
    if (i % step) return;
    root.append(
      svg(
        'text',
        {
          class: 'eds-chart-tick',
          x: num(xAt(i)),
          y: top + ih + 18,
          'text-anchor': n === 1 ? 'middle' : i === 0 ? 'start' : 'middle',
        },
        label,
      ),
    );
  });
  root.append(
    svg('line', {
      class: 'eds-chart-baseline',
      x1: left,
      x2: left + iw + PAD * 2,
      y1: num(base),
      y2: num(base),
    }),
  );

  // Posição Y de cada ponto (empilhada: topo acumulado) e piso (área).
  const tops: (number | null)[][] = data.series.map(() => new Array<number | null>(n).fill(null));
  const floors: number[][] = data.series.map(() => new Array<number>(n).fill(base));
  for (let i = 0; i < n; i++) {
    let acc = 0;
    data.series.forEach((s, k) => {
      const v = s.values[i] ?? null;
      if (area && stacked) {
        floors[k]![i] = y(acc);
        acc += v ?? 0;
        tops[k]![i] = v === null ? null : y(acc);
      } else {
        tops[k]![i] = v === null ? null : y(v);
      }
    });
  }

  const layer = svg('g');
  root.append(layer);
  const order =
    area && stacked ? data.series.map((_, k) => k).reverse() : data.series.map((_, k) => k);
  const markers: (SVGElement | undefined)[][] = data.categories.map(() =>
    data.series.map(() => undefined),
  );

  for (const s of order) {
    const runs: number[][] = [];
    let run: number[] = [];
    tops[s]!.forEach((t, i) => {
      if (t === null) {
        if (run.length) runs.push(run);
        run = [];
      } else run.push(i);
    });
    if (run.length) runs.push(run);

    if (area) {
      for (const r of runs) {
        const topPath = r
          .map((i, k) => `${k ? 'L' : 'M'}${num(xAt(i))} ${num(tops[s]![i]!)}`)
          .join('');
        const back = r
          .slice()
          .reverse()
          .map((i) => `L${num(xAt(i))} ${num(floors[s]![i]!)}`)
          .join('');
        const d = `${topPath}${back}Z`;
        layer.append(
          svg('path', {
            class: `eds-chart-area-fill ${seriesClass(s)}`,
            d,
            'data-stacked': stacked ? '' : undefined,
          }),
        );
        const tex = stacked ? textureFor(uid, s) : null;
        if (tex)
          layer.append(
            svg('path', {
              class: `eds-chart-texture ${seriesClass(s)}`,
              d,
              fill: tex,
              stroke: 'none',
            }),
          );
      }
    }
    const d = runs
      .map((r) => r.map((i, k) => `${k ? 'L' : 'M'}${num(xAt(i))} ${num(tops[s]![i]!)}`).join(''))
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
  }
  const showAll = n <= 24;
  data.series.forEach((_, s) => {
    tops[s]!.forEach((t, i) => {
      if (t === null) return;
      const mk = svg('path', {
        class: `eds-chart-marker ${seriesClass(s)}`,
        d: shapePath(s, xAt(i), t, MARKER_R),
        hidden: !showAll,
        'data-i': i,
        'data-s': s,
      });
      markers[i]![s] = mk;
      layer.append(mk);
    });
  });

  drawReferenceLines(root, refs, y, { left, top, iw: iw + PAD * 2, ih }, fmt);

  if (direct) {
    const items = data.series
      .map((s, k) => {
        const last = tops[k]!.map((t, i) => (t === null ? -1 : i))
          .filter((i) => i >= 0)
          .pop();
        return last === undefined ? null : { k, name: s.name, x: xAt(last), y: tops[k]![last]! };
      })
      .filter((v): v is { k: number; name: string; x: number; y: number } => v !== null);
    const ys = spreadLabels(
      items.map((v) => v.y),
      15,
      top + 6,
      top + ih - 4,
    );
    items.forEach((it, idx) => {
      const maxChars = Math.max(4, Math.floor((nameW - 14) / 6.8));
      const text = it.name.length > maxChars ? `${it.name.slice(0, maxChars - 1)}…` : it.name;
      root.append(
        svg(
          'text',
          {
            class: 'eds-chart-direct-label',
            x: num(Math.min(it.x + 10, width - nameW)),
            y: num(ys[idx]!),
            'dominant-baseline': 'central',
          },
          text,
        ),
      );
    });
  }

  let active: { i: number; s: number | null } | null = null;
  const clear = () => {
    if (!active) return;
    for (let k = 0; k < m; k++) {
      const mk = markers[active.i]![k];
      if (!mk) continue;
      mk.removeAttribute('data-active');
      if (!showAll) mk.setAttribute('hidden', '');
    }
    active = null;
  };
  return {
    height,
    axis: 'x',
    catAt(px, py) {
      if (py < top - 6 || py > top + ih + 6 || px < left - 4 || px > left + iw + PAD * 2 + 4)
        return -1;
      if (n === 1) return 0;
      return Math.max(0, Math.min(n - 1, Math.round((px - left - PAD) / stepX)));
    },
    seriesNear: (i, _px, py) =>
      nearestIndex(
        tops.map((t) => {
          const at = t[i] ?? null;
          return at === null ? null : Math.abs(py - at);
        }),
      ),
    anchor(i, s) {
      const own = tops[s]?.[i];
      const any = own ?? tops.map((t) => t[i]).find((v) => v !== null && v !== undefined);
      return { x: xAt(i), y: any ?? base };
    },
    setActive(i, s) {
      clear();
      if (i === null) {
        cursor.removeAttribute('data-visible');
        return;
      }
      cursor.setAttribute('x1', num(xAt(i)));
      cursor.setAttribute('x2', num(xAt(i)));
      cursor.setAttribute('data-visible', '');
      for (let k = 0; k < m; k++) markers[i]![k]?.removeAttribute('hidden');
      if (s !== null) markers[i]![s]?.setAttribute('data-active', '');
      active = { i, s };
    },
  };
}

/** Sparkline: uma linha sem eixos, com o último ponto marcado. Não é interativa (o resumo vai no `aria-label`). */
export function drawSparkline(ctx: DrawContext): Plot {
  const { svg: root, width, data } = ctx;
  const height = ctx.height ?? 32;
  const values = data.series[0]?.values ?? [];
  const pts = values
    .map((v, i) => ({ v, i }))
    .filter((p): p is { v: number; i: number } => p.v !== null);
  root.setAttribute('viewBox', `0 0 ${num(width)} ${num(height)}`);
  root.setAttribute('width', num(width));
  root.setAttribute('height', num(height));
  const lo = Math.min(...pts.map((p) => p.v));
  const hi = Math.max(...pts.map((p) => p.v));
  const pad = 4;
  const y = linear(lo === hi ? lo - 1 : lo, lo === hi ? hi + 1 : hi, height - pad, pad);
  const x = (i: number) => pad + ((width - pad * 2) * i) / Math.max(1, values.length - 1);
  const d = pts.map((p, k) => `${k ? 'L' : 'M'}${num(x(p.i))} ${num(y(p.v))}`).join('');
  if (d) root.append(svg('path', { class: 'eds-chart-line eds-chart-s1', d }));
  const last = pts[pts.length - 1];
  if (last)
    root.append(
      svg('path', {
        class: 'eds-chart-marker eds-chart-s1',
        d: shapePath(0, x(last.i), y(last.v), 3),
      }),
    );
  return {
    height,
    axis: 'x',
    catAt: () => -1,
    anchor: () => ({ x: 0, y: 0 }),
    setActive: () => undefined,
  };
}
