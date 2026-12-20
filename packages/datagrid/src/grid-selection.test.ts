import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDataGrid } from './grid';
import { TEST_ROW } from './setup';
import type {
  DataGrid,
  DataGridBulkActionDetail,
  DataGridColumn,
  DataGridOptions,
  DataGridRow,
  DataGridSelectChangeDetail,
} from './types';

const columns: DataGridColumn[] = [
  { key: 'nome', label: 'Nome', width: 200 },
  { key: 'cidade', label: 'Cidade' },
];
const cidades = ['Pelotas', 'Rio Grande', 'Bagé', 'Jaguarão'];
const makeRows = (n: number): DataGridRow[] =>
  Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    nome: `Pessoa ${String(i + 1).padStart(4, '0')}`,
    cidade: cidades[i % cidades.length],
  }));

let host: HTMLElement;
let grid: DataGrid | null = null;

const bodyRows = () => host.querySelectorAll<HTMLElement>('.eds-datagrid-body > [role="row"]');
const row = (index: number) =>
  host.querySelector<HTMLElement>(`.eds-datagrid-body [data-index="${index}"]`) as HTMLElement;
const box = (r: HTMLElement) => r.querySelector('input.eds-checkbox') as HTMLInputElement;
const headBox = () => host.querySelector('[data-eds-select-all]') as HTMLInputElement;
const bar = () => host.querySelector<HTMLElement>('.eds-datagrid-bulk');
const status = () => host.querySelector('[role="status"]')?.textContent;
const press = (target: Element, key: string, init: KeyboardEventInit = {}) =>
  target.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }),
  );
const buttonByText = (root: ParentNode, text: string | RegExp) =>
  Array.from(root.querySelectorAll('button')).find((b) =>
    typeof text === 'string' ? b.textContent === text : text.test(b.textContent ?? ''),
  ) as HTMLElement;
const scrollTo = (n: number) => {
  const area = host.querySelector('.eds-datagrid-viewport') as HTMLElement;
  area.scrollTop = TEST_ROW * n;
  area.dispatchEvent(new Event('scroll'));
};

const source = vi.fn(async (q: { page: number; size: number }) => {
  const all = makeRows(1000);
  return { rows: all.slice((q.page - 1) * q.size, q.page * q.size), total: 1000 };
});

function mountRemote(options: Partial<DataGridOptions> = {}): DataGrid {
  grid = createDataGrid(host, {
    columns,
    source,
    pageSize: 50,
    selectable: true,
    label: 'Pessoas',
    bulkActions: [
      { id: 'arquivar', label: 'Arquivar' },
      { id: 'excluir', label: 'Excluir', tone: 'danger' },
    ],
    ...options,
  });
  return grid;
}

const loaded = () => vi.waitFor(() => expect(row(0)).not.toHaveAttribute('data-loading'));

beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
  source.mockClear();
});
afterEach(() => {
  grid?.destroy();
  grid = null;
  host.remove();
});

