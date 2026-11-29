import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, expectTypeOf, it } from 'vitest';
import './index';
import type { EdsEventMap } from './events';

// O Vitest roda com cwd em packages/behavior.
const root = join(process.cwd(), 'src');

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return entry === 'test-utils' ? [] : sources(path);
    return /\.ts$/.test(entry) && !/\.test\.ts$/.test(entry) ? [path] : [];
  });
}

/** Nomes `eds:*` disparados pelos fontes: `emit(el, 'x')`, ternários, modal e `files-*`. */
function emitted(): Set<string> {
  const names = new Set<string>();
  for (const file of sources(root)) {
    // O controller do gerenciador tem o seu `emit('nome')` local; o evento vai ao DOM como `files-*`.
    if (/files[\\/]controller\.ts$/.test(file)) continue;
    const text = readFileSync(file, 'utf8');
    // `emit(alvo, 'nome'`: o primeiro texto entre aspas depois de `emit(` é o nome.
    for (const m of text.matchAll(/\bemit\([^'`;]*?'([a-z-]+)'\s*[,)]/g)) names.add(`eds:${m[1]}`);
    // `emit(alvo, cond ? 'a' : 'b'`.
    for (const m of text.matchAll(/\bemit\([^;]*?\?\s*'([a-z-]+)'\s*:\s*'([a-z-]+)'/g)) {
      names.add(`eds:${m[1]}`);
      names.add(`eds:${m[2]}`);
    }
  }
  // Montados em tempo de execução (modal.ts: `${kind}-open|close`; files.ts: `files-${name}`).
  for (const kind of ['modal', 'drawer']) {
    names.add(`eds:${kind}-open`);
    names.add(`eds:${kind}-close`);
  }
  for (const name of ['navigate', 'select', 'open', 'change', 'error']) {
    names.add(`eds:files-${name}`);
  }
  return names;
}

function typed(): Set<string> {
  const text = readFileSync(join(root, 'events.ts'), 'utf8');
  return new Set([...text.matchAll(/^\s+'(eds:[a-z-]+)':\s*Ev</gm)].map((m) => m[1] as string));
}

describe('tipos dos eventos eds:*', () => {
  it('cobre todos os eventos disparados pelo código', () => {
    const known = typed();
    expect([...emitted()].filter((name) => !known.has(name))).toEqual([]);
  });

  it('não lista evento que o código não dispara (fora os de outros pacotes)', () => {
    const fired = emitted();
    const own = [...typed()].filter((n) => !/^eds:(editor|datagrid)-/.test(n));
    expect(own.filter((name) => !fired.has(name))).toEqual([]);
  });

  it('tipa o detail em addEventListener', () => {
    const table = document.createElement('table');
    table.addEventListener('eds:table-sort', (event) => {
      expectTypeOf(event.detail.reason).toEqualTypeOf<
        'replace' | 'add' | 'toggle' | 'remove' | 'clear'
      >();
      expectTypeOf(event.detail.sort[0]?.key).toEqualTypeOf<string | undefined>();
    });
    document.addEventListener('eds:tabs-change', (event) => {
      expectTypeOf(event.detail.id).toEqualTypeOf<string | null>();
    });
    window.addEventListener('eds:form-invalid', (event) => {
      expectTypeOf(event.detail.fields[0]?.message).toEqualTypeOf<string | undefined>();
    });
    // @ts-expect-error `eds:nao-existe` não está no mapa: o `detail` do ouvinte não casa
    table.addEventListener('eds:nao-existe', (event: CustomEvent<{ x: number }>) => event.detail.x);
    expectTypeOf<EdsEventMap['eds:modal-close']['detail']>().toEqualTypeOf<{
      returnValue: string;
    }>();
    expect(true).toBe(true);
  });
});
