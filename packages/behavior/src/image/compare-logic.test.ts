import { describe, expect, it } from 'vitest';
import { clampPercent } from './compare-logic';

describe('compare-logic', () => {
  it('limita a 0 a 100 e arredonda', () => {
    expect(clampPercent(-5)).toBe(0);
    expect(clampPercent(140)).toBe(100);
    expect(clampPercent(33.4)).toBe(33);
    expect(clampPercent(Number.NaN)).toBe(50);
  });
});
