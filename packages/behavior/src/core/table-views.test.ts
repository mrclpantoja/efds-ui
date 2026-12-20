import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  checkViewName,
  createViewsModel,
  loadStoredViews,
  normalizeViewName,
  parseViews,
  pickViewState,
  sanitizeViewState,
  serializeViews,
  viewMatches,
} from './table-views';
import type { SavedView, ViewState } from './table-views';

const state = (extra: ViewState = {}): ViewState => ({
  search: 'ana',
  filters: { cidade: 'Pelotas' },
  sort: [{ key: 'nome', direction: 'ascending' }],
  order: ['nome', 'cidade'],
  hidden: [],
  widths: { nome: 200 },
  ...extra,
});

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe('nomes', () => {
  it('normaliza espaços e recusa vazio, longo e repetido sem diferenciar caixa', () => {
    expect(normalizeViewName('  Minha   visão ')).toBe('Minha visão');
    const list: SavedView[] = [{ name: 'Mensal', state: {} }];
    expect(checkViewName('   ', list)).toBe('empty');
    expect(checkViewName('x'.repeat(61), list)).toBe('long');
    expect(checkViewName('x'.repeat(60), list)).toBeNull();
    expect(checkViewName('mensal', list)).toBe('duplicate');
    expect(checkViewName('MENSAL', list, 'Mensal')).toBeNull();
    expect(checkViewName('Outra', list)).toBeNull();
  });
});

describe('armazenamento', () => {
  it('JSON inválido, versão desconhecida e formato estranho viram lista vazia', () => {
    expect(parseViews('{nao é json')).toEqual([]);
    expect(parseViews(null)).toEqual([]);
    expect(parseViews('"texto"')).toEqual([]);
    expect(parseViews(JSON.stringify({ v: 9, views: [{ name: 'A', state: {} }] }))).toEqual([]);
    localStorage.setItem('eds:views:t', '{{{');
    expect(loadStoredViews('t')).toEqual([]);
  });

  it('descarta entradas ruins e nomes repetidos, e limpa o estado', () => {
    const raw = JSON.stringify({
      v: 1,
      views: [
        { name: 'A', state: { search: 'x', sort: [{ key: 'k', direction: 'up' }], extra: 1 } },
        { name: 'a', state: {} },
        { name: '', state: {} },
        { name: 'B' },
        42,
        { name: 'C', state: { widths: { k: -3, j: 40 }, order: ['k', 7] } },
      ],
    });
    const list = parseViews(raw);
    expect(list.map((v) => v.name)).toEqual(['A', 'C']);
    expect(list[0]?.state).toEqual({ search: 'x', sort: [] });
    expect(list[1]?.state).toEqual({ widths: { j: 40 }, order: ['k'] });
  });

  it('serializa só as visões da pessoa (presets ficam de fora)', () => {
    const text = serializeViews([
      { name: 'Fixa', state: {}, preset: true },
      { name: 'Minha', state: state() },
    ]);
    expect(parseViews(text).map((v) => v.name)).toEqual(['Minha']);
  });
});

describe('estado', () => {
  it('ignora colunas que deixaram de existir', () => {
    const clean = sanitizeViewState(
      state({
        filters: { cidade: 'x', velha: 'y' },
        sort: [
          { key: 'nome', direction: 'ascending' },
          { key: 'velha', direction: 'descending' },
        ],
        groupBy: ['velha', 'cidade'],
        order: ['velha', 'nome', 'cidade'],
        hidden: ['velha'],
        widths: { velha: 90, nome: 120 },
      }),
      ['nome', 'cidade'],
    );
    expect(clean.filters).toEqual({ cidade: 'x' });
    expect(clean.sort).toEqual([{ key: 'nome', direction: 'ascending' }]);
    expect(clean.groupBy).toEqual(['cidade']);
    expect(clean.order).toEqual(['nome', 'cidade']);
    expect(clean.hidden).toEqual([]);
    expect(clean.widths).toEqual({ nome: 120 });
  });

  it('include deixa partes de fora', () => {
    const kept = pickViewState(state({ groupBy: ['cidade'] }), ['sort', 'columns']);
    expect(kept.search).toBeUndefined();
    expect(kept.filters).toBeUndefined();
    expect(kept.groupBy).toBeUndefined();
    expect(kept.sort).toBeDefined();
    expect(kept.order).toEqual(['nome', 'cidade']);
  });

  it('compara sem se importar com a ordem das chaves, vazios e partes não guardadas', () => {
    const view = state({ filters: { b: '1', a: '2' } });
    expect(viewMatches(state({ filters: { a: '2', b: '1', c: '' }, search: ' ana ' }), view)).toBe(
      true,
    );
    expect(viewMatches(state({ search: 'outro' }), view)).toBe(false);
    // A visão não guarda a busca: ela não conta.
    expect(viewMatches(state({ search: 'qualquer' }), view, ['filters', 'sort', 'columns'])).toBe(
      false,
    );
    expect(
      viewMatches(state({ search: 'qualquer', filters: view.filters }), view, [
        'filters',
        'sort',
        'columns',
      ]),
    ).toBe(true);
  });
});

