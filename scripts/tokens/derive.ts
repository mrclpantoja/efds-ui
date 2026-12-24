/**
 * CSS derivado: blocos que repetem os tokens de modo sob outros seletores, sempre a partir dos JSON
 * (nada é copiado à mão). Funções puras.
 *
 * - themes/mode-dark-class.css  modo escuro e claro pelas classes `.dark` / `.light`
 * - themes/mode-system.css      modo escuro pela preferência do sistema, sem `data-mode`
 * - core/derived-theme-subtree.css  `data-theme` sem `data-mode`: a cor de ação segue o modo herdado
 *
 * O "modo herdado" é lido de duas variáveis privadas que funcionam como interruptor: uma fica
 * `initial` (o var() usa o valor de reserva) e a outra vazia (o var() some). Não usa light-dark():
 * os empacotadores das aplicações reescrevem a função, e o valor lido por getComputedStyle deixaria
 * de ser uma cor.
 */

import type { TokenFile, TokenIssue } from './parse.ts';
import { GENERATED_MARKER, resolveValue } from './render.ts';
import { referencesOf } from './validate.ts';

const LIGHT = 'packages/themes/tokens/mode-light.json';
const DARK = 'packages/themes/tokens/mode-dark.json';

export const DERIVED_PATHS = {
  darkClass: 'packages/themes/src/tokens/mode-dark-class.css',
  system: 'packages/themes/src/tokens/mode-system.css',
  themeSubtree: 'packages/core/src/tokens/derived-theme-subtree.css',
} as const;

const ACCENT = /^accent-\d+$/;

/** Chaves de modo cujo valor (no claro ou no escuro, direta ou indiretamente) usa o acento. */
export function accentDependentKeys(light: TokenFile, dark: TokenFile): string[] {
  const maps = [new Map(light.tokens), new Map(dark.tokens)];
  const uses = (map: Map<string, string>, key: string): boolean => {
    const value = map.get(key);
    if (value === undefined) return false;
    return referencesOf(value).some((ref) => ACCENT.test(ref) || uses(map, ref));
  };
  return light.tokens.map(([key]) => key).filter((key) => maps.some((map) => uses(map, key)));
}

function header(sources: string[], description: string): string[] {
  return [
    `/* ${GENERATED_MARKER} — não edite. Fonte: ${sources.join(' e ')} */`,
    `/* ${description} */`,
    '',
    '/* prettier-ignore */',
  ];
}

function declarations(tokens: Array<[string, string]>, indent: string): string[] {
  return tokens.map(([key, value]) => `${indent}--eds-${key}: ${resolveValue(value)};`);
}

/** Interruptor do modo: a variável `initial` deixa passar o valor de reserva; a vazia o apaga. */
function toggle(scheme: 'light' | 'dark', indent: string): string[] {
  const value = (own: boolean): string => (own ? ' initial' : ' ');
  return [
    `${indent}--_scheme-light:${value(scheme === 'light')};`,
    `${indent}--_scheme-dark:${value(scheme === 'dark')};`,
  ];
}

/** Uma regra com os tokens em eds.tokens e o color-scheme em eds.base (vence o `:root` do core). */
function schemeRules(
  media: string,
  blocks: Array<{ selector: string; scheme: 'light' | 'dark'; file: TokenFile }>,
): string[] {
  const lines = ['@layer eds.tokens {', `  @media ${media} {`];
  for (const { selector, scheme, file } of blocks) {
    lines.push(
      `    ${selector} {`,
      ...declarations(file.tokens, '      '),
      ...toggle(scheme, '      '),
      '    }',
    );
  }
  lines.push('  }', '}', '', '@layer eds.base {', `  @media ${media} {`);
  for (const { selector, scheme } of blocks) {
    lines.push(`    ${selector} {`, `      color-scheme: ${scheme};`, '    }');
  }
  lines.push('  }', '}', '');
  return lines;
}

function darkClassCss(light: TokenFile, dark: TokenFile): string {
  return [
    ...header(
      [DARK, LIGHT],
      'Ponte para a convenção .dark/.light. O atributo data-mode no mesmo elemento sempre vence; só em tela (a impressão continua em preto).',
    ),
    ...schemeRules('screen', [
      { selector: '.dark:not([data-mode])', scheme: 'dark', file: dark },
      { selector: '.light:not([data-mode])', scheme: 'light', file: light },
    ]),
  ].join('\n');
}

function systemCss(dark: TokenFile): string {
  return [
    ...header(
      [DARK],
      'Modo escuro pela preferência do sistema, só enquanto <html> não tiver data-mode nem a classe .light.',
    ),
    ...schemeRules('screen and (prefers-color-scheme: dark)', [
      { selector: ':root:not([data-mode], .light)', scheme: 'dark', file: dark },
    ]),
  ].join('\n');
}

function themeSubtreeCss(light: TokenFile, dark: TokenFile): string {
  const darkValues = new Map(dark.tokens);
  const lightValues = new Map(light.tokens);
  const tokens: Array<[string, string]> = accentDependentKeys(light, dark).map((key) => [
    key,
    `var(--_scheme-light, ${lightValues.get(key) as string}) var(--_scheme-dark, ${darkValues.get(key) as string})`,
  ]);
  return [
    ...header(
      [LIGHT, DARK],
      'data-theme sem data-mode: a cor de ação é recalculada com o acento do tema, no modo herdado.',
    ),
    '@layer eds.tokens {',
    "  :where(:root), [data-mode='light'] {",
    ...toggle('light', '    '),
    '  }',
    "  [data-mode='dark'] {",
    ...toggle('dark', '    '),
    '  }',
    '  [data-theme]:not([data-mode]) {',
    ...declarations(tokens, '    '),
    '  }',
    '}',
    '',
  ].join('\n');
}

/**
 * Saídas derivadas dos modos. Sem os dois arquivos de modo não há o que derivar (conjuntos
 * parciais, como nos testes do compilador). Token do acento ausente num dos modos é erro.
 */
export function buildDerived(files: TokenFile[]): {
  issues: TokenIssue[];
  outputs: Map<string, string>;
} {
  const outputs = new Map<string, string>();
  const light = files.find((file) => file.path === LIGHT);
  const dark = files.find((file) => file.path === DARK);
  if (!light || !dark) return { issues: [], outputs };

  const darkKeys = new Set(dark.tokens.map(([key]) => key));
  const lightKeys = new Set(light.tokens.map(([key]) => key));
  const issues: TokenIssue[] = accentDependentKeys(light, dark)
    .filter((key) => !darkKeys.has(key) || !lightKeys.has(key))
    .map((key) => ({
      file: DARK,
      key,
      message: 'token de acento precisa existir nos dois modos.',
    }));
  if (issues.length > 0) return { issues, outputs };

  outputs.set(DERIVED_PATHS.darkClass, darkClassCss(light, dark));
  outputs.set(DERIVED_PATHS.system, systemCss(dark));
  outputs.set(DERIVED_PATHS.themeSubtree, themeSubtreeCss(light, dark));
  return { issues, outputs };
}
