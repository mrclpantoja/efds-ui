/**
 * Ponto de encontro entre a mesclagem da Table (`components/table-merge.ts`) e quem precisa saber
 * das mesclas sem depender dela (exportação). Sem módulo ligado, nenhuma tabela tem mescla.
 */

/** Retângulo mesclado; `row` e `column` são posições nas listas pedidas. */
export interface MergeRect {
  row: number;
  column: number;
  rowSpan: number;
  colSpan: number;
}

/** Calcula as mesclas de um recorte da tabela: linhas e índices de coluna, na ordem dada. */
export type MergePlanner = (rows: HTMLTableRowElement[], columns: number[]) => MergeRect[];

const planners = new WeakMap<HTMLTableElement, MergePlanner>();

export function setMergePlanner(table: HTMLTableElement, planner: MergePlanner | null): void {
  if (planner) planners.set(table, planner);
  else planners.delete(table);
}

export function planMerges(
  table: HTMLTableElement,
  rows: HTMLTableRowElement[],
  columns: number[],
): MergeRect[] {
  return planners.get(table)?.(rows, columns) ?? [];
}

export const hasMerges = (table: HTMLTableElement): boolean => planners.has(table);
