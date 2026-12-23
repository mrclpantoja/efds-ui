import { seqClass, type DrawContext, type Plot } from './draw';
import { heatScale, heatStep, type HeatScale } from './draw-heatmap';
import { fill } from './messages';
import { num, svg } from './svg';
import type { ChartData, ChartMap, ChartMapRegion } from './types';

/** Uma linha da lista: área do mapa, com ou sem valor, ou categoria que não está no desenho ("Exterior"). */
export interface MapItem {
  name: string;
  value: number | null;
  /** Posição nos dados recebidos; -1 quando a área não veio nos dados. */
  at: number;
  region?: ChartMapRegion;
}

/** Sigla, código ou nome, sem acento nem caixa; aceita também `BR-SP`. */
const fold = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase()
    .replace(/^BR-/, '');

/**
 * Junta dados e desenho, do maior para o menor valor, e no fim as áreas sem dado. A mesma área repetida nos dados:
 * a primeira pinta o mapa e as demais ficam só na lista (somar daria errado quando o valor é uma taxa).
 */
export function mapItems(data: ChartData, map: ChartMap | undefined): MapItem[] {
  const index = new Map<string, ChartMapRegion>();
  for (const r of map?.regions ?? []) {
    index.set(fold(r.id), r);
    if (r.code) index.set(fold(r.code), r);
    index.set(fold(r.name), r);
  }
  const used = new Set<ChartMapRegion>();
  const items = data.categories.map((c, at): MapItem => {
    const region = index.get(fold(c));
    const value = data.series[0]?.values[at] ?? null;
    if (!region) return { name: c, value, at };
    if (used.has(region)) return { name: region.name, value, at };
    used.add(region);
    return { name: region.name, value, at, region };
  });
  for (const region of map?.regions ?? [])
    if (!used.has(region)) items.push({ name: region.name, value: null, at: -1, region });
  return items.sort((a, b) =>
    a.value === null || b.value === null
      ? Number(a.value === null) - Number(b.value === null) ||
        (a.value === null ? a.name.localeCompare(b.name) : 0)
      : b.value - a.value,
  );
}

export interface MapScale {
  stepOf(v: number): { step: number; negative: boolean };
  /** Escala contínua (legenda "Menor … Maior"). */
  heat?: HeatScale;
  /** Grupos do modo `quantile`, com o menor e o maior valor de cada um. */
  ranges?: { step: number; from: number; to: number }[];
}

/** Cor por valor. Com negativos vale sempre a escala divergente, que o `quantile` não sabe representar. */
export function mapScale(
  items: MapItem[],
  mode: 'linear' | 'quantile' | undefined,
  min?: number,
  max?: number,
): MapScale {
  const values = items.map((o) => o.value).filter((v): v is number => v !== null);
  const heat = heatScale(values, min, max);
  if (mode !== 'quantile' || heat.diverging || !values.length)
    return { heat, stepOf: (v) => heatStep(v, heat) };
  const sorted = [...values].sort((a, b) => a - b);
  const distinct = [...new Set(sorted)];
  // Até cinco valores diferentes, um grupo para cada; acima disso, vale a posição do primeiro dos valores iguais,
  // para um empate nunca cair em dois grupos.
  const groupOf = (v: number) =>
    distinct.length <= 5
      ? distinct.indexOf(v)
      : Math.floor((sorted.indexOf(v) * 5) / sorted.length);
  const found = [...new Set(sorted.map(groupOf))];
  const stepFor = (group: number) =>
    found.length === 1 ? 2 : Math.round((found.indexOf(group) * 4) / (found.length - 1));
  return {
    stepOf: (v) => ({ step: stepFor(groupOf(v)), negative: false }),
    ranges: found.map((g) => {
      const members = sorted.filter((v) => groupOf(v) === g);
      return { step: stepFor(g), from: members[0]!, to: members[members.length - 1]! };
    }),
  };
}

/** Hachura das áreas sem dado: nunca uma cor da escala. */
export function voidPattern(id: string): SVGDefsElement {
  return svg(
    'defs',
    {},
    svg(
      'pattern',
      {
        id,
        patternUnits: 'userSpaceOnUse',
        width: 6,
        height: 6,
        patternTransform: 'rotate(45)',
      },
      svg('rect', { class: 'eds-chart-void-bg', width: 6, height: 6 }),
      svg('path', { class: 'eds-chart-void-line', d: 'M0 3H6' }),
    ),
  );
}

