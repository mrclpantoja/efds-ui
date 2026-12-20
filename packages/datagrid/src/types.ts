import type {
  ExportColumnType,
  ExportFormat,
  ExportOptions,
  FilterCondition,
  FilterConditions,
  FilterOperator,
  FilterValue,
  SavedView,
  SortCriterion,
  TableQuery,
  ViewChangeDetail,
  ViewsConfig,
} from '@efds-ui/behavior/export';

export type {
  SavedView,
  ViewChangeDetail,
  ViewChangeReason,
  ViewPart,
  ViewState,
  ViewsConfig,
} from '@efds-ui/behavior/export';
export type {
  FilterCondition,
  FilterConditions,
  FilterOperator,
  FilterValue,
  SortCriterion,
  TableQuery,
};

/** Uma linha de dados: objeto simples, lido pela chave de cada coluna. */
export type DataGridRow = Record<string, unknown>;

export type DataGridColumnType = ExportColumnType;
export type DataGridEditor = 'text' | 'number' | 'date' | 'select';

export interface DataGridOption {
  value: string;
  label: string;
}

/** Agregação de uma coluna: pré-definida ou função própria `(valores, linhas) => total`. */
export type DataGridAggregate =
  'sum' | 'avg' | 'min' | 'max' | 'count' | ((values: unknown[], rows: DataGridRow[]) => unknown);

export interface DataGridColumn {
  /** Chave do valor em cada linha (e do critério de ordenação/filtro). */
  key: string;
  /** Texto do cabeçalho. */
  label: string;
  /** Tipo: número, moeda, percentual e data alinham e ordenam como tal; padrão `text`. */
  type?: DataGridColumnType;
  /** Largura inicial em px (padrão 160). */
  width?: number;
  /** Largura mínima em px (padrão 72). */
  minWidth?: number;
  sortable?: boolean;
  filterable?: boolean;
  /** Operadores oferecidos no filtro; padrão pelo tipo da coluna. */
  filterOperators?: FilterOperator[];
  /** Permite agrupar por esta coluna (padrão `true`). */
  groupable?: boolean;
  /** Rótulo do grupo; padrão = `format`/formato do tipo. */
  groupFormat?: (value: unknown) => string;
  /** Total da coluna (linha de total e subtotais dos grupos). */
  aggregate?: DataGridAggregate;
  /** Nome de uma agregação em função própria (prefixo oculto do total); padrão = nome da pré-definida. */
  aggregateLabel?: string;
  resizable?: boolean;
  /** Começa oculta (o painel "Colunas" a mostra). */
  hidden?: boolean;
  /** Com `rowHeight: 'auto'`, deixa o texto da coluna quebrar em várias linhas. */
  wrap?: boolean;
  /** Fixa a coluna no início ou no fim ao rolar na horizontal. */
  pin?: 'start' | 'end';
  /** Permite editar a célula (Enter/F2). */
  editable?: boolean;
  /** Edita a coluna só na linha nova (`addRow`), mesmo não sendo `editable`. */
  editableOnAdd?: boolean;
  /** Valor inicial da coluna na linha nova: um valor ou uma função que o devolve. */
  defaultValue?: unknown;
  /** Controle de edição; padrão pelo tipo (`number` para números, `date` para datas). */
  editor?: DataGridEditor;
  /** Opções do editor `select`. */
  options?: DataGridOption[];
  /** Texto exibido; o padrão formata pelo `type` e pelo `locale`. Não afeta ordenação nem exportação. */
  format?: (value: unknown, row: DataGridRow) => string;
  /** Devolve a mensagem de erro (a edição não grava) ou vazio/`null` se o valor vale. */
  validate?: (value: unknown, row: DataGridRow) => string | null | undefined;
  /**
   * Texto do total e dos subtotais. Sem ele, o total formata pelo `type` (o `format` da coluna
   * não é usado: ele recebe a linha, e um total não tem linha). Vale também na exportação.
   */
  aggregateFormat?: (value: unknown) => string;
}