describe('modelo', () => {
  it('salva, atualiza, renomeia e exclui, guardando no navegador', () => {
    const seen: string[] = [];
    const model = createViewsModel({ storageKey: 'k' }, (d) => seen.push(d.reason));
    expect(model.save('Mensal', state())).toEqual({ ok: true });
    expect(model.current()).toBe('Mensal');
    expect(model.save('mensal', state())).toEqual({ ok: false, error: 'duplicate' });
    expect(model.update(state({ search: 'novo' }))).toEqual({ ok: true });
    expect(model.find('Mensal')?.state.search).toBe('novo');
    expect(model.rename('Mensal', 'Semanal')).toEqual({ ok: true });
    expect(model.current()).toBe('Semanal');
    expect(loadStoredViews('k').map((v) => v.name)).toEqual(['Semanal']);
    expect(model.remove('Semanal')).toEqual({ ok: true });
    expect(model.current()).toBeNull();
    expect(loadStoredViews('k')).toEqual([]);
    expect(seen).toEqual(['save', 'update', 'rename', 'delete']);
  });

  it('sem chave nem lista nada é guardado', () => {
    const model = createViewsModel({});
    model.save('A', state());
    expect(model.persists).toBe(false);
    expect(localStorage.length).toBe(0);
  });

  it('lê as visões já guardadas', () => {
    localStorage.setItem(
      'eds:views:k',
      JSON.stringify({ v: 1, views: [{ name: 'Antiga', state: { search: 'x' } }] }),
    );
    const model = createViewsModel({ storageKey: 'k' });
    expect(model.list().map((v) => v.name)).toEqual(['Antiga']);
  });

  it('duas abas: salvar em uma não apaga o que a outra salvou', () => {
    const a = createViewsModel({ storageKey: 'k' });
    const b = createViewsModel({ storageKey: 'k' });
    a.save('Pendentes', state());
    expect(b.save('Vencidos', state())).toEqual({ ok: true });
    expect(loadStoredViews('k').map((v) => v.name)).toEqual(['Pendentes', 'Vencidos']);
    // O nome usado na outra aba é recusado, e a exclusão de lá vale aqui.
    expect(a.save('vencidos', state())).toEqual({ ok: false, error: 'duplicate' });
    b.remove('Pendentes');
    a.reload();
    expect(a.list().map((v) => v.name)).toEqual(['Vencidos']);
    expect(a.current()).toBeNull();
  });

  it('atualizar a visão que outra aba excluiu a recria; sem armazenamento a lista da página fica', () => {
    const a = createViewsModel({ storageKey: 'k' });
    const b = createViewsModel({ storageKey: 'k' });
    a.save('Mensal', state());
    b.remove('Mensal');
    b.reload();
    b.remove('Mensal');
    expect(a.update(state({ search: 'novo' }))).toEqual({ ok: true });
    expect(loadStoredViews('k')[0]?.state.search).toBe('novo');

    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('cheio');
    });
    a.save('Um', state());
    a.save('Dois', state());
    spy.mockRestore();
    expect(a.list().map((v) => v.name)).toEqual(['Mensal', 'Um', 'Dois']);
  });

  it('presets vêm primeiro e não se renomeiam, excluem nem repetem', () => {
    const model = createViewsModel({ presets: [{ name: 'Abertos', state: { filters: {} } }] });
    expect(model.list()[0]).toMatchObject({ name: 'Abertos', preset: true });
    expect(model.rename('Abertos', 'X')).toEqual({ ok: false, error: 'preset' });
    expect(model.remove('Abertos')).toEqual({ ok: false, error: 'preset' });
    expect(model.save('abertos', state())).toEqual({ ok: false, error: 'duplicate' });
    model.select('Abertos');
    expect(model.update(state())).toEqual({ ok: false, error: 'preset' });
  });

  it('modo controlado: onChange recebe a lista e o armazenamento local fica quieto', () => {
    const onChange = vi.fn();
    const model = createViewsModel({
      storageKey: 'k',
      list: [{ name: 'Do servidor', state: { search: 'a' } }],
      onChange,
    });
    expect(model.list().map((v) => v.name)).toEqual(['Do servidor']);
    model.save('Nova', state());
    expect(onChange).toHaveBeenCalledTimes(1);
    expect((onChange.mock.calls[0]?.[0] as SavedView[]).map((v) => v.name)).toEqual([
      'Do servidor',
      'Nova',
    ]);
    expect(onChange.mock.calls[0]?.[1]).toMatchObject({ name: 'Nova', reason: 'save' });
    expect(localStorage.getItem('eds:views:k')).toBeNull();
    model.setOwn([{ name: 'Outra', state: {} }]);
    expect(model.list().map((v) => v.name)).toEqual(['Outra']);
    expect(model.current()).toBeNull();
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('include recorta o que se guarda', () => {
    const model = createViewsModel({ include: ['sort', 'columns'] });
    model.save('A', state());
    const kept = model.find('A')?.state;
    expect(kept?.search).toBeUndefined();
    expect(kept?.filters).toBeUndefined();
    expect(kept?.sort).toHaveLength(1);
  });
});