/** Mapa de áreas coloridas pelo valor da 1ª série; as demais séries entram na dica e na tabela. */
export function drawMap(ctx: DrawContext): Plot {
  const { svg: root, width, data, fmt, items, texts } = ctx;
  const map = ctx.map!;
  const k = Math.min(width / map.width, (ctx.height ?? 460) / map.height);
  const height = Math.ceil(map.height * k);
  const left = (width - map.width * k) / 2;
  root.setAttribute('viewBox', `0 0 ${num(width)} ${num(height)}`);
  root.setAttribute('height', num(height));
  const sc = mapScale(items, ctx.scale, ctx.min, ctx.max);
  const hatch = `${ctx.uid}-void`;
  root.append(voidPattern(hatch));

  const layer = svg('g', {
    transform: `translate(${num(left)} 0) scale(${Math.round(k * 1e5) / 1e5})`,
  });
  const labels = svg('g');
  root.append(layer, labels);
  const shapes: (SVGElement | undefined)[] = [];
  items.forEach((o, i) => {
    const r = o.region;
    if (!r) return;
    const step = o.value === null ? null : sc.stepOf(o.value);
    const cls = step ? seqClass(step.step, step.negative) : '';
    const shape = svg('path', {
      class: `eds-chart-region ${cls || 'eds-chart-region-empty'}`,
      d: r.d,
      fill: step ? undefined : `url(#${hatch})`,
      'vector-effect': 'non-scaling-stroke',
      'data-i': i,
      'data-s': 0,
    });
    layer.append(shape);
    shapes[i] = shape;
    // A sigla vai dentro quando cabe; senão no mar, ao lado; com o mapa pequeno, só na lista.
    const inside = r.r * k >= 9.5;
    if (!inside && (!r.out || k < 0.4)) return;
    const [x, y] = inside ? [r.x, r.y] : r.out!;
    labels.append(
      svg(
        'text',
        {
          class: !inside
            ? 'eds-chart-tick'
            : step
              ? `eds-chart-cell-text ${cls}`
              : 'eds-chart-void-text',
          x: num(left + x * k),
          y: num(y * k),
          'text-anchor': inside ? 'middle' : 'start',
          'dominant-baseline': 'central',
        },
        r.id,
      ),
    );
  });

  let active: SVGElement | null = null;
  const indexOf = (target: Element | null) =>
    target?.hasAttribute('data-i') ? Number(target.getAttribute('data-i')) : -1;
  const valueOf = (v: number | null) => (v === null ? texts.mapNoData : fmt.value(v));
  return {
    height,
    axis: 'x',
    hit(_x, _y, target) {
      const i = indexOf(target);
      return i < 0 ? null : { i, s: 0 };
    },
    catAt: () => -1,
    anchor(i) {
      const r = items[i]?.region;
      return r ? { x: left + r.x * k, y: r.y * k } : { x: 0, y: height };
    },
    setActive(i) {
      const next = i === null ? null : (shapes[i] ?? null);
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
      const last = items.length - 1;
      let i: number;
      if (key === 'ArrowRight' || key === 'ArrowDown') i = cur ? Math.min(last, cur.i + 1) : 0;
      else if (key === 'ArrowLeft' || key === 'ArrowUp') i = cur ? Math.max(0, cur.i - 1) : 0;
      else if (key === 'Home') i = 0;
      else if (key === 'End') i = last;
      else return null;
      return { i, s: 0 };
    },
    tip(i) {
      const o = items[i]!;
      return {
        title: o.name,
        rows: data.series.map((s) => ({
          label: s.name,
          value: valueOf(o.at < 0 ? null : (s.values[o.at] ?? null)),
        })),
      };
    },
    status(i) {
      const o = items[i]!;
      const value = data.series
        .map((s, k2) => {
          const v = valueOf(o.at < 0 ? null : (s.values[o.at] ?? null));
          return k2 ? `${s.name} ${v}` : v;
        })
        .join(', ');
      return fill(texts.pointStatus, { category: o.name, value });
    },
    select(i) {
      const o = items[i]!;
      return {
        category: o.at < 0 ? (o.region?.id ?? o.name) : data.categories[o.at]!,
        categoryIndex: o.at,
        series: data.series[0]!.name,
        seriesIndex: 0,
        value: o.value,
      };
    },
  };
}
