export type ChartType =
  | 'bar'
  | 'line'
  | 'area'
  | 'donut'
  | 'sparkline'
  | 'pie'
  | 'combo'
  | 'scatter'
  | 'radar'
  | 'gauge'
  | 'funnel'
  | 'waterfall'
  | 'heatmap'
  | 'treemap'
  | 'map';
export type ChartOrientation = 'vertical' | 'horizontal';
/** `text`: rótulo como veio. `date`: ISO `2026-03-15` → "15 de mar."; `month`: ISO → "mar. de 2026". */
export type CategoryFormat = 'text' | 'date' | 'month';
/** `button`: tabela escondida atrás do botão "Ver dados em tabela". `hidden`: só para leitor de tela. `none`: sem tabela. */
export type ChartTableMode = 'button' | 'hidden' | 'none';

/** Ponto de um gráfico de dispersão; com `size` vira bolha. */
export interface ChartPoint {
  x: number;
  y: number;
  size?: number;
  label?: string;
}

export interface ChartSeries {
  name: string;
  /** Um valor por categoria; `null` = sem dado (a linha se interrompe). Vazio em `scatter`. */
  values: (number | null)[];
  /** Só em `combo`: como a série é desenhada (padrão `bar`). */
  kind?: 'bar' | 'line';
  /** Só em `scatter`. */
  points?: ChartPoint[];
}

/** Uma área do mapa (um estado). Medidas nas unidades do desenho. */
export interface ChartMapRegion {
  /** Sigla (`SP`); também é o texto escrito sobre a área. */
  id: string;
  /** Código oficial (IBGE: `35`), aceito nos dados no lugar da sigla. */
  code?: string;
  name: string;
  /** Contorno (atributo `d` de um `path`). */
  d: string;
  /** Ponto interno para a sigla e a dica, e a folga dele até a borda. */
  x: number;
  y: number;
  r: number;
  /** Onde escrever a sigla quando ela não cabe dentro. */
  out?: [number, number];
}

/** Desenho de um mapa. O do Brasil vem de `@efds-ui/charts/maps/br`. */
export interface ChartMap {
  id: string;
  width: number;
  height: number;
  /** Nome de uma área e de várias ("Estado", "estados"): cabeçalho da tabela e resumo falado. */
  label: string;
  labelMany: string;
  regions: ChartMapRegion[];
}

/** `linear`: cinco faixas iguais entre o menor e o maior valor. `quantile`: cinco grupos com o mesmo número de áreas. */
export type ChartScale = 'linear' | 'quantile';

/** Faixa de um `gauge` (valores no mesmo eixo do indicador). */
export interface ChartBand {
  from: number;
  to: number;
  label: string;
  tone: 'success' | 'warning' | 'danger' | 'neutral';
}

/** Linha de referência (meta, limite) em barra, linha, área e combo. */
export interface ChartReferenceLine {
  value: number;
  label: string;
}

/** `detail` de `eds:chart-select`. */
export interface ChartSelectDetail {
  category: string;
  /** Posição nos dados recebidos, mesmo quando o gráfico reordena as partes; -1 em "Outros". */
  categoryIndex: number;
  series: string;
  seriesIndex: number;
  value: number | null;
  point?: ChartPoint;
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
  /** Barra e área: empilha as séries; `'percent'` empilha até 100%. */
  stacked?: boolean | 'percent';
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
  /** Limites do eixo de valores (padrão: automático). Gauge: início e fim da escala. */
  min?: number;
  max?: number;
  /** Bar, line, area e combo: linhas tracejadas com rótulo (meta, limite). */
  referenceLines?: ChartReferenceLine[];
  /** Scatter: formato do eixo x e nomes dos eixos. */
  xFormat?: Intl.NumberFormatOptions;
  xLabel?: string;
  yLabel?: string;
  /** Gauge: meta e faixas. */
  target?: number;
  bands?: ChartBand[];
  /** Waterfall: índices (das categorias) que são saldo. */
  totals?: number[];
  /** Map: o desenho ou o nome de um já registrado com `registerMap` (padrão `br`). */
  map?: ChartMap | string;
  /** Map: como os valores viram cor (padrão `linear`). */
  scale?: ChartScale;
  /** Map: lista das áreas ao lado, da maior para a menor (padrão `true`). */
  list?: boolean;
  /** Clique, Enter ou Espaço numa marca emite `eds:chart-select`. */
  selectable?: boolean;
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
  selectHint: string;
  typeBar: string;
  typeLine: string;
  typeArea: string;
  typeDonut: string;
  typeSparkline: string;
  typePie: string;
  typeCombo: string;
  typeScatter: string;
  typeBubble: string;
  typeRadar: string;
  typeGauge: string;
  typeFunnel: string;
  typeWaterfall: string;
  typeHeatmap: string;
  typeTreemap: string;
  typeMap: string;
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
  /** `{category}`, `{series}`, `{value}`, `{share}`. */
  pointStatusShare: string;
  /** `{label}`, `{value}`. */
  referenceLine: string;
  /** `{n}`. */
  pointsOne: string;
  pointsMany: string;
  /** `{n}`. */
  pointName: string;
  axisX: string;
  axisY: string;
  sizeLabel: string;
  seriesHeader: string;
  pointHeader: string;
  /** `{type}`, `{title}`, `{series}`, `{points}`, `{xLabel}`, `{xMin}`, `{xMax}`, `{yLabel}`, `{yMin}`, `{yMax}`. */
  summaryScatter: string;
  /** `{series}`, `{point}`, `{xLabel}`, `{x}`, `{yLabel}`, `{y}`. */
  pointStatusScatter: string;
  /** Radar com menos de 3 critérios. */
  radarMin: string;
  /** `{type}`, `{title}`, `{value}`, `{min}`, `{max}`. */
  summaryGauge: string;
  /** `{band}`. */
  gaugeBand: string;
  /** `{value}`. */
  gaugeTarget: string;
  gaugeTargetLabel: string;
  gaugeBandLabel: string;
  /** `{type}`, `{title}`, `{count}`, `{first}`, `{last}`, `{share}`. */
  summaryFunnel: string;
  /** `{from}`, `{to}`, `{loss}`. */
  funnelLoss: string;
  funnelStart: string;
  funnelPrev: string;
  /** `{type}`, `{title}`, `{count}`, `{start}`, `{end}`, `{up}`, `{down}`. */
  summaryWaterfall: string;
  waterfallUp: string;
  waterfallDown: string;
  waterfallTotal: string;
  waterfallChange: string;
  waterfallBalance: string;
  /** `{category}`, `{change}`, `{balance}`. */
  pointStatusWaterfall: string;
  /** Legenda da escala sequencial (mapa de calor e árvore): menor e maior valor. */
  scaleLow: string;
  scaleHigh: string;
  /** Mapa: área sem valor e desenho que não foi carregado. */
  mapNoData: string;
  mapMissing: string;
  mapHint: string;
  /** `{from}`, `{to}`. */
  mapRange: string;
  /** `{type}`, `{title}`, `{count}`, `{total}`, `{regions}`, `{max}`, `{maxAt}`, `{min}`, `{minAt}`. */
  summaryMap: string;
}

export interface ChartInstance {
  readonly element: HTMLElement;
  readonly options: Readonly<ChartOptions>;
  /** Troca os dados (e, se quiser, outras opções) e redesenha. */
  update(data: ChartData, options?: Partial<Omit<ChartOptions, 'data'>>): void;
  /** Desfaz tudo e devolve o conteúdo original do elemento. */
  destroy(): void;
}