export interface DataGridTexts {
  label: string;
  search: string;
  searchPlaceholder: string;
  columns: string;
  columnsTitle: string;
  export: string;
  selectAll: string;
  /** Padrão da caixa de seleção quando a linha não tem rótulo ({row} é a posição). */
  selectRow: string;
  /** Caixa de seleção com o rótulo da linha ({label}). */
  selectRowNamed: string;
  filter: string;
  filterActive: string;
  filterTitle: string;
  contains: string;
  from: string;
  to: string;
  apply: string;
  clear: string;
  close: string;
  edit: string;
  loading: string;
  empty: string;
  error: string;
  retry: string;
  rowsOne: string;
  rowsMany: string;
  rowsNone: string;
  /** Indicador visível da célula ativa ({row} de {total}). */
  position: string;
  /** Idem, quando o total é desconhecido (fonte remota sem `total`). */
  positionOpen: string;
  copiedOne: string;
  copiedMany: string;
  /** Remoto: marcadas em blocos não carregados ficam de fora ({count} copiadas, {missing} não). */
  copiedPartial: string;
  copyFailed: string;
  copiedCell: string;
  selectedCountOne: string;
  selectedCount: string;
  /** Há linhas marcadas fora do filtro ou da busca ({count} visíveis, {total} no total). */
  selectedInView: string;
  sortedBy: string;
  sortCleared: string;
  ascending: string;
  descending: string;
  sortOrder: string;
  resized: string;
  moved: string;
  columnShown: string;
  columnHidden: string;
  edited: string;
  required: string;
  exported: string;
  // Contagens (sem ponto final, para entrarem nas falas).
  rowsCountOne: string;
  rowsCountMany: string;
  rowsCountNone: string;
  groupsCountOne: string;
  groupsCountMany: string;
  groupsCountNone: string;
  /** Popover de filtro: condições além das 2 exibidas, mantidas ao aplicar. */
  hiddenConditionsOne: string;
  hiddenConditionsMany: string;
  // Agrupamento
  group: string;
  groupTitle: string;
  groupLevel: string;
  groupNone: string;
  groupRemove: string;
  expandAll: string;
  collapseAll: string;
  groupEmpty: string;
  groupLabel: string;
  groupedBy: string;
  ungrouped: string;
  groupOpened: string;
  groupClosed: string;
  allOpened: string;
  allClosed: string;
  groupPosition: string;
  // Totais
  agg_sum: string;
  agg_avg: string;
  agg_min: string;
  agg_max: string;
  agg_count: string;
  total: string;
  totalAggregate: string;
  // Filtros com operadores
  operator: string;
  condition: string;
  conditionAdded: string;
  conditionRemoved: string;
  addCondition: string;
  removeCondition: string;
  logic: string;
  and: string;
  or: string;
  valueFrom: string;
  valueTo: string;
  activeFilters: string;
  filterRemoved: string;
  filtersCleared: string;
  filterApplied: string;
  needValue: string;
  needBothLimits: string;
  limitsInverted: string;
  conditionError: string;
  value: string;
  op_contains: string;
  op_notContains: string;
  op_equals: string;
  op_notEquals: string;
  op_startsWith: string;
  op_endsWith: string;
  op_eq: string;
  op_ne: string;
  op_gt: string;
  op_gte: string;
  op_lt: string;
  op_lte: string;
  op_between: string;
  op_in: string;
  op_notIn: string;
  op_empty: string;
  op_notEmpty: string;
  /** Descrição de "entre": {min} e {max}. */
  describeBetween: string;
  /** Ligação das condições na descrição ("maior que 100 ou vazio"). */
  joinAnd: string;
  joinOr: string;
  /** Lista longa na descrição: "AP, PA, MG e mais {count}". */
  andMore: string;
  filterChip: string;
  removeFilter: string;
  clearFilters: string;
  invalidNumber: string;
  invalidDate: string;
  // Seleção, lote e edição por linha
  /** Caixa da linha de grupo ({label} do grupo, {rows} = "34 linhas"). */
  selectGroup: string;
  selectAllResults: string;
  allSelected: string;
  allSelectedExcept: string;
  /** Fala única quando a barra passa a oferecer todos os resultados. */
  selectAllOffer: string;
  selectionReset: string;
  /** Idem, quando o app chamou `refresh()`. */
  selectionResetReload: string;
  selectionCleared: string;
  bulkWorking: string;
  editRowHint: string;
  clearSelection: string;
  bulkLabel: string;
  bulkDone: string;
  bulkFailed: string;
  editingRow: string;
  save: string;
  cancel: string;
  saving: string;
  rowSaved: string;
  saveFailed: string;
  editPending: string;
  editLost: string;
  editCancelled: string;
  fieldError: string;
  // Seleção por intervalo
  /** Fala do intervalo remoto com linhas ainda não carregadas ({count} marcadas, {missing} faltam). */
  rangeGap: string;
  // Linha nova
  addRow: string;
  newRow: string;
  newRowHint: string;
  rowAdded: string;
  rowAddedHidden: string;
  addCancelled: string;
  // Visões salvas
  views: string;
  viewsTitle: string;
  viewsEmpty: string;
  viewsStored: string;
  /** Conforme `views.include`: só filtros, só busca ou nenhum dos dois. */
  viewsStoredFilters: string;
  viewsStoredSearch: string;
  viewsStoredPlain: string;
  viewCurrent: string;
  viewModified: string;
  viewFixed: string;
  viewApply: string;
  viewSave: string;
  viewUpdate: string;
  viewRename: string;
  viewDelete: string;
  viewReset: string;
  viewName: string;
  viewNameHint: string;
  viewNameEmpty: string;
  viewNameLong: string;
  viewNameDuplicate: string;
  viewConfirmDelete: string;
  viewSaved: string;
  viewUpdated: string;
  viewRenamed: string;
  viewDeleted: string;
  viewApplied: string;
  viewResetDone: string;
}

