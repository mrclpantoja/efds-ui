import { useMemo } from 'react';
import { DataGrid, type DataGridColumn } from '@efds-ui/datagrid/react';
import { gerarPedidos } from './dados';

const colunas: DataGridColumn[] = [
  { key: 'id', label: 'Pedido', width: 130 },
  { key: 'cliente', label: 'Cliente', width: 200 },
  { key: 'cidade', label: 'Cidade', width: 160 },
  { key: 'situacao', label: 'Situação', width: 140 },
  { key: 'total', label: 'Total', type: 'currency', width: 150 },
];

export default function Visoes() {
  const linhas = useMemo(() => gerarPedidos(500), []);
  return (
    <DataGrid
      columns={colunas}
      rows={linhas}
      rowId="id"
      label="Pedidos, visões salvas"
      views={{
        // Sem storageKey nem lista, nada é guardado. Aqui as visões ficam neste navegador.
        storageKey: 'docs-datagrid-visoes',
        // Deixa a busca de fora: ela pode ter dado pessoal.
        include: ['filters', 'sort', 'group', 'columns'],
        presets: [
          {
            name: 'Pagos, maiores primeiro',
            state: {
              filters: { situacao: 'Pago' },
              sort: [{ key: 'total', direction: 'descending' }],
            },
          },
        ],
      }}
    />
  );
}
