import type { ChartTexts } from './types';

export const defaultMessages: ChartTexts = {
  showTable: 'Ver dados em tabela',
  hideTable: 'Ocultar tabela',
  tableCaption: 'Dados: {title}',
  categoryHeader: 'Categoria',
  valueHeader: 'Valor',
  shareHeader: 'Participação',
  total: 'Total',
  other: 'Outros',
  noData: 'Sem dados para exibir.',
  keyboardHint: 'Gráfico. Use as setas para percorrer os valores e Esc para fechar a dica.',
  selectHint: 'Enter seleciona o valor.',
  typeBar: 'Gráfico de barras',
  typeLine: 'Gráfico de linhas',
  typeArea: 'Gráfico de áreas',
  typeDonut: 'Gráfico de rosca',
  typeSparkline: 'Tendência',
  typePie: 'Gráfico de pizza',
  typeCombo: 'Gráfico combinado',
  typeScatter: 'Gráfico de dispersão',
  typeBubble: 'Gráfico de bolhas',
  typeRadar: 'Gráfico de radar',
  typeGauge: 'Indicador',
  typeFunnel: 'Gráfico de funil',
  typeWaterfall: 'Gráfico de cascata',
  typeHeatmap: 'Mapa de calor',
  typeTreemap: 'Mapa de árvore',
  typeMap: 'Mapa',
  seriesOne: '{n} série',
  seriesMany: '{n} séries',
  categoriesOne: '{n} categoria',
  categoriesMany: '{n} categorias',
  summary:
    '{type}: {title}. {series}, {categories}. Maior valor: {max} ({maxAt}). Menor valor: {min} ({minAt}).',
  summaryDonut:
    '{type}: {title}. {count} partes, total {total}. Maior: {top}, {topValue} ({share}).',
  summarySparkline: '{type}: {title}. De {first} a {last}; mínimo {min}, máximo {max}.',
  pointStatus: '{category}: {value}.',
  pointStatusSeries: '{category}, {series}: {value}.',
  pointStatusSlice: '{category}: {value} ({share}).',
  pointStatusShare: '{category}, {series}: {value} ({share}).',
  referenceLine: 'Referência: {label}, {value}.',
  pointsOne: '{n} ponto',
  pointsMany: '{n} pontos',
  pointName: 'Ponto {n}',
  axisX: 'X',
  axisY: 'Y',
  sizeLabel: 'Tamanho',
  seriesHeader: 'Série',
  pointHeader: 'Ponto',
  summaryScatter:
    '{type}: {title}. {series}, {points}. {xLabel}: de {xMin} a {xMax}. {yLabel}: de {yMin} a {yMax}.',
  pointStatusScatter: '{series}, {point}: {xLabel} {x}, {yLabel} {y}.',
  radarMin: 'O radar precisa de 3 a 8 critérios.',
  summaryGauge: '{type}: {title}. {value}, em uma escala de {min} a {max}.',
  gaugeBand: 'Faixa atual: {band}.',
  gaugeTarget: 'Meta: {value}.',
  gaugeTargetLabel: 'Meta',
  gaugeBandLabel: 'Faixa',
  summaryFunnel: '{type}: {title}. {count} etapas, de {first} a {last} ({share} do início).',
  funnelLoss: 'Maior perda: de {from} para {to} ({loss}).',
  funnelStart: 'Do início',
  funnelPrev: 'Da etapa anterior',
  summaryWaterfall:
    '{type}: {title}. {count} etapas, de {start} a {end}. Entradas: {up}. Saídas: {down}.',
  waterfallUp: 'Entrada',
  waterfallDown: 'Saída',
  waterfallTotal: 'Saldo',
  waterfallChange: 'Variação',
  waterfallBalance: 'Saldo acumulado',
  pointStatusWaterfall: '{category}: {change}. Saldo: {balance}.',
  scaleLow: 'Menor',
  scaleHigh: 'Maior',
  mapNoData: 'Sem dado',
  mapMissing: 'O desenho do mapa não foi carregado.',
  mapHint: 'Mapa. Use as setas para percorrer do maior ao menor valor e Esc para fechar a dica.',
  mapRange: '{from} a {to}',
  summaryMap:
    '{type}: {title}. {count} de {total} {regions} com dado. Maior valor: {max} ({maxAt}). Menor valor: {min} ({minAt}).',
};

let current: ChartTexts = { ...defaultMessages };
let currentLocale = 'pt-BR';

export interface ChartConfig {
  locale?: string;
  texts?: Partial<ChartTexts>;
}

/** Ajuste global (vale para os gráficos criados depois). */
export function configure(config: ChartConfig): void {
  if (config.locale) currentLocale = config.locale;
  if (config.texts) current = { ...current, ...config.texts };
}

export function resetMessages(): void {
  current = { ...defaultMessages };
  currentLocale = 'pt-BR';
}

export function getTexts(overrides?: Partial<ChartTexts>): ChartTexts {
  return overrides ? { ...current, ...overrides } : current;
}

export function getLocale(): string {
  return currentLocale;
}

/** Troca `{chave}` pelos valores. */
export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, key: string) => (key in vars ? String(vars[key]) : m));
}
