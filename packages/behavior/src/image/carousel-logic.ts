/**
 * Regras puras do Carrossel (páginas, vizinhos, indicadores, leitura dos atributos), iguais no HTML
 * (`components/carousel.ts`) e no React. "Início" é o índice do primeiro item visível; uma página
 * agrupa `perView` itens.
 */

export const AUTOPLAY_MIN = 5000;
export const AUTOPLAY_DEFAULT = 6000;
/** Acima disso os pontos viram "3 de 12". */
export const DOTS_MAX = 8;

export type CarouselIndicators = 'dots' | 'count' | 'none';
export type CarouselReason = 'user' | 'autoplay' | 'api';

/** `data-eds-carousel-autoplay`: milissegundos (mínimo 5000); presença sem valor = 6000; ausente = `null`. */
export function parseAutoplay(value: string | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const text = value.trim();
  if (text === '' || text === 'true') return AUTOPLAY_DEFAULT;
  if (text === 'false') return null;
  const n = Number(text);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.max(AUTOPLAY_MIN, Math.round(n));
}

export function normalizeAutoplay(ms: number | null | undefined): number | null {
  if (ms === null || ms === undefined || !Number.isFinite(ms) || ms <= 0) return null;
  return Math.max(AUTOPLAY_MIN, Math.round(ms));
}

/** `data-eds-carousel-indicators`: `dots` (padrão), `count` ou `none`. */
export function parseIndicators(value: string | null | undefined): CarouselIndicators {
  return value === 'count' || value === 'none' ? value : 'dots';
}

/** `dots` com mais de 8 páginas vira `count`. */
export function effectiveIndicators(mode: CarouselIndicators, pages: number): CarouselIndicators {
  return mode === 'dots' && pages > DOTS_MAX ? 'count' : mode;
}

/** Itens por vista, pela largura da faixa e a de um item (com a folga entre eles). */
export function perViewFrom(trackWidth: number, slideWidth: number, gap = 0): number {
  if (!(trackWidth > 0) || !(slideWidth > 0)) return 1;
  return Math.max(1, Math.round((trackWidth + gap) / (slideWidth + gap)));
}

const safe = (n: number) => Math.max(1, Math.trunc(n) || 1);

export function pageCount(total: number, perView: number): number {
  return total <= 0 ? 0 : Math.ceil(total / safe(perView));
}

/** Maior índice de início possível (a faixa não rola além do último item). */
export function maxStart(total: number, perView: number): number {
  return Math.max(0, total - safe(perView));
}

export function clampStart(index: number, total: number, perView: number): number {
  return Math.min(maxStart(total, perView), Math.max(0, Math.trunc(index) || 0));
}

export function pageOfStart(start: number, total: number, perView: number): number {
  const pages = pageCount(total, perView);
  if (pages <= 1) return 0;
  const s = clampStart(start, total, perView);
  if (s >= maxStart(total, perView)) return pages - 1;
  return Math.min(pages - 1, Math.floor(s / safe(perView) + 0.5));
}

export function startOfPage(page: number, total: number, perView: number): number {
  const pages = pageCount(total, perView);
  const p = Math.min(Math.max(0, Math.trunc(page) || 0), Math.max(0, pages - 1));
  return clampStart(p * safe(perView), total, perView);
}

/** Início da página seguinte (`1`) ou anterior (`-1`); `null` na ponta sem volta. */
export function stepStart(
  start: number,
  direction: 1 | -1,
  total: number,
  perView: number,
  loop: boolean,
): number | null {
  const max = maxStart(total, perView);
  if (max === 0) return null;
  if (direction === 1) {
    if (start >= max) return loop ? 0 : null;
    return clampStart(start + safe(perView), total, perView);
  }
  if (start <= 0) return loop ? max : null;
  return clampStart(start - safe(perView), total, perView);
}

/** Índices dos itens da vista que começa em `start`. */
export function visibleIndexes(start: number, perView: number, total: number): number[] {
  const first = clampStart(start, total, perView);
  const result: number[] = [];
  for (let i = first; i < Math.min(total, first + safe(perView)); i += 1) result.push(i);
  return result;
}

export interface SlideBox {
  start: number;
  end: number;
}

/** Itens com pelo menos metade da largura dentro da janela `[viewStart, viewEnd]`. */
export function visibleByGeometry(
  boxes: readonly SlideBox[],
  viewStart: number,
  viewEnd: number,
): number[] {
  const result: number[] = [];
  boxes.forEach((box, i) => {
    const width = box.end - box.start;
    if (!(width > 0)) return;
    const overlap = Math.min(box.end, viewEnd) - Math.max(box.start, viewStart);
    if (overlap / width >= 0.5 - 1e-6) result.push(i);
  });
  return result;
}

/** Itens da página atual, para falar "Slide 3 de 12" ou "Slides 4 a 6 de 12". */
export function visibleSummary(
  start: number,
  perView: number,
  total: number,
): { from: number; to: number } {
  const first = clampStart(start, total, perView);
  return { from: first + 1, to: Math.min(total, first + safe(perView)) };
}
