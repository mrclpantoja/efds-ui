import { forwardRef, useEffect, useImperativeHandle, useRef, type HTMLAttributes } from 'react';
import type { ExportFormat, ExportOptions } from '@efds-ui/behavior/export';
import { createDataGrid } from '../grid';
import type {
  DataGrid as DataGridInstance,
  DataGridColumn,
  DataGridCopyDetail,
  DataGridEditDetail,
  DataGridRow,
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
  rowHeight?: number;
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
  /** Edição confirmada; devolver `false` recusa a gravação (a linha volta ao valor anterior). */
  onCellEdit?: (detail: DataGridEditDetail) => void | boolean;
  /** Antes de copiar; devolver `false` cancela. Reescrever `detail.text` altera o que vai à área de transferência. */
  onBeforeCopy?: (detail: DataGridCopyDetail) => void | boolean;
  onColumnChange?: (detail: { action: string; key: string; [extra: string]: unknown }) => void;
  onBlockLoad?: (detail: { block: number; rows: number; total: number | null }) => void;
  onLoadError?: (error: unknown) => void;
}

const sameJson = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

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
    handlers: {
      onSortChange,
      onFiltersChange,
      onGroupByChange,
      onSelectedIdsChange,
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
    handlers: {
      onSortChange,
      onFiltersChange,
      onGroupByChange,
      onSelectedIdsChange,
      onCellEdit,
      onBeforeCopy,
      onColumnChange,
      onBlockLoad,
      onLoadError,
    },
  };

  useImperativeHandle(ref, () => grid.current as DataGridHandle, []);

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
        (e) =>
          latest.current.handlers.onSelectedIdsChange?.(detail<{ selected: string[] }>(e).selected),
      ],
      [
        'eds:datagrid-edit',
        (e) => {
          const result = latest.current.handlers.onCellEdit?.(detail<DataGridEditDetail>(e));
          if (result === false) e.preventDefault();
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
    overscan,
    locale,
    currency,
    preferencesKey,
    groupsExpanded,
    groupable,
    totals,
    exportTotals,
    filterChips,
  ]);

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
