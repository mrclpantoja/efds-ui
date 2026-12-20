import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDataGrid } from './grid';
import { TEST_ROW } from './setup';
import type {
  DataGrid,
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

const row = (index: number) =>
  host.querySelector<HTMLElement>(`.eds-datagrid-body [data-index="${index}"]`) as HTMLElement;
const box = (index: number) => row(index).querySelector('input.eds-checkbox') as HTMLInputElement;
const status = () => host.querySelector('[role="status"]')?.textContent;
const press = (target: Element, key: string, init: KeyboardEventInit = {}) =>
  target.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }),
  );
const shiftClick = (input: HTMLInputElement) =>
  input.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, shiftKey: true }));
const scrollTo = (n: number) => {
  const area = host.querySelector('.eds-datagrid-viewport') as HTMLElement;
  area.scrollTop = TEST_ROW * n;
  area.dispatchEvent(new Event('scroll'));
};

function mount(options: Partial<DataGridOptions> = {}, rows = makeRows(12)): DataGrid {
  grid = createDataGrid(host, {
    columns,
    data: rows,
    selectable: true,
    label: 'Pessoas',
    ...options,
  });
  return grid;
}

beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
});
afterEach(() => {
  grid?.destroy();
  grid = null;
  host.remove();
});

describe('seleção por intervalo (Shift)', () => {
  it('Shift+clique marca da âncora até a caixa, com um só evento e uma só fala', async () => {
    mount();
    const onChange = vi.fn();
    host.addEventListener('eds:datagrid-select-change', (e) =>
      onChange((e as CustomEvent<DataGridSelectChangeDetail>).detail),
    );
    box(1).click();
    expect(grid?.getSelection()).toEqual(['2']);
    onChange.mockClear();
    shiftClick(box(4));
    expect(grid?.getSelection().sort()).toEqual(['2', '3', '4', '5']);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(box(3).checked).toBe(true);
    await vi.waitFor(() => expect(status()).toMatch(/4 selecionadas/));
  });

  it('Shift+clique numa caixa marcada desmarca o intervalo', () => {
    mount();
    box(0).click();
    shiftClick(box(3));
    expect(grid?.getSelection()).toHaveLength(4);
    shiftClick(box(2));
    expect(grid?.getSelection()).toEqual(['4']);
  });

  it('sem âncora, o Shift+clique age como um clique comum', () => {
    mount();
    shiftClick(box(5));
    expect(grid?.getSelection()).toEqual(['6']);
  });

  it('a âncora é um id: sobrevive à ordenação', () => {
    mount();
    box(0).click(); // Pessoa 0001
    grid?.setSort([{ key: 'nome', direction: 'descending' }]);
    // Pessoa 0001 agora é a última (índice 11); o intervalo vai até o índice 8.
    shiftClick(box(8));
    expect(grid?.getSelection()).toHaveLength(4);
    expect(grid?.getSelection()).toContain('1');
    expect(grid?.getSelection()).toContain('4');
  });

  it('âncora fora da vista (filtrada): age como um clique comum', () => {
    mount();
    box(1).click(); // Pessoa 0002, Rio Grande
    grid?.setFilters({ cidade: 'Pelotas' });
    shiftClick(box(2));
    const picked = grid?.getSelection() ?? [];
    expect(picked).toHaveLength(2);
    expect(picked).toContain('2');
  });

  it('pula as linhas de grupo e guarda só linhas de dados', () => {
    mount({ groupBy: ['cidade'] }, makeRows(8));
    const rows = Array.from(host.querySelectorAll<HTMLElement>('.eds-datagrid-body [role="row"]'));
    const data = rows.filter((r) => !r.classList.contains('eds-datagrid-group'));
    const first = data[0]?.querySelector('input.eds-checkbox') as HTMLInputElement;
    const last = data[data.length - 1]?.querySelector('input.eds-checkbox') as HTMLInputElement;
    first.click();
    shiftClick(last);
    expect(grid?.getSelection()).toHaveLength(8);
  });

  it('Shift+Espaço na coluna de seleção faz o mesmo', () => {
    mount();
    const cellOf = (i: number) => row(i).children[0] as HTMLElement;
    press(cellOf(1), ' ');
    press(cellOf(4), ' ', { shiftKey: true });
    expect(grid?.getSelection().sort()).toEqual(['2', '3', '4', '5']);
  });

  it('Shift+↓ estende e Shift+↑ encolhe, uma linha por vez', () => {
    mount();
    const active = () => document.activeElement as HTMLElement;
    (row(2).children[1] as HTMLElement).focus();
    press(active(), 'ArrowDown', { shiftKey: true });
    expect(grid?.getSelection().sort()).toEqual(['3', '4']);
    press(active(), 'ArrowDown', { shiftKey: true });
    expect(grid?.getSelection().sort()).toEqual(['3', '4', '5']);
    press(active(), 'ArrowUp', { shiftKey: true });
    expect(grid?.getSelection().sort()).toEqual(['3', '4']);
    press(active(), 'ArrowUp', { shiftKey: true });
    expect(grid?.getSelection()).toEqual(['3']);
  });

  it('soltar e apertar o Shift entre as setas não encerra a sequência', () => {
    mount();
    const active = () => document.activeElement as HTMLElement;
    (row(2).children[1] as HTMLElement).focus();
    for (const key of ['ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowUp']) {
      press(active(), 'Shift', { shiftKey: true });
      press(active(), key, { shiftKey: true });
    }
    expect(grid?.getSelection()).toEqual(['3']);
  });

  it('uma seta sem Shift encerra a sequência', () => {
    mount();
    const active = () => document.activeElement as HTMLElement;
    (row(1).children[1] as HTMLElement).focus();
    press(active(), 'ArrowDown', { shiftKey: true });
    press(active(), 'ArrowDown');
    press(active(), 'ArrowDown', { shiftKey: true });
    // Nova sequência a partir da linha 3: marca a 3 e a 4.
    expect(grid?.getSelection().sort()).toEqual(['2', '3', '4', '5']);
  });

  it('travada pela edição da linha, recusa e diz o motivo', async () => {
    mount({ editMode: 'row' }, makeRows(6));
    grid?.setColumns([
      { key: 'nome', label: 'Nome', editable: true },
      { key: 'cidade', label: 'Cidade' },
    ]);
    box(0).click();
    (row(2).children[1] as HTMLElement).focus();
    press(document.activeElement as HTMLElement, 'Enter');
    shiftClick(box(3));
    expect(grid?.getSelection()).toEqual(['1']);
    await vi.waitFor(() => expect(status()).toMatch(/Salve ou cancele/));
  });
});

