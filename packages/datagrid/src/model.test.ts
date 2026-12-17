import { describe, expect, it } from 'vitest';
import { defaultTexts } from './texts';
import type { DataGridColumn, DataGridRow } from './types';
import {
  aggregate,
  aggregateAll,
  aggregateName,
  allGroupPaths,
  buildGroupedView,
  buildView,
  cycleSort,
  describeFilter,
  formatTotal,
  GROUP_SEP,
  groupKey,
  operatorsFor,
  scrollForRow,
  toConditions,
  windowRange,
} from './model';

describe('windowRange', () => {
  it('janela visível mais overscan, limitada às bordas', () => {
    expect(windowRange(0, 400, 40, 10000, 5)).toEqual({ first: 0, last: 14 });
    expect(windowRange(4000, 400, 40, 10000, 5)).toEqual({ first: 95, last: 114 });
    expect(windowRange(399_600, 400, 40, 10000, 5)).toEqual({ first: 9985, last: 9999 });
  });

  it('sem linhas, janela vazia', () => {
    expect(windowRange(0, 400, 40, 0, 5).last).toBe(-1);
  });
});

describe('scrollForRow', () => {
  it('só rola quando a linha sai da área visível', () => {
    expect(scrollForRow(5, 0, 400, 40)).toBe(0);
    expect(scrollForRow(20, 0, 400, 40)).toBe(440);
    expect(scrollForRow(2, 400, 400, 40)).toBe(80);
  });
});

describe('cycleSort', () => {
  it('cicla nenhuma, crescente, decrescente, nenhuma', () => {
    let sort = cycleSort([], 'a', false);
    expect(sort).toEqual([{ key: 'a', direction: 'ascending' }]);
    sort = cycleSort(sort, 'a', false);
    expect(sort).toEqual([{ key: 'a', direction: 'descending' }]);
    expect(cycleSort(sort, 'a', false)).toEqual([]);
  });

  it('sem Shift troca o critério; com Shift acumula', () => {
    const base = cycleSort([], 'a', false);
    expect(cycleSort(base, 'b', false)).toEqual([{ key: 'b', direction: 'ascending' }]);
    expect(cycleSort(base, 'b', true).map((c) => c.key)).toEqual(['a', 'b']);
    expect(cycleSort(cycleSort(base, 'b', true), 'a', true)[0]).toEqual({
      key: 'a',
      direction: 'descending',
    });
  });
});

describe('buildView', () => {
  const rows = [
    { nome: 'Álamo', n: 10 },
    { nome: 'Bruno', n: 2 },
    { nome: 'ana', n: 33 },
  ];
  const cols = [
    { key: 'nome', label: 'Nome' },
    { key: 'n', label: 'N', type: 'number' as const },
  ];

  it('busca sem acento e caixa, filtra por faixa e ordena por número', () => {
    expect(buildView(rows, cols, { sort: [], filters: {}, search: 'alamo' }, 'pt-BR')).toHaveLength(
      1,
    );
    expect(
      buildView(rows, cols, { sort: [], filters: { n: { gte: '5' } }, search: '' }, 'pt-BR').map(
        (r) => r.n,
      ),
    ).toEqual([10, 33]);
    expect(
      buildView(
        rows,
        cols,
        { sort: [{ key: 'n', direction: 'ascending' }], filters: {}, search: '' },
        'pt-BR',
      ).map((r) => r.n),
    ).toEqual([2, 10, 33]);
  });

  it('não altera o original', () => {
    const copy = [...rows];
    buildView(
      rows,
      cols,
      { sort: [{ key: 'nome', direction: 'descending' }], filters: {}, search: '' },
      'pt-BR',
    );
    expect(rows).toEqual(copy);
  });
});

const t = defaultTexts;
const num: DataGridColumn = { key: 'valor', label: 'Valor', type: 'number' };
const txt: DataGridColumn = { key: 'nome', label: 'Nome' };

describe('operatorsFor', () => {
  it('por tipo, com opções e restrição', () => {
    expect(operatorsFor(txt)[0]).toBe('contains');
    expect(operatorsFor(num)).toContain('between');
    expect(operatorsFor({ ...txt, options: [{ value: 'a', label: 'A' }] })).toEqual([
      'in',
      'notIn',
      'empty',
      'notEmpty',
    ]);
    expect(operatorsFor({ ...num, filterOperators: ['gt', 'lt', 'contains'] })).toEqual([
      'gt',
      'lt',
    ]);
  });
});

