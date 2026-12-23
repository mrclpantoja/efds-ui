/** Tipos públicos da exportação de tabelas. Sem DOM: valem em Node e em qualquer framework. */

export type ExportFormat = 'csv' | 'json' | 'xlsx' | 'pdf';

/**
 * Tipo da coluna. `percent` guarda pontos percentuais (12,5 = 12,5%); `currency` usa R$.
 * Sem `type`, o tipo vem do primeiro valor preenchido (número, data ou texto).
 */
export type ExportColumnType = 'text' | 'number' | 'currency' | 'date' | 'percent';

export interface ExportColumn {
  /** Chave do valor em cada linha (e do objeto no JSON). */
  key: string;
  /** Texto do cabeçalho. */
  label: string;
  type?: ExportColumnType;
}

/**
 * Célula mesclada no arquivo. As linhas cobertas continuam com o valor em `rows`: o CSV e o JSON o
 * repetem; o Excel e o PDF mostram uma célula só. Se os valores cobertos não forem todos iguais
 * (linha retirada em `eds:table-beforeexport`, por exemplo), a mescla encolhe ou é ignorada.
 */
export interface ExportMerge {
  /** Primeira linha, na ordem de `rows` (base 0). */
  row: number;
  /** `key` da primeira coluna. */
  key: string;
  /** Linhas ocupadas. Padrão: 1. */
  rowSpan?: number;
  /** Colunas ocupadas. Padrão: 1. */
  colSpan?: number;
}

export interface ExportData {
  columns: ExportColumn[];
  rows: Record<string, unknown>[];
  /** Células mescladas do corpo (Excel e PDF). */
  merges?: ExportMerge[];
}

export interface ExportOptions {
  /** Nome do arquivo; a extensão é acrescentada (ou mantida, se já for a do formato). */
  filename?: string;
  /** Título (PDF: cabeçalho da primeira página; XLSX: nome da planilha, se não houver `sheetName`). */
  title?: string;
  /** Subtítulo do PDF. */
  subtitle?: string;
  /** Nome da planilha do XLSX (máximo de 31 caracteres, sem `[ ] : * ? / \`). */
  sheetName?: string;
  /** Locale BCP 47 de datas e números (e do `/Lang` do PDF). Padrão: o de `configure({ locale })` (pt-BR). */
  locale?: string;
  /** Instante de "Gerado em" e da data dos arquivos. Padrão: agora. Útil em testes. */
  now?: Date;
}
