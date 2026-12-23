import type { Formatter } from './format';
import { niceScale, type NiceScale } from './scale';
import { estimateWidth, num, svg } from './svg';
import type { MapItem } from './draw-map';
import type {
  ChartBand,
  ChartData,
  ChartMap,
  ChartReferenceLine,
  ChartScale,
  ChartSelectDetail,
  ChartTexts,
  ChartType,
} from './types';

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
  type: ChartType;
  /** Barra e área empilhadas até 100%: `data` já traz frações e `fmt` formata em percentual. */
  percent: boolean;
  referenceLines: ChartReferenceLine[];
  /** Scatter: formatador do eixo x e nomes dos eixos. */
  xfmt: Formatter;
  xLabel: string;
  yLabel: string;
  target?: number;
  bands: ChartBand[];
  /** Cascata: índices que são saldo. */
  totals: number[];
  /** Mapa: desenho, áreas na ordem da lista e modo de cor. */
  map?: ChartMap;
  items: MapItem[];
  scale: ChartScale;
}

/** Conteúdo da dica quando o tipo não segue o padrão "categoria + uma linha por série". */
export interface TipContent {
  title: string;
  rows: { label: string; value: string; series?: number; cls?: string; active?: boolean }[];
}

export type Nav = { i: number; s: number };

export interface Plot {
  /** Altura final do SVG. */
  height: number;
  /** Qual seta percorre as categorias: `x` (esquerda/direita), `y` (cima/baixo) ou `ring` (todas). */
  axis: 'x' | 'y' | 'ring';
  /** Marca sob o ponteiro quando o tipo não é "uma categoria por faixa" (scatter, mapa de calor, árvore…). */
  hit?(x: number, y: number, target: Element | null): Nav | null;
  /** Dica própria. */
  tip?(i: number, s: number): TipContent;
  /** Fala própria ao percorrer com o teclado. */
  status?(i: number, s: number): string;
  /** Teclado próprio: devolve a próxima marca ou `null` se a tecla não é do tipo. */
  nav?(key: string, cur: Nav | null): Nav | null;
  /** `detail` de `eds:chart-select`. */
  select?(i: number, s: number): ChartSelectDetail;
  /** Categoria sob um ponto (coordenadas do SVG); -1 fora do gráfico. */
  catAt(x: number, y: number): number;
  /** Série mais próxima do ponteiro na categoria `i` (clique fora das marcas); `null` sem dado. */
  seriesNear?(i: number, x: number, y: number): number | null;
  /** Onde ancorar a dica. */
  anchor(i: number, s: number): { x: number; y: number };
  /** Destaca a marca (ou limpa com `null`). */
  setActive(i: number | null, s: number | null): void;
}

/** Índice da menor distância; `null` (sem dado) fica de fora. */
export function nearestIndex(distances: (number | null)[]): number | null {
  let best: number | null = null;
  distances.forEach((d, k) => {
    if (d !== null && (best === null || d < distances[best]!)) best = k;
  });
  return best;
}

/** Distância de `p` ao intervalo entre `a` e `b` (zero dentro dele). */
export function gapTo(p: number, a: number, b: number): number {
  return Math.max(0, Math.min(a, b) - p, p - Math.max(a, b));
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

/** Formatador de eixos e valores em percentual (empilhado até 100%). */
export function percentFormatter(fmt: Formatter): Formatter {
  return {
    ...fmt,
    value: (n) => fmt.percent(n),
    axis: (n) => fmt.percent(n),
  };
}

/**
 * Linhas de referência tracejadas com rótulo. `pos` converte o valor em coordenada do eixo de valores;
 * horizontal = eixo de valores no sentido x. Com `min` ou `max` fixos, a linha que cai fora da escala não é
 * desenhada (ficaria sobre o eixo ou o cabeçalho); ela continua no resumo falado.
 */
export function drawReferenceLines(
  root: SVGElement,
  lines: ChartReferenceLine[],
  pos: (value: number) => number,
  box: { left: number; top: number; iw: number; ih: number; horizontal?: boolean },
  fmt: Formatter,
): void {
  const { left, top, iw, ih, horizontal } = box;
  for (const line of lines) {
    const p = pos(line.value);
    const [from, to] = horizontal ? [left, left + iw] : [top, top + ih];
    if (gapTo(p, from, to) > 0.5) continue;
    const text = line.label ? `${line.label}: ${fmt.value(line.value)}` : fmt.value(line.value);
    if (horizontal) {
      const atEnd = p > left + iw / 2;
      root.append(
        svg('line', {
          class: 'eds-chart-reference',
          x1: num(p),
          x2: num(p),
          y1: top,
          y2: top + ih,
        }),
        svg(
          'text',
          {
            class: 'eds-chart-reference-label',
            x: num(p + (atEnd ? -4 : 4)),
            y: top - 3,
            'text-anchor': atEnd ? 'end' : 'start',
          },
          text,
        ),
      );
    } else {
      // O rótulo cai sobre barras e áreas: ganha um fundo próprio. Junto ao topo, vai para baixo da linha.
      const boxW = Math.min(iw, estimateWidth(text) + 12);
      const boxY = p - 21 < 0 ? p + 3 : p - 21;
      root.append(
        svg('line', {
          class: 'eds-chart-reference',
          x1: left,
          x2: left + iw,
          y1: num(p),
          y2: num(p),
        }),
        svg('rect', {
          class: 'eds-chart-reference-bg',
          x: num(left + iw - boxW),
          y: num(boxY),
          width: num(boxW),
          height: 18,
          rx: 3,
        }),
        svg(
          'text',
          {
            class: 'eds-chart-reference-label',
            x: num(left + iw - 6),
            y: num(boxY + 13),
            'text-anchor': 'end',
          },
          text,
        ),
      );
    }
  }
}

/** Passos da escala sequencial (5 degraus) e o degrau de um valor. */
export const SEQ_STEPS = 5;

export function seqStep(t: number): number {
  return Math.max(0, Math.min(SEQ_STEPS - 1, Math.floor(t * SEQ_STEPS)));
}

/** Classe do degrau: `eds-chart-q1…q5` (positivo) ou `eds-chart-n1…n5` (negativo). */
export function seqClass(step: number, negative = false): string {
  return `eds-chart-${negative ? 'n' : 'q'}${step + 1}`;
}
