import { useState } from 'react';
import { DataGrid, type DataGridColumn, type DataGridRowEditDetail } from '@efds-ui/datagrid/react';
import { gerarPedidos } from './dados';

const linhas = gerarPedidos(300);

const colunas: DataGridColumn[] = [
  { key: 'id', label: 'Pedido', width: 130 },
  { key: 'cliente', label: 'Cliente', width: 220, editable: true },
  { key: 'cidade', label: 'Cidade', width: 160, editable: true },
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

/** Simula a API: recusa a cidade "Atlântida", como uma resposta 422 por campo. */
function salvar(valores: Record<string, unknown>): Promise<void> {
  return new Promise((resolve, reject) => {
    window.setTimeout(() => {
      if (valores.cidade === 'Atlântida') {
        reject(
          Object.assign(new Error('Dados recusados.'), {
            errors: { cidade: ['Cidade não encontrada no cadastro.'] },
          }),
        );
      } else resolve();
    }, 900);
  });
}

export default function EdicaoLinha() {
  const [ultima, setUltima] = useState('Nenhuma linha salva ainda.');
  const aoEditar = async (d: DataGridRowEditDetail) => {
    await salvar(d.values);
    setUltima(`${d.rowId}: ${Object.keys(d.values).length} campo(s) salvo(s).`);
  };
  return (
    <>
      <DataGrid
        columns={colunas}
        rows={linhas}
        rowId="id"
        rowLabel={(linha) => String(linha.id)}
        label="Pedidos, edição por linha"
        editMode="row"
        onRowEdit={aoEditar}
      />
      <p className="eds-text-small">{ultima}</p>
    </>
  );
}
