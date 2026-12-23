import type { MapItem } from './draw-map';
import { currentBand, gaugeRange } from './draw-gauge';
import { funnelValues } from './draw-funnel';
import { scatterOrder } from './draw-scatter';
import { signed, waterfallSteps } from './draw-waterfall';
import type { Formatter } from './format';
import { fill } from './messages';
import type { ChartData, ChartMap, ChartOptions, ChartTexts } from './types';

/** Tudo de que os resumos e tabelas dos tipos novos precisam. */
export interface KindEnv {
  opts: ChartOptions;
  data: ChartData;
  fmt: Formatter;
  xfmt: Formatter;
  texts: ChartTexts;
  map?: ChartMap;
  /** Mapa: áreas na ordem da lista. */
  items: MapItem[];
}

export interface TableCell {
  text: string;
  /** Valor numérico (vai em `data-value` e alinha à direita). */
  value?: number | null;
  num?: boolean;
}

export interface TableModel {
  head: { text: string; num?: boolean; attrs?: Record<string, string> }[];
  rows: { th: string; cells: TableCell[]; attrs?: Record<string, string> }[];
}

const num = (text: string, value: number | null): TableCell => ({ text, value, num: true });

/** Resumo falado dos tipos que não seguem o texto genérico. */
export function summaryFor(env: KindEnv, type: string, title: string): string | null {
  const { opts, data, fmt, xfmt, texts } = env;
  if (opts.type === 'scatter') {
    const pts = scatterOrder({ data });
    const xs = pts.map((o) => o.p.x);
    const ys = pts.map((o) => o.p.y);
    const ns = data.series.length;
    return fill(texts.summaryScatter, {
      type,
      title,
      series: fill(ns === 1 ? texts.seriesOne : texts.seriesMany, { n: ns }),
      points: fill(pts.length === 1 ? texts.pointsOne : texts.pointsMany, { n: pts.length }),
      xLabel: opts.xLabel || texts.axisX,
      xMin: xfmt.value(Math.min(...xs)),
      xMax: xfmt.value(Math.max(...xs)),
      yLabel: opts.yLabel || texts.axisY,
      yMin: fmt.value(Math.min(...ys)),
      yMax: fmt.value(Math.max(...ys)),
    });
  }
  if (opts.type === 'gauge') {
    const value = data.series[0]?.values[0] ?? 0;
    const bands = opts.bands ?? [];
    const [lo, hi] = gaugeRange(opts.min, opts.max, bands);
    const parts = [
      fill(texts.summaryGauge, {
        type,
        title,
        value: fmt.value(value),
        min: fmt.value(lo),
        max: fmt.value(hi),
      }),
    ];
    const band = currentBand(bands, value);
    if (band) parts.push(fill(texts.gaugeBand, { band: band.label }));
    if (opts.target !== undefined)
      parts.push(fill(texts.gaugeTarget, { value: fmt.value(opts.target) }));
    return parts.join(' ');
  }
  if (opts.type === 'funnel') {
    const v = funnelValues({ data });
    const first = v[0] ?? 0;
    const last = v[v.length - 1] ?? 0;
    let text = fill(texts.summaryFunnel, {
      type,
      title,
      count: v.length,
      first: fmt.value(first),
      last: fmt.value(last),
      share: fmt.percent(first ? last / first : 0),
    });
    let worst = -1;
    let at = -1;
    for (let i = 1; i < v.length; i++) {
      const loss = v[i - 1]! ? 1 - v[i]! / v[i - 1]! : 0;
      if (loss > worst) {
        worst = loss;
        at = i;
      }
    }
    if (at > 0 && worst > 0)
      text += ` ${fill(texts.funnelLoss, {
        from: fmt.category(data.categories[at - 1]!, false),
        to: fmt.category(data.categories[at]!, false),
        loss: fmt.percent(worst),
      })}`;
    return text;
  }
  if (opts.type === 'waterfall') {
    const steps = waterfallSteps(data.series[0]?.values ?? [], opts.totals ?? []);
    const up = steps.filter((s) => s.kind === 'up').reduce((a, s) => a + s.change, 0);
    const down = steps.filter((s) => s.kind === 'down').reduce((a, s) => a + s.change, 0);
    const first = steps[0];
    return fill(texts.summaryWaterfall, {
      type,
      title,
      count: steps.length,
      start: fmt.value(first?.kind === 'total' ? first.to : 0),
      end: fmt.value(steps[steps.length - 1]?.balance ?? 0),
      up: fmt.value(up),
      down: fmt.value(-down),
    });
  }
  if (opts.type === 'map') {
    const known = env.items.filter((o) => o.value !== null);
    const top = known[0];
    const last = known[known.length - 1];
    if (!top || !last) return `${type}: ${title}. ${texts.noData}`;
    return fill(texts.summaryMap, {
      type,
      title,
      count: known.length,
      total: env.items.length,
      regions: env.map?.labelMany ?? texts.categoryHeader.toLowerCase(),
      max: fmt.value(top.value!),
      maxAt: top.name,
      min: fmt.value(last.value!),
      minAt: last.name,
    });
  }
  return null;
}

