import { describe, expect, it } from 'vitest';
import {
  AUTOPLAY_DEFAULT,
  AUTOPLAY_MIN,
  clampStart,
  effectiveIndicators,
  maxStart,
  normalizeAutoplay,
  pageCount,
  pageOfStart,
  parseAutoplay,
  parseIndicators,
  perViewFrom,
  startOfPage,
  stepStart,
  visibleByGeometry,
  visibleIndexes,
  visibleSummary,
} from './carousel-logic';

describe('carousel-logic: atributos', () => {
  it('avanço automático: ausente desliga, presença usa 6000, mínimo 5000', () => {
    expect(parseAutoplay(null)).toBeNull();
    expect(parseAutoplay('')).toBe(AUTOPLAY_DEFAULT);
    expect(parseAutoplay('true')).toBe(AUTOPLAY_DEFAULT);
    expect(parseAutoplay('false')).toBeNull();
    expect(parseAutoplay('2000')).toBe(AUTOPLAY_MIN);
    expect(parseAutoplay('8000')).toBe(8000);
    expect(parseAutoplay('abc')).toBeNull();
    expect(normalizeAutoplay(100)).toBe(AUTOPLAY_MIN);
    expect(normalizeAutoplay(undefined)).toBeNull();
    expect(normalizeAutoplay(0)).toBeNull();
  });

  it('indicadores: pontos por padrão e contagem acima de 8 páginas', () => {
    expect(parseIndicators(null)).toBe('dots');
    expect(parseIndicators('count')).toBe('count');
    expect(parseIndicators('none')).toBe('none');
    expect(parseIndicators('xyz')).toBe('dots');
    expect(effectiveIndicators('dots', 8)).toBe('dots');
    expect(effectiveIndicators('dots', 9)).toBe('count');
    expect(effectiveIndicators('none', 20)).toBe('none');
    expect(effectiveIndicators('count', 2)).toBe('count');
  });
});

describe('carousel-logic: páginas', () => {
  it('itens por vista pela largura medida', () => {
    expect(perViewFrom(0, 100)).toBe(1);
    expect(perViewFrom(960, 300, 30)).toBe(3);
    expect(perViewFrom(400, 380, 20)).toBe(1);
  });

  it('contagem de páginas e último início', () => {
    expect(pageCount(12, 1)).toBe(12);
    expect(pageCount(10, 3)).toBe(4);
    expect(pageCount(0, 3)).toBe(0);
    expect(maxStart(10, 3)).toBe(7);
    expect(maxStart(2, 3)).toBe(0);
    expect(clampStart(99, 10, 3)).toBe(7);
    expect(clampStart(-4, 10, 3)).toBe(0);
  });

  it('página do início e início da página', () => {
    expect(pageOfStart(0, 10, 3)).toBe(0);
    expect(pageOfStart(3, 10, 3)).toBe(1);
    expect(pageOfStart(7, 10, 3)).toBe(3);
    expect(pageOfStart(5, 12, 1)).toBe(5);
    expect(startOfPage(3, 10, 3)).toBe(7);
    expect(startOfPage(1, 10, 3)).toBe(3);
    expect(startOfPage(99, 10, 3)).toBe(7);
  });

  it('próxima e anterior respeitam as pontas e o loop', () => {
    expect(stepStart(0, 1, 5, 1, false)).toBe(1);
    expect(stepStart(4, 1, 5, 1, false)).toBeNull();
    expect(stepStart(4, 1, 5, 1, true)).toBe(0);
    expect(stepStart(0, -1, 5, 1, false)).toBeNull();
    expect(stepStart(0, -1, 5, 1, true)).toBe(4);
    expect(stepStart(0, 1, 2, 3, true)).toBeNull();
    expect(stepStart(3, 1, 10, 3, false)).toBe(6);
    expect(stepStart(6, 1, 10, 3, false)).toBe(7);
  });

  it('itens visíveis pela vista lógica e pela geometria', () => {
    expect(visibleIndexes(2, 3, 10)).toEqual([2, 3, 4]);
    expect(visibleIndexes(9, 3, 10)).toEqual([7, 8, 9]);
    const boxes = [
      { start: 0, end: 100 },
      { start: 110, end: 210 },
      { start: 220, end: 320 },
    ];
    expect(visibleByGeometry(boxes, 0, 150)).toEqual([0]);
    expect(visibleByGeometry(boxes, 0, 170)).toEqual([0, 1]);
    expect(visibleByGeometry(boxes, 100, 260)).toEqual([1]);
    expect(visibleByGeometry([{ start: 0, end: 0 }], 0, 100)).toEqual([]);
  });

  it('resumo para a fala', () => {
    expect(visibleSummary(2, 1, 12)).toEqual({ from: 3, to: 3 });
    expect(visibleSummary(3, 3, 12)).toEqual({ from: 4, to: 6 });
  });
});
