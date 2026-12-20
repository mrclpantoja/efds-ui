import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDataGrid } from './grid';
import type { DataGrid, DataGridColumn, DataGridOptions, DataGridRow } from './types';
import { TEST_ROW, TEST_VIEWPORT } from './setup';

const columns: DataGridColumn[] = [
  { key: 'nome', label: 'Nome', width: 200, editable: true },
  { key: 'cidade', label: 'Cidade' },
  { key: 'valor', label: 'Valor', type: 'number', editable: true },
];
const cidades = ['Pelotas', 'Rio Grande', 'Bagé', 'Jaguarão'];

function makeRows(n: number): DataGridRow[] {
  return Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    nome: `Pessoa ${String(i + 1).padStart(5, '0')}`,
    cidade: cidades[i % cidades.length],
    valor: (i * 7) % 1000,
  }));
}

let host: HTMLElement;
let grid: DataGrid | null = null;

function mount(options: Partial<DataGridOptions> = {}, rows = makeRows(10000)): DataGrid {
  grid = createDataGrid(host, { columns, data: rows, label: 'Pessoas', ...options });
  return grid;
}

const bodyRows = () => host.querySelectorAll<HTMLElement>('.eds-datagrid-body > [role="row"]');
const indexes = () => Array.from(bodyRows(), (r) => Number(r.dataset.index));
const cell = (row: number, col: number) =>
  host.querySelector<HTMLElement>(`[data-index="${row}"] [data-col="${col}"]`);
const header = (col: number) =>
  host.querySelector<HTMLElement>(`.eds-datagrid-head [data-col="${col}"]`) as HTMLElement;
const press = (target: Element, key: string, init: KeyboardEventInit = {}) =>
  target.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }),
  );
const viewport = () => host.querySelector<HTMLElement>('.eds-datagrid-viewport') as HTMLElement;
const text = (row: number, col: number) => cell(row, col)?.textContent;
const scrollTo = (row: number) => {
  const area = viewport();
  area.scrollTop = TEST_ROW * row;
  area.dispatchEvent(new Event('scroll'));
};

beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
});
afterEach(() => {
  grid?.destroy();
  grid = null;
  host.remove();
});

describe('virtualização', () => {
  it('renderiza só a janela de linhas, não as 10.000', () => {
    mount();
    const visible = Math.ceil((TEST_VIEWPORT - TEST_ROW) / TEST_ROW);
    expect(bodyRows().length).toBeLessThanOrEqual(visible + 12);
    expect(bodyRows().length).toBeGreaterThan(5);
    expect(indexes()[0]).toBe(0);
    const grade = host.querySelector('[role="grid"]');
    expect(grade).toHaveAttribute('aria-rowcount', '10001');
    expect(grade).toHaveAttribute('aria-colcount', '3');
  });

  it('troca a janela ao rolar e mantém aria-rowindex', () => {
    mount();
    scrollTo(5000);
    // A linha 0 é a ativa (tab stop) e fica no DOM; o resto é a janela.
    const list = indexes().filter((i) => i > 0);
    expect(list[0]).toBeGreaterThan(4900);
    expect(list.at(-1)).toBeLessThan(5100);
    expect(list.length).toBeLessThan(40);
    const row = bodyRows()[1] as HTMLElement;
    expect(row.getAttribute('aria-rowindex')).toBe(String(Number(row.dataset.index) + 2));
    expect(text(5000, 0)).toBe('Pessoa 05001');
  });

  it('posiciona a linha por custom property e a altura do corpo pela contagem', () => {
    mount();
    const body = host.querySelector<HTMLElement>('.eds-datagrid-body');
    expect(body?.style.getPropertyValue('--_dg-count')).toBe('10000');
    expect(bodyRows()[3]?.style.getPropertyValue('--_dg-row')).toBe('3');
  });

  it('mantém a linha ativa no DOM mesmo rolada para longe', () => {
    mount();
    cell(0, 0)?.focus();
    scrollTo(3000);
    expect(indexes()).toContain(0);
    expect(cell(0, 0)).toHaveAttribute('tabindex', '0');
  });
});

