import type { DataGridTexts } from './types';

export const defaultTexts: DataGridTexts = {
  label: 'Tabela de dados',
  search: 'Buscar na tabela',
  searchPlaceholder: 'Buscar…',
  columns: 'Colunas',
  columnsTitle: 'Colunas visíveis',
  export: 'Exportar',
  selectAll: 'Selecionar todas as linhas',
  selectRow: 'Selecionar linha {row}',
  filter: 'Filtrar {column}',
  filterActive: 'Filtrar {column} (filtro ativo)',
  filterTitle: 'Filtro: {column}',
  contains: 'Contém',
  from: 'De',
  to: 'Até',
  apply: 'Aplicar',
  clear: 'Limpar',
  close: 'Fechar',
  edit: 'Editar {column}',
  loading: 'Carregando…',
  empty: 'Nenhum resultado.',
  error: 'Não foi possível carregar os dados.',
  retry: 'Tentar de novo',
  rowsOne: '1 linha.',
  rowsMany: '{count} linhas.',
  rowsNone: 'Nenhuma linha.',
  selectedCount: '{count} selecionadas.',
  selectedInView: '{count} selecionadas na busca, {total} no total.',
  sortedBy: 'Ordenado por {column}, {direction}.',
  sortCleared: 'Ordenação removida.',
  ascending: 'crescente',
  descending: 'decrescente',
  sortOrder: 'ordem {order}',
  resized: '{column}: largura de {width} pixels.',
  moved: '{column}: coluna {position} de {count}.',
  columnShown: 'Coluna {column} exibida.',
  columnHidden: 'Coluna {column} oculta.',
  edited: '{column} atualizado.',
  required: 'Informe um valor válido.',
  exported: 'Arquivo {file} gerado.',
};

export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}
