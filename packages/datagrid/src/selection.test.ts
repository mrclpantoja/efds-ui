import { describe, expect, it } from 'vitest';
import {
  boxState,
  createSelection,
  groupMembers,
  headerState,
  isSelected,
  offersAll,
  replaceIds,
  selectEverything,
  selectedCount,
  setMany,
  toSelection,
  toggleOne,
} from './selection';
import type { DataGridColumn, DataGridRow, TableQuery } from './types';

const query = () => ({ page: 1 }) as unknown as TableQuery;

describe('seleção por ids', () => {
  it('marca, desmarca e conta', () => {
    const s = createSelection();
    toggleOne(s, 'a', 10);
    toggleOne(s, 'b', 10);
    toggleOne(s, 'a', 10);
    expect([...s.ids]).toEqual(['b']);
    expect(selectedCount(s, 10)).toBe(1);
    expect(toSelection(s, 10, query)).toEqual({ scope: 'ids', ids: ['b'], count: 1 });
  });
});

describe('todos os resultados', () => {
  it('conta total menos excluídas e linhas novas já chegam marcadas', () => {
    const s = createSelection();
    selectEverything(s);
    expect(isSelected(s, 'qualquer')).toBe(true);
    toggleOne(s, 'x', 100);
    expect(isSelected(s, 'x')).toBe(false);
    expect(selectedCount(s, 100)).toBe(99);
    expect(toSelection(s, 100, query)).toEqual({
      scope: 'all',
      excluded: ['x'],
      count: 99,
      query: { page: 1 },
    });
    toggleOne(s, 'x', 100);
    expect(s.excluded.size).toBe(0);
  });

  it('excluir todas volta a ids vazio', () => {
    const s = createSelection();
    selectEverything(s);
    setMany(s, ['a', 'b', 'c'], false, 3);
    expect(s.all).toBe(false);
    expect(s.ids.size).toBe(0);
    expect(selectedCount(s, 3)).toBe(0);
  });

  it('cabeçalho: marcado sem exclusões, parcial com elas', () => {
    const s = createSelection();
    selectEverything(s);
    expect(headerState(s, ['a'])).toEqual({ checked: true, indeterminate: false });
    toggleOne(s, 'a', 5);
    expect(headerState(s, ['a'])).toEqual({ checked: false, indeterminate: true });
  });

  it('setSelection volta a ids', () => {
    const s = createSelection();
    selectEverything(s);
    replaceIds(s, ['1', '2']);
    expect(s.all).toBe(false);
    expect([...s.ids]).toEqual(['1', '2']);
  });
});

describe('oferta de "todos os resultados"', () => {
  it('só com todas as carregadas marcadas e mais linhas no servidor', () => {
    const s = createSelection();
    setMany(s, ['a', 'b'], true, 50);
    expect(offersAll(s, ['a', 'b'], 50)).toBe(true);
    expect(offersAll(s, ['a', 'b', 'c'], 50)).toBe(false);
    expect(offersAll(s, ['a', 'b'], 2)).toBe(false);
    expect(offersAll(s, ['a', 'b'], null)).toBe(false);
    selectEverything(s);
    expect(offersAll(s, ['a', 'b'], 50)).toBe(false);
  });
});

describe('caixa de três estados', () => {
  it('vazia, parcial e marcada', () => {
    const s = createSelection();
    expect(boxState(s, ['a', 'b'])).toEqual({ checked: false, indeterminate: false });
    toggleOne(s, 'a', 9);
    expect(boxState(s, ['a', 'b'])).toEqual({ checked: false, indeterminate: true });
    toggleOne(s, 'b', 9);
    expect(boxState(s, ['a', 'b'])).toEqual({ checked: true, indeterminate: false });
    expect(boxState(s, [])).toEqual({ checked: false, indeterminate: false });
  });
});

describe('groupMembers', () => {
  const columns: DataGridColumn[] = [
    { key: 'cidade', label: 'Cidade' },
    { key: 'situacao', label: 'Situação' },
  ];
  const rows: DataGridRow[] = [
    { id: 1, cidade: 'Pelotas', situacao: 'Pago' },
    { id: 2, cidade: 'pelotas', situacao: 'Aberto' },
    { id: 3, cidade: 'Bagé', situacao: 'Pago' },
    { id: 4, cidade: '', situacao: 'Pago' },
  ];

  it('inclui subgrupos nos grupos do nível acima (caminho de buildGroupedView)', () => {
    const map = groupMembers(rows, columns, ['cidade', 'situacao']);
    expect(map.get('pelotas')?.map((r) => r.id)).toEqual([1, 2]);
    expect(map.get('pelotas\u001fpago')?.map((r) => r.id)).toEqual([1]);
    expect(map.get('\u0000')?.map((r) => r.id)).toEqual([4]);
    expect(map.get('\u0000\u001fpago')?.map((r) => r.id)).toEqual([4]);
  });

  it('sem coluna válida não há grupos', () => {
    expect(groupMembers(rows, columns, ['nenhuma']).size).toBe(0);
  });
});