export interface DataGridPage {
  rows: DataGridRow[];
  /** Total de linhas da consulta; sem ele a grade vai somando enquanto a rolagem pede mais. */
  total?: number;
  /** Remoto: totais por chave de coluna, calculados pelo servidor sobre toda a consulta. */
  totals?: Record<string, unknown>;
}

/** Fonte remota: recebe a consulta (página base 1) e o sinal de cancelamento. */
export type DataGridSource = (query: TableQuery, signal: AbortSignal) => Promise<DataGridPage>;

/** Ação da barra de lote; a grade só mostra o botão e emite `eds:datagrid-bulk-action`. */
export interface DataGridBulkAction {
  id: string;
  label: string;
  tone?: 'danger';
}

/**
 * Seleção da grade. `ids`: linhas marcadas uma a uma. `all`: todos os resultados da consulta (só
 * no modo remoto, com `total` conhecido), menos `excluded`.
 */
export type DataGridSelection =
  | { scope: 'ids'; ids: string[]; count: number }
  | { scope: 'all'; excluded: string[]; count: number; query: TableQuery };

export interface DataGridOptions {
  columns: DataGridColumn[];
  /** Linhas em memória (modo local). */
  data?: readonly DataGridRow[];
  /** Fonte remota: função ou URL (`GET ?page=&size=&sort=a,-b&q=&filter[x]=`, resposta `{ rows|data|items, total }`). */
  source?: DataGridSource | string;
  /** Linhas por requisição no modo remoto (padrão 100). */
  pageSize?: number;
  /** Chave (ou função) que identifica a linha; padrão `id` se existir, senão a posição nos dados. */
  rowId?: string | ((row: DataGridRow, index: number) => string);
  /** Nome acessível da grade. */
  label?: string;
  /** Mostra a coluna de seleção (padrão `false`). */
  selectable?: boolean;
  /** Barra com busca, painel de colunas e exportação (padrão `true`). */
  toolbar?: boolean;
  /** Formatos oferecidos na barra (padrão nenhum; use `grid.export` para chamar à mão). */
  exportFormats?: ExportFormat[];
  /** Opções do arquivo exportado (nome, título…). */
  exportOptions?: ExportOptions;
  /**
   * Altura da linha em px; sem ela vale o token de densidade (`--eds-table-row-height`). `'auto'` deixa a
   * linha crescer com o conteúdo (colunas com `wrap`): as alturas são medidas e guardadas por id.
   */
  rowHeight?: number | 'auto';
  /**
   * Desenha só as colunas da janela horizontal (e as fixas, a ativa e as em edição). Padrão: liga sozinha
   * acima de 30 colunas visíveis; `true` e `false` forçam.
   */
  virtualColumns?: boolean;
  /** Linhas extras renderizadas acima e abaixo da janela (padrão 6). */
  overscan?: number;
  /** Nome da caixa de seleção da linha ("Selecionar {rótulo}"); padrão: o valor da primeira coluna visível. */
  rowLabel?: (row: DataGridRow, index: number) => string;
  /** Ctrl/Cmd+C copia as linhas selecionadas ou a célula ativa como TSV (padrão `true`). */
  copy?: boolean;
  /** Mostra "Linha X de N" na barra (padrão `true`; some junto com `toolbar: false`). */
  position?: boolean;
  /** Locale de datas e números (padrão o do behavior, `pt-BR`). */
  locale?: string;
  /** Moeda das colunas `currency` (padrão `BRL`). */
  currency?: string;
  /** Agrupa as linhas por estas colunas, até 3 níveis (só no modo local). */
  groupBy?: string[];
  /** Estado inicial dos grupos (padrão `true`). */
  groupsExpanded?: boolean;
  /** Botão "Agrupar" na barra (padrão `true` se alguma coluna é agrupável). */
  groupable?: boolean;
  /** Linha de total geral (padrão `true` se alguma coluna tem `aggregate`). */
  totals?: boolean;
  /** Acrescenta a linha de total ao CSV, XLSX e PDF (padrão `true`; JSON não; remoto só com todas as linhas carregadas). */
  exportTotals?: boolean;
  /** Chips dos filtros ativos abaixo da barra (padrão `true`). */
  filterChips?: boolean;
  /** Barra de ações em lote (aparece com a seleção). Sem elas, nada muda. */
  bulkActions?: DataGridBulkAction[];
  /** Oferece "Selecionar todas as {total}" (remoto com total conhecido); padrão: ligado se houver `bulkActions`. */
  selectAllResults?: boolean;
  /** `cell` (padrão): edita uma célula por vez. `row`: edita todas as colunas editáveis da linha e grava junto. */
  editMode?: 'cell' | 'row';
  /**
   * Validação da linha (`editMode: 'row'`), depois do `validate` de cada coluna. Recebe a linha
   * completa já com os valores novos e a linha original; devolve `{ coluna: mensagem }` ou vazio se vale.
   */
  validateRow?: (
    values: DataGridRow,
    row: DataGridRow | null,
  ) => Record<string, string> | null | undefined;
  /** Mostra o botão "Nova linha" e abre a linha nova fixa no topo (também com `editMode: 'cell'`). */
  addRow?: boolean;
  /** Identificador da linha incluída no modo local, quando não há `respondWith`; sem ele a grade cria um temporário. */
  createRowId?: () => string;
  /**
   * Visões salvas (botão "Visões"): `storageKey` guarda no navegador, `list` + `onChange` deixam o
   * app guardar. Desligado por padrão: filtro e busca podem conter dado pessoal (LGPD); `include`
   * deixa partes de fora.
   */
  views?: ViewsConfig;
  /** Guarda larguras, ordem e visibilidade no `localStorage` com esta chave. */
  preferencesKey?: string;
  texts?: Partial<DataGridTexts>;
}

