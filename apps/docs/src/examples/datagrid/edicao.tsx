import { useState } from 'react';
import {
  DataGrid,
  type DataGridColumn,
  type DataGridEditDetail,
  type SortCriterion,
} from '@efds-ui/datagrid/react';
import { gerarPedidos } from './dados';

const linhas = gerarPedidos(300);

const colunas: DataGridColumn[] = [
  { key: 'id', label: 'Pedido', width: 130 },
  { key: 'cliente', label: 'Cliente', width: 200, editable: true },
  {
    key: 'situacao',
    label: 'Situação',
    width: 160,
    editable: true,
    editor: 'select',
    options: [
      { value: 'Aberto', label: 'Aberto' },
      { value: 'Em análise', label: 'Em análise' },
      { value: 'Pago', label: 'Pago' },
      { value: 'Cancelado', label: 'Cancelado' },
    ],
  },
  {
    key: 'total',
    label: 'Total',
    type: 'currency',
    width: 150,
    editable: true,
    validate: (valor) =>
      typeof valor === 'number' && valor >= 0 ? null : 'Informe um valor igual ou maior que zero.',
  },
];

export default function Edicao() {
  const [ordem, setOrdem] = useState<SortCriterion[]>([{ key: 'total', direction: 'descending' }]);
  const [ultima, setUltima] = useState('Nenhuma edição ainda.');
  const aoEditar = (d: DataGridEditDetail) => {
    setUltima(`${d.rowId}: ${d.key} de "${String(d.previous)}" para "${String(d.value)}".`);
  };
  return (
    <>
      <DataGrid
        columns={colunas}
        rows={linhas}
        rowId="id"
        label="Pedidos editáveis"
        sort={ordem}
        onSortChange={setOrdem}
        onCellEdit={aoEditar}
      />
      <p className="eds-text-small" aria-live="polite">
        {ultima}
      </p>
    </>
  );
}
