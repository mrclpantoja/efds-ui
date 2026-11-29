import type { Formatter } from './format';
import { niceScale, type NiceScale } from './scale';
import { estimateWidth } from './svg';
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

/** Folga mínima entre dois rótulos vizinhos do eixo. */
const LABEL_GAP = 12;

/** Passo para os rótulos de categoria não se sobreporem (largura estimada do mais largo + folga). */
export function labelStep(labels: string[], band: number, size = 12, firstAtStart = false): number {
  const widest = labels.reduce((w, l) => Math.max(w, estimateWidth(l, size)), 0);
  // O primeiro rótulo ancorado no início ocupa meia largura a mais até o vizinho centralizado.
  const need = widest * (firstAtStart ? 1.5 : 1) + LABEL_GAP;
  return Math.max(1, Math.ceil(need / Math.max(1, band)));
}

/**
 * Escala de valores com a densidade de marcas que cabe no eixo: reduz o número de marcas (5 → 2)
 * até os rótulos não se tocarem. `length` é o comprimento do eixo em px; no eixo horizontal
 * conta a largura estimada do rótulo, no vertical a altura da linha de texto.
 */
export function fitScale(
  min: number,
  max: number,
  length: number,
  label: (tick: number, scaleMax: number) => string,
  horizontal: boolean,
  size = 12,
): NiceScale {
  let scale = niceScale(min, max, 5);
  for (let count = 5; count >= 2; count--) {
    scale = niceScale(min, max, count);
    const widest = scale.ticks.reduce(
      (w, t) => Math.max(w, estimateWidth(label(t, scale.max), size)),
      0,
    );
    const slot = horizontal ? widest + LABEL_GAP : size + 6;
    if (scale.ticks.length * slot <= length) return scale;
  }
  return scale;
}
