import { describe, expect, it } from 'vitest';
import {
  LIGHTBOX_ZOOM_MAX,
  LIGHTBOX_ZOOM_MIN,
  clampRange,
  distanceBetween,
  pinchZoom,
  stepInRange,
  toggledZoom,
  zoomAround,
  zoomPercent,
} from './zoom-logic';

describe('zoom-logic', () => {
  it('limita o zoom de 1× a 4×', () => {
    expect(clampRange(0.2)).toBe(LIGHTBOX_ZOOM_MIN);
    expect(clampRange(9)).toBe(LIGHTBOX_ZOOM_MAX);
    expect(clampRange(2.5)).toBe(2.5);
  });

  it('passos de zoom ficam dentro de 1× a 4×', () => {
    expect(stepInRange(1, 1)).toBe(1.5);
    expect(stepInRange(1.5, 1)).toBe(2);
    expect(stepInRange(3, 1)).toBe(4);
    expect(stepInRange(4, 1)).toBe(4);
    expect(stepInRange(1.5, -1)).toBe(1);
    expect(stepInRange(1, -1)).toBe(1);
  });

  it('duplo clique alterna entre ajustada e 2×', () => {
    expect(toggledZoom(1)).toBe(2);
    expect(toggledZoom(2)).toBe(1);
    expect(toggledZoom(4)).toBe(1);
  });

  it('pinça multiplica pela razão das distâncias e respeita os limites', () => {
    expect(pinchZoom(1, 100, 200)).toBe(2);
    expect(pinchZoom(2, 100, 50)).toBe(1);
    expect(pinchZoom(2, 100, 1000)).toBe(4);
    expect(pinchZoom(2, 0, 100)).toBe(2);
  });

  it('distância entre dois pontos', () => {
    expect(distanceBetween({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
  });

  it('ampliar em torno de um ponto mantém o ponto sob o dedo', () => {
    // Ampliar de 1× para 2× no ponto (100, 0): a imagem anda 100 px para o lado oposto.
    expect(zoomAround({ x: 0, y: 0 }, 1, 2, { x: 100, y: 0 })).toEqual({ x: -100, y: 0 });
    // Ponto no centro: sem deslocamento.
    expect(zoomAround({ x: 0, y: 0 }, 1, 2, { x: 0, y: 0 })).toEqual({ x: 0, y: 0 });
    expect(zoomAround({ x: 5, y: 5 }, 0, 2, { x: 1, y: 1 })).toEqual({ x: 0, y: 0 });
  });

  it('percentual arredondado', () => {
    expect(zoomPercent(1.5)).toBe(150);
    expect(zoomPercent(2)).toBe(200);
  });
});
