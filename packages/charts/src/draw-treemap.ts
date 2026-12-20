import { fill } from './messages';
import { seqClass, seqStep, type DrawContext, type Plot } from './draw';
import { estimateWidth, num, svg } from './svg';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

function worst(row: number[], side: number): number {
  const sum = row.reduce((a, b) => a + b, 0);
  const max = Math.max(...row);
  const min = Math.min(...row);
  return Math.max((side * side * max) / (sum * sum), (sum * sum) / (side * side * min));
}

/**
 * Árvore "squarified": `values` já em ordem decrescente; devolve um retângulo por valor (área proporcional) ou `null`
 * para valor zero.
 */
export function squarify(
  values: number[],
  x0: number,
  y0: number,
  w0: number,
  h0: number,
): (Rect | null)[] {
  const out: (Rect | null)[] = values.map(() => null);
  const idx = values.map((v, i) => ({ v, i })).filter((o) => o.v > 0);
  const total = idx.reduce((a, o) => a + o.v, 0);
  if (!total) return out;
  const areas = idx.map((o) => (o.v / total) * w0 * h0);
  let x = x0;
  let y = y0;
  let w = w0;
  let h = h0;
  let i = 0;
  while (i < areas.length) {
    const side = Math.min(w, h);
    const row = [areas[i]!];
    let j = i + 1;
    while (j < areas.length && worst([...row, areas[j]!], side) <= worst(row, side)) {
      row.push(areas[j]!);
      j++;
    }
    const sum = row.reduce((a, b) => a + b, 0);
    if (w >= h) {
      const cw = sum / h;
      let cy = y;
      row.forEach((a, k) => {
        const ch = a / cw;
        out[idx[i + k]!.i] = { x, y: cy, w: cw, h: ch };
        cy += ch;
      });
      x += cw;
      w -= cw;
    } else {
      const rh = sum / w;
      let cx = x;
      row.forEach((a, k) => {
        const cw = a / rh;
        out[idx[i + k]!.i] = { x: cx, y, w: cw, h: rh };
        cx += cw;
      });
      y += rh;
      h -= rh;
    }
    i = j;
  }
  return out;
}

/** Árvore: composição de muitas partes; área = valor, degrau da escala sequencial = valor relativo ao maior. */
export function drawTreemap(ctx: DrawContext): Plot {
  const { svg: root, width, data, fmt, texts } = ctx;
  const src = data.series[0]!;
  const values = data.categories.map((_, i) => Math.max(0, src.values[i] ?? 0));
  const total = values.reduce((a, b) => a + b, 0);
  const vmax = Math.max(...values.filter((_, i) => i !== ctx.otherIndex), 0);
  const height = ctx.height ?? 280;
  root.setAttribute('viewBox', `0 0 ${num(width)} ${num(height)}`);
  root.setAttribute('height', num(height));
  const rects = squarify(values, 0, 0, width, height);

  const layer = svg('g');
  const labels = svg('g');
  root.append(layer, labels);
  const tiles: (SVGElement | undefined)[] = [];
  rects.forEach((r, i) => {
    if (!r) return;
    const other = i === ctx.otherIndex;
    const cls = other
      ? 'eds-chart-tile-other'
      : seqClass(seqStep(Math.sqrt(values[i]! / (vmax || 1))));
    const tile = svg('rect', {
      class: `eds-chart-tile ${cls}`,
      x: num(r.x),
      y: num(r.y),
      width: num(r.w),
      height: num(r.h),
      rx: 3,
      'data-i': i,
      'data-s': 0,
    });
    layer.append(tile);
    tiles[i] = tile;
    const name = fmt.category(data.categories[i]!, true);
    if (r.w >= 52 && r.h >= 28) {
      const max = Math.max(3, Math.floor((r.w - 12) / 7.4));
      const text = name.length > max ? `${name.slice(0, max - 1)}…` : name;
      labels.append(
        svg(
          'text',
          { class: `eds-chart-cell-text ${cls}`, x: num(r.x + 7), y: num(r.y + 17) },
          text,
        ),
      );
      const value = fmt.value(values[i]!);
      if (r.h >= 44 && estimateWidth(value) + 14 <= r.w)
        labels.append(
          svg(
            'text',
            { class: `eds-chart-cell-text ${cls}`, x: num(r.x + 7), y: num(r.y + 33) },
            value,
          ),
        );
    }
  });

  let active: SVGElement | null = null;
  const share = (i: number) => (total ? values[i]! / total : 0);
  const find = (x: number, y: number) =>
    rects.findIndex((r) => !!r && x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
  const visible = values.map((_, i) => i).filter((i) => rects[i]);
  return {
    height,
    axis: 'x',
    hit(x, y) {
      const i = find(x, y);
      return i < 0 ? null : { i, s: 0 };
    },
    catAt: (x, y) => find(x, y),
    anchor(i) {
      const r = rects[i];
      return r ? { x: r.x + r.w / 2, y: r.y + Math.min(r.h / 2, 24) } : { x: 0, y: 0 };
    },
    setActive(i) {
      const next = i === null ? null : (tiles[i] ?? null);
      // Repor no SVG a cada movimento do ponteiro faria o navegador descartar o clique.
      if (next === active) return;
      active?.removeAttribute('data-active');
      active = next;
      if (active) {
        active.setAttribute('data-active', '');
        active.parentNode?.append(active);
      }
    },
    nav(key, cur) {
      if (!visible.length) return null;
      const pos = cur ? Math.max(0, visible.indexOf(cur.i)) : -1;
      let next: number;
      if (key === 'ArrowRight' || key === 'ArrowDown')
        next = pos < 0 ? 0 : Math.min(visible.length - 1, pos + 1);
      else if (key === 'ArrowLeft' || key === 'ArrowUp') next = pos < 0 ? 0 : Math.max(0, pos - 1);
      else if (key === 'Home') next = 0;
      else if (key === 'End') next = visible.length - 1;
      else return null;
      return { i: visible[next]!, s: 0 };
    },
    tip(i) {
      return {
        title: fmt.category(data.categories[i]!, false),
        rows: [
          {
            label: fmt.value(values[i]!),
            value: fmt.percent(share(i)),
          },
        ],
      };
    },
    status(i) {
      return fill(texts.pointStatusSlice, {
        category: fmt.category(data.categories[i]!, false),
        value: fmt.value(values[i]!),
        share: fmt.percent(share(i)),
      });
    },
    select: (i) => ({
      category: data.categories[i]!,
      categoryIndex: i,
      series: src.name,
      seriesIndex: 0,
      value: values[i]!,
    }),
  };
}
