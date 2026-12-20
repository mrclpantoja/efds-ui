import { useMemo, useState } from 'react';
import { DataGrid, type DataGridColumn } from '@efds-ui/datagrid/react';
import { gerarPedidos } from './dados';

const colunas: DataGridColumn[] = [
  { key: 'id', label: 'Pedido', width: 130 },
  { key: 'cliente', label: 'Cliente', width: 200 },
  { key: 'cidade', label: 'Cidade', width: 160 },
  { key: 'total', label: 'Total', type: 'currency', width: 150 },
];

export default function Intervalo() {
  const linhas = useMemo(() => gerarPedidos(400), []);
  const [selecionadas, setSelecionadas] = useState<string[]>([]);
  return (
    <>
      <DataGrid
        columns={colunas}
        rows={linhas}
        rowId="id"
        label="Pedidos, seleção por intervalo"
        selectable
        onSelectedIdsChange={setSelecionadas}
      />
      <p className="eds-text-small">
        {selecionadas.length} pedido(s) selecionado(s). Marque uma caixa, depois use Shift+clique em
        outra, ou Shift+Seta para baixo numa célula.
      </p>
    </>
  );
}
