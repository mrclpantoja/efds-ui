import { bindAll, type Behavior } from '../core/registry';
import { mergeRuns } from '../core/merge';
import { gridColumn, headerLeaves } from '../core/table-grid';
import { columnIndex } from '../core/table-hub';
import { setMergePlanner, type MergeRect } from '../core/table-merge';
import { dataRows } from '../core/table-rows';

type Cell = HTMLTableCellElement;

/** Atributos de valor que as células cobertas repetem, para busca, ordenação e exportação. */
const VALUE_ATTRIBUTES = ['data-value', 'data-sort-value', 'data-filter-value'] as const;
const EDITABLE = '[data-eds-editable]:not([data-eds-editable="false"])';

/** Célula mesclada no HTML do autor (`rowspan`/`colspan`): um valor em várias posições. */
interface Group {
  cells: Set<Cell>;
  /** Célula que guarda o conteúdo de verdade (as outras têm o texto ou uma cópia). */
  home: Cell;
}

const clean = (text: string | null): string => (text ?? '').replace(/\s+/g, ' ').trim();

const setAttr = (el: Element, name: string, value: string | null) => {
  if (value === null) el.removeAttribute(name);
  else if (el.getAttribute(name) !== value) el.setAttribute(name, value);
};

/** Cópia do conteúdo para outro trecho da mescla: sem ids nem campos (não duplica o envio). */
function copyOf(home: Cell): Node[] {
  const box = home.cloneNode(true) as Cell;
  for (const field of box.querySelectorAll('input, select, textarea')) field.remove();
  for (const el of box.querySelectorAll('[id]')) el.removeAttribute('id');
  return Array.from(box.childNodes);
}

/**
 * Mesclagem de células no corpo da Table (`table[data-eds-table-merge]`).
 *
 * - Sem valor: respeita os `rowspan` e `colspan` escritos no HTML.
 * - Com colunas (`"regiao uf"`: ids de `data-eds-col` ou posições a partir de 1): também junta as
 *   linhas vizinhas de valor igual, e a ordem da lista é a hierarquia.
 *
 * Toda linha fica com todas as células no DOM: as cobertas levam `data-merge="covered"` (o CSS as
 * esconde) e o mesmo valor. Por isso busca, filtros, ordenação, colunas e exportação continuam
 * lendo a célula pelo índice. O que muda depois de cada um deles é só a disposição, refeita aqui.
 */
