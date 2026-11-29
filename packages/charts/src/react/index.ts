import { createElement, forwardRef } from 'react';
import { ChartBase, type ChartBaseProps } from './Chart';
import type { ChartOrientation } from '../types';

export type { ChartBaseProps };
export type { ChartData, ChartSeries, ChartTexts, ChartTableMode, CategoryFormat } from '../types';

export interface BarChartProps extends ChartBaseProps {
  /** `horizontal` põe as categorias no eixo vertical. */
  orientation?: ChartOrientation;
  /** Empilha as séries. */
  stacked?: boolean;
  /** Escreve o valor sobre cada barra. */
  valueLabels?: boolean;
}
export type LineChartProps = ChartBaseProps;
export interface AreaChartProps extends ChartBaseProps {
  stacked?: boolean;
}
export type DonutChartProps = ChartBaseProps;
export interface SparklineProps extends Omit<
  ChartBaseProps,
  'data' | 'series' | 'categories' | 'description' | 'min' | 'max' | 'table'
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