/** Tabela dos tipos que não são "categorias × séries" nem partes de um todo. */
export function tableFor(env: KindEnv): TableModel | null {
  const { opts, data, fmt, xfmt, texts } = env;
  if (opts.type === 'scatter') {
    const hasSize = data.series.some((s) => (s.points ?? []).some((p) => p.size !== undefined));
    const rows: TableModel['rows'] = [];
    data.series.forEach((ser) =>
      (ser.points ?? []).forEach((p, k) =>
        rows.push({
          th: p.label ?? fill(texts.pointName, { n: k + 1 }),
          cells: [
            { text: ser.name },
            num(xfmt.value(p.x), p.x),
            num(fmt.value(p.y), p.y),
            ...(hasSize
              ? [p.size === undefined ? num('—', null) : num(fmt.value(p.size), p.size)]
              : []),
          ],
        }),
      ),
    );
    return {
      head: [
        { text: texts.pointHeader },
        { text: texts.seriesHeader },
        { text: opts.xLabel || texts.axisX, num: true },
        { text: opts.yLabel || texts.axisY, num: true },
        ...(hasSize ? [{ text: texts.sizeLabel, num: true }] : []),
      ],
      rows,
    };
  }
  if (opts.type === 'gauge') {
    const value = data.series[0]?.values[0] ?? 0;
    const bands = opts.bands ?? [];
    const band = currentBand(bands, value);
    const cells = [num(fmt.value(value), value)];
    const head: TableModel['head'] = [
      { text: texts.categoryHeader },
      { text: texts.valueHeader, num: true },
    ];
    if (opts.target !== undefined) {
      head.push({ text: texts.gaugeTargetLabel, num: true });
      cells.push(num(fmt.value(opts.target), opts.target));
    }
    if (bands.length) {
      head.push({ text: texts.gaugeBandLabel });
      cells.push({ text: band?.label ?? '—' });
    }
    return { head, rows: [{ th: data.categories[0] ?? data.series[0]!.name, cells }] };
  }
  if (opts.type === 'funnel') {
    const v = funnelValues({ data });
    const first = v[0] ?? 0;
    return {
      head: [
        { text: texts.categoryHeader },
        { text: texts.valueHeader, num: true },
        { text: texts.funnelStart, num: true },
        { text: texts.funnelPrev, num: true },
      ],
      rows: data.categories.map((c, i) => ({
        th: fmt.category(c, false),
        cells: [
          num(fmt.value(v[i]!), v[i]!),
          num(fmt.percent(first ? v[i]! / first : 0), first ? v[i]! / first : 0),
          i === 0
            ? num('—', null)
            : num(fmt.percent(v[i - 1] ? v[i]! / v[i - 1]! : 0), v[i - 1] ? v[i]! / v[i - 1]! : 0),
        ],
      })),
    };
  }
  if (opts.type === 'waterfall') {
    const steps = waterfallSteps(data.series[0]?.values ?? [], opts.totals ?? []);
    return {
      head: [
        { text: texts.categoryHeader },
        { text: texts.waterfallChange, num: true },
        { text: texts.waterfallBalance, num: true },
      ],
      rows: data.categories.map((c, i) => ({
        th: fmt.category(c, false),
        cells: [
          num(signed(steps[i]!, fmt.value), steps[i]!.change),
          num(fmt.value(steps[i]!.balance), steps[i]!.balance),
        ],
        attrs: steps[i]!.kind === 'total' ? { 'data-eds-total': '' } : undefined,
      })),
    };
  }
  if (opts.type === 'map') {
    return {
      head: [
        { text: env.map?.label ?? texts.categoryHeader },
        ...data.series.map((s) => ({ text: s.name, num: true })),
      ],
      rows: env.items.map((o) => ({
        th: o.name,
        cells: data.series.map((s) => {
          const v = o.at < 0 ? null : (s.values[o.at] ?? null);
          return num(v === null ? texts.mapNoData : fmt.value(v), v);
        }),
      })),
    };
  }
  return null;
}
