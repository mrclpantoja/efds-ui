/**
 * Navegação do modo planilha (`<Table editAdvance="down">`) pelo DOM: cada célula editável é um
 * componente independente, então o próximo botão de edição é achado na tabela.
 */
const BUTTON = ':scope > .eds-table-cell-edit';

const visible = (row: HTMLTableRowElement): boolean =>
  !row.hidden && row.getAttribute('aria-hidden') !== 'true';

const rowsOf = (table: HTMLTableElement): HTMLTableRowElement[] =>
  Array.from(table.tBodies)
    .flatMap((body) => Array.from(body.rows))
    .filter(visible);

/** Coluna oculta (`hidden` da Table avançada) ou `display: none` não recebe o avanço. */
const shown = (cell: HTMLElement): boolean =>
  !cell.hidden && cell.ownerDocument.defaultView?.getComputedStyle(cell).display !== 'none';

const buttonIn = (cell: HTMLTableCellElement | undefined): HTMLElement | null =>
  cell && shown(cell) && cell.matches('td[data-eds-editable]:not([data-eds-editable="false"])')
    ? cell.querySelector<HTMLElement>(BUTTON)
    : null;

export const isAdvance = (cell: HTMLElement | null): boolean =>
  cell?.closest('table')?.getAttribute('data-eds-edit-advance') === 'down';

/** Botão de edição da mesma coluna, na próxima (1) ou anterior (-1) linha visível. */
export function verticalTarget(cell: HTMLTableCellElement, dir: 1 | -1): HTMLElement | null {
  const table = cell.closest('table');
  const row = cell.parentElement as HTMLTableRowElement | null;
  if (!table || !row) return null;
  const rows = rowsOf(table);
  for (let i = rows.indexOf(row) + dir; i >= 0 && i < rows.length; i += dir) {
    const target = buttonIn(rows[i]?.cells[cell.cellIndex]);
    if (target) return target;
  }
  return null;
}

/** Próxima (1) ou anterior (-1) célula editável na ordem de leitura. */
export function sequentialTarget(cell: HTMLTableCellElement, dir: 1 | -1): HTMLElement | null {
  const table = cell.closest('table');
  const row = cell.parentElement as HTMLTableRowElement | null;
  if (!table || !row) return null;
  const inRow = Array.from(row.cells).filter(
    (c) => shown(c) && c.matches('td[data-eds-editable]:not([data-eds-editable="false"])'),
  );
  const next = inRow[inRow.indexOf(cell) + dir];
  if (next) return buttonIn(next);
  const rows = rowsOf(table);
  for (let i = rows.indexOf(row) + dir; i >= 0 && i < rows.length; i += dir) {
    const list = Array.from(rows[i]?.cells ?? []).filter(
      (c) => shown(c) && c.matches('td[data-eds-editable]:not([data-eds-editable="false"])'),
    );
    const target = buttonIn(dir === 1 ? list[0] : list[list.length - 1]);
    if (target) return target;
  }
  return null;
}
