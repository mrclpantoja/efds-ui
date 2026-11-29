import { describe, expect, it } from 'vitest';
import { buildView, cycleSort, scrollForRow, windowRange } from './model';

describe('windowRange', () => {
  it('janela visível mais overscan, limitada às bordas', () => {
    expect(windowRange(0, 400, 40, 10000, 5)).toEqual({ first: 0, last: 14 });
    expect(windowRange(4000, 400, 40, 10000, 5)).toEqual({ first: 95, last: 114 });
    expect(windowRange(399_600, 400, 40, 10000, 5)).toEqual({ first: 9985, last: 9999 });
  });

  it('sem linhas, janela vazia', () => {
    expect(windowRange(0, 400, 40, 0, 5).last).toBe(-1);
  });
});

describe('scrollForRow', () => {
  it('só rola quando a linha sai da área visível', () => {
    expect(scrollForRow(5, 0, 400, 40)).toBe(0);
    expect(scrollForRow(20, 0, 400, 40)).toBe(440);
    expect(scrollForRow(2, 400, 400, 40)).toBe(80);
  });
});

describe('cycleSort', () => {
  it('cicla nenhuma, crescente, decrescente, nenhuma', () => {
    let sort = cycleSort([], 'a', false);
    expect(sort).toEqual([{ key: 'a', direction: 'ascending' }]);
    sort = cycleSort(sort, 'a', false);
    expect(sort).toEqual([{ key: 'a', direction: 'descending' }]);
    expect(cycleSort(sort, 'a', false)).toEqual([]);
  });

  it('sem Shift troca o critério; com Shift acumula', () => {
    const base = cycleSort([], 'a', false);
    expect(cycleSort(base, 'b', false)).toEqual([{ key: 'b', direction: 'ascending' }]);
    expect(cycleSort(base, 'b', true).map((c) => c.key)).toEqual(['a', 'b']);
    expect(cycleSort(cycleSort(base, 'b', true), 'a', true)[0]).toEqual({
      key: 'a',
      direction: 'descending',
    });
  });
});

describe('buildView', () => {
  const rows = [
    { nome: 'Álamo', n: 10 },
    { nome: 'Bruno', n: 2 },
    { nome: 'ana', n: 33 },
  ];
  const cols = [
    { key: 'nome', label: 'Nome' },
    { key: 'n', label: 'N', type: 'number' as const },
  ];

  it('busca sem acento e caixa, filtra por faixa e ordena por número', () => {
    expect(buildView(rows, cols, { sort: [], filters: {}, search: 'alamo' }, 'pt-BR')).toHaveLength(
      1,
    );
    expect(
      buildView(rows, cols, { sort: [], filters: { n: { gte: '5' } }, search: '' }, 'pt-BR').map(
        (r) => r.n,
      ),
    ).toEqual([10, 33]);
    expect(
      buildView(
        rows,
        cols,
        { sort: [{ key: 'n', direction: 'ascending' }], filters: {}, search: '' },
        'pt-BR',
      ).map((r) => r.n),
    ).toEqual([2, 10, 33]);
  });

  it('não altera o original', () => {
    const copy = [...rows];
    buildView(
      rows,
      cols,
      { sort: [{ key: 'nome', direction: 'descending' }], filters: {}, search: '' },
      'pt-BR',
    );
    expect(rows).toEqual(copy);
  });
});
