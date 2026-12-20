import { useMemo } from 'react';
import { DataGrid, type DataGridColumn, type DataGridRow } from '@efds-ui/datagrid/react';

const TOTAL_COLUNAS = 120;

/** 120 colunas de meses fictícios: só as que cabem na janela horizontal existem no DOM. */
function gerarColunas(): DataGridColumn[] {
  const lista: DataGridColumn[] = [{ key: 'unidade', label: 'Unidade', width: 180, pin: 'start' }];
  for (let c = 1; c < TOTAL_COLUNAS; c++) {
    lista.push({ key: `m${c}`, label: `Período ${c}`, type: 'number', width: 120 });
  }
  return lista;
}

function gerarLinhas(quantidade: number): DataGridRow[] {
  return Array.from({ length: quantidade }, (_, r) => {
    const linha: DataGridRow = { unidade: `Unidade ${String(r + 1).padStart(4, '0')}` };
    for (let c = 1; c < TOTAL_COLUNAS; c++) linha[`m${c}`] = ((r * 31 + c * 17) % 9000) / 10;
    return linha;
  });
}

export default function ColunasVirtuais() {
  const colunas = useMemo(() => gerarColunas(), []);
  const linhas = useMemo(() => gerarLinhas(2000), []);
  return (
    <DataGrid
      columns={colunas}
      rows={linhas}
      rowId="unidade"
      label="Indicadores por período, 120 colunas"
    />
  );
}