describe('teclado (APG Grid)', () => {
  it('tem um só tab stop e navega por setas, Home, End', () => {
    mount();
    expect(host.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
    cell(0, 0)?.focus();
    press(cell(0, 0) as Element, 'ArrowRight');
    expect(document.activeElement).toBe(cell(0, 1));
    press(document.activeElement as Element, 'ArrowDown');
    expect(document.activeElement).toBe(cell(1, 1));
    press(document.activeElement as Element, 'End');
    expect(document.activeElement).toBe(cell(1, 2));
    press(document.activeElement as Element, 'Home');
    expect(document.activeElement).toBe(cell(1, 0));
    expect(host.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
  });

  it('chega ao cabeçalho com ArrowUp e volta com ArrowDown', () => {
    mount();
    cell(0, 0)?.focus();
    press(cell(0, 0) as Element, 'ArrowUp');
    expect(document.activeElement).toBe(header(0));
    press(header(0), 'ArrowDown');
    expect(document.activeElement).toBe(cell(0, 0));
  });

  it('Ctrl+End vai à última célula, rolando a janela; Ctrl+Home volta ao cabeçalho', () => {
    mount();
    cell(0, 0)?.focus();
    press(cell(0, 0) as Element, 'End', { ctrlKey: true });
    const last = document.activeElement as HTMLElement;
    expect(last.closest('[role="row"]')?.getAttribute('aria-rowindex')).toBe('10001');
    expect(last.getAttribute('aria-colindex')).toBe('3');
    press(last, 'Home', { ctrlKey: true });
    expect(document.activeElement).toBe(header(0));
  });

  it('PageDown anda uma página de linhas', () => {
    mount();
    cell(0, 0)?.focus();
    press(cell(0, 0) as Element, 'PageDown');
    const page = Math.floor((TEST_VIEWPORT - TEST_ROW) / TEST_ROW);
    const row = document.activeElement?.closest('[role="row"]') as HTMLElement;
    expect(row.dataset.index).toBe(String(page));
  });

  it('não sai da grade nas bordas', () => {
    mount({}, makeRows(3));
    cell(0, 0)?.focus();
    press(cell(0, 0) as Element, 'ArrowLeft');
    expect(document.activeElement).toBe(cell(0, 0));
    press(cell(0, 0) as Element, 'End', { ctrlKey: true });
    press(document.activeElement as Element, 'ArrowDown');
    expect(document.activeElement).toBe(cell(2, 2));
  });
});

describe('ordenação e filtro', () => {
  it('Enter no cabeçalho ordena (ciclo) e atualiza aria-sort, status e evento', () => {
    vi.useFakeTimers();
    mount();
    const onSort = vi.fn();
    host.addEventListener('eds:datagrid-sort', (e) => onSort((e as CustomEvent).detail));
    press(header(2), 'Enter');
    expect(header(2)).toHaveAttribute('aria-sort', 'ascending');
    expect(onSort).toHaveBeenCalledWith({ sort: [{ key: 'valor', direction: 'ascending' }] });
    expect(text(0, 2)).toBe('0');
    press(header(2), 'Enter');
    expect(header(2)).toHaveAttribute('aria-sort', 'descending');
    expect(Number(text(0, 2))).toBeGreaterThan(990);
    vi.advanceTimersByTime(100);
    expect(host.querySelector('[role="status"]')?.textContent).toContain(
      'Ordenado por Valor, decrescente',
    );
    press(header(2), 'Enter');
    expect(header(2)).toHaveAttribute('aria-sort', 'none');
    vi.useRealTimers();
  });

  it('Shift+Enter acrescenta critério e mostra a ordem', () => {
    mount();
    press(header(1), 'Enter');
    press(header(2), 'Enter', { shiftKey: true });
    expect(grid?.getState().sort).toEqual([
      { key: 'cidade', direction: 'ascending' },
      { key: 'valor', direction: 'ascending' },
    ]);
    expect(header(2).querySelector('.eds-datagrid-sort-order')?.textContent).toBe('2');
    expect(header(2)).toHaveAttribute('aria-sort', 'none');
    expect(text(0, 1)).toBe('Bagé');
  });

  it('filtro por coluna pelo popup reduz as linhas', () => {
    mount();
    press(header(1), 'ArrowDown', { altKey: true });
    const pop = host.querySelector<HTMLElement>('.eds-datagrid-pop') as HTMLElement;
    expect(pop.hidden).toBe(false);
    const input = pop.querySelector('input') as HTMLInputElement;
    expect(document.activeElement).toBe(pop.querySelector('select'));
    input.value = 'bage';
    pop
      .querySelector('form')
      ?.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    expect(pop.hidden).toBe(true);
    expect(grid?.getState().total).toBe(2500);
    expect(host.querySelector('[role="grid"]')).toHaveAttribute('aria-rowcount', '2501');
    expect(document.activeElement).toBe(header(1).querySelector('.eds-datagrid-filter-btn'));
    expect(header(1).querySelector('.eds-datagrid-filter-btn')).toHaveAttribute('data-active');
  });

  it('filtro de faixa numérica; Esc fecha o popup devolvendo o foco', () => {
    mount();
    press(header(2), 'F4');
    const inputs = host.querySelectorAll<HTMLInputElement>('.eds-datagrid-pop input');
    // Operador padrão do número é "igual a": um campo de valor; De/Até existem, escondidos.
    expect(host.querySelector<HTMLSelectElement>('.eds-datagrid-pop select')?.value).toBe('eq');
    expect(Array.from(inputs).filter((i) => !i.closest('[hidden]'))).toHaveLength(1);
    press(inputs[0] as HTMLElement, 'Escape');
    expect(host.querySelector<HTMLElement>('.eds-datagrid-pop')?.hidden).toBe(true);
    expect(document.activeElement).toBe(header(2));
    grid?.setFilters({ valor: { gte: '990' } });
    expect(grid?.getState().total).toBeGreaterThan(0);
    expect(Number(text(0, 2))).toBeGreaterThanOrEqual(990);
  });

  it('mostra o estado vazio', () => {
    mount();
    grid?.setSearch('xyz-inexistente');
    expect(host.querySelector('.eds-datagrid-overlay')?.textContent).toBe('Nenhum resultado.');
    expect(host.querySelector('.eds-datagrid-body')).toHaveAttribute('data-empty');
  });
});

describe('seleção', () => {
  it('Espaço e o checkbox marcam a linha (aria-selected) e emitem o evento', () => {
    mount({ selectable: true }, makeRows(50));
    const onChange = vi.fn();
    host.addEventListener('eds:datagrid-select-change', (e) => onChange((e as CustomEvent).detail));
    expect(host.querySelector('[role="grid"]')).toHaveAttribute('aria-multiselectable', 'true');
    cell(0, 1)?.focus();
    press(cell(0, 1) as Element, ' ');
    expect(bodyRows()[0]).toHaveAttribute('aria-selected', 'true');
    expect(onChange).toHaveBeenLastCalledWith({
      selected: ['1'],
      count: 1,
      total: 50,
      selection: { scope: 'ids', ids: ['1'], count: 1 },
    });
    const box = bodyRows()[1]?.querySelector('input') as HTMLInputElement;
    box.click();
    expect(grid?.getSelection().sort()).toEqual(['1', '2']);
    const all = host.querySelector<HTMLInputElement>('[data-eds-select-all]') as HTMLInputElement;
    expect(all.indeterminate).toBe(true);
    all.click();
    expect(grid?.getSelection()).toHaveLength(50);
  });

  it('selecionar tudo com busca ativa marca só as linhas filtradas', () => {
    mount({ selectable: true }, makeRows(40));
    const onChange = vi.fn();
    host.addEventListener('eds:datagrid-select-change', (e) => onChange((e as CustomEvent).detail));
    grid?.setSearch('Pelotas');
    const all = host.querySelector<HTMLInputElement>('[data-eds-select-all]') as HTMLInputElement;
    all.click();
    expect(grid?.getSelection()).toHaveLength(10);
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ total: 10 }));
    expect(all.checked).toBe(true);
  });

  it('com seleção antiga fora do filtro, o cabeçalho e o anúncio contam só o visível', () => {
    mount({ selectable: true }, makeRows(40));
    grid?.setSelection(['2']); // Rio Grande
    grid?.setSearch('Pelotas');
    const all = host.querySelector<HTMLInputElement>('[data-eds-select-all]') as HTMLInputElement;
    expect(all.checked).toBe(false);
    expect(all.indeterminate).toBe(false);
    all.click();
    expect(all.checked).toBe(true);
    expect(host.querySelector('.eds-datagrid-count')?.textContent ?? '').toContain(
      '10 selecionadas',
    );
    all.click();
    expect(grid?.getSelection()).toEqual(['2']);
  });

  it('a coluna de seleção desloca aria-colindex dos dados', () => {
    mount({ selectable: true }, makeRows(5));
    expect(cell(0, 1)?.getAttribute('aria-colindex')).toBe('2');
    expect(host.querySelector('[role="grid"]')).toHaveAttribute('aria-colcount', '4');
  });
});

