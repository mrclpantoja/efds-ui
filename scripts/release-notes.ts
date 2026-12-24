/**
 * Cria a Release do GitHub da versão com a seção dela no CHANGELOG.md. Roda no job `release` do
 * fluxo de publicação (precisa de `gh` e de `GH_TOKEN`); rodar de novo não duplica.
 *
 *   node scripts/release-notes.ts v1.8.0            cria a Release (se ainda não existir)
 *   node scripts/release-notes.ts v1.8.0 --print    só mostra o texto
 */

import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';

export interface GhResult {
  status: number | null;
  stdout: string;
  stderr: string;
}

export type Gh = (args: string[], input?: string) => GhResult;

/** Corpo da seção `## <versão> (...)`, sem o título; `null` se a versão não está no arquivo. */
export function sectionFor(changelog: string, version: string): string | null {
  const lines = changelog.replace(/\r\n/g, '\n').split('\n');
  const escaped = version.replace(/[.+]/g, '\\$&');
  const heading = new RegExp(`^## ${escaped}(\\s|$)`);
  const start = lines.findIndex((line) => heading.test(line));
  if (start < 0) return null;
  const end = lines.findIndex((line, i) => i > start && line.startsWith('## '));
  const body = lines
    .slice(start + 1, end < 0 ? undefined : end)
    .join('\n')
    .trim();
  return body === '' ? null : body;
}

/** `v1.8.0` → `1.8.0`; qualquer outra coisa não é tag de versão. */
export function versionOfTag(tag: string): string | null {
  return /^v(\d+\.\d+\.\d+(?:-[0-9A-Za-z.]+)?)$/.exec(tag)?.[1] ?? null;
}

export function release(tag: string, changelog: string, gh: Gh): 'criada' | 'existente' {
  const version = versionOfTag(tag);
  if (!version) throw new Error(`Tag de versão inválida: ${tag}.`);
  const notes = sectionFor(changelog, version);
  if (!notes) throw new Error(`O CHANGELOG.md não tem a seção da versão ${version}.`);

  const view = gh(['release', 'view', tag, '--json', 'tagName']);
  if (view.status === 0) return 'existente';
  // Só "não existe" leva à criação; erro de rede ou de permissão precisa aparecer.
  if (!/release not found/i.test(view.stderr)) {
    throw new Error(`gh release view falhou:\n${view.stderr}`);
  }

  const args = ['release', 'create', tag, '--verify-tag', '--title', tag, '--notes-file', '-'];
  if (version.includes('-')) args.push('--prerelease');
  const created = gh(args, notes);
  if (created.status !== 0) throw new Error(`gh release create falhou:\n${created.stderr}`);
  return 'criada';
}

function main(): void {
  const tag = process.argv[2] ?? '';
  const changelog = readFileSync(join(import.meta.dirname, '..', 'CHANGELOG.md'), 'utf8');
  if (process.argv.includes('--print')) {
    console.log(sectionFor(changelog, versionOfTag(tag) ?? '') ?? `Sem seção para ${tag}.`);
    return;
  }
  const gh: Gh = (args, input) => spawnSync('gh', args, { input, encoding: 'utf8' });
  console.log(`Release ${tag}: ${release(tag, changelog, gh)}.`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();
