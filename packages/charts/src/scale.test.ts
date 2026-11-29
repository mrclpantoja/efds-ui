import { describe, expect, it } from 'vitest';
import { extent, linear, niceScale, stackCategory } from './scale';

describe('niceScale', () => {
  it('arredonda limites e passo para 1, 2 ou 5 x 10^n', () => {
    const s = niceScale(0, 87);
    expect(s.min).toBe(0);
    expect(s.max).toBe(100);
    expect(s.step).toBe(20);
    expect(s.ticks).toEqual([0, 20, 40, 60, 80, 100]);
  });

  it('abrange valores negativos', () => {
    const s = niceScale(-35, 120);
    expect(s.min).toBeLessThanOrEqual(-35);
    expect(s.max).toBeGreaterThanOrEqual(120);
    expect(s.ticks).toContain(0);
  });

  it('trata intervalo vazio e valores não finitos', () => {
    expect(niceScale(0, 0).max).toBe(1);
    expect(niceScale(5, 5).min).toBe(0);
    expect(niceScale(Number.NaN, 3).ticks.length).toBeGreaterThan(1);
  });

  it('não acumula erro de ponto flutuante', () => {
    expect(niceScale(0, 0.7).ticks).toEqual([0, 0.2, 0.4, 0.6, 0.8]);
  });
});

describe('linear', () => {
  it('mapeia o domínio no intervalo, inclusive invertido', () => {
    const y = linear(0, 100, 200, 0);
    expect(y(0)).toBe(200);
    expect(y(50)).toBe(100);
    expect(y(100)).toBe(0);
  });
});

describe('stackCategory / extent', () => {
  it('empilha positivos para cima e negativos para baixo', () => {
    const seg = stackCategory([3, -2, 4, null, -1]);
    expect(seg.map((s) => [s.s, s.from, s.to])).toEqual([
      [0, 0, 3],
      [1, 0, -2],
      [2, 3, 7],
      [4, -2, -3],
    ]);
    expect(seg.filter((s) => s.outer).map((s) => s.s)).toEqual([2, 4]);
  });

  it('soma por categoria quando empilhado', () => {
    expect(
      extent(
        [
          [1, 2],
          [3, 4],
        ],
        true,
        true,
      ),
    ).toEqual([0, 6]);
    expect(
      extent(
        [
          [1, 2],
          [3, 4],
        ],
        false,
        true,
      ),
    ).toEqual([0, 4]);
    expect(extent([[5, 8]], false, false)).toEqual([5, 8]);
    expect(extent([[null]], false, true)).toEqual([0, 1]);
  });
});