describe('colunas', () => {
  it('Alt+setas redimensiona respeitando o mínimo', () => {
    mount({}, makeRows(3));
    press(header(1), 'ArrowRight', { altKey: true });
    expect(grid?.getState().widths.cidade).toBe(176);
    for (let i = 0; i < 20; i++) press(header(1), 'ArrowLeft', { altKey: true });
    expect(grid?.getState().widths.cidade).toBe(72);
    const cols = host.querySelector<HTMLElement>('.eds-datagrid-grid')?.style;
    expect(cols?.getPropertyValue('--_dg-cols')).toContain('72px');
  });

  it('Ctrl+Shift+seta reordena e a coluna fixa recebe deslocamento', () => {
    mount(
      { columns: [{ ...(columns[0] as DataGridColumn), pin: 'start' }, ...columns.slice(1)] },
      makeRows(3),
    );
    expect(cell(0, 0)).toHaveAttribute('data-pin', 'start');
    expect(cell(0, 0)).toHaveAttribute('data-pin-edge');
    press(header(1), 'ArrowRight', { ctrlKey: true, shiftKey: true });
    expect(grid?.getState().columns).toEqual(['nome', 'valor', 'cidade']);
  });

  it('o painel Colunas oculta e mostra', () => {
    mount({}, makeRows(3));
    (
      host.querySelector(
        '.eds-datagrid-actions button:not(.eds-datagrid-group-btn)',
      ) as HTMLButtonElement
    ).click();
    const boxes = host.querySelectorAll<HTMLInputElement>('.eds-datagrid-pop-list input');
    expect(boxes).toHaveLength(3);
    boxes[1]?.click();
    expect(grid?.getState().columns).toEqual(['nome', 'valor']);
    expect(host.querySelector('[role="grid"]')).toHaveAttribute('aria-colcount', '3');
  });
});

