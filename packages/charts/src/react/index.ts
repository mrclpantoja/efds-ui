import { createElement, forwardRef } from 'react';
import { ChartBase, type ChartBaseProps } from './Chart';
import type {
  ChartBand,
  ChartMap,
  ChartOrientation,
  ChartReferenceLine,
  ChartScale,
} from '../types';

export type { ChartBaseProps };
export type {
  CategoryFormat,
  ChartBand,
  ChartData,
  ChartMap,
  ChartMapRegion,
  ChartPoint,
  ChartReferenceLine,
  ChartScale,
  ChartSelectDetail,
  ChartSeries,
  ChartTableMode,
  ChartTexts,
} from '../types';

interface WithReferences {
  /** Linhas tracejadas com rótulo (meta, limite); entram no resumo falado. */
  referenceLines?: ChartReferenceLine[];
}

export interface BarChartProps extends ChartBaseProps, WithReferences {
  /** `horizontal` põe as categorias no eixo vertical. */
  orientation?: ChartOrientation;
  /** Empilha as séries; `'percent'` empilha até 100%. */
  stacked?: boolean | 'percent';
  /** Escreve o valor sobre cada barra. */
  valueLabels?: boolean;
}
export type LineChartProps = ChartBaseProps & WithReferences;
export interface AreaChartProps extends ChartBaseProps, WithReferences {
  stacked?: boolean | 'percent';
}
export type DonutChartProps = ChartBaseProps;
export type PieChartProps = ChartBaseProps;
/** Séries com `kind: 'bar' | 'line'` (padrão `bar`) sobre um só eixo de valores. */
export type ComboChartProps = ChartBaseProps & WithReferences;
/** Séries com `points: { x, y, size?, label? }[]`; com `size`, bolhas. */
export interface ScatterChartProps extends Omit<ChartBaseProps, 'categories'> {
  categories?: string[];
  /** Formato do eixo x (padrão: `format`). */
  xFormat?: Intl.NumberFormatOptions;
  xLabel?: string;
  yLabel?: string;
}
/** 3 a 8 critérios (`categories`) e até 3 séries. */
export type RadarChartProps = ChartBaseProps;
export type FunnelChartProps = ChartBaseProps;
export type HeatmapProps = ChartBaseProps;
export type TreemapChartProps = ChartBaseProps;
/** `categories` com a sigla, o código ou o nome de cada área; a 1ª série dá a cor. */
export interface MapChartProps extends ChartBaseProps {
  /** O desenho: `import { brazilMap } from '@efds-ui/charts/maps/br'`. */
  map: ChartMap;
  /** `linear` (padrão): faixas iguais de valor; `quantile`: grupos com o mesmo número de áreas. */
  scale?: ChartScale;
  /** Lista das áreas ao lado, da maior para a menor (padrão `true`). */
  list?: boolean;
}
export interface WaterfallChartProps extends ChartBaseProps {
  /** Índices das categorias que são saldo (inicial, final, parcial). */
  totals?: number[];
}
export interface GaugeChartProps extends Omit<
  ChartBaseProps,
  'data' | 'series' | 'categories' | 'table'
> {
  value: number;
  /** Nome do valor (padrão: `title`). */
  name?: string;
  target?: number;
  bands?: ChartBand[];
  table?: ChartBaseProps['table'];
}
export interface SparklineProps extends Omit<
  ChartBaseProps,
  'data' | 'series' | 'categories' | 'description' | 'min' | 'max' | 'table' | 'onSelect'
> {
  values: (number | null)[];
  /** Nome da série (ex.: "Pedidos"). */
  name?: string;
  categories?: string[];
}

export const BarChart = forwardRef<HTMLElement, BarChartProps>(function BarChart(props, ref) {
  return createElement(ChartBase, { ...props, type: 'bar', ref });
});
export const LineChart = forwardRef<HTMLElement, LineChartProps>(function LineChart(props, ref) {
  return createElement(ChartBase, { ...props, type: 'line', ref });
});
export const AreaChart = forwardRef<HTMLElement, AreaChartProps>(function AreaChart(props, ref) {
  return createElement(ChartBase, { ...props, type: 'area', ref });
});
export const DonutChart = forwardRef<HTMLElement, DonutChartProps>(function DonutChart(props, ref) {
  return createElement(ChartBase, { ...props, type: 'donut', ref });
});
export const PieChart = forwardRef<HTMLElement, PieChartProps>(function PieChart(props, ref) {
  return createElement(ChartBase, { ...props, type: 'pie', ref });
});
export const ComboChart = forwardRef<HTMLElement, ComboChartProps>(function ComboChart(props, ref) {
  return createElement(ChartBase, { ...props, type: 'combo', ref });
});
export const ScatterChart = forwardRef<HTMLElement, ScatterChartProps>(
  function ScatterChart(props, ref) {
    return createElement(ChartBase, { ...props, type: 'scatter', ref });
  },
);
export const RadarChart = forwardRef<HTMLElement, RadarChartProps>(function RadarChart(props, ref) {
  return createElement(ChartBase, { ...props, type: 'radar', ref });
});
export const FunnelChart = forwardRef<HTMLElement, FunnelChartProps>(
  function FunnelChart(props, ref) {
    return createElement(ChartBase, { ...props, type: 'funnel', ref });
  },
);
export const WaterfallChart = forwardRef<HTMLElement, WaterfallChartProps>(
  function WaterfallChart(props, ref) {
    return createElement(ChartBase, { ...props, type: 'waterfall', ref });
  },
);
export const Heatmap = forwardRef<HTMLElement, HeatmapProps>(function Heatmap(props, ref) {
  return createElement(ChartBase, { ...props, type: 'heatmap', ref });
});
export const TreemapChart = forwardRef<HTMLElement, TreemapChartProps>(
  function TreemapChart(props, ref) {
    return createElement(ChartBase, { ...props, type: 'treemap', ref });
  },
);
export const MapChart = forwardRef<HTMLElement, MapChartProps>(function MapChart(props, ref) {
  return createElement(ChartBase, { ...props, type: 'map', ref });
});
export const GaugeChart = forwardRef<HTMLElement, GaugeChartProps>(function GaugeChart(
  { value, name, ...rest },
  ref,
) {
  const label = name ?? rest.title;
  return createElement(ChartBase, {
    ...rest,
    type: 'gauge',
    categories: [label],
    series: [{ name: label, values: [value] }],
    ref,
  });
});
export const Sparkline = forwardRef<HTMLElement, SparklineProps>(function Sparkline(
  { values, name, categories, ...rest },
  ref,
) {
  const cats = categories ?? values.map((_, i) => String(i + 1));
  return createElement(ChartBase, {
    ...rest,
    type: 'sparkline',
    categories: cats,
    series: [{ name: name ?? rest.title, values }],
    ref,
  });
});
