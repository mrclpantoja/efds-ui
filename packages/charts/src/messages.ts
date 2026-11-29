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
  typeBar: 'Gráfico de barras',
  typeLine: 'Gráfico de linhas',
  typeArea: 'Gráfico de áreas',
  typeDonut: 'Gráfico de rosca',
  typeSparkline: 'Tendência',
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
