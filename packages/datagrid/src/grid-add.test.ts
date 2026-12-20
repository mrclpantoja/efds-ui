import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDataGrid } from './grid';
import type {
  DataGrid,
  DataGridColumn,
  DataGridOptions,
  DataGridRow,
  DataGridRowAddDetail,
} from './types';

const columns: DataGridColumn[] = [
  { key: 'id', label: 'Pedido', width: 100 },
  { key: 'cliente', label: 'Cliente', editable: true },
  { key: 'cidade', label: 'Cidade', editableOnAdd: true, defaultValue: 'Pelotas' },
  {
    key: 'total',
    label: 'Total',
    type: 'number',
    editable: true,
    defaultValue: () => 100,
    validate: (v) => (typeof v === 'number' && v < 0 ? 'Negativo' : null),
  },
];
const makeRows = (n: number): DataGridRow[] =>
  Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    cliente: `Cliente ${i + 1}`,
    cidade: i % 2 === 0 ? 'Pelotas' : 'Bagé',
    total: (i + 1) * 10,
  }));

let host: HTMLElement;
let grid: DataGrid | null = null;

function mount(options: Partial<DataGridOptions> = {}, data = makeRows(5)): DataGrid {
  grid = createDataGrid(host, {
    columns,
    data,
    rowId: 'id',
    rowLabel: (r) => String(r.cliente),
    addRow: true,
    label: 'Pedidos',
    ...options,
  });
  return grid;
}

const addEl = () => host.querySelector<HTMLElement>('.eds-datagrid-add-row');
const addButton = () => host.querySelector<HTMLButtonElement>('.eds-datagrid-add-btn');
const editor = (key: string) =>
  Array.from(addEl()?.querySelectorAll<HTMLInputElement>('.eds-datagrid-editor') ?? []).find(
    (_, i) => ['cliente', 'cidade', 'total'][i] === key,
  ) as HTMLInputElement;
const editBar = () => host.querySelector<HTMLElement>('.eds-datagrid-edit');
const bodyRows = () => host.querySelectorAll('.eds-datagrid-body > [role="row"]');
const status = () => host.querySelector('[role="status"]')?.textContent;
const press = (target: Element, key: string, init: KeyboardEventInit = {}) =>
  target.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }),
  );
const type = (input: HTMLInputElement, value: string) => {
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
};
const answer = (make: () => Promise<unknown>) =>
  host.addEventListener('eds:datagrid-row-add', (e) =>
    (e as CustomEvent<DataGridRowAddDetail>).detail.respondWith(make()),
  );

beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
});
afterEach(() => {
  grid?.destroy();
  grid = null;
  host.remove();
});

describe('linha nova: abertura', () => {
  it('o botão só existe com addRow e abre a linha fixa no topo, fora do corpo', () => {
    mount({ addRow: false });
    expect(addButton()?.hidden).toBe(true);
    grid?.destroy();
    mount();
    expect(addButton()?.hidden).toBe(false);
    addButton()?.click();
    expect(addEl()).not.toBeNull();
    // Dentro do cabeçalho, abaixo dos títulos; nunca entre as linhas de dados.
    expect(addEl()?.parentElement).toHaveClass('eds-datagrid-head');
    expect(bodyRows().length).toBe(5);
    expect(document.activeElement).toBe(editor('cliente'));
    expect(editBar()?.getAttribute('aria-label')).toBe('Nova linha');
    expect(status()).toBeDefined();
  });

  it('edita as colunas editable e editableOnAdd, com os valores iniciais', () => {
    mount();
    grid?.startAddRow();
    expect(addEl()?.querySelectorAll('.eds-datagrid-editor')).toHaveLength(3);
    expect(editor('cidade').value).toBe('Pelotas');
    expect(editor('total').value).toBe('100');
    expect(editor('cliente').value).toBe('');
  });

  it('startAddRow aceita valores e devolve false sem coluna editável na inclusão', () => {
    mount();
    expect(grid?.startAddRow({ cliente: 'Pré' })).toBe(true);
    expect(editor('cliente').value).toBe('Pré');
    grid?.destroy();
    mount({ columns: [{ key: 'a', label: 'A' }], data: [{ a: 1 }] });
    expect(grid?.startAddRow()).toBe(false);
  });

  it('com a linha em edição suja, não abre e diz o motivo', async () => {
    mount({ editMode: 'row' });
    const first = host.querySelector('[data-index="0"] [data-col="1"]') as HTMLElement;
    first.focus();
    press(first, 'Enter');
    const input = host.querySelector<HTMLInputElement>('[data-index="0"] .eds-datagrid-editor');
    if (input) type(input, 'Mudou');
    expect(grid?.startAddRow()).toBe(false);
    await vi.waitFor(() => expect(status()).toMatch(/Salve ou cancele/));
    expect(addEl()).toBeNull();
  });
});

