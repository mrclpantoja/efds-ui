import { slicePath } from './draw-donut';
import { fill } from './messages';
import { seriesClass, type DrawContext, type Plot } from './draw';
import { num, svg, textureFor } from './svg';
import type { ChartBand } from './types';

/** Escala do indicador: `min`/`max` da opção, senão das faixas, senão 0 a 100. */
export function gaugeRange(
  min: number | undefined,
  max: number | undefined,
  bands: ChartBand[],
): [number, number] {
  const lo = min ?? bands[0]?.from ?? 0;
  const hi = max ?? bands[bands.length - 1]?.to ?? 100;
  return hi > lo ? [lo, hi] : [lo, lo + 1];
}

/** Faixa que contém o valor (a última inclui o limite superior). */
export function currentBand(bands: ChartBand[], value: number): ChartBand | undefined {
  return bands.find(
    (b, i) => value >= b.from && (value < b.to || (i === bands.length - 1 && value <= b.to)),
  );
}

/** Indicador de meia-volta: um valor contra a meta ou faixas nomeadas. */
export function drawGauge(ctx: DrawContext): Plot {
  const { svg: root, width, data, fmt, uid, texts, bands } = ctx;
  const value = data.series[0]?.values[0] ?? 0;
  const [lo, hi] = gaugeRange(ctx.min, ctx.max, bands);
  const R = Math.max(60, Math.min(width / 2 - 44, 190));
  const th = Math.max(16, Math.round(R * 0.22));
  const r0 = R - th;
  const cx = width / 2;
  const cy = R + 12;
  const height = cy + 46;
  root.setAttribute('viewBox', `0 0 ${num(width)} ${num(height)}`);
  root.setAttribute('height', num(height));

  const t = (v: number) => Math.max(0, Math.min(1, (v - lo) / (hi - lo)));
  const ang = (v: number) => Math.PI + t(v) * Math.PI;
  const pt = (r: number, a: number) => ({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
  const band = currentBand(bands, value);

  root.append(
    svg('path', {
      class: 'eds-chart-gauge-track',
      d: slicePath(cx, cy, r0, R, Math.PI, Math.PI * 2 - 1e-4),
    }),
  );
  bands.forEach((b, k) => {
    const d = slicePath(cx, cy, r0, R, ang(Math.max(b.from, lo)), ang(Math.min(b.to, hi)));
    root.append(svg('path', { class: `eds-chart-band eds-chart-band-${b.tone}`, d }));
    const tex = textureFor(uid, k);
    if (tex) root.append(svg('path', { class: 'eds-chart-texture', d, fill: tex, stroke: 'none' }));
  });

  let mark: SVGElement;
  if (bands.length) {
    const a = pt(r0 - 6, ang(value));
    const b = pt(R + 6, ang(value));
    mark = svg('line', {
      class: 'eds-chart-needle',
      x1: num(a.x),
      y1: num(a.y),
      x2: num(b.x),
      y2: num(b.y),
      'data-i': 0,
      'data-s': 0,
    });
  } else {
    const end = Math.max(Math.PI + 0.001, ang(value));
    mark = svg('path', {
      class: `eds-chart-slice ${seriesClass(0)}`,
      d: slicePath(cx, cy, r0, R, Math.PI, end),
      'data-i': 0,
      'data-s': 0,
    });
  }
  root.append(mark);

  if (ctx.target !== undefined) {
    const a = pt(r0 - 8, ang(ctx.target));
    const b = pt(R + 8, ang(ctx.target));
    const l = pt(R + 14, ang(ctx.target));
    const c = Math.cos(ang(ctx.target));
    root.append(
      svg('line', {
        class: 'eds-chart-target',
        x1: num(a.x),
        y1: num(a.y),
        x2: num(b.x),
        y2: num(b.y),
      }),
      svg(
        'text',
        {
          class: 'eds-chart-tick',
          x: num(l.x),
          y: num(l.y + (Math.sin(ang(ctx.target)) < -0.5 ? -2 : 4)),
          'text-anchor': c > 0.25 ? 'start' : c < -0.25 ? 'end' : 'middle',
        },
        fmt.value(ctx.target),
      ),
    );
  }

  root.append(
    svg(
      'text',
      {
        class: 'eds-chart-tick',
        x: num(cx - (R + r0) / 2),
        y: num(cy + 18),
        'text-anchor': 'middle',
      },
      fmt.axis(lo, hi),
    ),
    svg(
      'text',
      {
        class: 'eds-chart-tick',
        x: num(cx + (R + r0) / 2),
        y: num(cy + 18),
        'text-anchor': 'middle',
      },
      fmt.axis(hi, hi),
    ),
    svg(
      'text',
      {
        class: 'eds-chart-center-value',
        x: num(cx),
        y: num(cy - 18),
        'text-anchor': 'middle',
        'dominant-baseline': 'central',
      },
      fmt.value(value),
    ),
  );
  if (band)
    root.append(
      svg(
        'text',
        { class: 'eds-chart-center-label', x: num(cx), y: num(cy + 6), 'text-anchor': 'middle' },
        band.label,
      ),
    );
  if (ctx.target !== undefined)
    root.append(
      svg(
        'text',
        {
          class: 'eds-chart-tick',
          x: num(cx),
          y: num(cy + (band ? 26 : 8)),
          'text-anchor': 'middle',
        },
        fill(texts.gaugeTarget, { value: fmt.value(ctx.target) }).replace(/\.$/, ''),
      ),
    );

  const tipAt = pt((R + r0) / 2, ang(value));
  return {
    height,
    axis: 'x',
    catAt(x, y) {
      const dist = Math.hypot(x - cx, y - cy);
      return dist >= r0 - 8 && dist <= R + 10 && y <= cy + 6 ? 0 : -1;
    },
    anchor: () => ({ x: tipAt.x, y: tipAt.y }),
    setActive(i) {
      if (i === null) mark.removeAttribute('data-active');
      else mark.setAttribute('data-active', '');
    },
    tip() {
      const rows: { label: string; value: string }[] = [
        { label: data.series[0]!.name, value: fmt.value(value) },
      ];
      if (ctx.target !== undefined)
        rows.push({ label: texts.gaugeTargetLabel, value: fmt.value(ctx.target) });
      if (band) rows.push({ label: texts.gaugeBandLabel, value: band.label });
      return { title: data.categories[0] ?? data.series[0]!.name, rows };
    },
    status() {
      const parts = [`${data.categories[0] ?? data.series[0]!.name}: ${fmt.value(value)}.`];
      if (band) parts.push(fill(texts.gaugeBand, { band: band.label }));
      if (ctx.target !== undefined)
        parts.push(fill(texts.gaugeTarget, { value: fmt.value(ctx.target) }));
      return parts.join(' ');
    },
    select() {
      return {
        category: data.categories[0] ?? '',
        categoryIndex: 0,
        series: data.series[0]!.name,
        seriesIndex: 0,
        value,
      };
    },
  };
}
