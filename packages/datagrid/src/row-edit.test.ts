import { describe, expect, it } from 'vitest';
import { collectIssues, mergeSaved, normalizeRowErrors, rowDiff } from './row-edit';
import type { DataGridColumn } from './types';

const columns: DataGridColumn[] = [
  { key: 'nome', label: 'Nome', editable: true },
  {
    key: 'total',
    label: 'Total',
    type: 'number',
    editable: true,
    validate: (v) => (typeof v === 'number' && v < 0 ? 'Negativo' : null),
  },
];
const base = { id: 1, nome: 'Ana', total: 10 };

describe('rowDiff', () => {
  it('só as colunas alteradas, com o valor anterior', () => {
    const d = rowDiff(
      columns,
      base,
      new Map([
        ['nome', 'Ana'],
        ['total', '12,5'],
      ]),
    );
    expect(d.keys).toEqual(['total']);
    expect(d.values).toEqual({ total: 12.5 });
    expect(d.previous).toEqual({ total: 10 });
    expect(d.invalid).toEqual([]);
  });

  it('sem mudança não há chaves; texto que não vira número é inválido', () => {
    expect(
      rowDiff(
        columns,
        base,
        new Map([
          ['nome', 'Ana'],
          ['total', '10'],
        ]),
      ).keys,
    ).toEqual([]);
    const d = rowDiff(columns, base, new Map([['total', 'abc']]));
    expect(d.invalid).toEqual(['total']);
    expect(d.values).toEqual({});
  });
});

describe('collectIssues', () => {
  it('validate da coluna e depois validateRow; chave desconhecida vai ao geral', () => {
    const diff = rowDiff(
      columns,
      base,
      new Map([
        ['nome', 'Bia'],
        ['total', '-1'],
      ]),
    );
    const issues = collectIssues(
      columns,
      base,
      diff,
      () => ({ total: 'Outro texto', nome: 'Nome repetido', fantasma: 'Sumiu' }),
      'Informe um valor válido.',
    );
    expect(issues.fields.get('total')).toBe('Negativo');
    expect(issues.fields.get('nome')).toBe('Nome repetido');
    expect(issues.general).toEqual(['fantasma: Sumiu']);
  });

  it('valor inválido usa o texto de obrigatório e pula validateRow', () => {
    const diff = rowDiff(columns, base, new Map([['total', 'x']]));
    let called = false;
    const issues = collectIssues(columns, base, diff, () => ((called = true), null), 'Inválido');
    expect(issues.fields.get('total')).toBe('Inválido');
    expect(called).toBe(false);
  });
});

describe('normalizeRowErrors', () => {
  it('error.errors por campo, texto ou lista', () => {
    const error = Object.assign(new Error('Recusado'), {
      errors: { nome: ['Obrigatório', 'Curto'], total: 'Alto' },
    });
    const i = normalizeRowErrors(error, ['nome', 'total'], 'Falhou');
    expect(i.fields.get('nome')).toBe('Obrigatório Curto');
    expect(i.fields.get('total')).toBe('Alto');
    expect(i.general).toEqual([]);
  });

  it('chave desconhecida ou de coluna oculta nunca some', () => {
    const i = normalizeRowErrors({ errors: { oculta: ['Ruim'], nome: ['Feio'] } }, ['nome'], 'F');
    expect(i.fields.get('nome')).toBe('Feio');
    expect(i.general).toEqual(['oculta: Ruim']);
  });

  it('sem errors: message ou o texto padrão', () => {
    expect(normalizeRowErrors(new Error('Fora do ar'), ['a'], 'F').general).toEqual(['Fora do ar']);
    expect(normalizeRowErrors('boom', ['a'], 'Falhou').general).toEqual(['Falhou']);
    expect(normalizeRowErrors({ errors: {} }, ['a'], 'Falhou').general).toEqual(['Falhou']);
  });
});

describe('mergeSaved', () => {
  it('mescla só objeto do servidor', () => {
    expect(mergeSaved(base, { nome: 'Bia' }, { total: 99 })).toEqual({
      id: 1,
      nome: 'Bia',
      total: 99,
    });
    expect(mergeSaved(base, { nome: 'Bia' }, 'ok')).toEqual({ id: 1, nome: 'Bia', total: 10 });
    expect(mergeSaved(base, { nome: 'Bia' }, [1])).toEqual({ id: 1, nome: 'Bia', total: 10 });
  });
});