describe('seleção por intervalo no modo remoto', () => {
  const source = vi.fn(async (q: { page: number; size: number }) => {
    const all = makeRows(1000);
    return { rows: all.slice((q.page - 1) * q.size, q.page * q.size), total: 1000 };
  });

  it('cobre só as linhas carregadas e diz quantas faltam', async () => {
    source.mockClear();
    grid = createDataGrid(host, {
      columns,
      source,
      pageSize: 50,
      selectable: true,
      label: 'Pessoas',
    });
    await vi.waitFor(() => expect(row(0)).not.toHaveAttribute('data-loading'));
    box(2).click();
    scrollTo(400);
    await vi.waitFor(() => expect(row(400)).not.toHaveAttribute('data-loading'));
    const onChange = vi.fn();
    host.addEventListener('eds:datagrid-select-change', onChange);
    shiftClick(box(400));
    expect(onChange).toHaveBeenCalledTimes(1);
    const picked = grid.getSelection();
    expect(picked).toContain('3');
    expect(picked).toContain('401');
    // O bloco do meio nunca foi pedido: 1000 linhas no total, nem todas marcadas.
    expect(picked.length).toBeLessThan(399);
    await vi.waitFor(() =>
      expect(status()).toMatch(/\d+ selecionadas; \d+ ainda não carregadas\./),
    );
  });
});
