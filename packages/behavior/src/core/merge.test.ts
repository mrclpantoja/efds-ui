import { describe, expect, it } from 'vitest';
import { mergeRuns } from './merge';

const run = (table: string[][], skip?: (r: number, c: number) => boolean) =>
  mergeRuns({
    rows: table.length,
    columns: table[0]?.length ?? 0,
    keyAt: (r, c) => table[r]?.[c] ?? '',
    skip,
  });

describe('mergeRuns', () => {
  it('junta só linhas vizinhas de valor igual', () => {
    expect(run([['A'], ['A'], ['B'], ['A']])).toEqual([{ row: 0, column: 0, rowSpan: 2 }]);
    expect(run([])).toEqual([]);
  });

  it('respeita a hierarquia: a segunda coluna não atravessa a primeira', () => {
    const rows = [
      ['SC', 'São José'],
      ['RS', 'São José'],
      ['RS', 'São José'],
    ];
    expect(run(rows)).toEqual([
      { row: 1, column: 0, rowSpan: 2 },
      { row: 1, column: 1, rowSpan: 2 },
    ]);
  });

  it('não junta a célula pulada nem as vizinhas a ela', () => {
    const rows = [['A'], ['A'], ['A'], ['A']];
    expect(run(rows, (r) => r === 1)).toEqual([{ row: 2, column: 0, rowSpan: 2 }]);
    expect(run(rows, () => true)).toEqual([]);
  });

  it('coluna pai vazia e igual não separa a filha', () => {
    const rows = [
      ['', 'X'],
      ['', 'X'],
    ];
    expect(run(rows, (_r, c) => c === 0)).toEqual([{ row: 0, column: 1, rowSpan: 2 }]);
  });
});