describe('seleção em todos os resultados', () => {
  it('oferece só depois de marcar as carregadas e marca as que chegam depois', async () => {
    mountRemote();
    const onChange = vi.fn();
    host.addEventListener('eds:datagrid-select-change', (e) =>
      onChange((e as CustomEvent<DataGridSelectChangeDetail>).detail),
    );
    await loaded();
    expect(bar()?.hidden).toBe(true);
    headBox().click();
    expect(bar()?.hidden).toBe(false);
    expect(host.querySelector('.eds-table-bulk-count')?.textContent).toMatch(/50 selecionadas/);
    const offer = buttonByText(bar() as HTMLElement, /Selecionar todas as/);
    expect(offer.hidden).toBe(false);
    await vi.waitFor(() => expect(status()).toMatch(/use “Selecionar todas”/));
    offer.focus();
    offer.click();
    const last = onChange.mock.lastCall?.[0] as DataGridSelectChangeDetail;
    expect(last.selected).toEqual([]);
    expect(last.selection).toMatchObject({ scope: 'all', excluded: [], count: 1000 });
    expect(grid?.getSelection()).toEqual([]);
    expect(grid?.getSelectionState().scope).toBe('all');
    expect(offer.hidden).toBe(true);
    expect(last.count).toBe(1000);
    // O foco que estava no botão nunca cai numa ação do app.
    expect(document.activeElement?.textContent).toBe('Limpar seleção');
    await vi.waitFor(() => expect(status()).toMatch(/Todas as 1\.000 linhas selecionadas/));
    scrollTo(400);
    await vi.waitFor(() => expect(row(400)).not.toHaveAttribute('data-loading'));
    expect(row(400)).toHaveAttribute('aria-selected', 'true');
    expect(box(row(400)).checked).toBe(true);
  });

  it('desmarcar uma acrescenta a excluídas e o cabeçalho fica parcial', async () => {
    mountRemote();
    await loaded();
    headBox().click();
    grid?.selectAllResults();
    box(row(3)).click();
    const state = grid?.getSelectionState();
    expect(state).toMatchObject({ scope: 'all', excluded: ['4'], count: 999 });
    expect(headBox().indeterminate).toBe(true);
    expect(host.querySelector('.eds-table-bulk-count')?.textContent).toMatch(/999 de 1\.000/);
    // Acionar o cabeçalho limpa tudo.
    headBox().click();
    expect(grid?.getSelectionState()).toEqual({ scope: 'ids', ids: [], count: 0 });
    expect(bar()?.hidden).toBe(true);
  });

  it('Ctrl+A e a caixa do cabeçalho marcam só as carregadas', async () => {
    mountRemote();
    await loaded();
    (host.querySelector('[role="gridcell"]') as HTMLElement).focus();
    press(host.querySelector('[role="gridcell"]') as Element, 'a', { ctrlKey: true });
    expect(grid?.getSelectionState()).toMatchObject({ scope: 'ids', count: 50 });
  });

  it('mudar filtro, busca ou refresh limpa a seleção; ordenar não', async () => {
    mountRemote();
    await loaded();
    headBox().click();
    grid?.selectAllResults();
    grid?.setSort([{ key: 'nome', direction: 'descending' }]);
    expect(grid?.getSelectionState().scope).toBe('all');
    await loaded();
    grid?.setFilters({ cidade: 'Bagé' });
    expect(grid?.getSelectionState()).toEqual({ scope: 'ids', ids: [], count: 0 });
    await loaded();
    await vi.waitFor(() => expect(status()).toMatch(/Seleção limpa: a consulta mudou/));

    grid?.selectAllResults();
    expect(grid?.getSelectionState().scope).toBe('all');
    grid?.setSearch('abc');
    expect(grid?.getSelectionState().scope).toBe('ids');
    await loaded();

    grid?.selectAllResults();
    grid?.refresh();
    expect(grid?.getSelectionState().scope).toBe('ids');
  });

  it('incluir uma linha no remoto limpa "todos os resultados"', async () => {
    mountRemote({
      addRow: true,
      columns: [{ key: 'nome', label: 'Nome', editable: true }],
    });
    await loaded();
    grid?.selectAllResults();
    expect(grid?.getSelectionState().scope).toBe('all');
    grid?.startAddRow();
    const input = host.querySelector('.eds-datagrid-head .eds-datagrid-editor') as HTMLInputElement;
    input.value = 'Nova';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    press(input, 'Enter');
    expect(grid?.getSelectionState()).toEqual({ scope: 'ids', ids: [], count: 0 });
  });

  it('digitar na busca da barra limpa a seleção', async () => {
    mountRemote();
    await loaded();
    grid?.selectAllResults();
    const input = host.querySelector('.eds-datagrid-search') as HTMLInputElement;
    input.value = 'x';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await vi.waitFor(() => expect(grid?.getSelectionState().scope).toBe('ids'));
  });

  it('não existe sem selectAllResults, no modo local ou com total desconhecido', async () => {
    mountRemote({ bulkActions: undefined });
    await loaded();
    headBox().click();
    expect(bar()).toBeNull();
    grid?.selectAllResults();
    expect(grid?.getSelectionState().scope).toBe('ids');
    grid?.destroy();

    grid = createDataGrid(host, {
      columns,
      data: makeRows(20),
      selectable: true,
      selectAllResults: true,
    });
    grid.selectAllResults();
    expect(grid.getSelectionState().scope).toBe('ids');
    grid.destroy();

    grid = createDataGrid(host, {
      columns,
      source: async () => ({ rows: makeRows(50) }),
      pageSize: 50,
      selectable: true,
      selectAllResults: true,
    });
    await vi.waitFor(() => expect(row(0)).not.toHaveAttribute('data-loading'));
    grid.selectAllResults();
    expect(grid.getSelectionState().scope).toBe('ids');
  });

  it('setSelection volta ao escopo ids e getSelection só devolve ids', async () => {
    mountRemote();
    await loaded();
    grid?.selectAllResults();
    expect(grid?.getSelection()).toEqual([]);
    grid?.setSelection(['3', '4']);
    expect(grid?.getSelectionState()).toEqual({ scope: 'ids', ids: ['3', '4'], count: 2 });
  });

  it('copiar em all diz quantas ficaram de fora', async () => {
    mountRemote();
    await loaded();
    grid?.selectAllResults();
    Object.assign(navigator, { clipboard: { writeText: vi.fn(async () => undefined) } });
    const c = host.querySelector('[role="gridcell"]') as HTMLElement;
    c.focus();
    press(c, 'c', { ctrlKey: true });
    await vi.waitFor(() =>
      expect(status()).toMatch(/50 linhas copiadas; 950 ainda não carregadas/),
    );
  });
});