describe('linha nova: gravação local', () => {
  it('Enter inclui nos dados com id temporário e foca a linha nova', async () => {
    mount();
    const onAdd = vi.fn();
    host.addEventListener('eds:datagrid-row-add', (e) =>
      onAdd((e as CustomEvent<DataGridRowAddDetail>).detail.values),
    );
    grid?.startAddRow();
    type(editor('cliente'), 'Beatriz');
    press(editor('cliente'), 'Enter');
    expect(onAdd).toHaveBeenCalledWith({ cliente: 'Beatriz', cidade: 'Pelotas', total: 100 });
    expect(addEl()).toBeNull();
    expect(editBar()).toBeNull();
    expect(bodyRows()).toHaveLength(6);
    const novo = host.querySelector('[data-index="5"]') as HTMLElement;
    expect(novo.textContent).toContain('Beatriz');
    expect(grid?.getState().total).toBe(6);
    expect(document.activeElement).toBe(novo.children[0]);
    await vi.waitFor(() => expect(status()).toBe('Linha incluída.'));
  });

  it('usa createRowId quando existe', () => {
    mount({ createRowId: () => 'abc-1', selectable: true });
    grid?.startAddRow();
    type(editor('cliente'), 'Caio');
    press(editor('cliente'), 'Enter');
    (host.querySelector('[data-index="5"] input.eds-checkbox') as HTMLInputElement).click();
    expect(grid?.getSelection()).toEqual(['abc-1']);
  });

  it('o id temporário é único a cada inclusão', () => {
    mount({ selectable: true });
    for (const nome of ['A', 'B']) {
      grid?.startAddRow();
      type(editor('cliente'), nome);
      press(editor('cliente'), 'Enter');
    }
    for (const i of [5, 6]) {
      (host.querySelector(`[data-index="${i}"] input.eds-checkbox`) as HTMLInputElement).click();
    }
    const picked = grid?.getSelection() ?? [];
    expect(new Set(picked).size).toBe(2);
  });

  it('entra no lugar da ordenação e o filtro que a esconde é avisado', async () => {
    mount();
    grid?.setSort([{ key: 'cliente', direction: 'ascending' }]);
    grid?.setFilters({ cidade: 'Pelotas' });
    grid?.startAddRow();
    type(editor('cliente'), 'Zélia');
    type(editor('cidade'), 'Bagé');
    press(editor('cliente'), 'Enter');
    await vi.waitFor(() => expect(status()).toBe('Linha incluída. Os filtros atuais a escondem.'));
    // O foco volta ao botão, e a linha existe nos dados.
    expect(document.activeElement).toBe(addButton());
    grid?.setFilters({});
    expect(host.textContent).toContain('Zélia');
  });

  it('a linha nova não passa pela ordenação nem pelo filtro enquanto está aberta', () => {
    mount();
    grid?.setSort([{ key: 'cliente', direction: 'descending' }]);
    grid?.startAddRow();
    grid?.setSearch('Cliente 3');
    expect(addEl()).not.toBeNull();
    expect(addEl()?.parentElement).toHaveClass('eds-datagrid-head');
  });

  it('Esc cancela e devolve o foco ao botão', async () => {
    mount();
    grid?.startAddRow();
    type(editor('cliente'), 'Desisti');
    press(editor('cliente'), 'Escape');
    expect(addEl()).toBeNull();
    expect(document.activeElement).toBe(addButton());
    expect(bodyRows()).toHaveLength(5);
    await vi.waitFor(() => expect(status()).toBe('Inclusão cancelada.'));
  });

  it('Cancelar na barra também devolve o foco ao botão', () => {
    mount();
    grid?.startAddRow();
    const cancel = Array.from(editBar()?.querySelectorAll('button') ?? []).find(
      (b) => b.textContent === 'Cancelar',
    ) as HTMLElement;
    cancel.click();
    expect(addEl()).toBeNull();
    expect(document.activeElement).toBe(addButton());
  });

  it('preventDefault mantém a linha aberta', () => {
    mount();
    host.addEventListener('eds:datagrid-row-add', (e) => e.preventDefault());
    grid?.startAddRow();
    type(editor('cliente'), 'X');
    press(editor('cliente'), 'Enter');
    expect(addEl()).not.toBeNull();
    expect(bodyRows()).toHaveLength(5);
  });

  it('abre o grupo fechado que esconderia a linha incluída', () => {
    mount({ groupBy: ['cidade'], groupsExpanded: false });
    grid?.startAddRow();
    type(editor('cliente'), 'No grupo');
    press(editor('cliente'), 'Enter');
    expect(host.textContent).toContain('No grupo');
  });
});

