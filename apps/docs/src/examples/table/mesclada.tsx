import { useState } from 'react';
import {
  EmptyState,
  Input,
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableExport,
  TableHead,
  TableHeaderCell,
  TableRow,
  TableToolbar,
  mergeTableData,
  sortTableData,
  useTableFilter,
  type ExportData,
  type TableSortState,
} from '@efds-ui/react';

const unidades = [
  { regiao: 'Sul', uf: 'SC', cidade: 'Itajaí', pedidos: 42, total: 318000 },
  { regiao: 'Sul', uf: 'SC', cidade: 'Lages', pedidos: 18, total: 96500 },
  { regiao: 'Sul', uf: 'RS', cidade: 'Pelotas', pedidos: 27, total: 154200 },
  { regiao: 'Sul', uf: 'RS', cidade: 'Passo Fundo', pedidos: 18, total: 120750 },
  { regiao: 'Norte', uf: 'AP', cidade: 'Macapá', pedidos: 31, total: 187400 },
  { regiao: 'Norte', uf: 'AP', cidade: 'Santana', pedidos: 12, total: 64300 },
  { regiao: 'Norte', uf: 'PA', cidade: 'Belém', pedidos: 55, total: 402900 },
];

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export default function Mesclada() {
  const [ordem, setOrdem] = useState<TableSortState | null>(null);
  const { rows, status, inputProps } = useTableFilter(unidades);
  const linhas = sortTableData(rows, ordem);
  // Sempre por último, sobre as linhas que vão para a tela.
  const mescla = mergeTableData(linhas, ['regiao', 'uf']);

  const dados = (): ExportData => ({
    columns: [
      { key: 'regiao', label: 'Região' },
      { key: 'uf', label: 'UF' },
      { key: 'cidade', label: 'Cidade' },
      { key: 'pedidos', label: 'Pedidos', type: 'number' },
      { key: 'total', label: 'Total', type: 'currency' },
    ],
    rows: linhas.map((u) => ({ ...u })),
    merges: mescla.merges,
  });

  return (
    <div>
      <TableToolbar>
        <Input
          type="search"
          size="sm"
          placeholder="Buscar"
          aria-label="Buscar unidade"
          {...inputProps}
        />
        <TableExport
          size="sm"
          formats={['xlsx', 'pdf']}
          getData={dados}
          filename="unidades"
          title="Vendas por unidade"
        />
      </TableToolbar>

      <Table
        caption="Vendas por unidade, com região e UF mescladas"
        sort={ordem}
        onSortChange={setOrdem}
        status={status}
      >
        <TableHead>
          <TableRow>
            <TableHeaderCell sortKey="regiao">Região</TableHeaderCell>
            <TableHeaderCell sortKey="uf">UF</TableHeaderCell>
            <TableHeaderCell sortKey="cidade">Cidade</TableHeaderCell>
            <TableHeaderCell numeric sortKey="pedidos">
              Pedidos
            </TableHeaderCell>
            <TableHeaderCell numeric sortKey="total">
              Total
            </TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {linhas.length === 0 && (
            <TableEmpty colSpan={5}>
              <EmptyState title="Nenhum resultado" />
            </TableEmpty>
          )}
          {linhas.map((u, i) => (
            <TableRow key={u.cidade}>
              <TableCell {...mescla.cellProps(i, 'regiao')}>{u.regiao}</TableCell>
              <TableCell {...mescla.cellProps(i, 'uf')}>{u.uf}</TableCell>
              <TableCell>{u.cidade}</TableCell>
              <TableCell numeric>{u.pedidos}</TableCell>
              <TableCell numeric>{moeda.format(u.total)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
