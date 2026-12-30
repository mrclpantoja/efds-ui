import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { colorOf, contrast, MODES, THEMES, tokensFor } from './color.ts';
import { readTokenSources } from './sources.ts';

const css = readFileSync(
  join(import.meta.dirname, '..', '..', 'packages', 'themes', 'src', 'shadcn.css'),
  'utf8',
);
const mapping = new Map(
  [...css.matchAll(/^\s*--([a-z0-9-]+): var\(--eds-([a-z0-9-]+)\);/gm)].map((match) => [
    match[1] as string,
    match[2] as string,
  ]),
);
const sources = readTokenSources();

/** [texto, fundo, mínimo] em variáveis do shadcn/ui. */
const PAIRS: Array<[string, string, number]> = [
  ['foreground', 'background', 4.5],
  ['card-foreground', 'card', 4.5],
  ['popover-foreground', 'popover', 4.5],
  ['primary-foreground', 'primary', 4.5],
  ['secondary-foreground', 'secondary', 4.5],
  ['muted-foreground', 'muted', 4.5],
  ['muted-foreground', 'background', 4.5],
  ['muted-foreground', 'card', 4.5],
  ['accent-foreground', 'accent', 4.5],
  ['destructive-foreground', 'destructive', 4.5],
  ['destructive', 'card', 4.5],
  ['primary', 'background', 4.5],
  ['sidebar-foreground', 'sidebar', 4.5],
  ['sidebar-primary-foreground', 'sidebar-primary', 4.5],
  ['sidebar-accent-foreground', 'sidebar-accent', 4.5],
  ['success-foreground', 'success', 4.5],
  ['warning-foreground', 'warning', 4.5],
  ['info-foreground', 'info', 4.5],
  ['success', 'background', 4.5],
  ['warning', 'background', 4.5],
  ['info', 'background', 4.5],
  ['input', 'card', 3],
  ['ring', 'background', 3],
  ['sidebar-ring', 'sidebar', 3],
];

/**
 * Nomes da documentação do shadcn/ui (Theming), mais o destructive-foreground das anteriores e as
 * cores de status, que são extensão comum.
 */
const EXPECTED = [
  ...['background', 'foreground', 'card', 'popover', 'primary', 'secondary', 'muted', 'accent'],
  ...['card-foreground', 'popover-foreground', 'primary-foreground', 'secondary-foreground'],
  ...['muted-foreground', 'accent-foreground', 'destructive', 'destructive-foreground'],
  ...['success', 'success-foreground', 'warning', 'warning-foreground', 'info', 'info-foreground'],
  ...['border', 'input', 'ring', 'chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-5'],
  ...['sidebar', 'sidebar-foreground', 'sidebar-primary', 'sidebar-primary-foreground'],
  ...['sidebar-accent', 'sidebar-accent-foreground', 'sidebar-border', 'sidebar-ring', 'radius'],
];

describe('themes/shadcn.css', () => {
  it('define todas as variáveis do shadcn/ui', () => {
    expect([...mapping.keys()].sort()).toEqual([...EXPECTED].sort());
  });

  it('só aponta para tokens --eds-*', () => {
    const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const declarations = code.match(/^\s*--[a-z0-9-]+:.*$/gm) ?? [];
    for (const line of declarations) expect(line).toMatch(/: var\(--eds-[a-z0-9-]+\);$/);
  });

  describe.each(THEMES)('tema %s', (theme) => {
    it.each(MODES)('contraste dos pares no modo %s', (mode) => {
      const tokens = tokensFor(sources, theme, mode);
      const low = PAIRS.map(([fg, bg, min]) => ({
        pair: `${fg} sobre ${bg}`,
        ratio: contrast(
          colorOf(tokens, mapping.get(fg) as string),
          colorOf(tokens, mapping.get(bg) as string),
        ),
        min,
      })).filter(({ ratio, min }) => ratio < min);
      expect(low).toEqual([]);
    });
  });
});
