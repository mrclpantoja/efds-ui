import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CSS_DEPS, CSS_RECIPES, filesFor } from './css-deps-map.ts';
import { ownerOf, referencedBy } from './css-deps.ts';

const dir = join(import.meta.dirname, '..', 'packages', 'core', 'src', 'components');
const components = readdirSync(dir)
  .filter((file) => file.endsWith('.css'))
  .map((file) => file.slice(0, -4))
  .sort();

describe('mapa de importação seletiva', () => {
  it('tem uma entrada para cada arquivo de componente, e só eles', () => {
    expect(Object.keys(CSS_DEPS).sort()).toEqual(components);
  });

  it('só cita componentes que existem', () => {
    for (const { needs = [], optional = [] } of Object.values(CSS_DEPS)) {
      for (const name of [...needs, ...optional]) expect(components).toContain(name);
    }
    for (const recipe of CSS_RECIPES) {
      for (const name of recipe.components) expect(components).toContain(name);
    }
  });

  it('classifica toda classe de outro componente citada no CSS', () => {
    const missing = components.flatMap((component) => {
      const css = readFileSync(join(dir, `${component}.css`), 'utf8');
      const { needs = [], optional = [] } = CSS_DEPS[component] ?? {};
      const listed = new Set([...filesFor(component), ...needs, ...optional]);
      return referencedBy(component, css, components)
        .filter((other) => !listed.has(other))
        .map((other) => `${component} cita ${other}`);
    });
    expect(missing).toEqual([]);
  });

  it('o fecho traz as dependências antes de quem depende', () => {
    expect(filesFor('dropdown')).toEqual(['button', 'dropdown']);
    expect(filesFor('session')).toEqual(['button', 'modal', 'alert-dialog', 'session']);
  });

  it('escolhe o dono pelo maior prefixo', () => {
    expect(ownerOf('eds-table-columns-list', components)).toBe('table-columns');
    expect(ownerOf('eds-button-primary', components)).toBe('button');
    expect(ownerOf('eds-label', components)).toBe('field');
  });
});
