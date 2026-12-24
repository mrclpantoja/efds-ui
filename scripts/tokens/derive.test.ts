import { describe, expect, it } from 'vitest';
import { compileTokens } from './compile.ts';
import { DERIVED_PATHS } from './derive.ts';

const json = (value: unknown): string => JSON.stringify(value);
const source = (path: string, tokens: Record<string, string>, selector = ':where(:root)') => ({
  path,
  text: json({ $selector: selector, ...tokens }),
});

const base = [
  source('packages/core/tokens/primitives/colors.json', {
    'white-0': '#FFFFFF',
    'black-0': '#000000',
    'accent-400': '#8888FF',
    'accent-500': '#0000FF',
  }),
];
const light = (extra: Record<string, string> = {}) =>
  source(
    'packages/themes/tokens/mode-light.json',
    {
      'color-bg': '{white-0}',
      'color-action': '{accent-500}',
      'color-ring': '{color-action}',
      ...extra,
    },
    '[data-mode="light"]',
  );
const dark = source(
  'packages/themes/tokens/mode-dark.json',
  { 'color-bg': '{black-0}', 'color-action': '{accent-400}', 'color-ring': '{color-action}' },
  '[data-mode="dark"]',
);

describe('CSS derivado dos modos', () => {
  const { issues, outputs } = compileTokens([...base, light(), dark]);
  const css = (path: string): string => outputs.get(path) ?? '';

  it('gera as três saídas sem problemas', () => {
    expect(issues).toEqual([]);
    for (const path of Object.values(DERIVED_PATHS)) expect(outputs.has(path)).toBe(true);
  });

  it('a ponte .dark repete o modo escuro, só em tela e sem vencer o atributo', () => {
    const text = css(DERIVED_PATHS.darkClass);
    expect(text).toContain('@media screen {');
    expect(text).toContain('.dark:not([data-mode]) {');
    expect(text).toContain('.light:not([data-mode]) {');
    expect(text).toContain('--eds-color-bg: var(--eds-black-0);');
    expect(text).toMatch(/@layer eds\.base \{[\s\S]*color-scheme: dark;/);
  });

  it('o modo do sistema vale só sem data-mode e sem .light', () => {
    const text = css(DERIVED_PATHS.system);
    expect(text).toContain('@media screen and (prefers-color-scheme: dark)');
    expect(text).toContain(':root:not([data-mode], .light) {');
    expect(text).toContain('color-scheme: dark;');
  });

  it('a subárvore de tema recalcula só o que depende do acento, direta ou indiretamente', () => {
    const text = css(DERIVED_PATHS.themeSubtree);
    const block = text.slice(text.indexOf('[data-theme]:not([data-mode])'));
    expect(block).toContain(
      '--eds-color-action: var(--_scheme-light, var(--eds-accent-500)) var(--_scheme-dark, var(--eds-accent-400));',
    );
    expect(block).toContain('--eds-color-ring:');
    expect(block).not.toContain('--eds-color-bg');
    expect(text).not.toContain('light-dark(');
  });

  it('falha se um token de acento não existir nos dois modos', () => {
    const result = compileTokens([...base, light({ 'color-extra': '{accent-500}' }), dark]);
    expect(result.issues).toMatchObject([{ key: 'color-extra' }]);
  });
});
