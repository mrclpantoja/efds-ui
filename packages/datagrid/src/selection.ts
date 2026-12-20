/** Estado da seleção da grade sem DOM: ids marcados, "todos os resultados" com exceções e caixa de grupo. */
import { GROUP_SEP, groupKey } from './model';
import type { DataGridColumn, DataGridRow, DataGridSelection, TableQuery } from './types';

export interface SelectionState {
  /** `true`: todos os resultados da consulta, menos `excluded`. */
  all: boolean;
  ids: Set<string>;
  excluded: Set<string>;
}

export interface BoxState {
  checked: boolean;
  indeterminate: boolean;
}

export const createSelection = (): SelectionState => ({
  all: false,
  ids: new Set(),
  excluded: new Set(),
});

export function resetSelection(s: SelectionState): void {
  s.all = false;
  s.ids.clear();
  s.excluded.clear();
}

export const isSelected = (s: SelectionState, id: string): boolean =>
  s.all ? !s.excluded.has(id) : s.ids.has(id);

/** Quantas linhas a seleção abrange; `total` só importa em `all`. */
export const selectedCount = (s: SelectionState, total: number): number =>
  s.all ? Math.max(0, total - s.excluded.size) : s.ids.size;

/** Em `all`, excluir tudo equivale a não ter seleção. */
function settle(s: SelectionState, total: number): void {
  if (s.all && s.excluded.size >= total) resetSelection(s);
}

export function setMany(
  s: SelectionState,
  ids: Iterable<string>,
  on: boolean,
  total: number,
): void {
  for (const id of ids) {
    if (s.all) {
      if (on) s.excluded.delete(id);
      else s.excluded.add(id);
    } else if (on) s.ids.add(id);
    else s.ids.delete(id);
  }
  settle(s, total);
}

export function toggleOne(s: SelectionState, id: string, total: number): void {
  setMany(s, [id], !isSelected(s, id), total);
}

export function selectEverything(s: SelectionState): void {
  resetSelection(s);
  s.all = true;
}

export function replaceIds(s: SelectionState, ids: Iterable<string>): void {
  resetSelection(s);
  for (const id of ids) s.ids.add(String(id));
}

/** Caixa marcada, vazia ou parcial para um conjunto de ids (grupo ou linhas carregadas). */
export function boxState(s: SelectionState, ids: readonly string[]): BoxState {
  if (ids.length === 0) return { checked: false, indeterminate: false };
  let picked = 0;
  for (const id of ids) if (isSelected(s, id)) picked++;
  return { checked: picked === ids.length, indeterminate: picked > 0 && picked < ids.length };
}

/** Caixa do cabeçalho: em `all`, marcada sem exclusões e parcial com elas. */
export function headerState(s: SelectionState, loaded: readonly string[]): BoxState {
  if (s.all) return { checked: s.excluded.size === 0, indeterminate: s.excluded.size > 0 };
  return boxState(s, loaded);
}

/** "Selecionar todas as {total}": todas as carregadas marcadas e há mais por carregar. */
export function offersAll(
  s: SelectionState,
  loaded: readonly string[],
  total: number | null,
): boolean {
  return (
    !s.all &&
    total !== null &&
    loaded.length > 0 &&
    total > loaded.length &&
    loaded.every((id) => s.ids.has(id))
  );
}

export function toSelection(
  s: SelectionState,
  total: number,
  query: () => TableQuery,
): DataGridSelection {
  return s.all
    ? { scope: 'all', excluded: [...s.excluded], count: selectedCount(s, total), query: query() }
    : { scope: 'ids', ids: [...s.ids], count: s.ids.size };
}

/**
 * Linhas de cada grupo, por caminho (o mesmo de `buildGroupedView`), inclusive as dos subgrupos e
 * as de grupos fechados. Uma passada sobre as linhas.
 */
export function groupMembers(
  rows: readonly DataGridRow[],
  columns: readonly DataGridColumn[],
  groupBy: readonly string[],
): Map<string, DataGridRow[]> {
  const defs = groupBy
    .map((key) => columns.find((c) => c.key === key))
    .filter((c): c is DataGridColumn => !!c);
  const out = new Map<string, DataGridRow[]>();
  if (defs.length === 0) return out;
  for (const row of rows) {
    const parts: string[] = [];
    for (const def of defs) {
      const id = groupKey(def, row[def.key]);
      parts.push(id === '' ? '\u0000' : id);
      const path = parts.join(GROUP_SEP);
      const list = out.get(path);
      if (list) list.push(row);
      else out.set(path, [row]);
    }
  }
  return out;
}