describe('edição na célula', () => {
  it('Enter edita, Enter grava e emite eds:datagrid-edit', () => {
    mount({}, makeRows(5));
    const onEdit = vi.fn();
    host.addEventListener('eds:datagrid-edit', (e) => onEdit((e as CustomEvent).detail));
    cell(1, 0)?.focus();
    press(cell(1, 0) as Element, 'Enter');
    const input = cell(1, 0)?.querySelector('input') as HTMLInputElement;
    expect(input).toHaveAccessibleName('Editar Nome');
    input.value = 'Maria Exemplo';
    press(input, 'Enter');
    expect(text(1, 0)).toBe('Maria Exemplo');
    expect(onEdit).toHaveBeenCalledWith(
      expect.objectContaining({
        rowId: '2',
        key: 'nome',
        value: 'Maria Exemplo',
        previous: 'Pessoa 00002',
      }),
    );
    expect(document.activeElement).toBe(cell(1, 0));
  });

  it('Esc cancela sem alterar nem emitir', () => {
    mount({}, makeRows(5));
    const onEdit = vi.fn();
    host.addEventListener('eds:datagrid-edit', onEdit);
    cell(0, 0)?.focus();
    press(cell(0, 0) as Element, 'F2');
    const input = cell(0, 0)?.querySelector('input') as HTMLInputElement;
    input.value = 'outro';
    press(input, 'Escape');
    expect(text(0, 0)).toBe('Pessoa 00001');
    expect(onEdit).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(cell(0, 0));
  });

  it('valor inválido mantém o editor aberto; preventDefault impede a gravação', () => {
    const validate = (v: unknown) => (typeof v === 'number' && v < 0 ? 'Negativo' : null);
    mount(
      { columns: columns.map((c) => (c.key === 'valor' ? { ...c, validate } : c)) },
      makeRows(5),
    );
    cell(0, 2)?.focus();
    press(cell(0, 2) as Element, 'Enter');
    const input = cell(0, 2)?.querySelector('input') as HTMLInputElement;
    input.value = '-3';
    press(input, 'Enter');
    expect(cell(0, 2)?.querySelector('input')).toHaveAttribute('aria-invalid', 'true');
    input.value = '12,5';
    host.addEventListener('eds:datagrid-edit', (e) => e.preventDefault());
    press(input, 'Enter');
    expect(text(0, 2)).toBe('0');
  });

  it('célula não editável ignora Enter', () => {
    mount({}, makeRows(5));
    cell(0, 1)?.focus();
    press(cell(0, 1) as Element, 'Enter');
    expect(cell(0, 1)?.querySelector('input')).toBeNull();
  });
});

