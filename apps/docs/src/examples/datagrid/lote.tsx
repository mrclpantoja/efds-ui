import { useState } from 'react';
import { useDialog } from '@efds-ui/react';
import {
  DataGrid,
  type DataGridBulkAction,
  type DataGridBulkActionDetail,
  type DataGridColumn,
  type DataGridSource,
} from '@efds-ui/datagrid/react';
import { gerarPedidos } from './dados';

const colunas: DataGridColumn[] = [
  { key: 'id', label: 'Pedido', width: 130 },
  { key: 'cliente', label: 'Cliente', width: 220 },
  { key: 'situacao', label: 'Situação', width: 160 },
  { key: 'total', label: 'Total', type: 'currency', width: 150 },
];

const acoes: DataGridBulkAction[] = [
  { id: 'arquivar', label: 'Arquivar' },
  { id: 'cancelar', label: 'Cancelar pedidos', tone: 'danger' },
];

const todas = gerarPedidos(5000);

/** Simula a API do sistema: página e busca no servidor. */
const fonte: DataGridSource = async (consulta) => {
  await new Promise((resolve) => window.setTimeout(resolve, 250));
  const busca = consulta.q.toLowerCase();
  const lista = busca
    ? todas.filter((r) => String(r.cliente).toLowerCase().includes(busca))
    : todas;
  const inicio = (consulta.page - 1) * consulta.size;
  return { rows: lista.slice(inicio, inicio + consulta.size), total: lista.length };
};

export default function Lote() {
  const dialog = useDialog();
  const [ultima, setUltima] = useState('Nenhuma ação executada.');

  const aoAcionar = async ({ action, selection }: DataGridBulkActionDetail) => {
    if (action === 'cancelar') {
      const sim = await dialog.confirm(
        `Cancelar ${selection.count} pedido(s)?`,
        'Cancelar pedidos',
        'danger',
      );
      if (!sim) return false; // desistiu: a seleção continua
    }
    // scope "all": envie ao servidor a consulta e as exceções, nunca só as linhas carregadas.
    const alvo =
      selection.scope === 'all'
        ? `todos os resultados da consulta, menos ${selection.excluded.length}`
        : `${selection.ids.length} id(s)`;
    await new Promise((resolve) => window.setTimeout(resolve, 900));
    setUltima(`${action}: ${selection.count} pedido(s), enviado como ${alvo}.`);
    return undefined;
  };

  return (
    <>
      <DataGrid
        columns={colunas}
        source={fonte}
        pageSize={100}
        rowId="id"
        label="Pedidos com ações em lote"
        selectable
        bulkActions={acoes}
        onBulkAction={aoAcionar}
      />
      <p className="eds-text-small" aria-live="polite">
        {ultima}
      </p>
    </>
  );
}
