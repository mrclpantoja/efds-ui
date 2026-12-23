/**
 * Entrada `@efds-ui/behavior/export`: só os geradores de arquivo (CSV, JSON, XLSX, PDF) e os
 * tipos. Não importa `init`, o auto-init nem nenhum outro módulo de comportamento, para o
 * `@efds-ui/react` (e qualquer bundler) levar só o que usa.
 */
export { exportData, toCsv, toJson, toPdf, toXlsx } from './export';
export type {
  ExportColumn,
  ExportColumnType,
  ExportData,
  ExportFormat,
  ExportMerge,
  ExportOptions,
} from './export';
// Textos pt-BR do anúncio (os mesmos do `configure({ messages })` do behavior).
export { datedFileName } from './export/model';
export { format as formatMessage, getLocale, getMessages } from './core/config';
// Regras de dados da Table sem DOM (ordenação e busca), as mesmas do behavior.
export {
  FILTER_OPERATORS,
  asFilterRange,
  isEmptyFilter,
  isFilterCondition,
  isFilterConditions,
  matchColumnFilter,
  normalizeText,
  parseDate,
  parseNumber,
  sortByCriteria,
  sortValues,
} from './core/data';
export { mergeRuns } from './core/merge';
export type { MergeRun, MergeRunsInput } from './core/merge';
export { describeColumnFilter } from './core/filter-text';
export type { DescribeFilterOptions, FilterTextType } from './core/filter-text';
export type {
  FilterCondition,
  FilterConditions,
  FilterOperator,
  FilterRange,
  FilterValue,
  SortCriterion,
  SortDirection,
} from './core/data';
// Consulta da Table (página, ordenação, busca, filtros) e o formato dela na URL.
export {
  applyQueryToUrl,
  emptyTableQuery,
  parseTableQuery,
  toTableSearchParams,
} from './core/table-query';
export type { TableArrayFormat, TableQuery, TableQueryParams } from './core/table-query';
// Visões salvas (Table avançada e DataGrid): regras de nome, leitura segura e modelo da lista.
export {
  MAX_VIEW_NAME,
  VIEW_PARTS,
  checkViewName,
  createViewsModel,
  loadStoredViews,
  keepsPersonal,
  normalizeViewName,
  parseViews,
  pickViewState,
  sanitizeViewState,
  serializeViews,
  storeViews,
  viewMatches,
} from './core/table-views';
export type {
  SavedView,
  ViewChangeDetail,
  ViewChangeReason,
  ViewNameError,
  ViewPart,
  ViewResult,
  ViewState,
  ViewsConfig,
  ViewsModel,
} from './core/table-views';