describe('modo remoto', () => {
  it('carrega por blocos conforme a rolagem e mostra linhas pendentes', async () => {
    const calls: number[] = [];
    const source = vi.fn(async (q: { page: number; size: number }) => {
      calls.push(q.page);
      return { rows: makeRows(q.page * q.size).slice((q.page - 1) * q.size), total: 1000 };
    });
    mount({ source, pageSize: 50, data: undefined });
    await vi.waitFor(() => expect(text(0, 0)).toBe('Pessoa 00001'));
    expect(calls).toEqual([1]);
    expect(host.querySelector('[role="grid"]')).toHaveAttribute('aria-rowcount', '1001');
    scrollTo(400);
    expect(bodyRows()[0]).toHaveAttribute('data-loading');
    await vi.waitFor(() => expect(text(400, 0)).toBe('Pessoa 00401'));
    expect(calls).toContain(9);
    expect(calls).not.toContain(2);
  });

  it('ordenar reinicia a consulta, cancela a anterior e envia o critério', async () => {
    const signals: AbortSignal[] = [];
    const queries: string[] = [];
    const source = vi.fn((q: { sort: unknown[] }, signal: AbortSignal) => {
      signals.push(signal);
      queries.push(JSON.stringify(q.sort));
      return new Promise<{ rows: DataGridRow[]; total: number }>((resolve) => {
        if (queries.length > 1) resolve({ rows: makeRows(20), total: 20 });
      });
    });
    mount({ source, pageSize: 20, data: undefined });
    press(header(2), 'Enter');
    expect(signals[0]?.aborted).toBe(true);
    expect(queries[1]).toBe('[{"key":"valor","direction":"ascending"}]');
    await vi.waitFor(() => expect(text(0, 0)).toBe('Pessoa 00001'));
  });

  it('erro mostra a mensagem e "Tentar de novo" refaz o pedido', async () => {
    let fail = true;
    const source = vi.fn(async () => {
      if (fail) throw new Error('falhou');
      return { rows: makeRows(5), total: 5 };
    });
    mount({ source, data: undefined });
    await vi.waitFor(() =>
      expect(host.querySelector('.eds-datagrid-overlay button')).not.toBeNull(),
    );
    expect(host.querySelector('.eds-datagrid-message')?.textContent).toBe(
      'Não foi possível carregar os dados.',
    );
    fail = false;
    (host.querySelector('.eds-datagrid-overlay button') as HTMLButtonElement).click();
    await vi.waitFor(() => expect(text(0, 0)).toBe('Pessoa 00001'));
  });

  it('consulta por URL usa o contrato ?page=&size=&sort=', async () => {
    const urls: string[] = [];
    vi.stubGlobal('fetch', async (url: URL) => {
      urls.push(String(url));
      return { ok: true, json: async () => ({ rows: makeRows(3), total: 3 }) } as Response;
    });
    mount({ source: 'https://exemplo.test/api', pageSize: 3, data: undefined });
    await vi.waitFor(() => expect(text(0, 0)).toBe('Pessoa 00001'));
    press(header(0), 'Enter');
    press(header(2), 'Enter', { shiftKey: true });
    await vi.waitFor(() => expect(urls.length).toBeGreaterThan(1));
    const last = new URL(urls.at(-1) as string);
    expect(last.searchParams.get('size')).toBe('3');
    expect(last.searchParams.get('sort')).toBe('nome,valor');
    vi.unstubAllGlobals();
  });
});

