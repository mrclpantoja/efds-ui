/**
 * Leitura das dependências que o próprio CSS revela: classes de um arquivo de componente citadas
 * em outro. Funções puras, usadas pelo teste de `css-deps-map.ts`.
 */

/** Classes `.eds-*` citadas no CSS, sem os comentários. */
export function classesIn(css: string): string[] {
  const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
  return [...new Set([...code.matchAll(/\.(eds-[a-z0-9-]+)/g)].map((match) => match[1] as string))];
}

/** Classes de blocos que mais de um arquivo define, ou que moram num arquivo com outro nome. */
const SPECIAL_OWNERS: Readonly<Record<string, string | null>> = {
  'eds-check': null, // Checkbox, Radio e Switch: cada arquivo estiliza o seu
  'eds-error': 'field',
  'eds-helper': 'field',
  'eds-label': 'field',
  'eds-fieldset': 'field',
};

/** Arquivo dono da classe: o nome de componente que é o maior prefixo dela. */
export function ownerOf(className: string, components: readonly string[]): string | null {
  if (className in SPECIAL_OWNERS) return SPECIAL_OWNERS[className] as string | null;
  const owners = components
    .filter((name) => className === `eds-${name}` || className.startsWith(`eds-${name}-`))
    .sort((a, b) => b.length - a.length);
  return owners[0] ?? null;
}

/** Outros componentes citados pelo CSS de `component`. */
export function referencedBy(
  component: string,
  css: string,
  components: readonly string[],
): string[] {
  const found = classesIn(css)
    .map((name) => ownerOf(name, components))
    .filter((owner): owner is string => owner !== null && owner !== component);
  return [...new Set(found)].sort();
}