describe('caixa do grupo', () => {
  const gcols: DataGridColumn[] = [
    { key: 'cidade', label: 'Cidade' },
    { key: 'situacao', label: 'Situação' },
  ];
  const data: DataGridRow[] = [
    { id: 1, cidade: 'Pelotas', situacao: 'Pago' },
    { id: 2, cidade: 'Bagé', situacao: 'Aberto' },
    { id: 3, cidade: 'Pelotas', situacao: 'Aberto' },
    { id: 4, cidade: 'Pelotas', situacao: 'Pago' },
    { id: 5, cidade: 'Bagé', situacao: 'Pago' },
  ];
  const mountGroups = (options: Partial<DataGridOptions> = {}) =>
    (grid = createDataGrid(host, {
      columns: gcols,
      data,
      selectable: true,
      groupBy: ['situacao'],
      ...options,
    }));
  const groupRow = (i: number) => bodyRows()[i] as HTMLElement;

  it('tem nome com o rótulo e a contagem, sem aria-selected', () => {
    mountGroups();
    const g = groupRow(0);
    expect(g.classList.contains('eds-datagrid-group')).toBe(true);
    expect(g).not.toHaveAttribute('aria-selected');
    expect(box(g)).toHaveAccessibleName('Selecionar Situação: Aberto (2 linhas)');
    expect(box(g).checked).toBe(false);
    expect(host.querySelector('[role="treegrid"]')).not.toBeNull();
  });

  it('marca o grupo todo, vale para o parcial e aceita Espaço e Enter na célula de seleção', () => {
    mountGroups();
    const g = groupRow(0);
    box(g).click();
    expect(grid?.getSelection().sort()).toEqual(['2', '3']);
    expect(box(groupRow(0)).checked).toBe(true);
    // Parcial: desmarca uma e aciona o grupo.
    box(bodyRows()[1] as HTMLElement).click();
    expect(box(groupRow(0)).indeterminate).toBe(true);
    expect(headBox().indeterminate).toBe(true);
    box(groupRow(0)).click();
    expect(grid?.getSelection().sort()).toEqual(['2', '3']);
    expect(box(groupRow(0)).checked).toBe(true);
    // Desmarcar tudo por teclado na célula de seleção.
    const select = groupRow(0).querySelector('[data-col="0"]') as HTMLElement;
    press(select, ' ');
    expect(grid?.getSelection()).toEqual([]);
    press(select, 'Enter');
    expect(grid?.getSelection().sort()).toEqual(['2', '3']);
    // Em outra célula, Espaço continua abrindo e fechando.
    const label = groupRow(0).querySelector('.eds-datagrid-group-label') as HTMLElement;
    press(label, ' ');
    expect(groupRow(0)).toHaveAttribute('aria-expanded', 'false');
    expect(grid?.getSelection().sort()).toEqual(['2', '3']);
  });

  it('clicar na caixa não abre nem fecha o grupo', () => {
    mountGroups();
    box(groupRow(0)).click();
    expect(groupRow(0)).toHaveAttribute('aria-expanded', 'true');
    (groupRow(0).querySelector('label') as HTMLElement).click();
    expect(groupRow(0)).toHaveAttribute('aria-expanded', 'true');
  });

  it('vale para grupo fechado e inclui os subgrupos', () => {
    mountGroups({ groupBy: ['situacao', 'cidade'], groupsExpanded: false });
    const top = groupRow(0);
    expect(top).toHaveAttribute('aria-expanded', 'false');
    box(top).click();
    expect(grid?.getSelection().sort()).toEqual(['2', '3']);
    expect(box(groupRow(0)).checked).toBe(true);
    // Abre o grupo: os subgrupos aparecem marcados ou parciais conforme as linhas.
    grid?.expandAll();
    const boxes = Array.from(bodyRows()).map((r) => box(r).checked);
    expect(boxes[0]).toBe(true);
  });

  it('subgrupo parcial deixa o grupo pai parcial', () => {
    mountGroups({ groupBy: ['situacao', 'cidade'] });
    // Linhas: grupo Aberto (0), Bagé (1), linha 2 (2), Pelotas (3), linha 3 (4)...
    const items = Array.from(bodyRows());
    const bage = items.find((r) => r.textContent?.includes('Cidade: Bagé')) as HTMLElement;
    box(bage).click();
    expect(grid?.getSelection()).toEqual(['2']);
    expect(box(groupRow(0)).indeterminate).toBe(true);
    expect(box(groupRow(0)).checked).toBe(false);
  });

  it('o cabeçalho marca todas as linhas, inclusive as de grupos fechados', () => {
    mountGroups({ groupsExpanded: false });
    headBox().click();
    expect(grid?.getSelection().sort()).toEqual(['1', '2', '3', '4', '5']);
    expect(box(groupRow(0)).checked).toBe(true);
    expect(box(groupRow(1)).checked).toBe(true);
  });
});