describe('ciclo de vida e formatação', () => {
  it('setData troca as linhas; destroy restaura o elemento', () => {
    host.innerHTML = '<p id="original">dentro</p>';
    mount({}, makeRows(3));
    expect(bodyRows()).toHaveLength(3);
    grid?.setData(makeRows(8));
    expect(bodyRows()).toHaveLength(8);
    grid?.destroy();
    expect(host.querySelector('#original')).not.toBeNull();
    expect(host).not.toHaveClass('eds-datagrid');
    grid = null;
  });

  it('formata moeda, data e percentual pelo locale', () => {
    mount(
      {
        columns: [
          { key: 'v', label: 'Valor', type: 'currency' },
          { key: 'd', label: 'Data', type: 'date' },
          { key: 'p', label: 'Taxa', type: 'percent' },
        ],
      },
      [{ id: 1, v: 1280.5, d: '2026-03-15', p: 12.5 }],
    );
    expect(text(0, 0)?.replace(/\s/g, ' ')).toBe('R$ 1.280,50');
    expect(text(0, 1)).toBe('15/03/2026');
    expect(text(0, 2)).toBe('12,5%');
  });
});

describe('redimensionar: limpeza do arrasto', () => {
  it('destroy no meio do arrasto remove os ouvintes do document', () => {
    const add = vi.spyOn(document, 'addEventListener');
    const remove = vi.spyOn(document, 'removeEventListener');
    mount({}, makeRows(5));
    const handle = header(0).querySelector('.eds-datagrid-resizer') as HTMLElement;
    handle.dispatchEvent(
      new MouseEvent('pointerdown', { bubbles: true, cancelable: true, clientX: 10 }),
    );
    const added = add.mock.calls.filter(
      ([t]) => String(t).startsWith('pointer') && t !== 'pointerdown',
    );
    expect(added.map(([t]) => t).sort()).toEqual(['pointercancel', 'pointermove', 'pointerup']);
    grid?.destroy();
    grid = null;
    for (const [type, fn] of added) {
      expect(remove).toHaveBeenCalledWith(type, fn);
    }
    add.mockRestore();
    remove.mockRestore();
  });
});

