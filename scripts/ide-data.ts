/**
 * Dados de autocomplete para a IDE, gerados do registro de atributos do behavior
 * (`packages/behavior/src/debug/registry.ts`) e dos CSS do core.
 *
 *   node scripts/ide-data.ts            grava packages/behavior/ide/*.json
 *   node scripts/ide-data.ts --check    não grava; sai com 1 se o `html.customData.json` versionado
 *                                       estiver diferente do que o registro gera
 *
 * Saídas (publicadas no pacote `@efds-ui/behavior`, pasta `ide/`):
 *   html.customData.json   atributos `data-eds-*` com valores e descrição (VS Code `html.customData`)
 *   eds-classes.json       lista das classes `.eds-*` dos CSS do core (para extensões de classes,
 *                          scripts e lint; o VS Code não lê classes de um customData)
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { buildHtmlCustomData } from '../packages/behavior/src/debug/ide.ts';
import { ATTRIBUTES } from '../packages/behavior/src/debug/registry.ts';

const root = join(import.meta.dirname, '..');
const OUT = join(root, 'packages/behavior/ide');
const CORE_CSS = join(root, 'packages/core/src');

function cssFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return entry === 'tokens' ? [] : cssFiles(path);
    return entry.endsWith('.css') ? [path] : [];
  });
}

/** Classes `.eds-*` dos seletores de um CSS (ignora comentários e o corpo das regras). */
function extractClasses(css: string): string[] {
  const noComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const classes = new Set<string>();
  for (const match of noComments.matchAll(/([^{};]+)\{/g)) {
    const selector = match[1] as string;
    if (/^\s*@(?!layer|media|container|supports)/.test(selector)) continue;
    for (const [, name] of selector.matchAll(/\.(eds-[a-z0-9]+(?:-[a-z0-9]+)*)/g)) {
      classes.add(name as string);
    }
  }
  return [...classes].sort();
}

const json = (value: unknown): string => `${JSON.stringify(value, null, 2)}\n`;

function main(): number {
  const check = process.argv.includes('--check');
  const html = json(buildHtmlCustomData(ATTRIBUTES));

  const classes = new Set<string>();
  for (const file of cssFiles(CORE_CSS)) {
    for (const name of extractClasses(readFileSync(file, 'utf8'))) classes.add(name);
  }
  const classList = json({
    _comentario:
      'Gerado por "pnpm ide:data" a partir dos CSS de packages/core/src. Não edite à mão.',
    classes: [...classes].sort(),
  });

  const htmlPath = join(OUT, 'html.customData.json');
  if (check) {
    const current = existsSync(htmlPath)
      ? readFileSync(htmlPath, 'utf8').replace(/\r\n/g, '\n')
      : '';
    if (current !== html) {
      console.error('html.customData.json desatualizado: rode "pnpm ide:data".');
      return 1;
    }
    console.log('html.customData.json em dia.');
    return 0;
  }

  mkdirSync(OUT, { recursive: true });
  writeFileSync(htmlPath, html);
  writeFileSync(join(OUT, 'eds-classes.json'), classList);
  const attrs = ATTRIBUTES.filter((a) => !a.internal).length;
  console.log(
    `ide: ${attrs} atributos em html.customData.json, ${classes.size} classes em eds-classes.json`,
  );
  return 0;
}

process.exitCode = main();
