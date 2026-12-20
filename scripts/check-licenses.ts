/**
 * Licenças das dependências de produção dos pacotes publicáveis: só entram licenças permissivas,
 * compatíveis com a MIT do efDS.ui. Qualquer outra (GPL, AGPL, comercial, sem licença) reprova, para
 * que a decisão seja de uma pessoa.
 *
 *   node scripts/check-licenses.ts
 */
import { execSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

const root = join(import.meta.dirname, '..');

const PERMITIDAS = new Set([
  '0BSD',
  'Apache-2.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'BlueOak-1.0.0',
  'CC0-1.0',
  'ISC',
  'MIT',
  'OFL-1.1',
  'Python-2.0',
  'Unlicense',
]);

/** Aceita expressões SPDX: em `OR` basta uma permitida; em `AND`, todas. */
export function permitida(expressao: string): boolean {
  const limpa = expressao.replace(/[()]/g, ' ').trim();
  if (limpa === '') return false;
  return limpa
    .split(/\s+OR\s+/i)
    .some((parte) => parte.split(/\s+AND\s+/i).every((id) => PERMITIDAS.has(id.trim())));
}

interface Dependencia {
  name: string;
  versions?: string[];
}

function principal(): void {
  const problemas: string[] = [];

  // Os próprios pacotes: campo `license` e o arquivo.
  const pacotes = join(root, 'packages');
  for (const nome of readdirSync(pacotes)) {
    const manifesto = join(pacotes, nome, 'package.json');
    if (!existsSync(manifesto)) continue;
    const { license } = JSON.parse(readFileSync(manifesto, 'utf8')) as { license?: string };
    if (license !== 'MIT') problemas.push(`packages/${nome}: license "${license ?? 'ausente'}"`);
    if (!existsSync(join(pacotes, nome, 'LICENSE')))
      problemas.push(`packages/${nome}: sem LICENSE`);
  }

  const saida = execSync('pnpm --filter "./packages/*" licenses list --prod --json', {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  const porLicenca = JSON.parse(saida) as Record<string, Dependencia[]>;
  let total = 0;
  for (const [licenca, dependencias] of Object.entries(porLicenca)) {
    total += dependencias.length;
    if (permitida(licenca)) continue;
    for (const d of dependencias) {
      problemas.push(`${d.name}@${(d.versions ?? []).join(', ')}: licença "${licenca}"`);
    }
  }
  // Zero dependências aqui significa comando errado, e não projeto limpo (o editor tem ProseMirror).
  if (total === 0) problemas.push('nenhuma dependência listada: confira o comando do pnpm');

  if (problemas.length > 0) {
    console.error(problemas.join('\n'));
    console.error(
      `\n${problemas.length} problema(s) de licença. Permitidas: ${[...PERMITIDAS].join(', ')}.`,
    );
    process.exit(1);
  }
  console.log(
    `Licenças ok: ${total} dependência(s) de produção, ${Object.keys(porLicenca).join(', ')}.`,
  );
}

if (process.argv[1] && import.meta.filename === process.argv[1]) principal();
