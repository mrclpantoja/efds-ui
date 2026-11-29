import type {
  ExportColumnType,
  ExportFormat,
  ExportOptions,
  FilterValue,
  SortCriterion,
  TableQuery,
} from '@efds-ui/behavior/export';

export type { FilterValue, SortCriterion, TableQuery };

/** Uma linha de dados: objeto simples, lido pela chave de cada coluna. */
export type DataGridRow = Record<string, unknown>;

export type DataGridColumnType = ExportColumnType;
export type DataGridEditor = 'text' | 'number' | 'date' | 'select';

export interface DataGridOption {
  value: string;
  label: string;
}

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
  resizable?: boolean;
  /** Começa oculta (o painel "Colunas" a mostra). */
  hidden?: boolean;
  /** Fixa a coluna no início ou no fim ao rolar na horizontal. */
  pin?: 'start' | 'end';
  /** Permite editar a célula (Enter/F2). */
  editable?: boolean;
  /** Controle de edição; padrão pelo tipo (`number` para números, `date` para datas). */
  editor?: DataGridEditor;
  /** Opções do editor `select`. */
  options?: DataGridOption[];
  /** Texto exibido; o padrão formata pelo `type` e pelo `locale`. Não afeta ordenação nem exportação. */
  format?: (value: unknown, row: DataGridRow) => string;
  /** Devolve a mensagem de erro (a edição não grava) ou vazio/`null` se o valor vale. */
  validate?: (value: unknown, row: DataGridRow) => string | null | undefined;
}

export interface DataGridTexts {
  label: string;
  search: string;
  searchPlaceholder: string;
  columns: string;
  columnsTitle: string;
  export: string;
  selectAll: string;
  selectRow: string;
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
}

export interface DataGridPage {
  rows: DataGridRow[];
  /** Total de linhas da consulta; sem ele a grade vai somando enquanto a rolagem pede mais. */
  total?: number;
}

/** Fonte remota: recebe a consulta (página base 1) e o sinal de cancelamento. */
export type DataGridSource = (query: TableQuery, signal: AbortSignal) => Promise<DataGridPage>;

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
  /** Altura da linha em px; sem ela vale o token de densidade (`--eds-table-row-height`). */
  rowHeight?: number;
  /** Linhas extras renderizadas acima e abaixo da janela (padrão 6). */
  overscan?: number;
  /** Locale de datas e números (padrão o do behavior, `pt-BR`). */
  locale?: string;
  /** Moeda das colunas `currency` (padrão `BRL`). */
  currency?: string;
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
}

export interface DataGridEditDetail {
  rowId: string;
  key: string;
  value: unknown;
  previous: unknown;
  row: DataGridRow;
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
  getSelection(): string[];
  setSelection(ids: readonly string[]): void;
  getState(): DataGridState;
  /** Rola até a linha (posição na vista atual, base 0). */
  scrollToRow(index: number): void;
  /** Foca a célula (`row` base 0 na vista; `-1` é o cabeçalho; `col` base 0 entre as colunas exibidas). */
  focusCell(row: number, col: number): void;
  /** Gera o arquivo das colunas visíveis e das linhas da vista (remoto: só as já carregadas). */
  export(format: ExportFormat, options?: ExportOptions): Promise<string>;
  destroy(): void;
}