describe('describeFilter', () => {
  it('descreve sem o nome da coluna', () => {
    expect(describeFilter(num, { op: 'gt', value: '100' }, t)).toBe('maior que 100');
    expect(describeFilter(num, { op: 'between', value: '10', value2: '50' }, t)).toBe(
      'entre 10 e 50',
    );
    expect(
      describeFilter(
        num,
        {
          logic: 'or',
          conditions: [{ op: 'gt', value: '100' }, { op: 'empty' }],
        },
        t,
      ),
    ).toBe('maior que 100 ou está vazio');
    expect(
      describeFilter(
        num,
        {
          logic: 'and',
          conditions: [
            { op: 'gt', value: '1' },
            { op: 'lt', value: '9' },
          ],
        },
        t,
      ),
    ).toBe('maior que 1 e menor que 9');
  });

  it('lista curta, longa e com rótulos das opções', () => {
    expect(describeFilter(txt, { op: 'in', values: ['AP', 'PA'] }, t)).toBe('é um de AP, PA');
    expect(describeFilter(txt, { op: 'in', values: ['AP', 'PA', 'MG', 'SP', 'RS'] }, t)).toBe(
      'é um de AP, PA, MG e mais 2',
    );
    const withOptions = { ...txt, options: [{ value: 'a', label: 'Ativo' }] };
    expect(describeFilter(withOptions, { op: 'notIn', values: ['a'] }, t)).toBe(
      'não é nenhum de Ativo',
    );
  });

  it('formas atuais e datas no locale', () => {
    expect(describeFilter(txt, 'ana', t)).toBe('contém ana');
    expect(describeFilter(txt, ['x', 'y'], t)).toBe('é um de x, y');
    expect(describeFilter(num, { gte: '1', lte: '5' }, t)).toBe('entre 1 e 5');
    expect(describeFilter(num, { gte: '1' }, t)).toBe('maior ou igual a 1');
    const date: DataGridColumn = { key: 'd', label: 'D', type: 'date' };
    expect(describeFilter(date, { op: 'eq', value: '2026-03-15' }, t)).toBe('igual a 15/03/2026');
    expect(toConditions(undefined).conditions).toEqual([]);
  });
});

describe('aggregate', () => {
  const rowsA: DataGridRow[] = [
    { valor: 10 },
    { valor: '20,5' },
    { valor: null },
    { valor: 'x' },
    {},
  ];
  const col = (aggregate_: DataGridColumn['aggregate']): DataGridColumn => ({
    ...num,
    aggregate: aggregate_,
  });

  it('sum, avg, min, max ignoram vazios e não numéricos', () => {
    expect(aggregate(col('sum'), rowsA)).toBe(30.5);
    expect(aggregate(col('avg'), rowsA)).toBe(15.25);
    expect(aggregate(col('min'), rowsA)).toBe(10);
    expect(aggregate(col('max'), rowsA)).toBe(20.5);
  });

  it('count conta não vazios; avg, min, max de nada = vazio', () => {
    expect(aggregate(col('count'), rowsA)).toBe(3);
    expect(aggregate(col('avg'), [{}, { valor: '' }])).toBeNull();
    expect(aggregate(col('min'), [{}])).toBeNull();
    expect(aggregate(col('max'), [])).toBeNull();
    expect(aggregate(col('sum'), [])).toBe(0);
  });

  it('data: min e max por timestamp', () => {
    const date: DataGridColumn = { key: 'd', label: 'D', type: 'date', aggregate: 'max' };
    const out = aggregate(date, [{ d: '2026-01-05' }, { d: new Date(2026, 5, 1) }, { d: '' }]);
    expect(out).toBeInstanceOf(Date);
    expect((out as Date).getMonth()).toBe(5);
  });

  it('função própria recebe valores e linhas', () => {
    const fn = (values: unknown[], r: DataGridRow[]) => `${values.length}/${r.length}`;
    expect(aggregate(col(fn), rowsA)).toBe('5/5');
    expect(aggregateAll([col('sum'), txt], rowsA)).toEqual({ valor: 30.5 });
  });

  it('min e max com muitas linhas não estouram a pilha', () => {
    const many: DataGridRow[] = Array.from({ length: 200_000 }, (_, i) => ({ valor: i }));
    expect(aggregate(col('min'), many)).toBe(0);
    expect(aggregate(col('max'), many)).toBe(199_999);
  });

  it('total não usa o format da coluna (ele recebe a linha); aggregateFormat vale', () => {
    const unit: DataGridColumn = {
      ...num,
      aggregate: 'sum',
      format: (v, row) => `${String(v)} ${(row.unidade as { sigla: string }).sigla}`,
    };
    expect(() => formatTotal(unit, 30, 'pt-BR', 'BRL')).not.toThrow();
    expect(formatTotal(unit, 30, 'pt-BR', 'BRL')).toBe('30');
    expect(
      formatTotal({ ...unit, aggregateFormat: (v) => `${String(v)} kg` }, 30, 'pt-BR', 'BRL'),
    ).toBe('30 kg');
  });

  it('nome e formatação do total', () => {
    expect(aggregateName(col('avg'), t)).toBe('Média');
    expect(aggregateName({ ...col(() => 1), aggregateLabel: 'Meu' }, t)).toBe('Meu');
    expect(
      aggregateName(
        col(() => 1),
        t,
      ),
    ).toBe('');
    const money: DataGridColumn = { key: 'v', label: 'V', type: 'currency', aggregate: 'sum' };
    expect(formatTotal(money, 1234.5, 'pt-BR', 'BRL')).toMatch(/1\.234,50/);
    expect(formatTotal({ ...money, aggregate: 'count' }, 3, 'pt-BR', 'BRL')).toBe('3');
    expect(formatTotal(money, null, 'pt-BR', 'BRL')).toBe('');
  });
});