export const tableMergeBehavior: Behavior = {
  name: 'table-merge',
  selector: 'table[data-eds-table-merge]:not([data-eds-table-merge="false"])',
  bind(el) {
    if (!(el instanceof HTMLTableElement)) return;
    const table = el;
    const groupOf = new WeakMap<Cell, Group>();
    const groups = new Set<Group>();
    /** Células já lidas: o `rowspan` delas é nosso, não do autor. */
    const seen = new WeakSet<Cell>();
    const copies = new WeakSet<Cell>();
    /** Células com marcação de mescla agora. */
    let marked = new Set<Cell>();

    // ---- Colunas automáticas -------------------------------------------------------------
    let headers: { source: string; list: Cell[] } | null = null;
    /** Guarda os cabeçalhos, não os índices: a coluna pode ser reordenada depois. */
    const autoColumns = (): number[] => {
      const source = table.getAttribute('data-eds-table-merge') ?? '';
      if (headers?.source !== source || headers.list.some((th) => !th.isConnected)) {
        const leaves = headerLeaves(table);
        const list = source
          .split(/[\s,]+/)
          .filter((token) => token !== '' && token !== 'true')
          .map((token) => {
            const n = Number(token);
            return leaves[Number.isInteger(n) && n > 0 ? n - 1 : columnIndex(table, token)];
          })
          .filter((th): th is Cell => th !== undefined);
        headers = { source, list };
      }
      return headers.list.map(gridColumn);
    };

    // ---- Leitura do HTML -----------------------------------------------------------------
    /** Completa as linhas novas: cada posição coberta por uma mescla do autor ganha uma célula. */
    const expand = () => {
      for (const body of Array.from(table.tBodies)) {
        let pending: ({ group: Group; left: number } | undefined)[] = [];
        for (const row of Array.from(body.rows)) {
          const own = Array.from(row.cells);
          if (own.length > 0 && own.every((cell) => seen.has(cell))) {
            pending = [];
            continue;
          }
          let column = 0;
          const cover = (group: Group, before: Cell | null) => {
            const cell = group.home.cloneNode(false) as Cell;
            for (const name of ['id', 'rowspan', 'colspan', 'data-merge', 'data-merge-last']) {
              cell.removeAttribute(name);
            }
            cell.textContent = group.home.textContent;
            seen.add(cell);
            group.cells.add(cell);
            groupOf.set(cell, group);
            row.insertBefore(cell, before);
          };
          const fromAbove = (before: Cell | null) => {
            for (let above = pending[column]; above; above = pending[column]) {
              cover(above.group, before);
              above.left -= 1;
              if (above.left === 0) pending[column] = undefined;
              column += 1;
            }
          };
          for (const cell of own) {
            fromAbove(cell);
            const fresh = !seen.has(cell);
            const across = fresh ? cell.colSpan : 1;
            const down = fresh ? (cell.rowSpan === 0 ? Infinity : cell.rowSpan) : 1;
            seen.add(cell);
            // A linha de "vazio" ocupa a tabela inteira e não é dado.
            if (cell.classList.contains('eds-table-empty') || (across === 1 && down === 1)) {
              column += across;
              continue;
            }
            const group: Group = { cells: new Set([cell]), home: cell };
            groups.add(group);
            groupOf.set(cell, group);
            cell.removeAttribute('rowspan');
            cell.removeAttribute('colspan');
            const next = cell.nextElementSibling as Cell | null;
            for (let i = 0; i < across; i += 1) {
              if (i > 0) cover(group, next);
              if (down > 1) pending[column + i] = { group, left: down - 1 };
            }
            column += across;
          }
          fromAbove(null);
        }
      }
    };

    // ---- Disposição ----------------------------------------------------------------------
    const keyOf = (cell: Cell | undefined): string =>
      cell
        ? [
            clean(cell.textContent),
            cell.getAttribute('data-value') ?? '',
            cell.getAttribute('data-sort-value') ?? '',
          ].join('\u0000')
        : '';

    const plan = (rows: HTMLTableRowElement[], columns: number[]): MergeRect[] => {
      const rects: MergeRect[] = [];
      const taken = new Set<Cell>();
      const at = (r: number, c: number) => rows[r]?.cells[columns[c] ?? -1];
      // Mesclas do autor: depois de ordenar ou reordenar, cada trecho contínuo é um retângulo.
      rows.forEach((row, r) => {
        columns.forEach((index, c) => {
          const cell = row.cells[index];
          const group = cell && groupOf.get(cell);
          if (!cell || !group || taken.has(cell)) return;
          const same = (y: number, x: number) => {
            const other = at(y, x);
            return other !== undefined && groupOf.get(other) === group;
          };
          let colSpan = 1;
          while (same(r, c + colSpan)) colSpan += 1;
          let rowSpan = 1;
          while (rows[r + rowSpan]?.parentElement === row.parentElement && same(r + rowSpan, c)) {
            rowSpan += 1;
          }
          for (let y = r; y < r + rowSpan; y += 1) {
            for (let x = c; x < c + colSpan; x += 1) taken.add(at(y, x) as Cell);
          }
          rects.push({ row: r, column: c, rowSpan, colSpan });
        });
      });
      const auto = autoColumns();
      if (auto.length > 0) {
        const cellAt = (r: number, i: number) => rows[r]?.cells[auto[i] ?? -1];
        const keys = auto.map((_, i) => rows.map((_row, r) => keyOf(cellAt(r, i))));
        for (const run of mergeRuns({
          rows: rows.length,
          columns: auto.length,
          keyAt: (r, i) => keys[i]?.[r] ?? '',
          skip: (r, i) => {
            const cell = cellAt(r, i);
            return (
              !cell || groupOf.has(cell) || cell.matches(EDITABLE) || clean(cell.textContent) === ''
            );
          },
          breakAt: (r) => rows[r]?.parentElement !== rows[r - 1]?.parentElement,
        })) {
          const column = columns.indexOf(auto[run.column] ?? -1);
          if (column >= 0) rects.push({ row: run.row, column, rowSpan: run.rowSpan, colSpan: 1 });
        }
      }
      return rects;
    };

    /** Conteúdo das mesclas do autor: fica numa célula visível, e as demais repetem o valor. */
    const fill = (group: Group, leads: Cell[]) => {
      const first = leads[0];
      if (!first) return;
      const text = group.home.textContent ?? '';
      if (!leads.includes(group.home)) {
        const old = group.home;
        first.replaceChildren(...Array.from(old.childNodes));
        old.textContent = text;
        copies.delete(first);
        group.home = first;
      }
      for (const cell of group.cells) {
        if (cell === group.home) continue;
        for (const name of VALUE_ATTRIBUTES) setAttr(cell, name, group.home.getAttribute(name));
        if (leads.includes(cell)) {
          const nodes = copyOf(group.home);
          const same =
            copies.has(cell) &&
            nodes.length === cell.childNodes.length &&
            nodes.every((node, i) => node.isEqualNode(cell.childNodes[i] ?? null));
          if (!same) cell.replaceChildren(...nodes);
          copies.add(cell);
        } else if (copies.has(cell) || cell.textContent !== text || cell.firstElementChild) {
          copies.delete(cell);
          cell.textContent = text;
        }
      }
    };

    const layout = (all = false) => {
      const rows = dataRows(table).filter((row) => all || !row.hidden);
      const leaves = headerLeaves(table);
      let count = leaves.length;
      for (const row of rows) count = Math.max(count, row.cells.length);
      const columns = Array.from({ length: count }, (_, i) => i).filter((i) => !leaves[i]?.hidden);
      const next = new Set<Cell>();
      const leads = new Map<Group, Cell[]>();
      for (const rect of plan(rows, columns)) {
        for (let y = rect.row; y < rect.row + rect.rowSpan; y += 1) {
          for (let x = rect.column; x < rect.column + rect.colSpan; x += 1) {
            const cell = rows[y]?.cells[columns[x] ?? -1];
            if (!cell) continue;
            next.add(cell);
            const lead = y === rect.row && x === rect.column;
            setAttr(cell, 'data-merge', lead ? 'lead' : 'covered');
            setAttr(cell, 'rowspan', lead && rect.rowSpan > 1 ? String(rect.rowSpan) : null);
            setAttr(cell, 'colspan', lead && rect.colSpan > 1 ? String(rect.colSpan) : null);
            setAttr(
              cell,
              'data-merge-last',
              lead && rect.row + rect.rowSpan === rows.length ? '' : null,
            );
            const group = lead ? groupOf.get(cell) : undefined;
            if (group) leads.set(group, [...(leads.get(group) ?? []), cell]);
          }
        }
      }
      for (const cell of marked) {
        if (next.has(cell)) continue;
        for (const name of ['rowspan', 'colspan', 'data-merge-last']) cell.removeAttribute(name);
        // Mescla do autor fora da vista: segue marcada (a edição na célula não a abre).
        if (groupOf.has(cell)) setAttr(cell, 'data-merge', 'covered');
        else cell.removeAttribute('data-merge');
      }
      marked = next;
      for (const group of groups) {
        for (const cell of group.cells) {
          if (!cell.isConnected && cell !== group.home) group.cells.delete(cell);
        }
        if (group.cells.size === 1 && !group.home.isConnected) groups.delete(group);
        else fill(group, leads.get(group) ?? []);
      }
    };

    // ---- Ligação -------------------------------------------------------------------------
    const observer =
      typeof MutationObserver === 'undefined' ? null : new MutationObserver(() => refresh());
    const refresh = () => {
      expand();
      layout();
      // As próprias escritas não pedem outra rodada.
      observer?.takeRecords();
    };
    setMergePlanner(table, plan);
    refresh();
    observer?.observe(table, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['hidden', 'data-eds-table-merge', ...VALUE_ATTRIBUTES],
    });

    return () => {
      observer?.disconnect();
      layout(true);
      setMergePlanner(table, null);
      // Volta ao HTML comum: as automáticas mostram todas as células; as do autor ficam com
      // `rowspan` e `colspan`, sem as células acrescentadas.
      for (const cell of marked) {
        const covered = cell.getAttribute('data-merge') === 'covered';
        cell.removeAttribute('data-merge');
        cell.removeAttribute('data-merge-last');
        if (!groupOf.has(cell)) cell.removeAttribute('rowspan');
        else if (covered) cell.remove();
      }
    };
  },
};

export function initTableMerge(root: ParentNode = document): () => void {
  return bindAll(root, [tableMergeBehavior]);
}
