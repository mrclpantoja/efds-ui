export type ChartType = 'bar' | 'line' | 'area' | 'donut' | 'sparkline';
export type ChartOrientation = 'vertical' | 'horizontal';
/** `text`: rótulo como veio. `date`: ISO `2026-03-15` → "15 de mar."; `month`: ISO → "mar. de 2026". */
export type CategoryFormat = 'text' | 'date' | 'month';
/** `button`: tabela escondida atrás do botão "Ver dados em tabela". `hidden`: só para leitor de tela. `none`: sem tabela. */
export type ChartTableMode = 'button' | 'hidden' | 'none';

export interface ChartSeries {
  name: string;
  /** Um valor por categoria; `null` = sem dado (a linha se interrompe). */
  values: (number | null)[];
}

export interface ChartData {
  categories: string[];
  series: ChartSeries[];
}

export interface ChartOptions {
  type: ChartType;
  data: ChartData;
  title?: string;
  description?: string;
  /** Barra: `horizontal` põe as categorias no eixo vertical. */
  orientation?: ChartOrientation;
  /** Barra e área: empilha as séries. */
  stacked?: boolean;
  /** Padrão `pt-BR` (ou o de `configure`). */
  locale?: string;
  /** Opções de `Intl.NumberFormat` para os valores (ex.: moeda). */
  format?: Intl.NumberFormatOptions;
  categoryFormat?: CategoryFormat;
  /** Altura do gráfico em px (padrão por tipo). Sparkline: 32. */
  height?: number;
  /** Largura fixa em px; sem isto o gráfico acompanha o contêiner. Sparkline: 120. */
  width?: number;
  table?: ChartTableMode;
  /** Escreve o valor sobre cada barra. */
  valueLabels?: boolean;
  /** Texturas e tracejados por série o tempo todo (já valem em forced-colors e prefers-contrast). */
  patterns?: boolean;
  /** Limites do eixo de valores (padrão: automático). */
  min?: number;
  max?: number;
  texts?: Partial<ChartTexts>;
}

export interface ChartTexts {
  showTable: string;
  hideTable: string;
  /** `{title}`. */
  tableCaption: string;
  categoryHeader: string;
  valueHeader: string;
  shareHeader: string;
  total: string;
  other: string;
  noData: string;
  /** Rótulo do grupo focável. */
  keyboardHint: string;
  typeBar: string;
  typeLine: string;
  typeArea: string;
  typeDonut: string;
  typeSparkline: string;
  seriesOne: string;
  seriesMany: string;
  categoriesOne: string;
  categoriesMany: string;
  /** `{type}`, `{title}`, `{series}`, `{categories}`, `{max}`, `{maxAt}`, `{min}`, `{minAt}`. */
  summary: string;
  /** `{type}`, `{title}`, `{count}`, `{top}`, `{topValue}`, `{share}`, `{total}`. */
  summaryDonut: string;
  /** `{type}`, `{title}`, `{first}`, `{last}`, `{min}`, `{max}`. */
  summarySparkline: string;
  /** `{category}`, `{value}`. */
  pointStatus: string;
  /** `{category}`, `{series}`, `{value}`. */
  pointStatusSeries: string;
  /** `{category}`, `{value}`, `{share}`. */
  pointStatusSlice: string;
}

export interface ChartInstance {
  readonly element: HTMLElement;
  readonly options: Readonly<ChartOptions>;
  /** Troca os dados (e, se quiser, outras opções) e redesenha. */
  update(data: ChartData, options?: Partial<Omit<ChartOptions, 'data'>>): void;
  /** Desfaz tudo e devolve o conteúdo original do elemento. */
  destroy(): void;
}