describe('buildGroupedView', () => {
  const cols: DataGridColumn[] = [
    { key: 'cidade', label: 'Cidade' },
    { key: 'situacao', label: 'Situação' },
    { key: 'valor', label: 'Valor', type: 'number', aggregate: 'sum' },
    { key: 'data', label: 'Data', type: 'date' },
  ];
  const data: DataGridRow[] = [
    { cidade: 'Pelotas', situacao: 'Pago', valor: 10, data: '2026-03-01' },
    { cidade: 'Bagé', situacao: 'Aberto', valor: 20, data: '2026-03-01T10:00' },
    { cidade: 'Pelotas', situacao: 'Aberto', valor: 5, data: '2026-03-02' },
    { cidade: '', situacao: 'Pago', valor: 1, data: '' },
    { cidade: 'Pelotas', situacao: 'Pago', valor: 4, data: '2026-03-02' },
  ];
  const opts = { locale: 'pt-BR', currency: 'BRL', texts: t };
  const groups = (items: ReturnType<typeof buildGroupedView>) =>
    items.filter((i) => i.kind === 'group');

  it('ordena os grupos pela chave, vazio por último, linhas na ordem recebida', () => {
    const view = buildGroupedView(data, cols, ['cidade'], new Set(), opts);
    expect(groups(view).map((g) => g.kind === 'group' && g.label)).toEqual([
      'Cidade: Bagé',
      'Cidade: Pelotas',
      'Cidade: (vazio)',
    ]);
    const pelotas = view.findIndex((i) => i.kind === 'group' && i.key === 'pelotas');
    const rowsOf = view.slice(pelotas + 1, pelotas + 4).map((i) => i.kind === 'row' && i.row.valor);
    expect(rowsOf).toEqual([10, 5, 4]);
  });

  it('direção da ordenação da coluna agrupada vale; vazio continua por último', () => {
    const view = buildGroupedView(data, cols, ['cidade'], new Set(), {
      ...opts,
      sort: [{ key: 'cidade', direction: 'descending' }],
    });
    expect(groups(view).map((g) => g.kind === 'group' && g.key)).toEqual(['pelotas', 'bage', '']);
  });

  it('níveis, caminho estável, aria-level, posinset e setsize', () => {
    const view = buildGroupedView(data, cols, ['cidade', 'situacao'], new Set(), opts);
    const g = view.find((i) => i.kind === 'group' && i.level === 2 && i.key === 'pago');
    expect(g?.kind === 'group' && g.path).toBe(`pelotas${GROUP_SEP}pago`);
    const first = view[0];
    expect(first?.kind === 'group' && [first.level, first.posinset, first.setsize]).toEqual([
      1, 1, 3,
    ]);
    const row = view.find((i) => i.kind === 'row');
    expect(row?.kind === 'row' && row.level).toBe(3);
    const nested = view.filter((i) => i.kind === 'group' && i.level === 2);
    const pelotasGroups = nested.filter((i) => i.kind === 'group' && i.path.startsWith('pelotas'));
    expect(pelotasGroups.map((i) => i.kind === 'group' && [i.posinset, i.setsize])).toEqual([
      [1, 2],
      [2, 2],
    ]);
  });

  it('recolher tira as linhas filhas, mantém contagem, e o caminho do grupo sobrevive', () => {
    const open = buildGroupedView(data, cols, ['cidade'], new Set(), opts);
    const closed = buildGroupedView(data, cols, ['cidade'], new Set(['pelotas']), opts);
    expect(open.filter((i) => i.kind === 'row')).toHaveLength(5);
    expect(closed.filter((i) => i.kind === 'row')).toHaveLength(2);
    const g = closed.find((i) => i.kind === 'group' && i.key === 'pelotas');
    expect(g?.kind === 'group' && [g.expanded, g.count]).toEqual([false, 3]);
    expect(allGroupPaths(data, cols, ['cidade', 'situacao'], opts)).toHaveLength(3 + 5 - 1);
  });

  it('subtotais por grupo e data agrupada pelo dia', () => {
    const view = buildGroupedView(data, cols, ['cidade'], new Set(), opts);
    const p = view.find((i) => i.kind === 'group' && i.key === 'pelotas');
    expect(p?.kind === 'group' && p.totals).toEqual({ valor: 19 });
    const days = buildGroupedView(data, cols, ['data'], new Set(), opts);
    expect(groups(days).map((g) => g.kind === 'group' && g.key)).toEqual([
      '2026-03-01',
      '2026-03-02',
      '',
    ]);
    const first = days[0];
    expect(first?.kind === 'group' && first.count).toBe(2);
    expect(groupKey(cols[3] as DataGridColumn, new Date(2026, 2, 5, 23, 59))).toBe('2026-03-05');
  });

  it('ignora colunas desconhecidas e limita a 3 níveis', () => {
    const view = buildGroupedView(data, cols, ['nada', 'cidade'], new Set(), opts);
    expect(groups(view)).toHaveLength(3);
    const many = buildGroupedView(
      data,
      cols,
      ['cidade', 'situacao', 'data', 'valor'],
      new Set(),
      opts,
    );
    expect(Math.max(...groups(many).map((g) => (g.kind === 'group' ? g.level : 0)))).toBe(3);
  });

  it('valores iguais para o filtro caem no mesmo grupo (sem acento, caixa e espaços)', () => {
    const mixed: DataGridRow[] = [
      { situacao: 'Pago', valor: 1 },
      { situacao: 'pago ', valor: 2 },
      { situacao: 'Pagó', valor: 3 },
      { situacao: 'Aberto', valor: 4 },
    ];
    const view = buildGroupedView(mixed, cols, ['situacao'], new Set(), opts);
    const groups = view.filter((i) => i.kind === 'group');
    expect(groups).toHaveLength(2);
    const pago = groups.find((g) => g.kind === 'group' && g.key === 'pago');
    expect(pago?.kind === 'group' && pago.count).toBe(3);
    expect(pago?.kind === 'group' && pago.label).toBe('Situação: Pago');
  });

  it('aggregates da linha de grupo usam o formato da coluna', () => {
    const money: DataGridColumn[] = [
      cols[0] as DataGridColumn,
      { key: 'valor', label: 'Valor', type: 'currency', aggregate: 'sum' },
    ];
    const view = buildGroupedView(data, money, ['cidade'], new Set(), opts);
    const p = view.find((i) => i.kind === 'group' && i.key === 'pelotas');
    expect(
      p?.kind === 'group' &&
        formatTotal(money[1] as DataGridColumn, p.totals.valor, 'pt-BR', 'BRL'),
    ).toMatch(/19,00/);
  });
});
