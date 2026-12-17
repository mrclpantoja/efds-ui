import { describe, expect, it } from 'vitest';
import {
  asFilterRange,
  isEmptyFilter,
  matchColumnFilter,
  type FilterCondition,
  type FilterConditions,
  type FilterOperator,
  type FilterValue,
} from './data';
import { parseTableQuery, toTableSearchParams } from './table-query';
import { emptyTableQuery } from './table-query';
import { describeColumnFilter } from './filter-text';

const ok = (value: unknown, filter: FilterValue) => matchColumnFilter(value, filter);
const cond = (op: FilterOperator, extra: Partial<FilterCondition> = {}): FilterCondition => ({
  op,
  ...extra,
});

describe('operadores de texto', () => {
  it('contains, notContains, equals, notEquals, startsWith e endsWith, sem acento e caixa', () => {
    expect(ok('Álamo Norte', cond('contains', { value: 'ALAMO' }))).toBe(true);
    expect(ok('Álamo Norte', cond('contains', { value: 'sul' }))).toBe(false);
    expect(ok('Álamo Norte', cond('notContains', { value: 'sul' }))).toBe(true);
    expect(ok('Álamo Norte', cond('notContains', { value: 'norte' }))).toBe(false);
    expect(ok('Álamo', cond('equals', { value: 'alamo' }))).toBe(true);
    expect(ok('Álamo Norte', cond('equals', { value: 'alamo' }))).toBe(false);
    expect(ok('Álamo', cond('notEquals', { value: 'alamo' }))).toBe(false);
    expect(ok('Beta', cond('notEquals', { value: 'alamo' }))).toBe(true);
    expect(ok('Álamo Norte', cond('startsWith', { value: 'alamo' }))).toBe(true);
    expect(ok('Álamo Norte', cond('startsWith', { value: 'norte' }))).toBe(false);
    expect(ok('Álamo Norte', cond('endsWith', { value: 'NORTE' }))).toBe(true);
    expect(ok('Álamo Norte', cond('endsWith', { value: 'alamo' }))).toBe(false);
  });
});

describe('operadores de número e data', () => {
  it('compara números pt-BR e com ponto', () => {
    expect(ok('R$ 1.280,50', cond('gt', { value: '1000' }))).toBe(true);
    expect(ok(100, cond('eq', { value: '100' }))).toBe(true);
    expect(ok(100, cond('ne', { value: '100' }))).toBe(false);
    expect(ok(100, cond('gt', { value: '100' }))).toBe(false);
    expect(ok(100, cond('gte', { value: '100' }))).toBe(true);
    expect(ok(99, cond('lt', { value: '100' }))).toBe(true);
    expect(ok(100, cond('lte', { value: '100' }))).toBe(true);
    expect(ok(101, cond('lte', { value: '100' }))).toBe(false);
  });

  it('between é inclusivo nos dois limites e aceita um limite só', () => {
    const between = cond('between', { value: '10', value2: '50' });
    expect(ok(10, between)).toBe(true);
    expect(ok(50, between)).toBe(true);
    expect(ok(9.99, between)).toBe(false);
    expect(ok(50.01, between)).toBe(false);
    expect(ok(5, cond('between', { value: '', value2: '10' }))).toBe(true);
    expect(ok(15, cond('between', { value: '', value2: '10' }))).toBe(false);
    expect(ok(15, cond('between', { value: '10', value2: '' }))).toBe(true);
  });

  it('datas sem hora cobrem o dia inteiro', () => {
    const date = new Date(2026, 2, 15, 18, 30);
    expect(ok(date, cond('eq', { value: '2026-03-15' }))).toBe(true);
    expect(ok(date, cond('ne', { value: '2026-03-15' }))).toBe(false);
    expect(ok(date, cond('lte', { value: '2026-03-15' }))).toBe(true);
    expect(ok(date, cond('gt', { value: '2026-03-15' }))).toBe(false);
    expect(ok(date, cond('gte', { value: '15/03/2026' }))).toBe(true);
    expect(ok(date, cond('between', { value: '2026-03-01', value2: '2026-03-15' }))).toBe(true);
    expect(ok(date, cond('between', { value: '2026-03-16', value2: '2026-03-20' }))).toBe(false);
  });

  it('valor ilegível: igualdade cai para o texto, comparação não casa', () => {
    expect(ok('abc', cond('eq', { value: 'ABC' }))).toBe(true);
    expect(ok('abc', cond('ne', { value: 'abc' }))).toBe(false);
    expect(ok('abc', cond('gt', { value: '1' }))).toBe(false);
  });
});

describe('operadores de lista', () => {
  it('in e notIn comparam sem acento e caixa', () => {
    expect(ok('Amapá', cond('in', { values: ['amapa', 'Pará'] }))).toBe(true);
    expect(ok('Bahia', cond('in', { values: ['amapa'] }))).toBe(false);
    expect(ok('Bahia', cond('notIn', { values: ['amapa'] }))).toBe(true);
    expect(ok('Amapá', cond('notIn', { values: ['amapa'] }))).toBe(false);
  });
});

