import { fill } from './messages';
import { seriesClass, type DrawContext, type Plot } from './draw';
import { estimateWidth, num, svg } from './svg';

/** Etapas do funil: valores não negativos, na ordem das categorias. */
export function funnelValues(ctx: Pick<DrawContext, 'data'>): number[] {
  return (ctx.data.series[0]?.values ?? []).map((v) => Math.max(0, v ?? 0));
}

/** Funil: uma faixa por etapa, largura proporcional ao valor; conversão do início e da etapa anterior. */
export function drawFunnel(ctx: DrawContext): Plot {
  const { svg: root, width, data, fmt, texts } = ctx;
  const values = funnelValues(ctx);
  const n = values.length;
  const vmax = Math.max(...values, 0);
  const first = values[0] ?? 0;
  const labels = data.categories.map((c) => fmt.category(c, true));
  const caption = (i: number) => {
    const v = values[i]!;
    return `${fmt.value(v)} · ${fmt.percent(first ? v / first : 0)}`;
  };
  const narrow = width < 420;
  const labelW = narrow
    ? 0
    : Math.min(Math.max(...labels.map((l) => estimateWidth(l))) + 12, width * 0.3);
  const valW = narrow ? 0 : Math.max(...values.map((_, i) => estimateWidth(caption(i)))) + 12;
  const rowH = narrow ? 56 : 40;
  const top = 4;
  const height = top * 2 + n * rowH;
  const ax0 = labelW;
  const aw = Math.max(40, width - labelW - valW);
  const cx = ax0 + aw / 2;
  root.setAttribute('viewBox', `0 0 ${num(width)} ${num(height)}`);
  root.setAttribute('height', num(height));

  const wOf = (v: number) => Math.max(2, vmax ? (v / vmax) * aw : 2);
  const stages: SVGElement[] = [];
  const edge: number[] = [];
  const layer = svg('g');
  root.append(layer);
  values.forEach((v, i) => {
    const y0 = top + i * rowH + (narrow ? 20 : 0);
    const y1 = top + (i + 1) * rowH - 4;
    const wt = wOf(v);
    const wb = i < n - 1 ? wOf(values[i + 1]!) : wt;
    edge[i] = cx + wt / 2;
    const d = `M${num(cx - wt / 2)} ${num(y0)}L${num(cx + wt / 2)} ${num(y0)}L${num(cx + wb / 2)} ${num(y1)}L${num(cx - wb / 2)} ${num(y1)}Z`;
    const stage = svg('path', {
      class: `eds-chart-funnel-stage ${seriesClass(0)}`,
      d,
      'data-i': i,
      'data-s': 0,
    });
    layer.append(stage);
    stages.push(stage);
    const mid = top + i * rowH + (narrow ? 8 : rowH / 2 - 2);
    const lbl = labels[i]!;
    if (narrow) {
      const max = Math.floor((width * 0.55) / 7.4);
      layer.append(
        svg(
          'text',
          { class: 'eds-chart-tick', x: 0, y: num(mid + 4), 'text-anchor': 'start' },
          lbl.length > max ? `${lbl.slice(0, max - 1)}…` : lbl,
        ),
        svg(
          'text',
          { class: 'eds-chart-value-label', x: num(width), y: num(mid + 4), 'text-anchor': 'end' },
          caption(i),
        ),
      );
    } else {
      const max = Math.max(4, Math.floor((labelW - 12) / 7.4));
      const label = svg(
        'text',
        {
          class: 'eds-chart-tick',
          x: num(labelW - 8),
          y: num(mid),
          'text-anchor': 'end',
          'dominant-baseline': 'central',
        },
        lbl.length > max ? `${lbl.slice(0, max - 1)}…` : lbl,
      );
      if (lbl.length > max) label.append(svg('title', {}, lbl));
      layer.append(
        label,
        svg(
          'text',
          {
            class: 'eds-chart-value-label',
            x: num(width - valW + 8),
            y: num(mid),
            'text-anchor': 'start',
            'dominant-baseline': 'central',
          },
          caption(i),
        ),
      );
    }
  });

  let active: SVGElement | null = null;
  const share = (i: number) => (first ? values[i]! / first : 0);
  return {
    height,
    axis: 'y',
    catAt(_x, y) {
      const i = Math.floor((y - top) / rowH);
      return i >= 0 && i < n ? i : -1;
    },
    anchor(i) {
      return { x: Math.max(edge[i] ?? cx, cx), y: top + i * rowH + rowH / 2 };
    },
    setActive(i) {
      active?.removeAttribute('data-active');
      active = i === null ? null : (stages[i] ?? null);
      active?.setAttribute('data-active', '');
    },
    tip(i) {
      const rows = [
        { label: data.series[0]!.name, value: fmt.value(values[i]!), series: 0 },
        { label: texts.funnelStart, value: fmt.percent(share(i)) },
      ];
      if (i > 0)
        rows.push({
          label: texts.funnelPrev,
          value: fmt.percent(values[i - 1] ? values[i]! / values[i - 1]! : 0),
        });
      return { title: fmt.category(data.categories[i]!, false), rows };
    },
    status(i) {
      return fill(texts.pointStatusSlice, {
        category: fmt.category(data.categories[i]!, false),
        value: fmt.value(values[i]!),
        share: fmt.percent(share(i)),
      });
    },
    select(i) {
      return {
        category: data.categories[i]!,
        categoryIndex: i,
        series: data.series[0]!.name,
        seriesIndex: 0,
        value: values[i]!,
      };
    },
  };
}
