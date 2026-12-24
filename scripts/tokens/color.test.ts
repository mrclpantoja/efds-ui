import { describe, expect, it } from 'vitest';
import { MODE_PAIRS, THEME_PAIRS } from './color-pairs.ts';
import { colorOf, contrast, mix, MODES, resolveColor, THEMES, tokensFor } from './color.ts';
import { readTokenSources } from './sources.ts';

const sources = readTokenSources();

describe('cores a partir dos JSON', () => {
  it('resolve referência e color-mix', () => {
    expect(mix('#000000', '#FFFFFF', 0.5)).toBe('#808080');
    expect(resolveColor({ a: '#ffffff', b: '{a}' }, '{b}')).toBe('#FFFFFF');
    expect(() => resolveColor({ a: '{a}' }, '{a}')).toThrow();
    expect(() => resolveColor({}, 'rgb(0 0 0)')).toThrow();
  });

  it('mede o contraste', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
  });

  it.each(THEMES.flatMap((theme) => MODES.map((mode) => [theme, mode] as const)))(
    'todos os pares da tabela passam AA: %s, %s',
    (theme, mode) => {
      const tokens = tokensFor(sources, theme, mode);
      const low = [...THEME_PAIRS, ...MODE_PAIRS]
        .map((pair) => ({
          ...pair,
          ratio: contrast(colorOf(tokens, pair.token), colorOf(tokens, pair.against)),
        }))
        .filter((pair) => pair.ratio < pair.min)
        .map((pair) => `${pair.token}/${pair.against}: ${pair.ratio.toFixed(2)}`);
      expect(low).toEqual([]);
    },
  );
});
