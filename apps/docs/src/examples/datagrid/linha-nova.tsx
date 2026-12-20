import { useState } from 'react';
import { DataGrid, type DataGridColumn, type DataGridRowAddDetail } from '@efds-ui/datagrid/react';
import { gerarPedidos } from './dados';

const colunas: DataGridColumn[] = [
  { key: 'id', label: 'Pedido', width: 130 },
  { key: 'cliente', label: 'Cliente', width: 220, editable: true },
  { key: 'cidade', label: 'Cidade', width: 160, editable: true, defaultValue: 'Pelotas' },
  {
    key: 'total',
    label: 'Total',
    type: 'currency',
    width: 150,
    editable: true,
    defaultValue: 0,
    validate: (valor) =>
      typeof valor === 'number' && valor >= 0 ? null : 'Informe um valor igual ou maior que zero.',
  },
];

let proximo = 1000;

/** Simula a API: devolve o id gerado; recusa o cliente "Repetido" como um 422 por campo. */
function criar(valores: Record<string, unknown>): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    window.setTimeout(() => {
      if (valores.cliente === 'Repetido') {
        reject(
          Object.assign(new Error('Dados recusados.'), {
            errors: { cliente: ['Já existe um pedido para este cliente.'] },
          }),
        );
      } else resolve({ id: `PED-${++proximo}` });
    }, 700);
  });
}

export default function LinhaNova() {
  const [linhas, setLinhas] = useState(() => gerarPedidos(40));
  return (
    <DataGrid
      columns={colunas}
      rows={linhas}
      rowId="id"
      rowLabel={(linha) => String(linha.id)}
      label="Pedidos, linha nova"
      addRow
      validateRow={(valores) =>
        String(valores.cliente ?? '').trim() === '' ? { cliente: 'Informe o cliente.' } : null
      }
      onRowAdd={async (d: DataGridRowAddDetail) => {
        const criada = await criar(d.values);
        // Com respondWith, o objeto devolvido é mesclado e precisa trazer o id.
        setLinhas((atual) => [...atual, { ...d.values, ...criada }]);
        return criada;
      }}
    />
  );
}