describe('barra de lote', () => {
  it('monta o markup do contrato e some com a seleção', async () => {
    mountRemote();
    await loaded();
    box(row(0)).click();
    const b = bar() as HTMLElement;
    expect(b.className).toBe('eds-table-bulk eds-datagrid-bulk');
    expect(b).toHaveAttribute('role', 'group');
    expect(b).toHaveAccessibleName('Ações em lote');
    expect(b.previousElementSibling?.classList.contains('eds-datagrid-viewport')).toBe(true);
    expect(Array.from(b.children, (c) => c.tagName + '.' + c.className)).toEqual([
      'P.eds-table-bulk-count',
      'BUTTON.eds-button eds-button-ghost eds-button-sm',
      'DIV.eds-table-bulk-actions',
      'BUTTON.eds-button eds-button-ghost eds-button-sm',
    ]);
    const actions = Array.from(b.querySelectorAll('.eds-table-bulk-actions button'));
    expect(actions.map((a) => a.className)).toEqual([
      'eds-button eds-button-sm eds-button-secondary',
      'eds-button eds-button-sm eds-button-danger',
    ]);
    expect(b.querySelector('p')?.textContent).toBe('1 selecionada.');
    // O foco na barra, ao sumir, vai para a célula ativa.
    (buttonByText(b, 'Limpar seleção') as HTMLElement).focus();
    buttonByText(b, 'Limpar seleção').click();
    expect(bar()?.hidden).toBe(true);
    expect(grid?.getSelection()).toEqual([]);
    expect(host.contains(document.activeElement)).toBe(true);
    expect(document.activeElement).not.toBe(document.body);
  });

  const act = (id = 'Arquivar') => buttonByText(bar() as HTMLElement, id).click();

  it('evento traz ação, seleção e linhas carregadas marcadas; sem respondWith nada muda', async () => {
    mountRemote();
    await loaded();
    box(row(0)).click();
    box(row(2)).click();
    const seen = vi.fn();
    host.addEventListener('eds:datagrid-bulk-action', (e) =>
      seen((e as CustomEvent<DataGridBulkActionDetail>).detail),
    );
    act();
    const d = seen.mock.calls[0]?.[0] as DataGridBulkActionDetail;
    expect(d.action).toBe('arquivar');
    expect(d.selection).toEqual({ scope: 'ids', ids: ['1', '3'], count: 2 });
    expect(d.rows.map((r) => r.id)).toEqual([1, 3]);
    expect(bar()?.hidden).toBe(false);
    expect(grid?.getSelection()).toEqual(['1', '3']);
  });

  it('em all manda a consulta e as exceções; rows vem vazio, nunca uma parte', async () => {
    mountRemote();
    await loaded();
    headBox().click();
    grid?.selectAllResults();
    box(row(1)).click();
    const seen = vi.fn();
    host.addEventListener('eds:datagrid-bulk-action', (e) =>
      seen((e as CustomEvent<DataGridBulkActionDetail>).detail),
    );
    act('Excluir');
    const d = seen.mock.calls[0]?.[0] as DataGridBulkActionDetail;
    expect(d.selection).toMatchObject({ scope: 'all', excluded: ['2'], count: 999 });
    expect(d.rows).toEqual([]);
  });

  it('respondWith resolvido: trava, limpa a seleção, fala e recarrega no remoto', async () => {
    mountRemote();
    await loaded();
    box(row(0)).click();
    let done!: () => void;
    host.addEventListener('eds:datagrid-bulk-action', (e) =>
      (e as CustomEvent<DataGridBulkActionDetail>).detail.respondWith(
        new Promise<void>((r) => (done = r)),
      ),
    );
    const calls = source.mock.calls.length;
    act();
    expect(bar()).toHaveAttribute('aria-busy', 'true');
    for (const b of bar()?.querySelectorAll('button') ?? []) {
      expect(b).toHaveAttribute('aria-disabled', 'true');
    }
    // A seleção trava.
    box(row(1)).click();
    expect(grid?.getSelection()).toEqual(['1']);
    expect(box(row(1)).checked).toBe(false);
    await vi.waitFor(() => expect(status()).toBe('Executando a ação. Aguarde.'));
    // Um segundo clique não dispara outra vez.
    act();
    done();
    await vi.waitFor(() => expect(grid?.getSelection()).toEqual([]));
    await vi.waitFor(() => expect(status()).toBe('Ação concluída.'));
    await vi.waitFor(() => expect(source.mock.calls.length).toBeGreaterThan(calls));
    expect(bar()?.hidden).toBe(true);
  });

  it('respondWith rejeitado mantém a seleção e mostra a mensagem em p.eds-error[role=alert]', async () => {
    mountRemote();
    await loaded();
    box(row(0)).click();
    let reason: unknown = new Error('Servidor recusou.');
    host.addEventListener('eds:datagrid-bulk-action', (e) =>
      (e as CustomEvent<DataGridBulkActionDetail>).detail.respondWith(Promise.reject(reason)),
    );
    act();
    await vi.waitFor(() => expect(bar()?.querySelector('p.eds-error')).not.toBeNull());
    const error = bar()?.querySelector('p.eds-error') as HTMLElement;
    expect(error).toHaveAttribute('role', 'alert');
    expect(error.textContent).toBe('Servidor recusou.');
    expect(grid?.getSelection()).toEqual(['1']);
    expect(bar()).not.toHaveAttribute('aria-busy');
    // Nova tentativa troca o erro anterior (nunca acumula).
    reason = new Error('Outro motivo.');
    act();
    await vi.waitFor(() =>
      expect(bar()?.querySelector('p.eds-error')?.textContent).toBe('Outro motivo.'),
    );
    expect(bar()?.querySelectorAll('p.eds-error')).toHaveLength(1);
    // Mudar a seleção descarta o erro: ele não reaparece como se fosse novo.
    box(row(1)).click();
    expect(bar()?.querySelector('p.eds-error')).toBeNull();
  });

  it('rejeição sem mensagem usa o texto padrão', async () => {
    mountRemote();
    await loaded();
    box(row(0)).click();
    host.addEventListener('eds:datagrid-bulk-action', (e) =>
      (e as CustomEvent<DataGridBulkActionDetail>).detail.respondWith(Promise.reject('x')),
    );
    act();
    await vi.waitFor(() =>
      expect(bar()?.querySelector('p.eds-error')?.textContent).toBe(
        'Não foi possível concluir a ação. Tente de novo.',
      ),
    );
  });

  it('resolver com false (desistiu): destrava, mantém a seleção, sem fala e sem erro', async () => {
    mountRemote();
    await loaded();
    box(row(0)).click();
    host.addEventListener('eds:datagrid-bulk-action', (e) =>
      (e as CustomEvent<DataGridBulkActionDetail>).detail.respondWith(Promise.resolve(false)),
    );
    await new Promise((r) => setTimeout(r, 100));
    const before = status();
    act();
    await vi.waitFor(() => expect(bar()).not.toHaveAttribute('aria-busy'));
    await new Promise((r) => setTimeout(r, 100));
    expect(grid?.getSelection()).toEqual(['1']);
    expect(bar()?.querySelector('p.eds-error')).toBeNull();
    expect(status()).toBe(before);
    expect(bar()?.hidden).toBe(false);
  });

  it('preventDefault ignora o respondWith', async () => {
    mountRemote();
    await loaded();
    box(row(0)).click();
    host.addEventListener('eds:datagrid-bulk-action', (e) => {
      (e as CustomEvent<DataGridBulkActionDetail>).detail.respondWith(new Promise(() => {}));
      e.preventDefault();
    });
    act();
    expect(bar()).not.toHaveAttribute('aria-busy');
  });

  it('destroy() durante a espera não faz nada quando a resposta chega', async () => {
    mountRemote();
    await loaded();
    box(row(0)).click();
    let done!: () => void;
    host.addEventListener('eds:datagrid-bulk-action', (e) =>
      (e as CustomEvent<DataGridBulkActionDetail>).detail.respondWith(
        new Promise<void>((r) => (done = r)),
      ),
    );
    act();
    const calls = source.mock.calls.length;
    grid?.destroy();
    done();
    await new Promise((r) => setTimeout(r, 30));
    expect(source.mock.calls.length).toBe(calls);
  });

  it('local: resolver limpa a seleção sem recarregar', async () => {
    grid = createDataGrid(host, {
      columns,
      data: makeRows(10),
      selectable: true,
      bulkActions: [{ id: 'a', label: 'Ação' }],
    });
    box(row(0)).click();
    host.addEventListener('eds:datagrid-bulk-action', (e) =>
      (e as CustomEvent<DataGridBulkActionDetail>).detail.respondWith(Promise.resolve()),
    );
    act('Ação');
    await vi.waitFor(() => expect(grid?.getSelection()).toEqual([]));
  });

  it('setBulkActions troca os botões sem perder a seleção', async () => {
    mountRemote();
    await loaded();
    box(row(0)).click();
    grid?.setBulkActions([{ id: 'novo', label: 'Novo' }]);
    expect(
      Array.from(
        bar()?.querySelectorAll('.eds-table-bulk-actions button') ?? [],
        (b) => b.textContent,
      ),
    ).toEqual(['Novo']);
    expect(grid?.getSelection()).toEqual(['1']);
  });
});
