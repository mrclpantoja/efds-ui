/**
 * Regras puras do zoom do visualizador da galeria (1× a 4×), iguais no HTML e no React. Os
 * passos e o limite do deslocamento vêm de `core/viewer-logic.ts` (o mesmo do Visualizador).
 */
import { stepZoom } from '../core/viewer-logic';

export const LIGHTBOX_ZOOM_MIN = 1;
export const LIGHTBOX_ZOOM_MAX = 4;
/** Zoom do duplo clique e do duplo toque. */
export const LIGHTBOX_ZOOM_DOUBLE = 2;

export function clampRange(value: number, min = LIGHTBOX_ZOOM_MIN, max = LIGHTBOX_ZOOM_MAX) {
  return Math.min(max, Math.max(min, value));
}

/** Próximo passo (`1` amplia, `-1` reduz) dentro de `min..max`. */
export function stepInRange(
  zoom: number,
  direction: 1 | -1,
  min = LIGHTBOX_ZOOM_MIN,
  max = LIGHTBOX_ZOOM_MAX,
): number {
  return clampRange(stepZoom(zoom, direction), min, max);
}

/** Duplo clique: ajustada vai a 2×; ampliada volta a 1×. */
export function toggledZoom(zoom: number): number {
  return zoom > LIGHTBOX_ZOOM_MIN + 1e-6 ? LIGHTBOX_ZOOM_MIN : LIGHTBOX_ZOOM_DOUBLE;
}

/** Zoom da pinça: o inicial vezes a razão das distâncias entre os dois dedos. */
export function pinchZoom(
  startZoom: number,
  startDistance: number,
  distance: number,
  min = LIGHTBOX_ZOOM_MIN,
  max = LIGHTBOX_ZOOM_MAX,
): number {
  if (!(startDistance > 0)) return clampRange(startZoom, min, max);
  return clampRange((startZoom * distance) / startDistance, min, max);
}

export function distanceBetween(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Novo deslocamento para ampliar em torno de um ponto: o pedaço da imagem sob o ponto fica sob o
 * ponto. `point` é medido a partir do centro do palco; a transformação é `translate(pan) scale(z)`.
 */
export function zoomAround(
  pan: { x: number; y: number },
  zoom: number,
  nextZoom: number,
  point: { x: number; y: number },
): { x: number; y: number } {
  if (!(zoom > 0)) return { x: 0, y: 0 };
  const ratio = nextZoom / zoom;
  return {
    x: point.x - ratio * (point.x - pan.x),
    y: point.y - ratio * (point.y - pan.y),
  };
}

export const zoomPercent = (zoom: number): number => Math.round(zoom * 100);
