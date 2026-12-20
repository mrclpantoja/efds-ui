import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDataGrid } from './grid';
import type {
  DataGrid,
  DataGridColumn,
  DataGridEditDetail,
  DataGridOptions,
  DataGridRow,
  DataGridRowEditDetail,
} from './types';

const columns: DataGridColumn[] = [
  { key: 'id', label: 'Pedido', width: 100 },
  { key: 'cliente', label: 'Cliente', editable: true },
  { key: 'cidade', label: 'Cidade', editable: true },
  {
    key: 'total',
    label: 'Total',
    type: 'number',
    editable: true,
    validate: (v) => (typeof v === 'number' && v < 0 ? 'Negativo' : null),
  },
  { key: 'oculta', label: 'Oculta', editable: true, hidden: true },
];
const makeRows = (n: number): DataGridRow[] =>
  Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    cliente: `Cliente ${i + 1}`,
    cidade: 'Pelotas',
    total: (i + 1) * 10,
    oculta: 'x',
  }));

let host: HTMLElement;
let grid: DataGrid | null = null;

function mount(options: Partial<DataGridOptions> = {}, data = makeRows(5)): DataGrid {
  grid = createDataGrid(host, {
    columns,
    data,
    rowId: 'id',
    rowLabel: (r) => String(r.cliente),
    editMode: 'row',
    label: 'Pedidos',
    ...options,
  });
  return grid;
}

const cell = (row: number, col: number) =>
  host.querySelector<HTMLElement>(`[data-index="${row}"] [data-col="${col}"]`) as HTMLElement;
const rowEl = (i: number) =>
  host.querySelector<HTMLElement>(`.eds-datagrid-body [data-index="${i}"]`) as HTMLElement;
const editBar = () => host.querySelector<HTMLElement>('.eds-datagrid-edit');
const editor = (row: number, col: number) =>
  cell(row, col).querySelector('.eds-datagrid-editor') as HTMLInputElement;
const status = () => host.querySelector('[role="status"]')?.textContent;
const press = (target: Element, key: string, init: KeyboardEventInit = {}) =>
  target.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }),
  );
const type = (input: HTMLInputElement, value: string) => {
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
};
const button = (text: string) =>
  Array.from(editBar()?.querySelectorAll('button') ?? []).find(
    (b) => b.textContent === text,
  ) as HTMLElement;
const open = (row = 0, col = 1) => {
  cell(row, col).focus();
  press(cell(row, col), 'Enter');
};
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
});
afterEach(() => {
  grid?.destroy();
  grid = null;
  host.remove();
});

