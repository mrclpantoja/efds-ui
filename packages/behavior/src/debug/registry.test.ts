import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FORMAT_NAMES } from '../core/format';
import { MASK_NAMES } from '../core/mask';
import { VALIDATOR_NAMES } from '../core/validate';
import { buildHtmlCustomData } from './ide';
import { ATTRIBUTES, ATTRIBUTE_MAP, ENUMS } from './registry';

// O Vitest roda com cwd em packages/behavior.
const packages = join(process.cwd(), '..');
// Fontes JS/TS dos pacotes, os wrappers React e o CSS do core (que lê atributos por seletor e attr()).
const ROOTS = ['behavior', 'editor', 'charts', 'datagrid', 'react', 'core'].map((p) =>
  join(packages, p, 'src'),
);
const SELF = join(packages, 'behavior', 'src', 'debug');

function sources(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (path === SELF) continue;
    if (statSync(path).isDirectory()) {
      if (entry !== 'test-utils' && entry !== 'node_modules') out.push(...sources(path));
    } else if (/\.(tsx?|css)$/.test(entry) && !/\.test\.tsx?$/.test(entry)) out.push(path);
  }
  return out;
}

/** Cada `data-eds-*` escrito nos fontes (inclusive em comentários), com os arquivos que o usam. */
function used(): Map<string, string[]> {
  const found = new Map<string, string[]>();
  for (const file of ROOTS.flatMap(sources)) {
    const text = readFileSync(file, 'utf8');
    for (const [name] of text.matchAll(/data-eds-[a-z0-9]+(?:-[a-z0-9]+)*(?![-*$<\w])/g)) {
      found.set(name, [...(found.get(name) ?? []), relative(packages, file)]);
    }
  }
  return found;
}

describe('registro de atributos data-eds-*', () => {
  it('tem nomes únicos e bem formados', () => {
    expect(ATTRIBUTE_MAP.size).toBe(ATTRIBUTES.length);
    for (const a of ATTRIBUTES) {
      expect(a.name).toMatch(/^data-eds-[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(a.description.length).toBeGreaterThan(5);
    }
  });

  it('inclui todo atributo que o código usa (se falhar, acrescente o atributo ao registro)', () => {
    const missing = [...used()]
      .filter(([name]) => !ATTRIBUTE_MAP.has(name))
      .map(([name, files]) => `${name} (${[...new Set(files)].join(', ')})`);
    expect(missing).toEqual([]);
  });

  it('não guarda atributo que o código deixou de usar', () => {
    const inCode = used();
    const stale = ATTRIBUTES.filter((a) => !a.dynamic && !inCode.has(a.name)).map((a) => a.name);
    expect(stale).toEqual([]);
  });

  it('confere as listas de nomes com as do código', () => {
    expect([...ENUMS.VALIDATORS]).toEqual([...VALIDATOR_NAMES]);
    expect([...ENUMS.FORMATS]).toEqual([...FORMAT_NAMES]);
    expect(ATTRIBUTE_MAP.get('data-eds-validate')?.values).toEqual([...VALIDATOR_NAMES]);
    expect(ATTRIBUTE_MAP.get('data-eds-format')?.values).toEqual([...FORMAT_NAMES]);
    expect(ATTRIBUTE_MAP.get('data-eds-edit-format')?.values).toEqual(
      expect.arrayContaining([...FORMAT_NAMES]),
    );
    const toolbar = readFileSync(join(process.cwd(), '..', 'editor', 'src', 'toolbar.ts'), 'utf8');
    const controls = /EDITOR_CONTROLS = \[(.*?)\]/s.exec(toolbar)![1]!;
    expect(ATTRIBUTE_MAP.get('data-eds-editor-hide')?.values).toEqual(
      Array.from(controls.matchAll(/'(\w+)'/g), (m) => m[1]),
    );
    // A máscara aceita padrão próprio: sem conjunto fechado, mas os nomes prontos existem.
    expect(ATTRIBUTE_MAP.get('data-eds-mask')?.values).toBeUndefined();
    expect(MASK_NAMES).toContain('cpf');
  });

  it('mantém o html.customData.json versionado em dia com o registro (rode pnpm ide:data)', () => {
    const file = readFileSync(join(process.cwd(), 'ide', 'html.customData.json'), 'utf8');
    expect(JSON.parse(file)).toEqual(JSON.parse(JSON.stringify(buildHtmlCustomData(ATTRIBUTES))));
  });
});
