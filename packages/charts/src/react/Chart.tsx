import { forwardRef, useEffect, useImperativeHandle, useRef, type HTMLAttributes } from 'react';
import { createChart } from '../chart';
import type {
  CategoryFormat,
  ChartData,
  ChartInstance,
  ChartOptions,
  ChartSeries,
  ChartTableMode,
  ChartTexts,
} from '../types';

export interface ChartBaseProps extends Omit<HTMLAttributes<HTMLElement>, 'title' | 'children'> {
  /** Nome do gráfico (obrigatório: nomeia a figura para leitor de tela). */
  title: string;
  description?: string;
  /** Dados completos; ou use `categories` + `series`. */
  data?: ChartData;
  categories?: string[];
  series?: ChartSeries[];
  /** Opções de `Intl.NumberFormat` (moeda, percentual, casas). */
  format?: Intl.NumberFormatOptions;
  locale?: string;
  categoryFormat?: CategoryFormat;
  height?: number;
  /** Largura fixa em px; sem isto o gráfico acompanha o contêiner. */
  width?: number;
  /** `button` (padrão): "Ver dados em tabela"; `hidden`: só leitor de tela; `none`: sem tabela. */
  table?: ChartTableMode;
  /** Texturas e tracejados por série o tempo todo. */
  patterns?: boolean;
  min?: number;
  max?: number;
  texts?: Partial<ChartTexts>;
}

type Internal = ChartBaseProps & {
  type: ChartOptions['type'];
  orientation?: ChartOptions['orientation'];
  stacked?: boolean;
  valueLabels?: boolean;
};

export const ChartBase = forwardRef<HTMLElement, Internal>(function ChartBase(props, ref) {
  const {
    type,
    title,
    description,
    data,
    categories,
    series,
    format,
    locale,
    categoryFormat,
    height,
    width,
    table,
    patterns,
    min,
    max,
    texts,
    orientation,
    stacked,
    valueLabels,
    ...rest
  } = props;
  const elRef = useRef<HTMLElement>(null);
  const chartRef = useRef<ChartInstance | null>(null);
  useImperativeHandle(ref, () => elRef.current as HTMLElement);

  const resolved: ChartData = data ?? { categories: categories ?? [], series: series ?? [] };
  const options: Omit<ChartOptions, 'data'> = {
    type,
    title,
    description,
    format,
    locale,
    categoryFormat,
    height,
    width,
    table,
    patterns,
    min,
    max,
    texts,
    orientation,
    stacked,
    valueLabels,
  };
  // Reconstrói só quando o conteúdo muda (literais novos a cada render não contam).
  const signature = JSON.stringify([resolved, options]);

  useEffect(() => {
    const el = elRef.current;
    if (!el) return;
    if (!chartRef.current) chartRef.current = createChart(el, { ...options, data: resolved });
    else chartRef.current.update(resolved, options);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  useEffect(
    () => () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    },
    [],
  );

  return <figure ref={elRef} {...rest} />;
});
