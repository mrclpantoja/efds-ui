import type { Formatter } from './format';
import type { ChartData, ChartTexts } from './types';

export interface DrawContext {
  svg: SVGSVGElement;
  width: number;
  /** Altura pedida (a rosca e a barra horizontal podem ignorar). */
  height?: number;
  data: ChartData;
  fmt: Formatter;
  uid: string;
  texts: ChartTexts;
  horizontal: boolean;
  stacked: boolean;
  valueLabels: boolean;
  min?: number;
  max?: number;
  /** Rosca: índice da fatia "Outros" (-1 se não houver). */
  otherIndex: number;
}

export interface Plot {
  /** Altura final do SVG. */
  height: number;
  /** Qual seta percorre as categorias: `x` (esquerda/direita), `y` (cima/baixo) ou `ring` (todas). */
  axis: 'x' | 'y' | 'ring';
  /** Categoria sob um ponto (coordenadas do SVG); -1 fora do gráfico. */
  catAt(x: number, y: number): number;
  /** Onde ancorar a dica. */
  anchor(i: number, s: number): { x: number; y: number };
  /** Destaca a marca (ou limpa com `null`). */
  setActive(i: number | null, s: number | null): void;
}

export function seriesClass(s: number, other = false): string {
  return other ? 'eds-chart-s-other' : `eds-chart-s${s + 1}`;
}

/** Passo para os rótulos de categoria não se sobreporem. */
export function labelStep(labels: string[], band: number, size = 12): number {
  const widest = labels.reduce((w, l) => Math.max(w, l.length * size * 0.58), 0);
  return Math.max(1, Math.ceil((widest + 8) / Math.max(1, band)));
}
