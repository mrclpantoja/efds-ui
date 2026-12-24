import { describe, expect, it, vi } from 'vitest';
import { release, sectionFor, versionOfTag, type Gh } from './release-notes.ts';

const changelog = [
  '# Changelog',
  '',
  '## 1.7.1 (23/12/2026)',
  '',
  'Texto da 1.7.1.',
  '',
  '### Novidades',
  '',
  '- item',
  '',
  '## 1.7.0 (23/12/2026)',
  '',
  'Anterior.',
].join('\n');

const gh = (view: { status: number; stderr?: string }, create = 0) =>
  vi.fn<Gh>((args) =>
    args[1] === 'view'
      ? { status: view.status, stdout: '', stderr: view.stderr ?? '' }
      : { status: create, stdout: '', stderr: 'falha' },
  );

describe('release-notes', () => {
  it('extrai só a seção da versão', () => {
    expect(sectionFor(changelog, '1.7.1')).toBe('Texto da 1.7.1.\n\n### Novidades\n\n- item');
    expect(sectionFor(changelog, '1.7.0')).toBe('Anterior.');
    expect(sectionFor(changelog, '1.7')).toBeNull();
    expect(sectionFor(changelog, '2.0.0')).toBeNull();
  });

  it('aceita só tag de versão', () => {
    expect(versionOfTag('v1.8.0')).toBe('1.8.0');
    expect(versionOfTag('main')).toBeNull();
  });

  it('cria a Release quando ela não existe, com as notas pela entrada padrão', () => {
    const run = gh({ status: 1, stderr: 'release not found' });
    expect(release('v1.7.0', changelog, run)).toBe('criada');
    expect(run).toHaveBeenLastCalledWith(
      ['release', 'create', 'v1.7.0', '--verify-tag', '--title', 'v1.7.0', '--notes-file', '-'],
      'Anterior.',
    );
  });

  it('não faz nada se a Release já existe', () => {
    const run = gh({ status: 0 });
    expect(release('v1.7.0', changelog, run)).toBe('existente');
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('falha sem seção no CHANGELOG, e em erro que não seja "não existe"', () => {
    expect(() => release('v9.0.0', changelog, gh({ status: 1 }))).toThrow(/CHANGELOG/);
    expect(() => release('v1.7.0', changelog, gh({ status: 1, stderr: 'HTTP 401' }))).toThrow(
      /401/,
    );
  });
});
