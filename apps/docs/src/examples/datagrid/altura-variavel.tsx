import { useMemo } from 'react';
import { DataGrid, type DataGridColumn, type DataGridRow } from '@efds-ui/datagrid/react';

const colunas: DataGridColumn[] = [
  { key: 'protocolo', label: 'Protocolo', width: 130 },
  { key: 'assunto', label: 'Assunto', width: 240, wrap: true },
  { key: 'resumo', label: 'Resumo', width: 360, wrap: true },
  { key: 'cidade', label: 'Cidade', width: 150 },
];

const assuntos = ['Revisão de contrato', 'Pedido de certidão', 'Atualização cadastral', 'Recurso'];
const trechos = [
  'Documento enviado pelo balcão virtual',
  'aguarda conferência da equipe responsável',
  'com anexos em formato digital e prazo de resposta de dez dias úteis',
];
const cidades = ['Pelotas', 'Rio Grande', 'Bagé', 'Jaguarão'];

/** Dados fictícios: o resumo tem de uma a três frases, então a altura da linha varia. */
function gerar(quantidade: number): DataGridRow[] {
  return Array.from({ length: quantidade }, (_, i) => ({
    protocolo: `PRT-${String(i + 1).padStart(5, '0')}`,
    assunto: assuntos[i % assuntos.length],
    resumo: trechos.slice(0, 1 + (i % 3)).join(', ') + '.',
    cidade: cidades[(i * 3) % cidades.length],
  }));
}

export default function AlturaVariavel() {
  const linhas = useMemo(() => gerar(5000), []);
  return (
    <DataGrid
      columns={colunas}
      rows={linhas}
      rowId="protocolo"
      label="Protocolos, linhas de altura variável"
      rowHeight="auto"
    />
  );
}
