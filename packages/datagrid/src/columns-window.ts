/** Virtualização de colunas: quais colunas desenhar. Sem DOM. */

/** A grade passa de 30 colunas visíveis: liga sozinha. */
export const VIRTUAL_COLUMN_THRESHOLD = 30;

/** Folga, em px, desenhada além da janela horizontal. */
export const COLUMN_OVERSCAN = 240;

/**
 * Índices das colunas a desenhar: as que cruzam a janela horizontal (com folga) e as obrigatórias
 * (fixas, a ativa, as em edição). Ordem crescente, sem repetição.
 */
export function visibleColumns(
  sizes: readonly number[],
  scrollLeft: number,
  viewport: number,
  forced: Iterable<number> = [],
  overscan = COLUMN_OVERSCAN,
): number[] {
  const out = new Set<number>();
  for (const i of forced) if (i >= 0 && i < sizes.length) out.add(i);
  const from = Math.max(0, scrollLeft) - overscan;
  const to = Math.max(0, scrollLeft) + Math.max(viewport, 0) + overscan;
  let x = 0;
  for (let i = 0; i < sizes.length; i++) {
    const w = sizes[i] ?? 0;
    if (x + w > from && x < to) out.add(i);
    x += w;
    if (x >= to) {
      // Já passou da janela: o resto só entra se for obrigatório.
      break;
    }
  }
  return [...out].sort((a, b) => a - b);
}

/** Rolagem horizontal mínima que deixa a coluna `index` inteira visível, fora das fixas. */
export function scrollLeftForColumn(
  sizes: readonly number[],
  index: number,
  scrollLeft: number,
  viewport: number,
  padStart: number,
  padEnd: number,
): number {
  let left = 0;
  for (let i = 0; i < index; i++) left += sizes[i] ?? 0;
  const right = left + (sizes[index] ?? 0);
  if (left - padStart < scrollLeft) return Math.max(0, left - padStart);
  if (right + padEnd > scrollLeft + viewport) return Math.max(0, right + padEnd - viewport);
  return scrollLeft;
}
