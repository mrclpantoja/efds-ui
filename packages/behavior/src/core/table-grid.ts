/**
 * Posição real das colunas quando o cabeçalho tem mais de uma linha ou células com `colspan` e
 * `rowspan`. Num cabeçalho agrupado, `th.cellIndex` conta só as células da própria linha e não
 * corresponde ao índice da célula no corpo.
 */

const headRows = (table: HTMLTableElement): HTMLTableRowElement[] => {
  const head = table.tHead?.rows;
  if (head && head.length > 0) return Array.from(head);
  return table.rows[0] ? [table.rows[0]] : [];
};

/** Cabeçalho mapeado: `grid[linha][coluna]` é a célula que ocupa a posição. */
function headerGrid(table: HTMLTableElement): HTMLTableCellElement[][] {
  const rows = headRows(table);
  const grid: HTMLTableCellElement[][] = rows.map(() => []);
  rows.forEach((row, r) => {
    let c = 0;
    for (const cell of Array.from(row.cells)) {
      while (grid[r]?.[c]) c += 1;
      const down = cell.rowSpan === 0 ? rows.length : cell.rowSpan;
      for (let y = r; y < Math.min(rows.length, r + down); y += 1) {
        for (let x = c; x < c + cell.colSpan; x += 1) (grid[y] as HTMLTableCellElement[])[x] = cell;
      }
      c += cell.colSpan;
    }
  });
  return grid;
}

/** Índice da coluna do corpo a que o cabeçalho corresponde (a primeira, se ele cobre várias). */
export function gridColumn(th: HTMLTableCellElement): number {
  const table = th.closest('table');
  if (!table || headRows(table).length <= 1) {
    let index = 0;
    for (let el = th.previousElementSibling; el; el = el.previousElementSibling) {
      index += (el as HTMLTableCellElement).colSpan || 1;
    }
    return index;
  }
  for (const row of headerGrid(table)) {
    const at = row.indexOf(th);
    if (at >= 0) return at;
  }
  return th.cellIndex;
}

/** O cabeçalho mais próximo do corpo em cada coluna. */
export function headerLeaves(table: HTMLTableElement): HTMLTableCellElement[] {
  const grid = headerGrid(table);
  return grid[grid.length - 1] ?? [];
}

/** Cabeçalhos da coluna, do grupo mais alto até o mais próximo do corpo, sem repetir. */
export function headerPath(table: HTMLTableElement, column: number): HTMLTableCellElement[] {
  const path = headerGrid(table)
    .map((row) => row[column])
    .filter((th): th is HTMLTableCellElement => th !== undefined);
  return path.filter((th, i) => path.indexOf(th) === i);
}
