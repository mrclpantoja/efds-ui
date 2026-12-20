import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDataGrid } from './grid';
import type {
  DataGrid,
  DataGridColumn,
  DataGridOptions,
  DataGridRow,
  DataGridViewChangeDetail,
  SavedView,
} from './types';

const columns: DataGridColumn[] = [
  { key: 'nome', label: 'Nome', width: 200 },
  { key: 'cidade', label: 'Cidade' },
  { key: 'valor', label: 'Valor', type: 'number' },
];
const cidades = ['Pelotas', 'Rio Grande', 'Bagé'];
const makeRows = (n: number): DataGridRow[] =>
  Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    nome: `Pessoa ${String(i + 1).padStart(2, '0')}`,
    cidade: cidades[i % cidades.length],
    valor: (i + 1) * 10,
  }));

let host: HTMLElement;
let grid: DataGrid | null = null;

function mount(options: Partial<DataGridOptions> = {}): DataGrid {
  grid = createDataGrid(host, {
    columns,
    data: makeRows(9),
    label: 'Pessoas',
    views: { storageKey: 'g' },
    ...options,
  });
  return grid;
}

const viewsButton = () => host.querySelector('.eds-datagrid-views-btn') as HTMLButtonElement;
const pop = () => host.querySelector<HTMLElement>('.eds-datagrid-pop');
const status = () => host.querySelector('[role="status"]')?.textContent;
const buttonIn = (root: ParentNode, text: string | RegExp) =>
  Array.from(root.querySelectorAll('button')).find((b) =>
    typeof text === 'string' ? b.textContent === text : text.test(b.textContent ?? ''),
  ) as HTMLButtonElement;
const press = (target: Element, key: string) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
const openPanel = () => {
  viewsButton().click();
  return pop() as HTMLElement;
};
const saveAs = (name: string) => {
  const panel = openPanel();
  buttonIn(panel, 'Salvar visão atual…').click();
  const input = panel.querySelector('input') as HTMLInputElement;
  input.value = name;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  buttonIn(panel, 'Salvar').click();
  return panel;
};
const stored = () =>
  JSON.parse(localStorage.getItem('eds:views:g') ?? '{}') as { views?: SavedView[] };

beforeEach(() => {
  localStorage.clear();
  host = document.createElement('div');
  document.body.append(host);
});
afterEach(() => {
  grid?.destroy();
  grid = null;
  host.remove();
});

describe('visões: desligadas por padrão', () => {
  it('sem a opção views não há botão nem armazenamento', () => {
    mount({ views: undefined });
    expect(viewsButton().hidden).toBe(true);
    expect(grid?.getViews()).toEqual([]);
    expect(grid?.saveView('x')).toBe(false);
    expect(localStorage.length).toBe(0);
  });
});

