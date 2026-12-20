import { seriesClass, type DrawContext, type Plot } from './draw';
import { num, svg, textureFor } from './svg';

const HOLE = 0.62;

function point(cx: number, cy: number, r: number, angle: number): string {
  return `${num(cx + r * Math.cos(angle))} ${num(cy + r * Math.sin(angle))}`;
}

/** Caminho de uma fatia (anel entre `r0` e `r1`, de `a0` a `a1` em radianos). */
export function slicePath(
  cx: number,
  cy: number,
  r0: number,
  r1: number,
  a0: number,
  a1: number,
): string {
  if (a1 - a0 >= Math.PI * 2 - 1e-6) {
    const mid = a0 + Math.PI;
    if (r0 <= 0)
      return `M${point(cx, cy, r1, a0)}A${r1} ${r1} 0 1 1 ${point(cx, cy, r1, mid)}A${r1} ${r1} 0 1 1 ${point(cx, cy, r1, a0)}Z`;
    return (
      `M${point(cx, cy, r1, a0)}A${r1} ${r1} 0 1 1 ${point(cx, cy, r1, mid)}A${r1} ${r1} 0 1 1 ${point(cx, cy, r1, a0)}Z` +
      `M${point(cx, cy, r0, a0)}A${r0} ${r0} 0 1 0 ${point(cx, cy, r0, mid)}A${r0} ${r0} 0 1 0 ${point(cx, cy, r0, a0)}Z`
    );
  }
  const large = a1 - a0 > Math.PI ? 1 : 0;
  if (r0 <= 0)
    return `M${point(cx, cy, r1, a0)}A${r1} ${r1} 0 ${large} 1 ${point(cx, cy, r1, a1)}L${num(cx)} ${num(cy)}Z`;
  return (
    `M${point(cx, cy, r1, a0)}A${r1} ${r1} 0 ${large} 1 ${point(cx, cy, r1, a1)}` +
    `L${point(cx, cy, r0, a1)}A${r0} ${r0} 0 ${large} 0 ${point(cx, cy, r0, a0)}Z`
  );
}

/** Rosca (total no centro) ou pizza (sem furo): fatias da 1ª série. */
export function drawDonut(ctx: DrawContext): Plot {
  const { svg: root, width, data, fmt, uid, texts } = ctx;
  const values = (data.series[0]?.values ?? []).map((v) => Math.max(0, v ?? 0));
  const total = values.reduce((a, b) => a + b, 0);
  const size = ctx.height ?? Math.max(160, Math.min(width, 260));
  const cx = width / 2;
  const cy = size / 2;
  const R = Math.max(10, Math.min(cx, cy) - 6);
  const pie = ctx.type === 'pie';
  const r0 = pie ? 0 : R * HOLE;
  root.setAttribute('viewBox', `0 0 ${num(width)} ${num(size)}`);
  root.setAttribute('height', num(size));
  root.setAttribute('class', 'eds-chart-svg');

  const spans: { a0: number; a1: number }[] = [];
  const layer = svg('g');
  root.append(layer);
  const marks: (SVGElement | undefined)[] = values.map(() => undefined);
  let angle = -Math.PI / 2;
  values.forEach((v, i) => {
    const sweep = total > 0 ? (v / total) * Math.PI * 2 : 0;
    spans.push({ a0: angle, a1: angle + sweep });
    if (v > 0) {
      const d = slicePath(cx, cy, r0, R, angle, angle + sweep);
      const other = i === ctx.otherIndex;
      const cls = seriesClass(i, other);
      const slice = svg('path', {
        class: `eds-chart-slice ${cls}`,
        d,
        'fill-rule': 'evenodd',
        'data-i': i,
        'data-s': 0,
      });
      layer.append(slice);
      const tex = other ? null : textureFor(uid, i);
      if (tex)
        layer.append(
          svg('path', {
            class: `eds-chart-texture ${cls}`,
            d,
            fill: tex,
            stroke: 'none',
            'fill-rule': 'evenodd',
          }),
        );
      marks[i] = slice;
    }
    angle += sweep;
  });

  if (!pie)
    root.append(
      svg(
        'text',
        {
          class: 'eds-chart-center-value',
          x: num(cx),
          y: num(cy - 2),
          'text-anchor': 'middle',
          'dominant-baseline': 'central',
        },
        fmt.value(total),
      ),
      svg(
        'text',
        { class: 'eds-chart-center-label', x: num(cx), y: num(cy + 20), 'text-anchor': 'middle' },
        texts.total,
      ),
    );

  let active: SVGElement | null = null;
  return {
    height: size,
    axis: 'ring',
    catAt(x, y) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.hypot(dx, dy);
      if (dist < r0 * 0.85 || dist > R + 8 || total <= 0) return -1;
      let a = Math.atan2(dy, dx);
      if (a < -Math.PI / 2) a += Math.PI * 2;
      const idx = spans.findIndex((s, i) => values[i]! > 0 && a >= s.a0 && a < s.a1 + 1e-9);
      return idx;
    },
    anchor(i) {
      const span = spans[i];
      if (!span) return { x: cx, y: cy };
      const mid = (span.a0 + span.a1) / 2;
      return { x: cx + ((R + r0) / 2) * Math.cos(mid), y: cy + ((R + r0) / 2) * Math.sin(mid) };
    },
    setActive(i) {
      active?.removeAttribute('data-active');
      active = i === null ? null : (marks[i] ?? null);
      active?.setAttribute('data-active', '');
    },
  };
}