describe('copiar (Ctrl/Cmd+C)', () => {
  let written: string[];
  beforeEach(() => {
    written = [];
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn(async (t: string) => void written.push(t)) },
    });
  });
  afterEach(() => {
    Reflect.deleteProperty(navigator, 'clipboard');
  });
  const status = () => host.querySelector('[role="status"]')?.textContent;

  it('sem seleção copia a célula ativa formatada e anuncia', async () => {
    mount({}, makeRows(5));
    cell(1, 2)?.focus();
    const ev = new KeyboardEvent('keydown', {
      key: 'c',
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });
    cell(1, 2)?.dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(true);
    await vi.waitFor(() => expect(written).toEqual(['7']));
    await vi.waitFor(() => expect(status()).toBe('Célula copiada.'));
  });

  it('com seleção copia TSV das linhas marcadas, colunas visíveis na ordem atual', async () => {
    mount({ selectable: true }, makeRows(5));
    grid?.setSelection(['2', '4']);
    cell(0, 1)?.focus();
    press(cell(0, 1) as Element, 'c', { metaKey: true });
    await vi.waitFor(() =>
      expect(written).toEqual(['Pessoa 00002\tRio Grande\t7\nPessoa 00004\tJaguarão\t21']),
    );
    await vi.waitFor(() => expect(status()).toBe('2 linhas copiadas.'));
  });

  it('o evento é cancelável e traz as linhas; o texto pode ser mascarado', async () => {
    mount({ selectable: true }, makeRows(3));
    grid?.setSelection(['1']);
    cell(0, 1)?.focus();
    const seen: unknown[] = [];
    host.addEventListener('eds:datagrid-copy', (e) => {
      const d = (e as CustomEvent).detail;
      seen.push(d);
      d.text = d.text.replace('Pessoa', '***');
    });
    press(cell(0, 1) as Element, 'c', { ctrlKey: true });
    await vi.waitFor(() => expect(written).toEqual(['*** 00001\tPelotas\t0']));
    expect(seen[0]).toMatchObject({ scope: 'selection', columns: ['nome', 'cidade', 'valor'] });
    expect((seen[0] as { rows: unknown[] }).rows).toHaveLength(1);

    host.addEventListener('eds:datagrid-copy', (e) => e.preventDefault());
    written.length = 0;
    press(cell(0, 1) as Element, 'c', { ctrlKey: true });
    await Promise.resolve();
    expect(written).toEqual([]);
  });

  it('não interfere em campo de edição, texto selecionado nem com copy:false', () => {
    mount({}, makeRows(3));
    cell(0, 0)?.focus();
    press(cell(0, 0) as Element, 'Enter');
    const input = cell(0, 0)?.querySelector('input') as HTMLInputElement;
    const ev = new KeyboardEvent('keydown', {
      key: 'c',
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });
    input.dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(false);
    press(input, 'Escape');
    const sel = vi
      .spyOn(window, 'getSelection')
      .mockReturnValue({ toString: () => 'abc' } as Selection);
    const ev2 = new KeyboardEvent('keydown', {
      key: 'c',
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });
    cell(0, 1)?.dispatchEvent(ev2);
    expect(ev2.defaultPrevented).toBe(false);
    sel.mockRestore();
    grid?.destroy();
    mount({ copy: false }, makeRows(3));
    const ev3 = new KeyboardEvent('keydown', {
      key: 'c',
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });
    cell(0, 1)?.dispatchEvent(ev3);
    expect(ev3.defaultPrevented).toBe(false);
  });

  it('sem navigator.clipboard cai no fallback sem lançar erro', async () => {
    Reflect.deleteProperty(navigator, 'clipboard');
    const exec = vi.fn(() => true);
    Object.defineProperty(document, 'execCommand', { configurable: true, value: exec });
    mount({}, makeRows(3));
    cell(0, 1)?.focus();
    press(cell(0, 1) as Element, 'c', { ctrlKey: true });
    await vi.waitFor(() => expect(exec).toHaveBeenCalledWith('copy'));
    Reflect.deleteProperty(document, 'execCommand');
  });
});

describe('posição "Linha X de N"', () => {
  const pos = () => host.querySelector('.eds-datagrid-position');

  it('mostra a linha ativa e o total filtrado; some no cabeçalho', () => {
    mount({}, makeRows(40));
    expect(pos()).toHaveAttribute('aria-hidden', 'true');
    expect(pos()?.textContent).toBe('Linha 1 de 40');
    header(0).focus();
    expect(pos()?.textContent).toBe('');
    cell(0, 0)?.focus();
    press(cell(0, 0) as Element, 'ArrowDown');
    expect(pos()?.textContent).toBe('Linha 2 de 40');
    grid?.setSearch('Pessoa 00001');
    expect(pos()?.textContent).toMatch(/^Linha \d+ de 1$/);
  });

  it('o foco por clique ou Tab também atualiza', () => {
    mount({}, makeRows(40));
    cell(3, 1)?.focus();
    expect(pos()?.textContent).toBe('Linha 4 de 40');
  });

  it('position: false não cria o indicador', () => {
    mount({ position: false }, makeRows(5));
    expect(pos()).toBeNull();
  });
});

