import { useMemo, useState } from 'react';
import { DataGrid, type DataGridColumn } from '@efds-ui/datagrid/react';
import { gerarPedidos } from './dados';

const colunas: DataGridColumn[] = [
  { key: 'id', label: 'Pedido', width: 150 },
  { key: 'cliente', label: 'Cliente', width: 200 },
  { key: 'cidade', label: 'Cidade', width: 160 },
  {
    key: 'situacao',
    label: 'Situação',
    width: 140,
    options: [
      { value: 'Aberto', label: 'Aberto' },
      { value: 'Em análise', label: 'Em análise' },
      { value: 'Pago', label: 'Pago' },
      { value: 'Cancelado', label: 'Cancelado' },
    ],
  },
  { key: 'data', label: 'Data', type: 'date', width: 130, aggregate: 'max' },
  { key: 'total', label: 'Total', type: 'currency', width: 150, aggregate: 'sum' },
];

export default function Agrupamento() {
  const linhas = useMemo(() => gerarPedidos(2000), []);
  const [grupos, setGrupos] = useState<string[]>(['situacao']);
  return (
    <>
      <DataGrid
        columns={colunas}
        rows={linhas}
        rowId="id"
        label="Pedidos por situação"
        groupBy={grupos}
        onGroupByChange={setGrupos}
        exportFormats={['csv', 'xlsx']}
      />
      <p className="eds-text-small">
        Agrupado por: {grupos.length > 0 ? grupos.join(', ') : 'nenhuma coluna'}.
      </p>
    </>
  );
}