export interface DataGridState {
  sort: SortCriterion[];
  filters: Record<string, FilterValue>;
  search: string;
  selection: string[];
  /** Linhas depois do filtro (local) ou o total informado (remoto). */
  total: number;
  /** Chaves das colunas visíveis, na ordem em que aparecem. */
  columns: string[];
  widths: Record<string, number>;
  groupBy: string[];
  /** Caminhos dos grupos fechados. */
  collapsed: string[];
}

export interface DataGridEditDetail {
  rowId: string;
  key: string;
  value: unknown;
  previous: unknown;
  row: DataGridRow;
  /**
   * Gravação assíncrona: a célula fica travada até a promessa terminar. Resolver grava (um objeto
   * devolvido é mesclado na linha); rejeitar mantém a edição, com `error.errors` por campo.
   */
  respondWith(promise: Promise<unknown>): void;
}

/** `eds:datagrid-row-edit` (cancelável): gravação da edição por linha. */
export interface DataGridRowEditDetail {
  rowId: string;
  /** Só as colunas alteradas. */
  values: Record<string, unknown>;
  previous: Record<string, unknown>;
  row: DataGridRow;
  respondWith(promise: Promise<unknown>): void;
}

/** `eds:datagrid-row-add` (cancelável): a linha nova foi confirmada. */
export interface DataGridRowAddDetail {
  /** Valores iniciais com o que foi digitado por cima. */
  values: DataGridRow;
  /**
   * Gravação assíncrona (resolver inclui; um objeto devolvido é mesclado e precisa trazer o id;
   * rejeitar mantém a linha aberta, com `error.errors` por campo).
   */
  respondWith(promise: Promise<unknown>): void;
}

