/** Regras puras da comparação antes e depois, iguais no HTML e no React. */

/** Valor do controle dentro de 0 a 100 (inteiro); NaN vira 50. */
export function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 50;
  return Math.min(100, Math.max(0, Math.round(value)));
}
