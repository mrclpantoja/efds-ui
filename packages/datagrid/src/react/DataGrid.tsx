import { forwardRef, useEffect, useImperativeHandle, useRef, type HTMLAttributes } from 'react';
import type { ExportFormat, ExportOptions } from '@efds-ui/behavior/export';
import { createDataGrid } from '../grid';
import type {
  DataGrid as DataGridInstance,
  DataGridBulkAction,
  DataGridBulkActionDetail,
  DataGridColumn,
  DataGridCopyDetail,
  DataGridEditDetail,
  DataGridRow,
  DataGridRowAddDetail,
  DataGridRowEditDetail,
  DataGridSelection,
  DataGridViewChangeDetail,
  ViewsConfig,
  DataGridSelectChangeDetail,
  DataGridSource,
  DataGridTexts,
  FilterValue,
  SortCriterion,
} from '../types';

/** Métodos da grade (`setData`, `focusCell`, `export`…); `null` até montar. */
export type DataGridHandle = DataGridInstance;

export interface DataGridProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /** Defina fora do render (ou com `useMemo`): trocar a identidade remonta as colunas. */
  columns: DataGridColumn[];
  /** Linhas em memória (modo local). */
  rows?: readonly DataGridRow[];
  /** Fonte remota: função ou URL. Trocar a fonte recria a grade. */
  source?: DataGridSource | string;
  pageSize?: number;
  rowId?: string | ((row: DataGridRow, index: number) => string);
  /** Nome acessível da grade. */
  label?: string;
  selectable?: boolean;
  /** Nome da caixa de seleção da linha ("Selecionar {rótulo}"); padrão: valor da primeira coluna. */
  rowLabel?: (row: DataGridRow, index: number) => string;
  /** Ctrl/Cmd+C copia como TSV (padrão `true`). */
  copy?: boolean;
  /** Mostra "Linha X de N" na barra (padrão `true`). */
  position?: boolean;
  toolbar?: boolean;
  exportFormats?: ExportFormat[];
  exportOptions?: ExportOptions;
  rowHeight?: number | 'auto';
  /** Desenha só as colunas visíveis na janela horizontal; padrão: automático acima de 30 colunas. */
  virtualColumns?: boolean;
  overscan?: number;
  locale?: string;
  currency?: string;
  preferencesKey?: string;
  texts?: Partial<DataGridTexts>;
  /** Agrupamento (até 3 colunas, só no modo local); controlado quando vem com `onGroupByChange`. */
  groupBy?: string[];
  onGroupByChange?: (groupBy: string[]) => void;
  /** Estado inicial dos grupos (padrão `true`). */
  groupsExpanded?: boolean;
  /** Botão "Agrupar" na barra (padrão: aparece se alguma coluna for agrupável). */
  groupable?: boolean;
  /** Linha de total geral (padrão: aparece se alguma coluna tiver `aggregate`). */
  totals?: boolean;
  /** Acrescenta a linha de total ao CSV, XLSX e PDF (padrão `true`). */
  exportTotals?: boolean;
  /** Chips dos filtros ativos (padrão `true`). */
  filterChips?: boolean;
  /** Ordenação controlada. */
  sort?: SortCriterion[];
  onSortChange?: (sort: SortCriterion[]) => void;
  /** Filtros por coluna controlados. */
  filters?: Record<string, FilterValue>;
  onFiltersChange?: (filters: Record<string, FilterValue>, search: string) => void;
  /** Ids das linhas selecionadas (controlado). */
  selectedIds?: readonly string[];
  onSelectedIdsChange?: (ids: string[]) => void;
  /** Seleção (`ids` ou "todos os resultados"); `selectedIds` só controla o escopo `ids`. */
  onSelectionChange?: (selection: DataGridSelection) => void;
  /** Ações da barra de lote (aparece com a seleção). */
  bulkActions?: DataGridBulkAction[];
  /** "Selecionar todas as {total}" (remoto com total conhecido); padrão: ligado se houver `bulkActions`. */
  selectAllResults?: boolean;
  /**
   * Ação em lote. `false` síncrono cancela; uma Promise vira o `respondWith` (a barra espera;
   * resolver com `false` = desistiu, rejeitar mostra o erro). A grade não confirma nada.
   */
  onBulkAction?: (detail: DataGridBulkActionDetail) => void | boolean | Promise<unknown>;
  /** `row`: edita todas as colunas editáveis da linha e grava junto (Enter/F2 abre, Enter grava, Esc cancela). */
  editMode?: 'cell' | 'row';
  /** Validação da linha, depois do `validate` de cada coluna: `{ coluna: mensagem }` ou vazio. Não recria a grade. */
  validateRow?: (
    values: DataGridRow,
    row: DataGridRow | null,
  ) => Record<string, string> | null | undefined;
  /** Botão "Nova linha": abre a linha nova fixa no topo (colunas `editable` ou `editableOnAdd`; `validateRow` recebe `null` como linha original). */
  addRow?: boolean;
  /** Identificador da linha incluída quando não há Promise (modo local). */
  createRowId?: () => string;
  /** Inclusão confirmada. `false` mantém a linha aberta; uma Promise espera o servidor (rejeitar mostra `error.errors` por campo). */
  onRowAdd?: (detail: DataGridRowAddDetail) => void | boolean | Promise<unknown>;
  /**
   * Visões salvas: `storageKey` guarda no navegador (filtros e busca podem ter dado pessoal; use
   * `include` para deixá-los de fora), `list` + `onChange` deixam o app guardar. `list` é
   * sincronizada a cada mudança (modo controlado); `presets`, `include` e `initial` valem na criação.
   */
  views?: ViewsConfig;
  /** A visão atual ou a lista mudou. */
  onViewChange?: (detail: DataGridViewChangeDetail) => void;
  /** Gravação da linha. `false` mantém a edição; uma Promise espera o servidor (rejeitar mostra `error.errors` por campo). */
  onRowEdit?: (detail: DataGridRowEditDetail) => void | boolean | Promise<unknown>;
  /** Edição de célula confirmada; `false` recusa; uma Promise espera o servidor. */
  onCellEdit?: (detail: DataGridEditDetail) => void | boolean | Promise<unknown>;
  /** Antes de copiar; devolver `false` cancela. Reescrever `detail.text` altera o que vai à área de transferência. */
  onBeforeCopy?: (detail: DataGridCopyDetail) => void | boolean;
  onColumnChange?: (detail: { action: string; key: string; [extra: string]: unknown }) => void;
  onBlockLoad?: (detail: { block: number; rows: number; total: number | null }) => void;
  onLoadError?: (error: unknown) => void;
}

