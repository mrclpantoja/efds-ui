/**
 * Regras da mesclagem de células, sem DOM: as mesmas no HTML e no React.
 */

export interface MergeRun {
  /** Primeira linha da sequência (base 0). */
  row: number;
  /** Posição da coluna na lista pedida (base 0). */
  column: number;
  /** Quantas linhas a célula ocupa (2 ou mais). */
  rowSpan: number;
}

export interface MergeRunsInput {
  rows: number;
  columns: number;
  /** Valor comparável da célula. */
  keyAt: (row: number, column: number) => string;
  /** A célula não pode ser mesclada (vazia, editável...). */
  skip?: (row: number, column: number) => boolean;
  /** Uma nova sequência começa nesta linha em todas as colunas (ex.: outro `tbody`). */
  breakAt?: (row: number) => boolean;
}

/**
 * Sequências de valores iguais em linhas vizinhas. A ordem das colunas é a hierarquia: uma coluna
 * só junta linhas que também são iguais nas colunas anteriores ("São José" de SC não se junta com
 * "São José" do RS quando a UF vem antes).
 */
export function mergeRuns({ rows, columns, keyAt, skip, breakAt }: MergeRunsInput): MergeRun[] {
  const out: MergeRun[] = [];
  const cut: boolean[] = Array.from({ length: rows }, (_, r) => r === 0 || !!breakAt?.(r));
  for (let column = 0; column < columns; column += 1) {
    let start = 0;
    let previous = '';
    const close = (end: number) => {
      if (end - start > 1) out.push({ row: start, column, rowSpan: end - start });
    };
    for (let r = 0; r < rows; r += 1) {
      const key = keyAt(r, column);
      if (r > 0 && key !== previous) cut[r] = true;
      if (cut[r] || skip?.(r, column) || (r > 0 && skip?.(r - 1, column))) {
        close(r);
        start = r;
      }
      previous = key;
    }
    close(rows);
  }
  return out;
}
