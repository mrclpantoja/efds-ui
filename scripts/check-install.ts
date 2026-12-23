/**
 * Teste de instalação limpa: empacota os seis pacotes, instala os tarballs com o npm num projeto
 * consumidor vazio (como faria quem baixa do registro) e confere que
 *
 *   - cada entrada JavaScript dos `exports` carrega no Node (importável em SSR);
 *   - cada CSS e IIFE dos `exports` existe no caminho resolvido;
 *   - os tipos de cada entrada passam no `tsc` estrito de um consumidor (sem `skipLibCheck`).
 *
 *   node scripts/check-install.ts            só no CI (variável CI definida)
 *   node scripts/check-install.ts --force    em outra máquina, por conta e risco
 *
 * Instala pacotes numa pasta temporária: por isso não roda localmente sem `--force` (o antivírus
 * de uma das máquinas de desenvolvimento trata essa instalação como suspeita). Nunca publica nada.
 */

import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';

const root = join(import.meta.dirname, '..');
const PACKAGES = [
  'core',
  'themes',
  'icons',
  'react',
  'behavior',
  'editor',
  'charts',
  'datagrid',
  'vue',
];

if (!process.env.CI && !process.argv.includes('--force')) {
  console.log('check-install: roda só no CI (ou com --force). Nada feito.');
  process.exit(0);
}

type ExportTarget = string | { types?: string; default?: string };

interface Manifest {
  name: string;
  version: string;
  exports?: Record<string, ExportTarget>;
}

function run(command: string, args: string[], cwd: string): string {
  const result =
    process.platform === 'win32'
      ? spawnSync([command, ...args.map((a) => `"${a}"`)].join(' '), {
          cwd,
          encoding: 'utf8',
          shell: true,
        })
      : spawnSync(command, args, { cwd, encoding: 'utf8' });
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(' ')} falhou:\n${result.stdout}${result.stderr}`);
  }
  return result.stdout;
}

/** Versão instalada no repositório (pelo pacote React), para o consumidor usar a mesma. */
function installedVersion(name: string, from = join(root, 'packages', 'react')): string {
  const file = join(from, 'node_modules', name, 'package.json');
  return (JSON.parse(readFileSync(file, 'utf8')) as { version: string }).version;
}

const work = mkdtempSync(join(tmpdir(), 'eds-install-'));
let failed = false;

try {
  // 1. Tarballs, como no registro.
  const tarballs = join(work, 'tarballs');
  mkdirSync(tarballs, { recursive: true });
  for (const pkg of PACKAGES) {
    run('pnpm', ['pack', '--pack-destination', tarballs], join(root, 'packages', pkg));
  }
  const files = readdirSync(tarballs);
  const dependencies: Record<string, string> = {};
  for (const pkg of PACKAGES) {
    const tgz = files.find((f) => f.startsWith(`efds-ui-${pkg}-`) && f.endsWith('.tgz'));
    if (!tgz) throw new Error(`tarball de @efds-ui/${pkg} não encontrado`);
    dependencies[`@efds-ui/${pkg}`] = `file:${join(tarballs, tgz).split('\\').join('/')}`;
  }

  // 2. Projeto consumidor vazio. O npm resolve as dependências internas (`@efds-ui/core` do
  //    themes/react, `@efds-ui/behavior` do react/editor) pelo registro se não forem
  //    sobrescritas; `overrides` força os tarballs locais.
  const app = join(work, 'app');
  mkdirSync(app);
  const consumer = {
    name: 'consumidor-efds',
    private: true,
    type: 'module',
    dependencies: {
      ...dependencies,
      react: installedVersion('react'),
      'react-dom': installedVersion('react-dom'),
    },
    devDependencies: {
      typescript: installedVersion('typescript', root),
      '@types/react': installedVersion('@types/react'),
      '@types/react-dom': installedVersion('@types/react-dom'),
    },
    overrides: dependencies,
  };
  writeFileSync(join(app, 'package.json'), JSON.stringify(consumer, null, 2));
  run('npm', ['install', '--no-audit', '--no-fund', '--ignore-scripts'], app);

  // 3. Entradas de cada pacote, lidas do package.json instalado.
  const jsSpecs: string[] = [];
  const typedSpecs: string[] = [];
  const fileSpecs: string[] = [];
  for (const pkg of PACKAGES) {
    const dir = join(app, 'node_modules', '@efds-ui', pkg);
    const manifest = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as Manifest;
    for (const [key, target] of Object.entries(manifest.exports ?? {})) {
      if (key.includes('*')) continue;
      const spec = key === '.' ? manifest.name : `${manifest.name}/${key.slice(2)}`;
      const file = typeof target === 'string' ? target : target.default;
      if (!file) continue;
      // IIFE (eds-*.js), CSS, JSON e SVG não são módulos para o Node: só precisam existir.
      if (/\.(?:css|json|svg)$/.test(file) || /\/eds-[\w-]+\.js$/.test(file)) fileSpecs.push(spec);
      else jsSpecs.push(spec);
      if (typeof target !== 'string' && target.types) typedSpecs.push(spec);
    }
  }

  writeFileSync(
    join(app, 'check.mjs'),
    [
      "import { existsSync } from 'node:fs';",
      "import { fileURLToPath } from 'node:url';",
      'let falhas = 0;',
      `for (const spec of ${JSON.stringify(jsSpecs)}) {`,
      '  try { const m = await import(spec); console.log(`  import ${spec} (${Object.keys(m).length} exportações)`); }',
      '  catch (e) { falhas++; console.error(`  FALHOU import ${spec}: ${e}`); }',
      '}',
      `for (const spec of ${JSON.stringify(fileSpecs)}) {`,
      '  let ok = false;',
      '  try { ok = existsSync(fileURLToPath(import.meta.resolve(spec))); } catch {}',
      '  if (ok) console.log(`  arquivo ${spec}`); else { falhas++; console.error(`  FALHOU arquivo ${spec}`); }',
      '}',
      'process.exit(falhas ? 1 : 0);',
    ].join('\n'),
  );
  console.log('Importações e arquivos:');
  console.log(run('node', ['check.mjs'], app));

  // 4. Tipos: um arquivo que importa tudo de cada entrada tipada, sob o tsc estrito.
  writeFileSync(
    join(app, 'tipos.ts'),
    typedSpecs.map((spec, i) => `import * as m${i} from '${spec}';\nvoid m${i};`).join('\n'),
  );
  writeFileSync(
    join(app, 'tsconfig.json'),
    JSON.stringify(
      {
        compilerOptions: {
          target: 'ES2022',
          module: 'ESNext',
          moduleResolution: 'bundler',
          jsx: 'react-jsx',
          lib: ['ES2022', 'DOM', 'DOM.Iterable'],
          strict: true,
          noEmit: true,
          skipLibCheck: false,
        },
        files: ['tipos.ts'],
      },
      null,
      2,
    ),
  );
  run(join('node_modules', '.bin', 'tsc'), ['-p', 'tsconfig.json'], app);
  console.log(`Tipos: ${typedSpecs.length} entradas passaram no tsc estrito.`);
} catch (error) {
  failed = true;
  console.error(error instanceof Error ? error.message : error);
} finally {
  rmSync(work, { recursive: true, force: true });
}

if (failed) {
  console.error('\ncheck-install falhou.');
  process.exit(1);
}
console.log('\ncheck-install OK.');
