import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { debug } from './debug';

/**
 * Passa o modo de diagnóstico em todos os exemplos `.html` da documentação e nas páginas dos
 * templates: atributo `data-eds-*` errado, id inexistente ou markup sem nome acessível reprovam o CI.
 */
const root = join(import.meta.dirname, '../../../..');
const IGNORED = new Set(['node_modules', 'dist', 'vendor', 'react']);

function htmlFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    if (IGNORED.has(name)) return [];
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return htmlFiles(path);
    return name.endsWith('.html') ? [path] : [];
  });
}

const files = [
  ...htmlFiles(join(root, 'apps/docs/src/examples')),
  ...htmlFiles(join(root, 'templates')),
];

describe('exemplos HTML sem problema no diagnóstico', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('encontra os exemplos', () => {
    expect(files.length).toBeGreaterThan(200);
  });

  it.each(files.map((file) => relative(root, file).replaceAll('\\', '/')))('%s', (name) => {
    // DOMParser não roda script nem carrega recurso; serve a fragmento e a página inteira.
    const parsed = new DOMParser().parseFromString(
      readFileSync(join(root, name), 'utf8'),
      'text/html',
    );
    document.body.replaceChildren(...document.importNode(parsed.body, true).childNodes);
    expect(debug(document, { log: false }).map((issue) => issue.message)).toEqual([]);
  });
});