describe('linha nova: validação', () => {
  it('validate da coluna e validateRow(values, null) mostram erro por campo, sem emitir', async () => {
    const validateRow = vi.fn((values: DataGridRow) =>
      values.cliente === '' ? { cliente: 'Informe o cliente.' } : null,
    );
    mount({ validateRow });
    const onAdd = vi.fn();
    host.addEventListener('eds:datagrid-row-add', onAdd);
    grid?.startAddRow();
    press(editor('cliente'), 'Enter');
    expect(onAdd).not.toHaveBeenCalled();
    expect(validateRow).toHaveBeenCalledWith({ cliente: '', cidade: 'Pelotas', total: 100 }, null);
    expect(editBar()?.querySelector('ul')?.textContent).toBe('Cliente: Informe o cliente.');
    expect(editor('cliente')).toHaveAttribute('aria-invalid', 'true');
    expect(document.activeElement).toBe(editor('cliente'));
    type(editor('cliente'), 'Dora');
    type(editor('total'), '-5');
    press(editor('cliente'), 'Enter');
    expect(editBar()?.querySelector('ul')?.textContent).toBe('Total: Negativo');
    expect(onAdd).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(status()).toMatch(/Total: Negativo/));
  });

  it('número ilegível é erro do campo', () => {
    mount();
    grid?.startAddRow();
    type(editor('total'), 'abc');
    press(editor('total'), 'Enter');
    expect(editBar()?.querySelector('ul')?.textContent).toBe('Total: Informe um valor válido.');
  });
});

describe('linha nova: servidor', () => {
  it('respondWith: trava, mescla o objeto devolvido e usa o id dele', async () => {
    mount({ selectable: true });
    let done!: (v: unknown) => void;
    answer(() => new Promise((r) => (done = r)));
    grid?.startAddRow();
    type(editor('cliente'), 'Eva');
    press(editor('cliente'), 'Enter');
    expect(addEl()).toHaveAttribute('aria-busy', 'true');
    expect(editor('cliente').readOnly).toBe(true);
    expect(bodyRows()).toHaveLength(5);
    done({ id: 900, cidade: 'Servidor' });
    await vi.waitFor(() => expect(addEl()).toBeNull());
    const novo = host.querySelector('[data-index="5"]') as HTMLElement;
    expect(novo.textContent).toContain('Servidor');
    (novo.querySelector('input.eds-checkbox') as HTMLInputElement).click();
    expect(grid?.getSelection()).toEqual(['900']);
  });

  it('resposta sem id avisa e cai no id temporário', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    mount();
    answer(() => Promise.resolve({ cidade: 'Sem id' }));
    grid?.startAddRow();
    type(editor('cliente'), 'Fê');
    press(editor('cliente'), 'Enter');
    await vi.waitFor(() => expect(addEl()).toBeNull());
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('precisa trazer o id'));
    expect(bodyRows()).toHaveLength(6);
  });

  it('rejeitar mantém a linha aberta com error.errors por campo (422)', async () => {
    mount();
    answer(() =>
      Promise.reject(Object.assign(new Error('Recusado'), { errors: { cliente: ['Já existe.'] } })),
    );
    grid?.startAddRow();
    type(editor('cliente'), 'Gil');
    press(editor('cliente'), 'Enter');
    await vi.waitFor(() => expect(editBar()?.querySelector('ul')).not.toBeNull());
    expect(editBar()?.querySelector('ul')?.textContent).toBe('Cliente: Já existe.');
    expect(addEl()).not.toBeNull();
    expect(editor('cliente').value).toBe('Gil');
    expect(editor('cliente').readOnly).toBe(false);
    expect(bodyRows()).toHaveLength(5);
  });

  it('remoto: sempre recarrega depois e não mexe nos dados locais', async () => {
    const source = vi.fn(async (q: { page: number; size: number }) => ({
      rows: makeRows(30).slice((q.page - 1) * q.size, q.page * q.size),
      total: 30,
    }));
    grid = createDataGrid(host, { columns, source, pageSize: 30, rowId: 'id', addRow: true });
    await vi.waitFor(() => expect(host.querySelector('[data-index="0"]')).not.toBeNull());
    grid.startAddRow();
    type(editor('cliente'), 'Remoto');
    const before = source.mock.calls.length;
    press(editor('cliente'), 'Enter');
    await vi.waitFor(() => expect(source.mock.calls.length).toBe(before + 1));
    expect(addEl()).toBeNull();
    await vi.waitFor(() => expect(status()).toBe('Linha incluída.'));
    expect(document.activeElement).toBe(addButton());
  });
});

describe('valor inicial de coluna que a pessoa não edita', () => {
  it('vai junto na linha nova', () => {
    const seen: DataGridRowAddDetail[] = [];
    host.addEventListener('eds:datagrid-row-add', (e) =>
      seen.push((e as CustomEvent<DataGridRowAddDetail>).detail),
    );
    mount({
      columns: [...columns, { key: 'situacao', label: 'Situação', defaultValue: 'aberto' }],
    });
    addButton()?.click();
    type(editor('cliente'), 'Nova');
    press(editor('cliente'), 'Enter');
    expect(seen[0]?.values).toMatchObject({ cliente: 'Nova', situacao: 'aberto' });
  });
});