describe('nome da caixa de seleção', () => {
  const boxLabel = (i: number) =>
    bodyRows()[i]?.querySelector('input.eds-checkbox')?.getAttribute('aria-label');

  it('padrão: valor da primeira coluna visível; rowLabel tem prioridade', () => {
    mount({ selectable: true }, makeRows(3));
    expect(boxLabel(0)).toBe('Selecionar Pessoa 00001');
    grid?.destroy();
    mount({ selectable: true, rowLabel: (r) => `contrato ${String(r.id)}` }, makeRows(3));
    expect(boxLabel(1)).toBe('Selecionar contrato 2');
  });

  it('rótulo vazio cai no comportamento anterior (posição)', () => {
    mount({ selectable: true, rowLabel: () => '' }, makeRows(3));
    expect(boxLabel(2)).toBe('Selecionar linha 3');
  });

  it('o nome acompanha a ordenação', () => {
    mount({ selectable: true }, makeRows(3));
    press(header(3), 'Enter');
    press(header(3), 'Enter');
    expect(boxLabel(0)).toBe('Selecionar Pessoa 00003');
  });
});

describe('falha de carga remota', () => {
  it('a mensagem é role=alert, montada uma vez, e "Tentar de novo" é botão alcançável', async () => {
    const source = vi.fn(async () => {
      throw new Error('falhou');
    });
    mount({ source, data: undefined });
    await vi.waitFor(() =>
      expect(host.querySelector('.eds-datagrid-overlay button')).not.toBeNull(),
    );
    const alert = host.querySelector('.eds-datagrid-message') as HTMLElement;
    expect(alert).toHaveAttribute('role', 'alert');
    scrollTo(1);
    expect(host.querySelector('.eds-datagrid-message')).toBe(alert);
    const retry = host.querySelector('.eds-datagrid-overlay button') as HTMLButtonElement;
    expect(retry.tabIndex).toBe(0);
    expect(host.querySelector('.eds-datagrid-overlay')).not.toHaveAttribute('hidden');
  });
});

describe('copiar: falha e remoto parcial; foco depois de "Tentar de novo"', () => {
  const status = () => host.querySelector('[role="status"]')?.textContent;

  it('anuncia quando a cópia falha nos dois caminhos', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async () => {
          throw new Error('negado');
        },
      },
    });
    Object.defineProperty(document, 'execCommand', { configurable: true, value: () => false });
    mount({}, makeRows(3));
    cell(0, 1)?.focus();
    press(cell(0, 1) as Element, 'c', { ctrlKey: true });
    await vi.waitFor(() => expect(status()).toBe('Não foi possível copiar.'));
    Reflect.deleteProperty(navigator, 'clipboard');
    Reflect.deleteProperty(document, 'execCommand');
  });

  it('remoto: diz quantas marcadas não estavam carregadas', async () => {
    const written: string[] = [];
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (t: string) => void written.push(t) },
    });
    const source = async () => ({ rows: makeRows(20), total: 100 });
    mount({ source, pageSize: 20, selectable: true, data: undefined });
    await vi.waitFor(() => expect(text(0, 1)).toBe('Pessoa 00001'));
    grid?.setSelection(['1', '2', '90']);
    cell(0, 1)?.focus();
    press(cell(0, 1) as Element, 'c', { ctrlKey: true });
    await vi.waitFor(() => expect(written).toHaveLength(1));
    await vi.waitFor(() => expect(status()).toBe('2 linhas copiadas; 1 ainda não carregadas.'));
    Reflect.deleteProperty(navigator, 'clipboard');
  });

  it('"Tentar de novo" leva o foco ao cabeçalho e devolve a posição quando os dados chegam', async () => {
    let fail = false;
    const source = async (q: { page: number }) => {
      if (fail && q.page > 1) throw new Error('falhou');
      return {
        rows: makeRows(20).map((r, i) => ({ ...r, id: (q.page - 1) * 20 + i + 1 })),
        total: 60,
      };
    };
    mount({ source, pageSize: 20, data: undefined });
    await vi.waitFor(() => expect(text(0, 0)).toBe('Pessoa 00001'));
    fail = true;
    grid?.focusCell(25, 1);
    await vi.waitFor(() =>
      expect(host.querySelector('.eds-datagrid-overlay button')).not.toBeNull(),
    );
    fail = false;
    (host.querySelector('.eds-datagrid-overlay button') as HTMLButtonElement).click();
    expect(document.activeElement).toBe(header(1));
    await vi.waitFor(() => expect(document.activeElement).toBe(cell(25, 1)));
  });
});