const sameJson = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** `false` síncrono cancela o evento; uma Promise vira o `respondWith` (valor não objeto é ignorado pela grade). */
function settleResult(
  result: unknown,
  event: Event,
  respond: (promise: Promise<unknown>) => void,
): void {
  if (result === false) event.preventDefault();
  else if (result !== null && typeof result === 'object' && 'then' in result) {
    respond(Promise.resolve(result));
  }
}

/**
 * Grade de dados com virtualização de linhas e o padrão APG Grid. Não tem visual próprio: o
 * núcleo (`createDataGrid`) monta as classes `.eds-datagrid*` do core dentro deste elemento.
 */
export const DataGrid = forwardRef<DataGridHandle | null, DataGridProps>(function DataGrid(
  {
    columns,
    rows,
    source,
    pageSize,
    rowId,
    label,
    selectable,
    rowLabel,
    copy,
    position,
    toolbar,
    exportFormats,
    exportOptions,
    rowHeight,
    virtualColumns,
    overscan,
    locale,
    currency,
    preferencesKey,
    texts,
    groupBy,
    onGroupByChange,
    groupsExpanded,
    groupable,
    totals,
    exportTotals,
    filterChips,
    sort,
    onSortChange,
    filters,
    onFiltersChange,
    selectedIds,
    onSelectedIdsChange,
    onSelectionChange,
    bulkActions,
    selectAllResults,
    onBulkAction,
    editMode,
    validateRow,
    addRow,
    createRowId,
    onRowAdd,
    views,
    onViewChange,
    onRowEdit,
    onCellEdit,
    onBeforeCopy,
    onColumnChange,
    onBlockLoad,
    onLoadError,
    ...rest
  },
  ref,
) {
  const host = useRef<HTMLDivElement>(null);
  const grid = useRef<DataGridInstance | null>(null);
  // Props lidas por eventos e pela criação: sempre as mais recentes, sem recriar a grade.
  const latest = useRef({
    columns,
    rows,
    sort,
    filters,
    groupBy,
    selectedIds,
    texts,
    exportFormats,
    exportOptions,
    rowId,
    rowLabel,
    bulkActions,
    validateRow,
    createRowId,
    views,
    handlers: {
      onSortChange,
      onFiltersChange,
      onGroupByChange,
      onSelectedIdsChange,
      onSelectionChange,
      onBulkAction,
      onRowAdd,
      onViewChange,
      onRowEdit,
      onCellEdit,
      onBeforeCopy,
      onColumnChange,
      onBlockLoad,
      onLoadError,
    },
  });
  latest.current = {
    columns,
    rows,
    sort,
    filters,
    groupBy,
    selectedIds,
    texts,
    exportFormats,
    exportOptions,
    rowId,
    rowLabel,
    bulkActions,
    validateRow,
    createRowId,
    views,
    handlers: {
      onSortChange,
      onFiltersChange,
      onGroupByChange,
      onSelectedIdsChange,
      onSelectionChange,
      onBulkAction,
      onRowAdd,
      onViewChange,
      onRowEdit,
      onCellEdit,
      onBeforeCopy,
      onColumnChange,
      onBlockLoad,
      onLoadError,
    },
  };

  useImperativeHandle(ref, () => grid.current as DataGridHandle, []);
  const viewsEnabled = views !== undefined;
  const viewsKey = views?.storageKey;

  // Criação: só as props estruturais recriam a grade.
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const now = latest.current;
    const instance = createDataGrid(element, {
      columns: now.columns,
      data: source === undefined ? (now.rows ?? []) : undefined,
      source,
      pageSize,
      rowId: now.rowId,
      rowLabel: now.rowLabel,
      copy,
      position,
      label,
      selectable,
      toolbar,
      exportFormats: now.exportFormats,
      exportOptions: now.exportOptions,
      rowHeight,
      virtualColumns,
      overscan,
      locale,
      currency,
      preferencesKey,
      texts: now.texts,
      groupBy: now.groupBy,
      groupsExpanded,
      groupable,
      totals,
      exportTotals,
      filterChips,
      bulkActions: now.bulkActions,
      selectAllResults,
      editMode,
      addRow,
      createRowId: now.createRowId
        ? () => (latest.current.createRowId as () => string)()
        : undefined,
      // Estável: trocar a identidade da função a cada render não recria a grade.
      validateRow: (values, row) => latest.current.validateRow?.(values, row),
      views: viewsEnabled
        ? {
            ...now.views,
            // O app é o dono da lista quando há `onChange`; as funções são estáveis.
            onChange: now.views?.onChange
              ? (list, detail) => latest.current.views?.onChange?.(list, detail)
              : undefined,
          }
        : undefined,
    });
    grid.current = instance;
    if (now.sort) instance.setSort(now.sort);
    if (now.filters) instance.setFilters(now.filters);
    if (now.selectedIds) instance.setSelection(now.selectedIds);

    const detail = <T,>(event: Event) => (event as CustomEvent<T>).detail;
    const listeners: [string, (event: Event) => void][] = [
      [
        'eds:datagrid-sort',
        (e) => latest.current.handlers.onSortChange?.(detail<{ sort: SortCriterion[] }>(e).sort),
      ],
      [
        'eds:datagrid-filter',
        (e) => {
          const d = detail<{ filters: Record<string, FilterValue>; search: string }>(e);
          latest.current.handlers.onFiltersChange?.(d.filters, d.search);
        },
      ],
      [
        'eds:datagrid-group',
        (e) => latest.current.handlers.onGroupByChange?.(detail<{ groupBy: string[] }>(e).groupBy),
      ],
      [
        'eds:datagrid-select-change',
        (e) => {
          const d = detail<DataGridSelectChangeDetail>(e);
          latest.current.handlers.onSelectedIdsChange?.(d.selected);
          latest.current.handlers.onSelectionChange?.(d.selection);
        },
      ],
      [
        'eds:datagrid-bulk-action',
        (e) => {
          const d = detail<DataGridBulkActionDetail>(e);
          settleResult(latest.current.handlers.onBulkAction?.(d), e, d.respondWith);
        },
      ],
      [
        'eds:datagrid-row-add',
        (e) => {
          const d = detail<DataGridRowAddDetail>(e);
          settleResult(latest.current.handlers.onRowAdd?.(d), e, d.respondWith);
        },
      ],
      [
        'eds:datagrid-view-change',
        (e) => latest.current.handlers.onViewChange?.(detail<DataGridViewChangeDetail>(e)),
      ],
      [
        'eds:datagrid-row-edit',
        (e) => {
          const d = detail<DataGridRowEditDetail>(e);
          settleResult(latest.current.handlers.onRowEdit?.(d), e, d.respondWith);
        },
      ],
      [
        'eds:datagrid-edit',
        (e) => {
          const d = detail<DataGridEditDetail>(e);
          settleResult(latest.current.handlers.onCellEdit?.(d), e, d.respondWith);
        },
      ],
      [
        'eds:datagrid-copy',
        (e) => {
          const result = latest.current.handlers.onBeforeCopy?.(detail<DataGridCopyDetail>(e));
          if (result === false) e.preventDefault();
        },
      ],
      [
        'eds:datagrid-column-change',
        (e) => latest.current.handlers.onColumnChange?.(detail<{ action: string; key: string }>(e)),
      ],
      [
        'eds:datagrid-load',
        (e) =>
          latest.current.handlers.onBlockLoad?.(
            detail<{ block: number; rows: number; total: number | null }>(e),
          ),
      ],
      [
        'eds:datagrid-error',
        (e) => latest.current.handlers.onLoadError?.(detail<{ error: unknown }>(e).error),
      ],
    ];
    for (const [name, fn] of listeners) element.addEventListener(name, fn);
    return () => {
      for (const [name, fn] of listeners) element.removeEventListener(name, fn);
      instance.destroy();
      grid.current = null;
    };
  }, [
    source,
    pageSize,
    label,
    selectable,
    copy,
    position,
    toolbar,
    rowHeight,
    virtualColumns,
    overscan,
    locale,
    currency,
    preferencesKey,
    groupsExpanded,
    groupable,
    totals,
    exportTotals,
    filterChips,
    selectAllResults,
    editMode,
    addRow,
    viewsEnabled,
    viewsKey,
  ]);

  // Visões em modo controlado: a lista do app vence a da grade.
  const viewsList = views?.list;
  useEffect(() => {
    const current = grid.current;
    if (!current || !viewsList) return;
    const own = current.getViews().filter((v) => !v.preset);
    const next = viewsList.map((v) => ({ name: v.name, state: v.state }));
    if (
      !sameJson(
        own.map((v) => ({ name: v.name, state: v.state })),
        next,
      )
    ) {
      current.setViews(viewsList);
    }
  }, [viewsList]);

  // Ações do lote: só troca quando o conteúdo muda (a identidade do array pode mudar a cada render).
  const appliedBulk = useRef(JSON.stringify(bulkActions ?? []));
  useEffect(() => {
    const json = JSON.stringify(bulkActions ?? []);
    if (json === appliedBulk.current) return;
    appliedBulk.current = json;
    grid.current?.setBulkActions(bulkActions ?? []);
  }, [bulkActions]);

  // Sincronização das props de dados, na ordem: colunas, linhas, estado controlado.
  const firstColumns = useRef(true);
  useEffect(() => {
    if (firstColumns.current) {
      firstColumns.current = false;
      return;
    }
    grid.current?.setColumns(columns);
  }, [columns]);

  const firstRows = useRef(true);
  useEffect(() => {
    if (firstRows.current) {
      firstRows.current = false;
      return;
    }
    if (source === undefined && rows) grid.current?.setData(rows);
  }, [rows, source]);

  useEffect(() => {
    const current = grid.current;
    if (current && sort && !sameJson(current.getState().sort, sort)) current.setSort(sort);
  }, [sort]);

  useEffect(() => {
    const current = grid.current;
    if (current && filters && !sameJson(current.getState().filters, filters)) {
      current.setFilters(filters);
    }
  }, [filters]);

  useEffect(() => {
    const current = grid.current;
    if (current && groupBy && !sameJson(current.getState().groupBy, groupBy)) {
      current.setGroupBy(groupBy);
    }
  }, [groupBy]);

  useEffect(() => {
    const current = grid.current;
    if (!current || !selectedIds) return;
    const now = current.getSelection();
    if (now.length !== selectedIds.length || selectedIds.some((id) => !now.includes(id))) {
      current.setSelection(selectedIds);
    }
  }, [selectedIds]);

  return <div ref={host} {...rest} />;
});