describe('vazio e operadores negativos', () => {
  const empties = [null, undefined, '', '   '];

  it('empty casa com null, undefined, vazio e só espaços; notEmpty é o contrário', () => {
    for (const value of empties) {
      expect(ok(value, cond('empty'))).toBe(true);
      expect(ok(value, cond('notEmpty'))).toBe(false);
    }
    expect(ok('x', cond('empty'))).toBe(false);
    expect(ok(0, cond('notEmpty'))).toBe(true);
  });

  it('operadores negativos deixam passar a célula vazia; positivos não', () => {
    for (const value of empties) {
      expect(ok(value, cond('notContains', { value: 'a' }))).toBe(true);
      expect(ok(value, cond('notEquals', { value: 'a' }))).toBe(true);
      expect(ok(value, cond('ne', { value: '1' }))).toBe(true);
      expect(ok(value, cond('notIn', { values: ['a'] }))).toBe(true);
      expect(ok(value, cond('contains', { value: 'a' }))).toBe(false);
      expect(ok(value, cond('equals', { value: 'a' }))).toBe(false);
      expect(ok(value, cond('eq', { value: '1' }))).toBe(false);
      expect(ok(value, cond('gt', { value: '1' }))).toBe(false);
      expect(ok(value, cond('between', { value: '1', value2: '2' }))).toBe(false);
      expect(ok(value, cond('in', { values: ['a'] }))).toBe(false);
    }
  });
});

describe('isEmptyFilter com condições', () => {
  it('condição sem valor é vazia, exceto empty e notEmpty', () => {
    expect(isEmptyFilter(cond('contains', { value: '  ' }))).toBe(true);
    expect(isEmptyFilter(cond('between', { value: '', value2: '' }))).toBe(true);
    expect(isEmptyFilter(cond('between', { value: '1' }))).toBe(false);
    expect(isEmptyFilter(cond('in', { values: [] }))).toBe(true);
    expect(isEmptyFilter(cond('in', { values: [' ', 'a'] }))).toBe(false);
    expect(isEmptyFilter(cond('empty'))).toBe(false);
    expect(isEmptyFilter(cond('notEmpty'))).toBe(false);
  });

  it('grupo sem condições não vazias é vazio; as vazias são ignoradas na comparação', () => {
    const empty: FilterConditions = {
      logic: 'or',
      conditions: [cond('gt', { value: '' }), cond('contains')],
    };
    expect(isEmptyFilter(empty)).toBe(true);
    expect(isEmptyFilter({ logic: 'and', conditions: [] })).toBe(true);
    const mixed: FilterConditions = {
      logic: 'and',
      conditions: [cond('gt', { value: '' }), cond('lt', { value: '10' })],
    };
    expect(isEmptyFilter(mixed)).toBe(false);
    expect(ok(5, mixed)).toBe(true);
    expect(ok(15, mixed)).toBe(false);
  });
});

describe('E e OU', () => {
  const range: FilterConditions = {
    logic: 'and',
    conditions: [cond('gt', { value: '10' }), cond('lt', { value: '20' })],
  };
  const either: FilterConditions = { ...range, logic: 'or' };

  it('E exige as duas; OU basta uma', () => {
    expect(ok(15, range)).toBe(true);
    expect(ok(25, range)).toBe(false);
    expect(ok(5, range)).toBe(false);
    expect(ok(25, either)).toBe(true);
    expect(ok(5, either)).toBe(true);
    expect(ok(15, either)).toBe(true);
  });

  it('OU com vazio: maior que 100 ou vazio', () => {
    const f: FilterConditions = {
      logic: 'or',
      conditions: [cond('gt', { value: '100' }), cond('empty')],
    };
    expect(ok(150, f)).toBe(true);
    expect(ok(null, f)).toBe(true);
    expect(ok(50, f)).toBe(false);
  });
});

describe('formas atuais seguem iguais', () => {
  it('texto, lista e faixa', () => {
    expect(ok('Álamo', 'alam')).toBe(true);
    expect(ok('Álamo', ['alamo'])).toBe(true);
    expect(ok(5, { gte: '1', lte: '5' })).toBe(true);
    expect(ok(6, { gte: '1', lte: '5' })).toBe(false);
    expect(asFilterRange({ gte: '1' })).toEqual({ gte: '1' });
    expect(asFilterRange(cond('gt', { value: '1' }))).toBeNull();
    expect(asFilterRange('a')).toBeNull();
  });
});