/** `eds:datagrid-view-change`: a visão atual ou a lista mudou. */
export type DataGridViewChangeDetail = ViewChangeDetail;

/** `eds:datagrid-bulk-action` (cancelável): a grade não executa nem confirma nada. */
export interface DataGridBulkActionDetail {
  /** `id` da ação. */
  action: string;
  selection: DataGridSelection;
  /** Linhas marcadas e carregadas (local: todas as marcadas). */
  rows: DataGridRow[];
  /** Resolver com `false` = desistiu (destrava, mantém a seleção, sem fala); rejeitar = erro na barra. */
  respondWith(promise: Promise<unknown>): void;
}

/** `eds:datagrid-select-change`. */
export interface DataGridSelectChangeDetail {
  /** Ids marcados um a um; `[]` em `scope: 'all'`. */
  selected: string[];
  count: number;
  total: number;
  selection: DataGridSelection;
}

/** `eds:datagrid-group`: o agrupamento mudou. */
export interface DataGridGroupDetail {
  groupBy: string[];
}

/** `eds:datagrid-group-toggle`: um grupo abriu ou fechou. */
export interface DataGridGroupToggleDetail {
  path: string;
  expanded: boolean;
}

/** `eds:datagrid-copy` (cancelável): `text` pode ser reescrito pelo ouvinte antes da cópia (ex.: mascarar CPF). */
export interface DataGridCopyDetail {
  scope: 'selection' | 'cell';
  /** Cópias das linhas que entram no texto. */
  rows: DataGridRow[];
  /** Chaves das colunas copiadas (as visíveis, na ordem atual). */
  columns: string[];
  text: string;
}

export interface DataGrid {
  readonly element: HTMLElement;
  /** Troca os dados (modo local) e reaplica filtro e ordenação. */
  setData(rows: readonly DataGridRow[]): void;
  /** Troca as colunas. */
  setColumns(columns: DataGridColumn[]): void;
  /** Local: reaplica filtro e ordenação. Remoto: descarta o que foi carregado e pede de novo. */
  refresh(): void;
  setSort(sort: SortCriterion[]): void;
  setFilters(filters: Record<string, FilterValue>): void;
  setSearch(text: string): void;
  /** Agrupa por estas colunas (até 3; vazio remove o agrupamento). Só no modo local. */
  setGroupBy(keys: string[]): void;
  expandAll(): void;
  collapseAll(): void;
  /** Ids marcados um a um; `[]` quando a seleção é "todos os resultados" (use `getSelectionState`). */
  getSelection(): string[];
  /** Marca estas linhas (sempre `scope: 'ids'`). */
  setSelection(ids: readonly string[]): void;
  getSelectionState(): DataGridSelection;
  /** Desmarca tudo, sem emitir evento. */
  clearSelection(): void;
  /** Marca todos os resultados da consulta (remoto com total conhecido e `selectAllResults` ligado). */
  selectAllResults(): void;
  /** Troca as ações da barra de lote. */
  setBulkActions(actions: DataGridBulkAction[]): void;
  /** Abre a linha nova (`false` se não há coluna editável na inclusão ou a grade está ocupada). */
  startAddRow(values?: Record<string, unknown>): boolean;
  /** Presets e visões da pessoa (vazio sem `views`). */
  getViews(): SavedView[];
  /** Nome da visão aplicada (`null` = padrão). */
  getCurrentView(): string | null;
  /** Aplica a visão (`null` volta ao padrão). `false` se não existe. */
  applyView(name: string | null): boolean;
  /** Guarda o estado atual com este nome e passa a ser a visão atual. */
  saveView(name: string): boolean;
  renameView(from: string, to: string): boolean;
  removeView(name: string): boolean;
  /** Troca a lista da pessoa (modo controlado), sem chamar `onChange`. */
  setViews(list: readonly SavedView[]): void;
  getState(): DataGridState;
  /** Rola até a linha (posição na vista atual, base 0). */
  scrollToRow(index: number): void;
  /** Foca a célula (`row` base 0 na vista; `-1` é o cabeçalho; `col` base 0 entre as colunas exibidas). */
  focusCell(row: number, col: number): void;
  /** Gera o arquivo das colunas visíveis e das linhas da vista (remoto: só as já carregadas). */
  export(format: ExportFormat, options?: ExportOptions): Promise<string>;
  destroy(): void;
}
