import { useMemo, useState } from 'react';
import { DataGrid, type DataGridColumn } from '@efds-ui/datagrid/react';
import { gerarPedidos } from './dados';

const colunas: DataGridColumn[] = [
  { key: 'id', label: 'Pedido', width: 130, pin: 'start' },
  { key: 'cliente', label: 'Cliente', width: 200 },
  { key: 'cidade', label: 'Cidade', width: 160 },
  { key: 'situacao', label: 'Situação', width: 140 },
  { key: 'data', label: 'Data', type: 'date', width: 130 },
  { key: 'total', label: 'Total', type: 'currency', width: 150 },
];

export default function Basico() {
  const linhas = useMemo(() => gerarPedidos(10000), []);
  const [selecionadas, setSelecionadas] = useState<string[]>([]);
  return (
    <>
      <DataGrid
        columns={colunas}
        rows={linhas}
        rowId="id"
        label="Pedidos (10.000 linhas)"
        selectable
        exportFormats={['csv', 'xlsx']}
        onSelectedIdsChange={setSelecionadas}
      />
      <p className="eds-text-small">{selecionadas.length} pedido(s) selecionado(s).</p>
    </>
  );
}