describe('edição por linha: abrir, cancelar e salvar', () => {
  it('Enter, F2 e duplo clique abrem os campos das colunas editáveis visíveis', () => {
    mount();
    open();
    expect(rowEl(0)).toHaveAttribute('data-editing');
    expect(editor(0, 1)).toHaveValue('Cliente 1');
    expect(editor(0, 2)).toHaveValue('Pelotas');
    expect(editor(0, 3)).toHaveValue('10');
    expect(cell(0, 0).querySelector('input')).toBeNull();
    expect(rowEl(0).querySelectorAll('.eds-datagrid-editor')).toHaveLength(3);
    expect(cell(0, 2)).toHaveAttribute('data-editing');
    expect(document.activeElement).toBe(editor(0, 1));
    press(editor(0, 1), 'Escape');
    cell(1, 2).focus();
    press(cell(1, 2), 'F2');
    expect(document.activeElement).toBe(editor(1, 2));
    press(editor(1, 2), 'Escape');
    cell(2, 3).dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    expect(document.activeElement).toBe(editor(2, 3));
  });

  it('célula não editável não abre', () => {
    mount();
    cell(0, 0).focus();
    press(cell(0, 0), 'Enter');
    expect(editBar()).toBeNull();
    expect(rowEl(0)).not.toHaveAttribute('data-editing');
  });

  it('monta a barra do contrato e Tab chega a ela depois dos campos', () => {
    mount();
    open();
    const bar = editBar() as HTMLElement;
    expect(bar).toHaveAttribute('role', 'group');
    expect(bar).toHaveAccessibleName('Editando Cliente 1');
    expect(bar.previousElementSibling?.classList.contains('eds-datagrid-viewport')).toBe(true);
    expect(bar.querySelector('p.eds-datagrid-edit-title')?.textContent).toBe('Editando Cliente 1');
    expect(bar.querySelector('ul.eds-datagrid-edit-errors')).toBeNull();
    const actions = bar.querySelector('.eds-datagrid-edit-actions') as HTMLElement;
    expect(Array.from(actions.children, (b) => `${b.textContent}:${b.className}`)).toEqual([
      'Salvar:eds-button eds-button-primary eds-button-sm',
      'Cancelar:eds-button eds-button-secondary eds-button-sm',
    ]);
    // Nenhuma célula é parada de Tab enquanto edita.
    expect(host.querySelectorAll('[tabindex="0"]')).toHaveLength(0);
    // Barra de ferramentas inerte.
    expect(host.querySelector('.eds-datagrid-toolbar')).toHaveAttribute('inert');
  });

  it('Esc cancela sem evento, devolve o texto e o foco', () => {
    mount();
    const onEdit = vi.fn();
    host.addEventListener('eds:datagrid-row-edit', onEdit);
    open();
    type(editor(0, 1), 'Outro');
    press(editor(0, 1), 'Escape');
    expect(onEdit).not.toHaveBeenCalled();
    expect(editBar()).toBeNull();
    expect(cell(0, 1).textContent).toBe('Cliente 1');
    expect(document.activeElement).toBe(cell(0, 1));
    expect(host.querySelector('.eds-datagrid-toolbar')).not.toHaveAttribute('inert');
    expect(host.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
  });

  it('Cancelar da barra e Esc na barra cancelam', async () => {
    mount();
    open();
    button('Cancelar').click();
    expect(editBar()).toBeNull();
    await vi.waitFor(() => expect(status()).toBe('Edição cancelada.'));
    open();
    press(button('Salvar'), 'Escape');
    expect(editBar()).toBeNull();
  });

  it('Enter grava só as colunas alteradas e emite eds:datagrid-row-edit', async () => {
    mount();
    const seen = vi.fn();
    host.addEventListener('eds:datagrid-row-edit', (e) =>
      seen((e as CustomEvent<DataGridRowEditDetail>).detail),
    );
    open();
    type(editor(0, 1), 'Maria');
    type(editor(0, 3), '12,5');
    press(editor(0, 1), 'Enter');
    const d = seen.mock.calls[0]?.[0] as DataGridRowEditDetail;
    expect(d.rowId).toBe('1');
    expect(d.values).toEqual({ cliente: 'Maria', total: 12.5 });
    expect(d.previous).toEqual({ cliente: 'Cliente 1', total: 10 });
    expect(d.row.cliente).toBe('Cliente 1');
    expect(editBar()).toBeNull();
    expect(cell(0, 1).textContent).toBe('Maria');
    expect(cell(0, 3).textContent).toBe('12,5');
    expect(cell(0, 2).textContent).toBe('Pelotas');
    expect(document.activeElement).toBe(cell(0, 1));
    await vi.waitFor(() => expect(status()).toBe('Maria atualizado.'));
  });

  it('sem alteração fecha sem evento', () => {
    mount();
    const onEdit = vi.fn();
    host.addEventListener('eds:datagrid-row-edit', onEdit);
    open();
    press(editor(0, 1), 'Enter');
    expect(onEdit).not.toHaveBeenCalled();
    expect(editBar()).toBeNull();
  });

  it('preventDefault mantém a linha em edição', () => {
    mount();
    host.addEventListener('eds:datagrid-row-edit', (e) => e.preventDefault());
    open();
    type(editor(0, 1), 'Maria');
    press(editor(0, 1), 'Enter');
    expect(editBar()).not.toBeNull();
    expect(editor(0, 1)).toHaveValue('Maria');
    expect(cell(0, 1).querySelector('.eds-datagrid-editor')).not.toBeNull();
  });

  it('o botão Salvar da barra grava', () => {
    mount();
    const seen = vi.fn();
    host.addEventListener('eds:datagrid-row-edit', seen);
    open();
    type(editor(0, 2), 'Bagé');
    button('Salvar').click();
    expect(seen).toHaveBeenCalledTimes(1);
    expect(cell(0, 2).textContent).toBe('Bagé');
  });

  it('o cabeçalho, a seleção e os grupos ficam sem efeito durante a edição', () => {
    mount({ selectable: true });
    cell(0, 2).focus();
    press(cell(0, 2), 'Enter');
    const head = host.querySelector('.eds-datagrid-head [data-key="cliente"]') as HTMLElement;
    head.click();
    expect(head).toHaveAttribute('aria-sort', 'none');
    (host.querySelector('[data-eds-select-all]') as HTMLInputElement).click();
    expect(grid?.getSelection()).toEqual([]);
    expect((host.querySelector('[data-eds-select-all]') as HTMLInputElement).checked).toBe(false);
  });
});

describe('edição por linha: erros', () => {
  it('erros por campo na barra, foco no primeiro, aria-invalid e aria-describedby', async () => {
    mount({
      validateRow: (values) => (values.cidade === 'Atlântida' ? { cidade: 'Não existe.' } : null),
    });
    open();
    type(editor(0, 3), '-4');
    type(editor(0, 2), 'Atlântida');
    press(editor(0, 3), 'Enter');
    const bar = editBar() as HTMLElement;
    const items = Array.from(bar.querySelectorAll('ul.eds-datagrid-edit-errors > li'));
    expect(items.map((li) => li.querySelector('button')?.textContent)).toEqual([
      'Total: Negativo',
      'Cidade: Não existe.',
    ]);
    expect(items[0]?.querySelector('button')).toHaveClass('eds-datagrid-edit-error');
    expect(editor(0, 3)).toHaveAttribute('aria-invalid', 'true');
    expect(editor(0, 3).getAttribute('aria-describedby')).toBe(items[0]?.id);
    expect(editor(0, 2).getAttribute('aria-describedby')).toBe(items[1]?.id);
    expect(document.activeElement).toBe(editor(0, 3));
    await vi.waitFor(() => expect(status()).toMatch(/Total: Negativo/));
    // O botão do erro leva ao campo.
    (items[1]?.querySelector('button') as HTMLElement).click();
    expect(document.activeElement).toBe(editor(0, 2));
    // Corrigir o campo apaga o erro dele.
    type(editor(0, 3), '5');
    expect(editor(0, 3)).not.toHaveAttribute('aria-invalid');
    expect(bar.querySelectorAll('ul.eds-datagrid-edit-errors > li')).toHaveLength(1);
    type(editor(0, 2), 'Pelotas');
    expect(bar.querySelector('ul.eds-datagrid-edit-errors')).toBeNull();
  });

  it('valor que não vira número aponta o campo', () => {
    mount();
    open();
    type(editor(0, 3), 'abc');
    press(editor(0, 3), 'Enter');
    expect(editBar()?.textContent).toContain('Total: Informe um valor válido.');
  });

  it('anuncia a linha e as teclas ao abrir', async () => {
    mount();
    open();
    await vi.waitFor(() => expect(status()).toBe('Editando Cliente 1. Enter salva, Esc cancela.'));
  });

  it('toque na célula já ativa abre a edição; mouse e primeiro toque não', () => {
    mount();
    const tap = (pointerType: string) => {
      const down = new Event('pointerdown', { bubbles: true });
      Object.defineProperty(down, 'pointerType', { value: pointerType });
      cell(0, 1).dispatchEvent(down);
      cell(0, 1).focus();
      cell(0, 1).click();
    };
    tap('touch');
    expect(editBar()).toBeNull();
    tap('mouse');
    expect(editBar()).toBeNull();
    tap('touch');
    expect(editor(0, 1)).toBe(document.activeElement);
  });

  it('o change ao sair do campo, sem valor novo, mantém o erro; digitar apaga', () => {
    mount();
    open();
    const total = editor(0, 3);
    type(total, '-4');
    press(total, 'Enter');
    total.dispatchEvent(new Event('change', { bubbles: true }));
    expect(total).toHaveAttribute('aria-invalid', 'true');
    expect(editBar()?.querySelectorAll('.eds-datagrid-edit-error')).toHaveLength(1);
    type(total, '4');
    expect(total).not.toHaveAttribute('aria-invalid');
    expect(editBar()?.querySelector('.eds-datagrid-edit-error')).toBeNull();
  });

  it('validateRow recebe a linha completa com os valores novos, e a original', () => {
    const validateRow = vi.fn<NonNullable<DataGridOptions['validateRow']>>(() => null);
    mount({ validateRow });
    open();
    type(editor(0, 1), 'Z');
    press(editor(0, 1), 'Enter');
    const original = makeRows(1)[0];
    expect(validateRow).toHaveBeenCalledExactlyOnceWith({ ...original, cliente: 'Z' }, original);
  });

  it('validateRow com chave desconhecida vira mensagem geral', () => {
    mount({ validateRow: () => ({ fantasma: 'Sumiu' }) });
    open();
    type(editor(0, 1), 'Z');
    press(editor(0, 1), 'Enter');
    expect(editBar()?.querySelector('p.eds-error')?.textContent).toBe('fantasma: Sumiu');
  });
});

describe('edição por linha: gravação assíncrona', () => {
  const answer = (make: () => Promise<unknown>) =>
    host.addEventListener('eds:datagrid-row-edit', (e) =>
      (e as CustomEvent<DataGridRowEditDetail>).detail.respondWith(make()),
    );

  it('trava os campos, mostra Salvando… depois de 500 ms e grava ao resolver', async () => {
    mount();
    let done!: (v: unknown) => void;
    answer(() => new Promise((r) => (done = r)));
    open();
    type(editor(0, 1), 'Maria');
    press(editor(0, 1), 'Enter');
    expect(rowEl(0)).toHaveAttribute('aria-busy', 'true');
    expect(editor(0, 1).readOnly).toBe(true);
    expect(editBar()).toHaveAttribute('aria-busy', 'true');
    expect(button('Salvar')).toHaveAttribute('aria-disabled', 'true');
    expect(editBar()?.textContent).not.toContain('Salvando');
    // Esc e novos Enter são ignorados enquanto espera.
    press(editor(0, 1), 'Escape');
    expect(editBar()).not.toBeNull();
    await wait(560);
    expect(editBar()?.querySelector('.eds-datagrid-edit-title')?.textContent).toBe(
      'Editando Cliente 1. Salvando…',
    );
    done({ cidade: 'Servidor' });
    await vi.waitFor(() => expect(editBar()).toBeNull());
    expect(cell(0, 1).textContent).toBe('Maria');
    expect(cell(0, 2).textContent).toBe('Servidor');
    expect(rowEl(0)).not.toHaveAttribute('aria-busy');
  });

  it('resolver com algo que não é objeto grava só os valores', async () => {
    mount();
    answer(() => Promise.resolve('ok'));
    open();
    type(editor(0, 1), 'Maria');
    press(editor(0, 1), 'Enter');
    await vi.waitFor(() => expect(editBar()).toBeNull());
    expect(cell(0, 1).textContent).toBe('Maria');
    expect(cell(0, 2).textContent).toBe('Pelotas');
  });

  it('rejeitar mantém a edição com o rascunho e mostra error.errors por campo', async () => {
    mount();
    answer(() =>
      Promise.reject(
        Object.assign(new Error('Recusado'), {
          errors: { cidade: ['Cidade inválida.'], oculta: ['Coluna oculta recusou.'] },
        }),
      ),
    );
    open();
    type(editor(0, 1), 'Maria');
    type(editor(0, 2), 'Atlântida');
    press(editor(0, 1), 'Enter');
    await vi.waitFor(() => expect(editBar()?.querySelector('ul')).not.toBeNull());
    expect(editBar()?.querySelector('ul')?.textContent).toBe('Cidade: Cidade inválida.');
    // Chave de coluna oculta nunca some: entra como mensagem geral.
    expect(editBar()?.querySelector('p.eds-error')?.textContent).toBe(
      'oculta: Coluna oculta recusou.',
    );
    expect(editor(0, 1)).toHaveValue('Maria');
    expect(editor(0, 1).readOnly).toBe(false);
    expect(editor(0, 2)).toHaveAttribute('aria-invalid', 'true');
    expect(document.activeElement).toBe(editor(0, 2));
    expect(rowEl(0)).not.toHaveAttribute('aria-busy');
    expect(button('Salvar')).not.toHaveAttribute('aria-disabled');
  });

  it('rejeição sem errors mostra error.message, ou o texto padrão', async () => {
    mount();
    answer(() => Promise.reject(new Error('Fora do ar.')));
    open();
    type(editor(0, 1), 'Maria');
    press(editor(0, 1), 'Enter');
    await vi.waitFor(() => expect(editBar()?.querySelector('p.eds-error')).not.toBeNull());
    expect(editBar()?.querySelector('p.eds-error')?.textContent).toBe('Fora do ar.');
    expect(editBar()?.querySelector('ul')).toBeNull();
  });

  it('o foco só vai ao campo com erro se a pessoa ainda estiver na grade', async () => {
    mount();
    const outside = document.createElement('button');
    document.body.append(outside);
    let fail!: (e: unknown) => void;
    answer(() => new Promise((_, r) => (fail = r)));
    open();
    type(editor(0, 1), 'Maria');
    press(editor(0, 1), 'Enter');
    outside.focus();
    fail(Object.assign(new Error('x'), { errors: { cliente: 'Ruim' } }));
    await vi.waitFor(() => expect(editBar()?.querySelector('ul')).not.toBeNull());
    expect(document.activeElement).toBe(outside);
    await vi.waitFor(() => expect(status()).toMatch(/Cliente: Ruim/));
    outside.remove();
  });

  it('resposta que chega depois de setData sem a linha é ignorada', async () => {
    mount();
    let done!: (v: unknown) => void;
    answer(() => new Promise((r) => (done = r)));
    open();
    type(editor(0, 1), 'Maria');
    press(editor(0, 1), 'Enter');
    grid?.setData(makeRows(5).slice(1));
    expect(editBar()).toBeNull();
    await vi.waitFor(() => expect(status()).toMatch(/saiu da lista/));
    done({});
    await wait(20);
    expect(cell(0, 1).textContent).toBe('Cliente 2');
    expect(editBar()).toBeNull();
  });

  it('resposta de uma edição antiga não afeta outra', async () => {
    mount();
    let first!: (v: unknown) => void;
    answer(() => new Promise((r) => (first = r)));
    open();
    type(editor(0, 1), 'Maria');
    press(editor(0, 1), 'Enter');
    grid?.setData(makeRows(5).slice(1));
    const stale = first;
    open(0, 1);
    type(editor(0, 1), 'Nova');
    expect(editBar()).not.toBeNull();
    stale({ cliente: 'Antiga' });
    await wait(20);
    expect(editor(0, 1)).toHaveValue('Nova');
    expect(editBar()).not.toBeNull();
  });

  it('destroy() durante a gravação não faz nada quando a resposta chega', async () => {
    mount();
    let done!: (v: unknown) => void;
    answer(() => new Promise((r) => (done = r)));
    open();
    type(editor(0, 1), 'Maria');
    press(editor(0, 1), 'Enter');
    grid?.destroy();
    done({});
    await wait(20);
    expect(host.querySelector('.eds-datagrid-edit')).toBeNull();
  });
});

describe('edição por linha: rascunho, troca de linha e dados', () => {
  it('setData com a linha ainda presente mantém o rascunho e o foco no campo', () => {
    mount();
    open();
    type(editor(0, 1), 'Rascunho');
    editor(0, 2).focus();
    grid?.setData(makeRows(5).map((r) => ({ ...r })));
    expect(editBar()).not.toBeNull();
    expect(editor(0, 1)).toHaveValue('Rascunho');
    expect(document.activeElement).toBe(editor(0, 2));
    press(editor(0, 1), 'Enter');
    expect(cell(0, 1).textContent).toBe('Rascunho');
  });

  it('setData não faz a gravação regravar campo que a pessoa não mudou', () => {
    mount();
    const seen: DataGridRowEditDetail[] = [];
    host.addEventListener('eds:datagrid-row-edit', (e) =>
      seen.push((e as CustomEvent<DataGridRowEditDetail>).detail),
    );
    open();
    type(editor(0, 2), 'Bagé');
    grid?.setData(makeRows(5).map((r, i) => (i === 0 ? { ...r, cliente: 'Novo nome' } : r)));
    expect(editor(0, 1)).toHaveValue('Novo nome');
    expect(editor(0, 2)).toHaveValue('Bagé');
    press(editor(0, 2), 'Enter');
    expect(seen).toHaveLength(1);
    expect(seen[0]?.values).toEqual({ cidade: 'Bagé' });
    expect(cell(0, 1).textContent).toBe('Novo nome');
  });

  it('setData sem a linha cancela e anuncia', async () => {
    mount();
    open(2, 1);
    grid?.setData(makeRows(5).slice(0, 2));
    expect(editBar()).toBeNull();
    expect(host.querySelector('.eds-datagrid-toolbar')).not.toHaveAttribute('inert');
    await vi.waitFor(() =>
      expect(status()).toBe('A linha em edição saiu da lista. A edição foi cancelada.'),
    );
  });

  it('outra linha: sem alteração fecha e segue; com alteração mantém e avisa', async () => {
    mount();
    open(0, 1);
    cell(1, 1).focus();
    press(cell(1, 1), 'Enter');
    expect(rowEl(0)).not.toHaveAttribute('data-editing');
    expect(rowEl(1)).toHaveAttribute('data-editing');
    type(editor(1, 1), 'Mudou');
    cell(2, 1).focus();
    press(cell(2, 1), 'Enter');
    expect(rowEl(1)).toHaveAttribute('data-editing');
    expect(rowEl(2)).not.toHaveAttribute('data-editing');
    await vi.waitFor(() => expect(status()).toBe('Salve ou cancele a edição da linha.'));
  });

  it('a linha em edição nunca sai da virtualização', () => {
    mount({}, makeRows(500));
    open(0, 1);
    type(editor(0, 1), 'Rascunho');
    const area = host.querySelector('.eds-datagrid-viewport') as HTMLElement;
    area.scrollTop = 40 * 300;
    area.dispatchEvent(new Event('scroll'));
    expect(rowEl(0)).not.toBeNull();
    expect(editor(0, 1)).toHaveValue('Rascunho');
  });

  it('o foco do editor sobrevive a refazer as linhas', () => {
    mount();
    open();
    editor(0, 3).focus();
    grid?.setData(makeRows(5));
    expect(document.activeElement).toBe(editor(0, 3));
  });
});

describe('edição por linha: remoto', () => {
  it('refresh() durante a edição espera o fim dela', async () => {
    const source = vi.fn(async () => ({ rows: makeRows(5), total: 5 }));
    mount({ source, data: undefined });
    await vi.waitFor(() => expect(cell(0, 1)).not.toBeNull());
    open();
    type(editor(0, 1), 'Rascunho');
    const calls = source.mock.calls.length;
    grid?.refresh();
    await wait(20);
    expect(source.mock.calls.length).toBe(calls);
    expect(editor(0, 1)).toHaveValue('Rascunho');
    press(editor(0, 1), 'Escape');
    await vi.waitFor(() => expect(source.mock.calls.length).toBe(calls + 1));
  });

  it('grava no bloco carregado', async () => {
    const source = async () => ({ rows: makeRows(5), total: 5 });
    mount({ source, data: undefined });
    await vi.waitFor(() => expect(cell(0, 1)).not.toBeNull());
    open();
    type(editor(0, 1), 'Remoto');
    press(editor(0, 1), 'Enter');
    expect(cell(0, 1).textContent).toBe('Remoto');
  });
});

describe('edição de célula: barra e gravação assíncrona', () => {
  const mountCell = (options: Partial<DataGridOptions> = {}) =>
    mount({ editMode: 'cell', ...options });
  const answer = (make: () => Promise<unknown>) =>
    host.addEventListener('eds:datagrid-edit', (e) =>
      (e as CustomEvent<DataGridEditDetail>).detail.respondWith(make()),
    );

  it('o erro de validação também aparece na barra, com o título da coluna', async () => {
    mountCell();
    cell(0, 3).focus();
    press(cell(0, 3), 'Enter');
    type(editor(0, 3), '-3');
    press(editor(0, 3), 'Enter');
    const bar = editBar() as HTMLElement;
    expect(bar).toHaveAccessibleName('Editando Total');
    expect(bar.querySelector('ul li button')?.textContent).toBe('Total: Negativo');
    expect(editor(0, 3)).toHaveAttribute('aria-invalid', 'true');
    await vi.waitFor(() => expect(status()).toBe('Total: Negativo'));
    // Corrigir apaga o erro e a barra; Enter grava sem barra.
    type(editor(0, 3), '7');
    expect(editBar()).toBeNull();
    press(editor(0, 3), 'Enter');
    expect(cell(0, 3).textContent).toBe('7');
    expect(editBar()).toBeNull();
  });

  it('no sucesso comum a barra não aparece', () => {
    mountCell();
    cell(0, 1).focus();
    press(cell(0, 1), 'Enter');
    type(editor(0, 1), 'Ok');
    press(editor(0, 1), 'Enter');
    expect(editBar()).toBeNull();
    expect(cell(0, 1).textContent).toBe('Ok');
  });

  it('respondWith: trava, grava ao resolver e mescla o objeto devolvido', async () => {
    mountCell();
    let done!: (v: unknown) => void;
    answer(() => new Promise((r) => (done = r)));
    cell(0, 1).focus();
    press(cell(0, 1), 'Enter');
    type(editor(0, 1), 'Maria');
    press(editor(0, 1), 'Enter');
    expect(editor(0, 1).readOnly).toBe(true);
    expect(rowEl(0)).toHaveAttribute('aria-busy', 'true');
    // Um blur durante a espera não grava outra vez.
    editor(0, 1).dispatchEvent(new FocusEvent('blur'));
    await wait(560);
    expect(editBar()?.textContent).toContain('Salvando…');
    done({ cidade: 'Servidor' });
    await vi.waitFor(() => expect(editBar()).toBeNull());
    expect(cell(0, 1).textContent).toBe('Maria');
    expect(cell(0, 2).textContent).toBe('Servidor');
    expect(document.activeElement).toBe(cell(0, 1));
  });

  it('rejeitar mantém o editor com o texto e mostra o erro na barra', async () => {
    mountCell();
    const seen = vi.fn();
    host.addEventListener('eds:datagrid-edit', seen);
    answer(() =>
      Promise.reject(Object.assign(new Error('x'), { errors: { cliente: ['Já existe.'] } })),
    );
    cell(0, 1).focus();
    press(cell(0, 1), 'Enter');
    type(editor(0, 1), 'Maria');
    press(editor(0, 1), 'Enter');
    await vi.waitFor(() => expect(editBar()?.querySelector('li button')).not.toBeNull());
    expect(editBar()?.querySelector('li button')?.textContent).toBe('Cliente: Já existe.');
    expect(editor(0, 1)).toHaveValue('Maria');
    expect(editor(0, 1).readOnly).toBe(false);
    // Perder o foco não regrava sozinho depois de recusado.
    editor(0, 1).dispatchEvent(new FocusEvent('blur'));
    expect(seen).toHaveBeenCalledTimes(1);
    // Cancelar pela barra volta o texto.
    button('Cancelar').click();
    expect(editBar()).toBeNull();
    expect(cell(0, 1).textContent).toBe('Cliente 1');
  });

  it('preventDefault segue recusando e fechando a edição da célula', () => {
    mountCell();
    host.addEventListener('eds:datagrid-edit', (e) => e.preventDefault());
    cell(0, 1).focus();
    press(cell(0, 1), 'Enter');
    type(editor(0, 1), 'Maria');
    press(editor(0, 1), 'Enter');
    expect(cell(0, 1).textContent).toBe('Cliente 1');
    expect(editBar()).toBeNull();
  });

  it('destroy() durante a gravação da célula é seguro', async () => {
    mountCell();
    let done!: (v: unknown) => void;
    answer(() => new Promise((r) => (done = r)));
    cell(0, 1).focus();
    press(cell(0, 1), 'Enter');
    type(editor(0, 1), 'Maria');
    press(editor(0, 1), 'Enter');
    grid?.destroy();
    done({});
    await wait(20);
    expect(host.querySelector('.eds-datagrid-edit')).toBeNull();
  });

  it('refazer a linha por baixo do editor (setData) não grava por causa do blur', () => {
    mountCell();
    const seen = vi.fn();
    host.addEventListener('eds:datagrid-edit', seen);
    cell(0, 1).focus();
    press(cell(0, 1), 'Enter');
    type(editor(0, 1), 'Maria');
    grid?.setData(makeRows(5));
    expect(seen).not.toHaveBeenCalled();
    // O que estava digitado continua, com o foco no campo, e grava ao confirmar.
    expect(editor(0, 1)).toHaveValue('Maria');
    expect(document.activeElement).toBe(editor(0, 1));
    press(editor(0, 1), 'Enter');
    expect(seen).toHaveBeenCalledTimes(1);
    expect(cell(0, 1).textContent).toBe('Maria');
  });

  it('setData durante a edição: campo não mexido acompanha o valor novo', () => {
    mountCell();
    const seen = vi.fn();
    host.addEventListener('eds:datagrid-edit', seen);
    cell(0, 1).focus();
    press(cell(0, 1), 'Enter');
    grid?.setData(makeRows(5).map((r, i) => (i === 0 ? { ...r, cliente: 'Do servidor' } : r)));
    expect(editor(0, 1)).toHaveValue('Do servidor');
    press(editor(0, 1), 'Enter');
    expect(seen).not.toHaveBeenCalled();
    expect(cell(0, 1).textContent).toBe('Do servidor');
  });

  it('setData que muda a ordem reabre o editor na mesma linha; sem a linha, cancela e anuncia', async () => {
    mountCell();
    cell(0, 1).focus();
    press(cell(0, 1), 'Enter');
    type(editor(0, 1), 'Maria');
    grid?.setData(makeRows(5).reverse());
    expect(cell(0, 1).querySelector('.eds-datagrid-editor')).toBeNull();
    expect(editor(4, 1)).toHaveValue('Maria');
    grid?.setData(makeRows(5).slice(1));
    expect(host.querySelector('.eds-datagrid-editor')).toBeNull();
    await vi.waitFor(() =>
      expect(status()).toBe('A linha em edição saiu da lista. A edição foi cancelada.'),
    );
    cell(0, 1).focus();
    press(cell(0, 1), 'Enter');
    expect(editor(0, 1)).not.toBeNull();
  });

  it('setData mantém o erro de gravação recusada e o texto', async () => {
    mountCell();
    host.addEventListener('eds:datagrid-edit', (e) =>
      (e as CustomEvent<DataGridEditDetail>).detail.respondWith(
        Promise.reject(Object.assign(new Error('x'), { errors: { cliente: 'Repetido' } })),
      ),
    );
    cell(0, 1).focus();
    press(cell(0, 1), 'Enter');
    type(editor(0, 1), 'Maria');
    press(editor(0, 1), 'Enter');
    await vi.waitFor(() => expect(editBar()?.textContent).toContain('Repetido'));
    grid?.setData(makeRows(5));
    expect(editor(0, 1)).toHaveValue('Maria');
    expect(editor(0, 1)).toHaveAttribute('aria-invalid', 'true');
    expect(editBar()?.textContent).toContain('Repetido');
  });

  it('remoto: refresh() espera o fim da edição de célula e depois recarrega', async () => {
    const source = vi.fn(async () => ({ rows: makeRows(5), total: 5 }));
    mountCell({ source, data: undefined });
    await vi.waitFor(() => expect(cell(0, 1)).not.toHaveAttribute('data-loading'));
    await vi.waitFor(() => expect(cell(0, 1).textContent).toBe('Cliente 1'));
    cell(0, 1).focus();
    press(cell(0, 1), 'Enter');
    type(editor(0, 1), 'Maria');
    const calls = source.mock.calls.length;
    grid?.refresh();
    await wait(20);
    expect(source.mock.calls.length).toBe(calls);
    expect(editor(0, 1)).toHaveValue('Maria');
    press(editor(0, 1), 'Enter');
    await vi.waitFor(() => expect(source.mock.calls.length).toBe(calls + 1));
    // A próxima edição abre: nada ficou preso.
    await vi.waitFor(() => expect(cell(0, 1)?.textContent).toBe('Cliente 1'));
    cell(0, 1).focus();
    press(cell(0, 1), 'Enter');
    expect(editor(0, 1)).not.toBeNull();
  });

  it('remoto: setColumns encerra a edição de célula sem travar a grade', async () => {
    const source = vi.fn(async () => ({ rows: makeRows(5), total: 5 }));
    mountCell({ source, data: undefined });
    await vi.waitFor(() => expect(cell(0, 1).textContent).toBe('Cliente 1'));
    cell(0, 1).focus();
    press(cell(0, 1), 'Enter');
    grid?.setColumns(columns.slice(0, 3));
    await vi.waitFor(() => expect(cell(0, 1)?.textContent).toBe('Cliente 1'));
    cell(0, 1).focus();
    press(cell(0, 1), 'Enter');
    expect(editor(0, 1)).not.toBeNull();
  });
});
