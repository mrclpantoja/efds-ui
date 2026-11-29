import { useCallback, useState } from 'react';
import { DataGrid, type DataGridColumn, type DataGridSource } from '@efds-ui/datagrid/react';
import { gerarPedidos } from './dados';

const colunas: DataGridColumn[] = [
  { key: 'id', label: 'Pedido', width: 130 },
  { key: 'cliente', label: 'Cliente', width: 220 },
  { key: 'cidade', label: 'Cidade', width: 160 },
  { key: 'total', label: 'Total', type: 'currency', width: 150 },
];

const todas = gerarPedidos(50000);

/** Simula a API do sistema: aplica a consulta (page, size, q) e atrasa a resposta. */
const fonte: DataGridSource = (consulta, sinal) =>
  new Promise((resolve, reject) => {
    const tempo = window.setTimeout(() => {
      let lista = todas;
      const busca = consulta.q.toLowerCase();
      if (busca) lista = lista.filter((r) => String(r.cliente).toLowerCase().includes(busca));
      const inicio = (consulta.page - 1) * consulta.size;
      resolve({ rows: lista.slice(inicio, inicio + consulta.size), total: lista.length });
    }, 350);
    sinal.addEventListener('abort', () => {
      window.clearTimeout(tempo);
      reject(new DOMException('Cancelado', 'AbortError'));
    });
  });

export default function Remoto() {
  const [blocos, setBlocos] = useState(0);
  const aoCarregar = useCallback(() => setBlocos((n) => n + 1), []);
  return (
    <>
      <DataGrid
        columns={colunas}
        source={fonte}
        pageSize={100}
        rowId="id"
        label="Pedidos (fonte remota)"
        onBlockLoad={aoCarregar}
      />
      <p className="eds-text-small">
        {blocos} bloco(s) de 100 linhas pedidos ao servidor simulado.
      </p>
    </>
  );
}
