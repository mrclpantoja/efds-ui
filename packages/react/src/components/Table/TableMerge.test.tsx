import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from './Table';
import { filterTableData, mergeTableData } from './data';

const vendas = [
  { regiao: 'Sul', uf: 'SC', cidade: 'Lages' },
  { regiao: 'Sul', uf: 'SC', cidade: 'Itajaí' },
  { regiao: 'Sul', uf: 'RS', cidade: 'Pelotas' },
  { regiao: 'Norte', uf: 'AP', cidade: 'Macapá' },
];

function Vendas({ rows }: { rows: typeof vendas }) {
  const merged = mergeTableData(rows, ['regiao', 'uf']);
  return (
    <Table caption="Vendas">
      <TableHead>
        <TableRow>
          <TableHeaderCell>Região</TableHeaderCell>
          <TableHeaderCell>UF</TableHeaderCell>
          <TableHeaderCell>Cidade</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {rows.map((v, i) => (
          <TableRow key={v.cidade}>
            <TableCell {...merged.cellProps(i, 'regiao')}>{v.regiao}</TableCell>
            <TableCell {...merged.cellProps(i, 'uf')}>{v.uf}</TableCell>
            <TableCell>{v.cidade}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

describe('mergeTableData', () => {
  it('marca a primeira célula e as cobertas, sem tirar nenhuma do DOM', () => {
    const { container } = render(<Vendas rows={vendas} />);
    const rows = Array.from(container.querySelectorAll('tbody tr')) as HTMLTableRowElement[];
    expect(rows.map((r) => r.cells.length)).toEqual([3, 3, 3, 3]);
    expect(rows[0]?.cells[0]?.rowSpan).toBe(3);
    expect(rows[0]?.cells[1]?.rowSpan).toBe(2);
    expect(rows[1]?.cells[0]?.getAttribute('data-merge')).toBe('covered');
    expect(rows[3]?.cells[0]?.hasAttribute('data-merge')).toBe(false);
  });

  it('acompanha as linhas filtradas', () => {
    const { container, rerender } = render(<Vendas rows={vendas} />);
    rerender(<Vendas rows={filterTableData(vendas, 'sul')} />);
    const first = container.querySelector('tbody td') as HTMLTableCellElement;
    expect(first.rowSpan).toBe(3);
    expect(first.hasAttribute('data-merge-last')).toBe(true);
    rerender(<Vendas rows={filterTableData(vendas, 'pelotas')} />);
    expect(container.querySelector('[data-merge], [rowspan]')).toBeNull();
  });

  it('devolve as mesclas para o exportador e não junta vazios', () => {
    expect(mergeTableData(vendas, ['regiao', 'uf']).merges).toEqual([
      { row: 0, key: 'regiao', rowSpan: 3 },
      { row: 0, key: 'uf', rowSpan: 2 },
    ]);
    expect(mergeTableData([{ a: '' }, { a: null }, { a: undefined }], ['a']).merges).toEqual([]);
  });
});
