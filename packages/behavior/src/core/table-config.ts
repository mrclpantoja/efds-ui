import type { TableArrayFormat } from './table-query';

/** Configuração global da Table remota (`configure({ table })`). */
export interface TableConfig {
  /**
   * Como filtros de seleção múltipla vão para a URL: `repeat` (padrão) repete a chave
   * (`filter[x]=a&filter[x]=b`); `brackets` usa `filter[x][]=a&filter[x][]=b` (PHP e Laravel
   * leem como lista). A leitura aceita as duas formas sempre.
   */
  arrayFormat?: TableArrayFormat;
}

let config: TableConfig = {};

export function getTableConfig(): TableConfig {
  return config;
}

export function setTableConfig(value: TableConfig | undefined): void {
  if (value) config = { ...config, ...value };
}

export function resetTableConfig(): void {
  config = {};
}
