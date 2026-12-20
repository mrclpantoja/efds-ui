/**
 * Seleção por intervalo sem DOM: da âncora até a linha clicada (ou alcançada pelo teclado). A âncora
 * é um **id** (ordenar ou filtrar não a perde); linhas de grupo são puladas e, no modo remoto, as
 * linhas ainda não carregadas entram na contagem de "faltam" em vez de na seleção.
 */

export interface RangeResult {
  /** Ids das linhas carregadas do intervalo, na ordem da vista. */
  ids: string[];
  /** Posições (na vista) das linhas carregadas, na mesma ordem de `ids`. */
  indexes: number[];
  /** Linhas ainda não carregadas dentro do intervalo (só no modo remoto). */
  missing: number;
}

/**
 * Linhas entre as posições `a` e `b` (inclusive, em qualquer ordem). `idAt` devolve o id da linha,
 * `null` para uma linha que não é de dados (grupo) e `undefined` para uma linha ainda não carregada.
 */
export function rangeBetween(
  a: number,
  b: number,
  idAt: (index: number) => string | null | undefined,
): RangeResult {
  const out: RangeResult = { ids: [], indexes: [], missing: 0 };
  const from = Math.min(a, b);
  const to = Math.max(a, b);
  for (let i = from; i <= to; i++) {
    const id = idAt(i);
    if (id === undefined) out.missing++;
    else if (id !== null) {
      out.ids.push(id);
      out.indexes.push(i);
    }
  }
  return out;
}

/**
 * Próxima linha de dados a partir de `from` na direção `dir`, pulando linhas de grupo; `-1` se não
 * há. `isGroup` diz se a posição é de grupo; `last` é a última posição de dados.
 */
export function nextDataRow(
  from: number,
  dir: 1 | -1,
  last: number,
  isGroup: (index: number) => boolean,
): number {
  for (let i = from + dir; i >= 0 && i <= last; i += dir) {
    if (!isGroup(i)) return i;
  }
  return -1;
}

/**
 * Passo de Shift+seta: afastar-se da âncora estende (marca o intervalo até o destino); voltar
 * para ela encolhe (desmarca a linha que ficou para trás).
 */
export function extendStep(anchor: number, current: number, target: number): 'extend' | 'shrink' {
  return Math.abs(target - anchor) < Math.abs(current - anchor) ? 'shrink' : 'extend';
}
