/**
 * Resolve tokens de cor a partir dos JSON (tema × modo) e calcula o contraste WCAG. Funções puras,
 * sem dependência: usadas pela tabela de cores da documentação e pelos testes.
 */

/** Conteúdo de um JSON de tokens (chaves `$...` são metadados). */
export type TokenJson = Record<string, string>;

export const THEMES = ['blue', 'green', 'purple', 'orange', 'neutral'] as const;
export const MODES = ['light', 'dark'] as const;
export type ThemeName = (typeof THEMES)[number];
export type ModeName = (typeof MODES)[number];

export interface TokenSources {
  primitives: TokenJson;
  semantic: TokenJson;
  themes: Record<ThemeName, TokenJson>;
  modes: Record<ModeName, TokenJson>;
}

/** Tokens efetivos de uma combinação, na ordem da cascata (o que vem depois vence). */
export function tokensFor(sources: TokenSources, theme: ThemeName, mode: ModeName): TokenJson {
  return {
    ...sources.primitives,
    ...sources.semantic,
    ...sources.themes[theme],
    ...sources.modes[mode],
  };
}

const HEX = /^#[0-9a-f]{6}$/i;
const MIX = /^color-mix\(in srgb, (.+?) (\d+(?:\.\d+)?)%, (.+)\)$/;
const REF = /^\{([a-z0-9-]+)\}$/;

function channels(hex: string): [number, number, number] {
  return [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16)) as [
    number,
    number,
    number,
  ];
}

/** Mistura em sRGB, como `color-mix(in srgb, a p%, b)` entre cores opacas. */
export function mix(a: string, b: string, weight: number): string {
  const from = channels(a);
  const to = channels(b);
  const out = from.map((value, i) =>
    Math.round(value * weight + (to[i] as number) * (1 - weight))
      .toString(16)
      .padStart(2, '0'),
  );
  return `#${out.join('')}`.toUpperCase();
}

/**
 * Valor final em hexadecimal de um token (ou expressão). Entende hex, `{referência}` e
 * `color-mix(in srgb, ...)` de cores opacas; qualquer outra forma é erro (e não um número errado).
 */
export function resolveColor(tokens: TokenJson, value: string, seen: string[] = []): string {
  const text = value.trim();
  if (HEX.test(text)) return text.toUpperCase();
  const reference = REF.exec(text)?.[1];
  if (reference) {
    const next = tokens[reference];
    if (next === undefined || seen.includes(reference)) {
      throw new Error(`Token de cor sem valor: {${reference}}.`);
    }
    return resolveColor(tokens, next, [...seen, reference]);
  }
  const mixed = MIX.exec(text);
  if (mixed) {
    const [, a, percent, b] = mixed as unknown as [string, string, string, string];
    return mix(resolveColor(tokens, a, seen), resolveColor(tokens, b, seen), Number(percent) / 100);
  }
  throw new Error(`Cor não resolvível: ${value}`);
}

/** Cor final do token `--eds-<nome>` na combinação. */
export function colorOf(tokens: TokenJson, name: string): string {
  return resolveColor(tokens, `{${name}}`);
}

function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((value) => {
    const c = value / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Razão de contraste WCAG entre duas cores opacas (1 a 21). */
export function contrast(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (high + 0.05) / (low + 0.05);
}
