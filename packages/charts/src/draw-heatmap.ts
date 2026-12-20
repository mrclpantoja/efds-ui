import { fill } from './messages';
import { labelStep, seqClass, seqStep, type DrawContext, type Plot } from './draw';
import { estimateWidth, num, svg } from './svg';

export interface HeatScale {
  /** Há valores negativos: escala divergente (`--eds-chart-seq-neg` para os negativos). */
  diverging: boolean;
  min: number;
  max: number;
  /** Maior valor negativo em módulo (só no divergente). */
  negMax: number;
}

/** Limites da escala sequencial a partir de todos os valores. */
export function heatScale(values: (number | null)[], min?: number, max?: number): HeatScale {
  const nums = values.filter((v): v is number => v !== null);
  const lo = min ?? Math.min(...nums, Infinity);
  const hi = max ?? Math.max(...nums, -Infinity);
  const negMax = Math.max(0, ...nums.filter((v) => v < 0).map((v) => -v));
  return {
    diverging: negMax > 0,
    min: Number.isFinite(lo) ? lo : 0,
    max: Number.isFinite(hi) ? hi : 0,
    negMax,
  };
}

/** Degrau (0–4) e sinal de um valor na escala. */
export function heatStep(v: number, sc: HeatScale): { step: number; negative: boolean } {
  if (sc.diverging) {
    const negative = v < 0;
    const t = negative ? -v / (sc.negMax || 1) : v / (sc.max || 1);
    return { step: seqStep(t >= 1 ? 0.999 : t), negative };
  }
  const span = sc.max - sc.min;
  const t = span > 0 ? (v - sc.min) / span : 0.5;
  return { step: seqStep(t >= 1 ? 0.999 : t), negative: false };
}

/** Mapa de calor: colunas = categorias, linhas = séries; escala de um matiz com o valor escrito quando cabe. */
export function drawHeatmap(ctx: DrawContext): Plot {
  const { svg: root, width, data, fmt } = ctx;
  const n = data.categories.length;
  const m = data.series.length;
  const sc = heatScale(
    data.series.flatMap((s) => s.values),
    ctx.min,
    ctx.max,
  );
  const colLabels = data.categories.map((c) => fmt.category(c, true));
  const labelW = Math.min(
    Math.max(...data.series.map((s) => estimateWidth(s.name))) + 12,
    width * 0.3,
    120,
  );
  const rowH = m > 12 ? 22 : 28;
  const top = 4;
  const bottom = 26;
  const height = top + m * rowH + bottom;
  const left = labelW;
  const iw = Math.max(1, width - left - 4);
  const cw = iw / Math.max(1, n);
  const gap = cw < 8 ? 1 : 2;
  root.setAttribute('viewBox', `0 0 ${num(width)} ${num(height)}`);
  root.setAttribute('height', num(height));

  const maxChars = Math.max(4, Math.floor((labelW - 12) / 7.4));
  data.series.forEach((s, r) => {
    const text = s.name.length > maxChars ? `${s.name.slice(0, maxChars - 1)}…` : s.name;
    const el = svg(
      'text',
      {
        class: 'eds-chart-tick',
        x: left - 8,
        y: num(top + r * rowH + rowH / 2),
        'text-anchor': 'end',
        'dominant-baseline': 'central',
      },
      text,
    );
    if (text !== s.name) el.append(svg('title', {}, s.name));
    root.append(el);
  });
  const step = labelStep(colLabels, cw, 12, false);
  colLabels.forEach((label, i) => {
    if (i % step) return;
    root.append(
      svg(
        'text',
        {
          class: 'eds-chart-tick',
          x: num(left + cw * (i + 0.5)),
          y: top + m * rowH + 18,
          'text-anchor': 'middle',
        },
        label,
      ),
    );
  });

  const layer = svg('g');
  const textLayer = svg('g');
  root.append(layer, textLayer);
  const cells: SVGElement[][] = data.series.map(() => []);
  data.series.forEach((s, r) => {
    for (let i = 0; i < n; i++) {
      const v = s.values[i] ?? null;
      const x = left + cw * i + gap / 2;
      const y = top + r * rowH + gap / 2;
      const w = Math.max(1, cw - gap);
      const h = rowH - gap;
      if (v === null) {
        const empty = svg('rect', {
          class: 'eds-chart-cell eds-chart-cell-empty',
          x: num(x),
          y: num(y),
          width: num(w),
          height: num(h),
          rx: 3,
          'data-i': i,
          'data-s': r,
        });
        layer.append(empty);
        cells[r]![i] = empty;
        continue;
      }
      const { step: k, negative } = heatStep(v, sc);
      const cls = seqClass(k, negative);
      const cell = svg('rect', {
        class: `eds-chart-cell ${cls}`,
        x: num(x),
        y: num(y),
        width: num(w),
        height: num(h),
        rx: 3,
        'data-i': i,
        'data-s': r,
      });
      layer.append(cell);
      cells[r]![i] = cell;
      const text = fmt.value(v);
      if (estimateWidth(text) + 6 <= w && h >= 18)
        textLayer.append(
          svg(
            'text',
            {
              class: `eds-chart-cell-text ${cls}`,
              x: num(x + w / 2),
              y: num(y + h / 2),
              'text-anchor': 'middle',
              'dominant-baseline': 'central',
            },
            text,
          ),
        );
    }
  });

  let active: SVGElement | null = null;
  const at = (x: number, y: number) => {
    const i = Math.floor((x - left) / cw);
    const s = Math.floor((y - top) / rowH);
    return i >= 0 && i < n && s >= 0 && s < m ? { i, s } : null;
  };
  return {
    height,
    axis: 'x',
    hit: (x, y) => at(x, y),
    catAt: (x, y) => at(x, y)?.i ?? -1,
    anchor: (i, s) => ({ x: left + cw * (i + 0.5), y: top + s * rowH }),
    setActive(i, s) {
      const next = i === null || s === null ? null : (cells[s]?.[i] ?? null);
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
      let { i, s } = cur ?? { i: 0, s: 0 };
      if (!cur && key.startsWith('Arrow')) return { i: 0, s: 0 };
      if (key === 'ArrowRight') i = Math.min(n - 1, i + 1);
      else if (key === 'ArrowLeft') i = Math.max(0, i - 1);
      else if (key === 'ArrowDown') s = Math.min(m - 1, s + 1);
      else if (key === 'ArrowUp') s = Math.max(0, s - 1);
      else if (key === 'Home') i = 0;
      else if (key === 'End') i = n - 1;
      else return null;
      return { i, s };
    },
    tip(i, s) {
      const v = data.series[s]!.values[i] ?? null;
      return {
        title: fmt.category(data.categories[i]!, false),
        rows: [{ label: data.series[s]!.name, value: v === null ? '—' : fmt.value(v) }],
      };
    },
    status(i, s) {
      const v = data.series[s]!.values[i] ?? null;
      return fill(ctx.texts.pointStatusSeries, {
        category: fmt.category(data.categories[i]!, false),
        series: data.series[s]!.name,
        value: v === null ? '—' : fmt.value(v),
      });
    },
    select: (i, s) => ({
      category: data.categories[i]!,
      categoryIndex: i,
      series: data.series[s]!.name,
      seriesIndex: s,
      value: data.series[s]!.values[i] ?? null,
    }),
  };
}