describe('visões: salvar e aplicar', () => {
  it('salva o estado atual, guarda no navegador e marca a visão atual', async () => {
    mount();
    grid?.setSort([{ key: 'valor', direction: 'descending' }]);
    grid?.setFilters({ cidade: 'Pelotas' });
    grid?.setGroupBy(['cidade']);
    const changes: DataGridViewChangeDetail[] = [];
    host.addEventListener('eds:datagrid-view-change', (e) =>
      changes.push((e as CustomEvent<DataGridViewChangeDetail>).detail),
    );
    saveAs('Maiores de Pelotas');
    expect(changes.at(-1)).toMatchObject({ name: 'Maiores de Pelotas', reason: 'save' });
    expect(stored().views?.[0]?.state.filters).toEqual({ cidade: 'Pelotas' });
    expect(grid?.getCurrentView()).toBe('Maiores de Pelotas');
    expect(viewsButton().textContent).toBe('Visão: Maiores de Pelotas');
    // O painel volta para a lista com a visão marcada e o foco nela.
    const item = pop()?.querySelector('[data-view="Maiores de Pelotas"]') as HTMLElement;
    expect(item).toHaveAttribute('aria-current', 'true');
    expect(document.activeElement).toBe(item);
    await vi.waitFor(() => expect(status()).toBe('Visão salva: Maiores de Pelotas.'));
  });

  it('aplicar restaura filtros, busca, ordenação, agrupamento e colunas', async () => {
    mount();
    grid?.setSort([{ key: 'valor', direction: 'descending' }]);
    grid?.setFilters({ cidade: 'Pelotas' });
    grid?.setSearch('Pessoa 0');
    grid?.setGroupBy(['cidade']);
    expect(grid?.saveView('Foco')).toBe(true);
    // Muda tudo e volta pela visão.
    grid?.setFilters({});
    grid?.setSearch('');
    grid?.setSort([]);
    grid?.setGroupBy([]);
    const changes: DataGridViewChangeDetail[] = [];
    host.addEventListener('eds:datagrid-view-change', (e) =>
      changes.push((e as CustomEvent<DataGridViewChangeDetail>).detail),
    );
    const panel = openPanel();
    (panel.querySelector('[data-view="Foco"]') as HTMLElement).click();
    const state = grid?.getState();
    expect(state?.filters).toEqual({ cidade: 'Pelotas' });
    expect(state?.search).toBe('Pessoa 0');
    expect(state?.sort).toEqual([{ key: 'valor', direction: 'descending' }]);
    expect(state?.groupBy).toEqual(['cidade']);
    expect(changes.at(-1)).toMatchObject({ name: 'Foco', reason: 'apply' });
    // O painel fecha e o foco volta ao botão.
    expect(pop()?.hidden).toBe(true);
    expect(document.activeElement).toBe(viewsButton());
    await vi.waitFor(() => expect(status()).toMatch(/^Visão aplicada: Foco\./));
  });

  it('guarda ordem, largura e visibilidade das colunas', () => {
    mount();
    grid?.setColumns(columns);
    // Esconde Cidade e alarga Nome pelo painel de colunas e pelo teclado.
    (
      host.querySelector(
        '.eds-datagrid-actions button:not(.eds-datagrid-group-btn):not(.eds-datagrid-views-btn):not(.eds-datagrid-add-btn)',
      ) as HTMLElement
    ).click();
    (host.querySelectorAll('.eds-datagrid-pop-list input')[1] as HTMLInputElement).click();
    grid?.saveView('Enxuta');
    expect(stored().views?.[0]?.state.hidden).toEqual(['cidade']);
    grid?.applyView(null);
    expect(grid?.getState().columns).toEqual(['nome', 'cidade', 'valor']);
    grid?.applyView('Enxuta');
    expect(grid?.getState().columns).toEqual(['nome', 'valor']);
  });

  it('o botão mostra "(alterada)" quando o estado muda depois de aplicar', () => {
    mount();
    grid?.setFilters({ cidade: 'Pelotas' });
    grid?.saveView('Pelotas');
    expect(viewsButton().textContent).toBe('Visão: Pelotas');
    grid?.setFilters({ cidade: 'Bagé' });
    expect(viewsButton().textContent).toBe('Visão: Pelotas (alterada)');
    grid?.setFilters({ cidade: 'Pelotas' });
    expect(viewsButton().textContent).toBe('Visão: Pelotas');
  });

  it('Atualizar regrava a visão atual e some quando nada mudou', () => {
    mount();
    grid?.setFilters({ cidade: 'Pelotas' });
    grid?.saveView('A');
    expect(buttonIn(openPanel(), 'Atualizar')).toBeUndefined();
    grid?.setFilters({ cidade: 'Bagé' });
    viewsButton().click();
    const panel = openPanel();
    buttonIn(panel, 'Atualizar').click();
    expect(stored().views?.[0]?.state.filters).toEqual({ cidade: 'Bagé' });
    expect(viewsButton().textContent).toBe('Visão: A');
  });

  it('Voltar ao padrão restaura o estado de fábrica', async () => {
    mount({ groupBy: ['cidade'] });
    grid?.setGroupBy([]);
    grid?.setFilters({ cidade: 'Bagé' });
    grid?.saveView('Bagé');
    const panel = openPanel();
    buttonIn(panel, 'Voltar ao padrão').click();
    expect(grid?.getState().filters).toEqual({});
    expect(grid?.getState().groupBy).toEqual(['cidade']);
    expect(grid?.getCurrentView()).toBeNull();
    expect(viewsButton().textContent).toBe('Visões');
    await vi.waitFor(() => expect(status()).toMatch(/^Voltou ao padrão\./));
  });

  it('visão inicial é aplicada sem fala nem evento', () => {
    localStorage.setItem(
      'eds:views:g',
      JSON.stringify({ v: 1, views: [{ name: 'Início', state: { search: 'Pessoa 0' } }] }),
    );
    const onChange = vi.fn();
    host.addEventListener('eds:datagrid-view-change', onChange);
    mount({ views: { storageKey: 'g', initial: 'Início' } });
    expect(grid?.getState().search).toBe('Pessoa 0');
    expect(grid?.getCurrentView()).toBe('Início');
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('visões: nomes', () => {
  it('recusa vazio, repetido (sem caixa) e longo, com o erro visível e ligado ao campo', () => {
    mount();
    grid?.saveView('Mensal');
    const panel = openPanel();
    buttonIn(panel, 'Salvar visão atual…').click();
    const input = panel.querySelector('input') as HTMLInputElement;
    const submit = () => buttonIn(panel, 'Salvar').click();
    submit();
    const error = () => panel.querySelector('p.eds-error') as HTMLElement;
    expect(error().textContent).toBe('Informe um nome.');
    expect(error().hidden).toBe(false);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input.getAttribute('aria-describedby')).toContain(error().id);
    input.value = 'mensal';
    submit();
    expect(error().textContent).toBe('Já existe uma visão com este nome.');
    input.value = 'x'.repeat(61);
    submit();
    expect(error().textContent).toBe('Use até 60 caracteres.');
    input.value = 'Outra';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(error().hidden).toBe(true);
    submit();
    expect(grid?.getViews().map((v) => v.name)).toEqual(['Mensal', 'Outra']);
  });

  it('Esc no formulário volta à lista sem fechar o painel e devolve o foco ao botão', () => {
    mount();
    const panel = openPanel();
    buttonIn(panel, 'Salvar visão atual…').click();
    press(panel.querySelector('input') as HTMLInputElement, 'Escape');
    expect(pop()?.hidden).toBe(false);
    expect(document.activeElement).toBe(buttonIn(panel, 'Salvar visão atual…'));
  });
});

describe('visões: renomear e excluir', () => {
  it('renomeia e mantém a atual', async () => {
    mount();
    grid?.saveView('Velho');
    const panel = openPanel();
    buttonIn(panel, 'Renomear').click();
    const input = panel.querySelector('input') as HTMLInputElement;
    expect(input.value).toBe('Velho');
    input.value = 'Novo';
    buttonIn(panel, 'Salvar').click();
    expect(grid?.getCurrentView()).toBe('Novo');
    expect(viewsButton().textContent).toBe('Visão: Novo');
    expect(stored().views?.map((v) => v.name)).toEqual(['Novo']);
    await vi.waitFor(() => expect(status()).toBe('Visão renomeada para Novo.'));
  });

  it('excluir pede confirmação; cancelar devolve o foco ao botão que a pediu', async () => {
    mount();
    grid?.saveView('A');
    const panel = openPanel();
    buttonIn(panel, 'Excluir').click();
    expect(panel.textContent).toContain('Excluir a visão A?');
    buttonIn(panel, 'Cancelar').click();
    expect(grid?.getViews()).toHaveLength(1);
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Excluir A');
    buttonIn(panel, 'Excluir').click();
    // Dois botões "Excluir" (o da visão some; o de confirmação fica): o da confirmação é o do grupo.
    (panel.querySelector('.eds-button-danger') as HTMLElement).click();
    expect(grid?.getViews()).toEqual([]);
    expect(grid?.getCurrentView()).toBeNull();
    expect(panel.textContent).toContain('Nenhuma visão salva.');
    await vi.waitFor(() => expect(status()).toBe('Visão excluída: A.'));
  });
});

describe('visões: presets, colunas inexistentes e armazenamento', () => {
  it('presets ficam primeiro, marcados como fixos e sem renomear nem excluir', () => {
    mount({
      views: {
        storageKey: 'g',
        presets: [{ name: 'Só Bagé', state: { filters: { cidade: 'Bagé' } } }],
      },
    });
    grid?.saveView('Minha');
    const panel = openPanel();
    const items = Array.from(panel.querySelectorAll('.eds-datagrid-view'));
    expect(items[0]?.textContent).toContain('Só Bagé');
    expect(items[0]?.textContent).toContain('fixa');
    expect(items[0]?.querySelectorAll('.eds-button')).toHaveLength(0);
    expect(items[1]?.querySelectorAll('.eds-button')).toHaveLength(2);
    (items[0]?.querySelector('.eds-datagrid-view-apply') as HTMLElement).click();
    expect(grid?.getState().filters).toEqual({ cidade: 'Bagé' });
    expect(grid?.saveView('só bagé')).toBe(false);
    expect(grid?.removeView('Só Bagé')).toBe(false);
    expect(stored().views?.map((v) => v.name)).toEqual(['Minha']);
  });

  it('coluna que deixou de existir é ignorada ao aplicar', () => {
    localStorage.setItem(
      'eds:views:g',
      JSON.stringify({
        v: 1,
        views: [
          {
            name: 'Antiga',
            state: {
              filters: { cidade: 'Bagé', fantasma: 'x' },
              sort: [{ key: 'fantasma', direction: 'ascending' }],
              hidden: ['fantasma', 'valor'],
              order: ['fantasma', 'valor', 'nome', 'cidade'],
            },
          },
        ],
      }),
    );
    mount();
    expect(grid?.applyView('Antiga')).toBe(true);
    const state = grid?.getState();
    expect(state?.filters).toEqual({ cidade: 'Bagé' });
    expect(state?.sort).toEqual([]);
    expect(state?.columns).toEqual(['nome', 'cidade']);
    expect(grid?.applyView('Não existe')).toBe(false);
  });

  it('JSON inválido no armazenamento equivale a lista vazia', () => {
    localStorage.setItem('eds:views:g', '{quebrado');
    mount();
    expect(grid?.getViews()).toEqual([]);
    expect(openPanel().textContent).toContain('Nenhuma visão salva.');
  });

  it('include deixa busca e filtros de fora: não são guardados nem aplicados', () => {
    mount({ views: { storageKey: 'g', include: ['sort', 'columns'] } });
    grid?.setFilters({ cidade: 'Pelotas' });
    grid?.setSearch('Pessoa');
    grid?.setSort([{ key: 'valor', direction: 'ascending' }]);
    grid?.saveView('Só ordem');
    const state = stored().views?.[0]?.state;
    expect(state?.filters).toBeUndefined();
    expect(state?.search).toBeUndefined();
    expect(state?.sort).toHaveLength(1);
    grid?.setFilters({ cidade: 'Bagé' });
    grid?.setSort([]);
    grid?.applyView('Só ordem');
    expect(grid?.getState().filters).toEqual({ cidade: 'Bagé' });
    expect(grid?.getState().sort).toHaveLength(1);
  });

  it('avisa que as visões ficam neste navegador, só com storageKey', () => {
    mount();
    expect(openPanel().textContent).toContain('guardadas neste navegador');
    grid?.destroy();
    mount({ views: { list: [], onChange: () => undefined } });
    expect(openPanel().textContent).not.toContain('neste navegador');
  });

  it('nomes repetidos entre si: a lista guardada descarta o segundo', () => {
    localStorage.setItem(
      'eds:views:g',
      JSON.stringify({
        v: 1,
        views: [
          { name: 'Igual', state: {} },
          { name: 'igual', state: { search: 'x' } },
        ],
      }),
    );
    mount();
    expect(grid?.getViews().map((v) => v.name)).toEqual(['Igual']);
  });
});

describe('visões: modo controlado', () => {
  it('onChange recebe a lista, nada vai ao armazenamento e setViews troca a lista', () => {
    const onChange = vi.fn();
    mount({
      views: {
        storageKey: 'g',
        list: [{ name: 'Do servidor', state: { search: 'Pessoa 0' } }],
        onChange,
      },
    });
    expect(grid?.getViews().map((v) => v.name)).toEqual(['Do servidor']);
    grid?.saveView('Nova');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect((onChange.mock.calls[0]?.[0] as SavedView[]).map((v) => v.name)).toEqual([
      'Do servidor',
      'Nova',
    ]);
    expect(localStorage.getItem('eds:views:g')).toBeNull();
    grid?.setViews([{ name: 'Outra', state: {} }]);
    expect(grid?.getViews().map((v) => v.name)).toEqual(['Outra']);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(grid?.getCurrentView()).toBeNull();
  });
});

describe('visões: texto guardado alterado por fora', () => {
  it.each([
    { nome: { gte: 5 } },
    { nome: [1, null] },
    { nome: { op: 'contains', value: 7 } },
    { nome: { logic: 'or', conditions: [null, 3] } },
    { nome: { conditions: 'x' } },
    { nome: { op: 'xyz', value: 'a' } },
    { nome: 5 },
  ])('ignora o filtro sem forma conhecida: %j', (filters) => {
    localStorage.setItem(
      'eds:views:g',
      JSON.stringify({ v: 1, views: [{ name: 'X', state: { search: '', filters } }] }),
    );
    mount({ views: { storageKey: 'g', initial: 'X' } });
    expect(host.querySelectorAll('.eds-datagrid-body [role="row"]').length).toBeGreaterThan(1);
    expect(grid?.getViews()[0]?.state.filters).toEqual({});
  });
});