describe('serialização na URL', () => {
  const query = (filters: Record<string, FilterValue>) => ({ ...emptyTableQuery(), filters });
  const roundTrip = (filters: Record<string, FilterValue>) =>
    parseTableQuery(toTableSearchParams(query(filters))).filters;

  it('escreve as formas do contrato', () => {
    const out = toTableSearchParams(
      query({
        preco: cond('gt', { value: '100' }),
        faixa: cond('between', { value: '10', value2: '50' }),
        uf: cond('in', { values: ['AP', 'PA'] }),
        obs: cond('empty'),
        nome: {
          logic: 'or',
          conditions: [cond('startsWith', { value: 'Jo' }), cond('contains', { value: 'ana' })],
        },
      }),
    );
    expect(out.get('filter[preco][gt]')).toBe('100');
    expect(out.get('filter[faixa][between]')).toBe('10,50');
    expect(out.get('filter[uf][in]')).toBe('AP,PA');
    expect(out.get('filter[obs][empty]')).toBe('1');
    expect(out.get('filter[nome][logic]')).toBe('or');
    expect(out.get('filter[nome][0][startsWith]')).toBe('Jo');
    expect(out.get('filter[nome][1][contains]')).toBe('ana');
  });

  it('vírgula e "%2C" literais no valor voltam iguais', () => {
    const filters: Record<string, FilterValue> = {
      uf: cond('in', { values: ['A,B', 'C%2CD', '50%'] }),
    };
    expect(roundTrip(filters)).toEqual(filters);
  });

  it('as formas atuais saem como antes', () => {
    const out = toTableSearchParams(
      query({ a: 'x', b: ['p', 'q'], c: { gte: '1', lte: '2' } }),
    ).toString();
    expect(decodeURIComponent(out)).toBe(
      'filter[a]=x&filter[b]=p&filter[b]=q&filter[c][gte]=1&filter[c][lte]=2',
    );
  });

  it('ida e volta de cada forma', () => {
    const filters: Record<string, FilterValue> = {
      texto: 'abc',
      lista: ['a', 'b'],
      faixa: { gte: '1', lte: '9' },
      gt: cond('gt', { value: '100' }),
      between: cond('between', { value: '10', value2: '50' }),
      in: cond('in', { values: ['AP', 'PA'] }),
      notIn: cond('notIn', { values: ['MG'] }),
      empty: cond('empty'),
      notEmpty: cond('notEmpty'),
      contains: cond('contains', { value: 'a b' }),
      grupo: {
        logic: 'or',
        conditions: [
          cond('startsWith', { value: 'Jo' }),
          cond('between', { value: '1', value2: '2' }),
        ],
      },
      grupoE: { logic: 'and', conditions: [cond('gte', { value: '3' }), cond('empty')] },
    };
    expect(roundTrip(filters)).toEqual(filters);
  });

  it('valor com vírgula no in e decimal com vírgula no between não quebram a lista', () => {
    const out = roundTrip({
      uf: cond('in', { values: ['Rio, o grande', 'PA'] }),
      preco: cond('between', { value: '1,5', value2: '2.280,50' }),
    });
    expect(out.uf).toEqual(cond('in', { values: ['Rio, o grande', 'PA'] }));
    expect(out.preco).toEqual(cond('between', { value: '1.5', value2: '2280.5' }));
  });

  it('gte/lte soltos voltam como faixa (forma equivalente) e condições vazias não saem', () => {
    expect(roundTrip({ a: cond('gte', { value: '5' }) }).a).toEqual({ gte: '5' });
    expect(roundTrip({ a: cond('contains', { value: '' }) })).toEqual({});
    const grupo = roundTrip({
      a: { logic: 'or', conditions: [cond('contains'), cond('lt', { value: '2' })] },
    }).a;
    expect(grupo).toEqual({ logic: 'or', conditions: [cond('lt', { value: '2' })] });
  });

  it('leitura ignora sufixo desconhecido e ordena por índice', () => {
    const q = parseTableQuery(
      'filter[x][foo]=1&filter[y][logic]=or&filter[y][1][lt]=9&filter[y][0][gt]=1',
    );
    expect(q.filters.x).toBeUndefined();
    expect(q.filters.y).toEqual({
      logic: 'or',
      conditions: [cond('gt', { value: '1' }), cond('lt', { value: '9' })],
    });
  });
});

describe('describeColumnFilter com operadores (chip da Table)', () => {
  it('traduz operadores e a ligação, sem os nomes em inglês', () => {
    expect(describeColumnFilter(cond('gt', { value: '100' }), { type: 'number' })).toBe(
      'maior que 100',
    );
    expect(describeColumnFilter(cond('empty'))).toBe('está vazio');
    expect(describeColumnFilter(cond('in', { values: ['AP', 'PA'] }))).toBe('é um de AP, PA');
    expect(describeColumnFilter(cond('between', { value: '10', value2: '50' }))).toBe('de 10 a 50');
    expect(
      describeColumnFilter({
        logic: 'or',
        conditions: [cond('startsWith', { value: 'Jo' }), cond('contains', { value: 'ana' })],
      }),
    ).toBe('começa com Jo ou contém ana');
  });
});
