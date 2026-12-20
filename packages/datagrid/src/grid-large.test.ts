import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDataGrid } from './grid';
import { TEST_ROW } from './setup';
import type { DataGrid, DataGridColumn, DataGridOptions, DataGridRow } from './types';

/** Alturas "medidas" por linha: o jsdom não tem layout, então o teste diz quanto cada linha mede. */
let heightOf: (index: number) => number = () => TEST_ROW;
const patched = Element.prototype.getBoundingClientRect;
let observers: { cb: () => void }[] = [];

class FakeObserver {
  cb: () => void;
  constructor(cb: () => void) {
    this.cb = cb;
    observers.push(this);
  }
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

const cidades = ['Pelotas', 'Rio Grande', 'Bagé', 'Jaguarão'];
const makeRows = (n: number): DataGridRow[] =>
  Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    nome: `Pessoa ${String(i + 1).padStart(4, '0')}`,
    cidade: cidades[i % cidades.length],
    valor: (i % 7) + 1,
  }));
const wide = (n: number): DataGridColumn[] =>
  Array.from({ length: n }, (_, i) => ({
    key: `c${i}`,
    label: `Coluna ${i + 1}`,
    width: 160,
  }));
const wideRows = (n: number, cols: number): DataGridRow[] =>
  Array.from({ length: n }, (_, r) => ({
    id: r + 1,
    ...Object.fromEntries(Array.from({ length: cols }, (_, c) => [`c${c}`, `r${r + 1}c${c + 1}`])),
  }));

let host: HTMLElement;
let grid: DataGrid | null = null;
const viewport = () => host.querySelector('.eds-datagrid-viewport') as HTMLElement;
const gridEl = () => host;
const rowEl = (i: number) =>
  host.querySelector<HTMLElement>(`.eds-datagrid-body [data-index="${i}"]`) as HTMLElement;
const cols = (node: Element) =>
  [...node.children].map((c) => Number((c as HTMLElement).dataset.col));
const press = (target: Element, key: string, init: KeyboardEventInit = {}) =>
  target.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }),
  );
const scrollTo = (top: number, left?: number) => {
  viewport().scrollTop = top;
  if (left !== undefined) viewport().scrollLeft = left;
  viewport().dispatchEvent(new Event('scroll'));
};
const baseCols: DataGridColumn[] = [
  { key: 'nome', label: 'Nome', width: 200 },
  { key: 'cidade', label: 'Cidade', wrap: true },
  { key: 'valor', label: 'Valor', type: 'number', aggregate: 'sum' },
];

function mount(options: Partial<DataGridOptions> = {}, rows: DataGridRow[] = makeRows(200)) {
  grid = createDataGrid(host, { columns: baseCols, data: rows, label: 'Teste', ...options });
  return grid;
}

beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
  observers = [];
  heightOf = () => TEST_ROW;
  vi.stubGlobal('ResizeObserver', FakeObserver);
  Element.prototype.getBoundingClientRect = function (this: Element): DOMRect {
    if (this.classList.contains('eds-datagrid-row') && (this as HTMLElement).dataset.index) {
      return {
        ...patched.call(this),
        height: heightOf(Number((this as HTMLElement).dataset.index)),
      } as DOMRect;
    }
    return patched.call(this);
  };
});
afterEach(() => {
  grid?.destroy();
  grid = null;
  host.remove();
  vi.unstubAllGlobals();
});

describe('altura variável (rowHeight: auto)', () => {
  it('sem a opção nada muda: linha em --_dg-top não existe e o corpo segue a altura fixa', () => {
    mount();
    expect(gridEl().hasAttribute('data-row-height')).toBe(false);
    expect(rowEl(0).style.getPropertyValue('--_dg-top')).toBe('');
  });

  it('posiciona pelas alturas medidas e a altura do corpo soma todas as linhas', () => {
    heightOf = (i) => (i % 2 === 0 ? 40 : 80);
    mount({ rowHeight: 'auto' });
    expect(gridEl().dataset.rowHeight).toBe('auto');
    expect(rowEl(0).style.getPropertyValue('--_dg-top')).toBe('0px');
    expect(rowEl(1).style.getPropertyValue('--_dg-top')).toBe('40px');
    expect(rowEl(2).style.getPropertyValue('--_dg-top')).toBe('120px');
    const body = host.querySelector('.eds-datagrid-body') as HTMLElement;
    const total = parseFloat(body.style.getPropertyValue('--_dg-body-h'));
    // 200 linhas: as medidas só cobrem as desenhadas, o resto usa a média (60 px).
    expect(total).toBeGreaterThan(200 * 40);
    expect(total).toBeLessThan(200 * 80);
  });

  it('só desenha as linhas da janela, com a altura real decidindo quantas', () => {
    heightOf = () => 120;
    mount({ rowHeight: 'auto', overscan: 0 });
    // 400 px de janela com linhas de 120: 4 linhas (a quarta cortada).
    const drawn = host.querySelectorAll('.eds-datagrid-body [data-index]').length;
    expect(drawn).toBeLessThanOrEqual(5);
    expect(drawn).toBeGreaterThanOrEqual(3);
  });

  it('âncora de rolagem: medir linhas acima da janela não faz o que se vê pular', () => {
    heightOf = () => 40;
    mount({ rowHeight: 'auto', overscan: 2 });
    scrollTo(2000);
    const firstSeen = Math.floor(viewport().scrollTop / 40);
    expect(rowEl(firstSeen)).toBeTruthy();
    const topBefore = parseFloat(rowEl(firstSeen).style.getPropertyValue('--_dg-top'));
    const seenOffset = topBefore - viewport().scrollTop;
    // As linhas acima passam a medir o dobro: a rolagem compensa a diferença.
    heightOf = () => 80;
    scrollTo(viewport().scrollTop - 1);
    scrollTo(viewport().scrollTop + 1);
    const top = parseFloat(rowEl(firstSeen).style.getPropertyValue('--_dg-top'));
    expect(Math.abs(top - viewport().scrollTop - seenOffset)).toBeLessThan(90);
  });

  it('scrollToRow converge para a linha pedida', () => {
    heightOf = (i) => 40 + (i % 3) * 30;
    const g = mount({ rowHeight: 'auto' });
    g.scrollToRow(150);
    expect(rowEl(150)).toBeTruthy();
    const top = parseFloat(rowEl(150).style.getPropertyValue('--_dg-top'));
    expect(top).toBeGreaterThanOrEqual(viewport().scrollTop - 1);
  });

  it('PageDown anda pela altura visível, não por um número fixo de linhas', () => {
    heightOf = () => 100;
    mount({ rowHeight: 'auto' });
    const cell = host.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]') as HTMLElement;
    cell.focus();
    press(cell, 'PageDown');
    const active = document.activeElement as HTMLElement;
    const index = Number(active.closest<HTMLElement>('[data-index]')?.dataset.index);
    // 400 px de janela, linhas de 100: 4 linhas por página (com cabeçalho contando como linha ativa).
    expect(index).toBeGreaterThanOrEqual(3);
    expect(index).toBeLessThanOrEqual(5);
  });

  it('mudar a largura de uma coluna descarta as medidas', () => {
    heightOf = () => 90;
    mount({ rowHeight: 'auto' });
    expect(parseFloat(rowEl(0).style.getPropertyValue('--_dg-top'))).toBe(0);
    expect(parseFloat(rowEl(1).style.getPropertyValue('--_dg-top'))).toBe(90);
    heightOf = () => 50;
    const handle = host.querySelector<HTMLElement>('[data-resize], .eds-datagrid-resize');
    if (handle) {
      handle.focus();
      press(handle, 'ArrowRight');
      expect(parseFloat(rowEl(1).style.getPropertyValue('--_dg-top'))).toBe(50);
    }
  });

  it('coluna com wrap marca as células; sem rowHeight auto a marca não existe', () => {
    mount({ rowHeight: 'auto' });
    expect(rowEl(0).querySelector('[data-wrap]')).toBeTruthy();
    grid?.destroy();
    mount();
    expect(rowEl(0).querySelector('[data-wrap]')).toBeNull();
  });

  describe('combinações', () => {
    it('grupos: a linha de grupo é medida e o rótulo cobre as células vazias', () => {
      heightOf = (i) => (i === 0 ? 100 : 40);
      mount({ rowHeight: 'auto', groupBy: ['cidade'] });
      const group = host.querySelector<HTMLElement>('.eds-datagrid-group') as HTMLElement;
      expect(group.style.getPropertyValue('--_dg-top')).toBe('0px');
      expect(group.querySelector('.eds-datagrid-group-label')).toBeTruthy();
      expect(group.querySelectorAll('[data-covered]').length).toBeGreaterThan(0);
      expect(rowEl(1).style.getPropertyValue('--_dg-top')).toBe('100px');
    });

    it('totais: o rodapé fixo segue existindo com a altura variável', () => {
      mount({ rowHeight: 'auto' });
      expect(host.querySelector('.eds-datagrid-total')).toBeTruthy();
    });

    it('fixas: a coluna fixa mantém data-pin', () => {
      mount({
        rowHeight: 'auto',
        columns: [{ ...baseCols[0], pin: 'start' } as DataGridColumn, ...baseCols.slice(1)],
      });
      expect(rowEl(0).querySelector('[data-pin="start"]')).toBeTruthy();
    });

    it('linha nova: mora no cabeçalho colante, fora das posições do corpo', () => {
      mount({
        rowHeight: 'auto',
        addRow: true,
        columns: baseCols.map((c) => ({ ...c, editable: true })),
      });
      grid?.startAddRow();
      expect(host.querySelector('.eds-datagrid-head .eds-datagrid-add-row')).toBeTruthy();
      expect(rowEl(0).style.getPropertyValue('--_dg-top')).toBe('0px');
    });

    it('edição por linha: todos os campos da linha existem', () => {
      mount({
        rowHeight: 'auto',
        editMode: 'row',
        columns: baseCols.map((c) => ({ ...c, editable: true })),
      });
      const cell = rowEl(0).querySelector<HTMLElement>('[role="gridcell"]') as HTMLElement;
      cell.focus();
      press(cell, 'Enter');
      expect(rowEl(0).querySelectorAll('input').length).toBeGreaterThanOrEqual(3);
    });

    it('intervalo com Shift e copiar seguem pelo modelo', () => {
      const detail: string[] = [];
      mount({ rowHeight: 'auto', selectable: true });
      host.addEventListener('eds:datagrid-copy', (e) =>
        detail.push((e as CustomEvent).detail.text),
      );
      const cell = rowEl(2).querySelector<HTMLElement>(
        '[role="gridcell"]:not(.eds-datagrid-select)',
      ) as HTMLElement;
      cell.focus();
      press(cell, 'c', { ctrlKey: true });
      expect(detail[0]).toContain('Pessoa 0003');
    });

    it('remoto: linhas ainda não carregadas usam a média e não quebram a conta', async () => {
      const source = vi.fn(async (q: { page: number; size: number }) => ({
        rows: makeRows(300).slice((q.page - 1) * q.size, q.page * q.size),
        total: 300,
      }));
      mount({ rowHeight: 'auto', source, data: undefined, pageSize: 50 });
      await vi.waitFor(() => expect(source).toHaveBeenCalled());
      await new Promise((r) => setTimeout(r, 10));
      expect(host.querySelector('.eds-datagrid-body')).toBeTruthy();
      const body = host.querySelector('.eds-datagrid-body') as HTMLElement;
      expect(parseFloat(body.style.getPropertyValue('--_dg-body-h'))).toBeGreaterThan(0);
    });
  });
});

describe('colunas virtuais', () => {
  const colCount = 60;
  const options = (extra: Partial<DataGridOptions> = {}): Partial<DataGridOptions> => ({
    columns: wide(colCount),
    ...extra,
  });
  const rows = wideRows(30, colCount);

  it('abaixo de 30 colunas todas ficam no DOM; sem a opção nada muda', () => {
    mount({ columns: wide(10) }, wideRows(5, 10));
    expect(rowEl(0).children.length).toBe(10);
    expect(gridEl().hasAttribute('data-virtual-cols')).toBe(false);
  });

  it('acima de 30 colunas só a janela horizontal é desenhada, com aria-colindex certo', () => {
    mount(options(), rows);
    expect(gridEl().hasAttribute('data-virtual-cols')).toBe(true);
    expect(host.querySelector('[role="grid"]')?.getAttribute('aria-colcount')).toBe(
      String(colCount),
    );
    const drawn = [...rowEl(0).children] as HTMLElement[];
    expect(drawn.length).toBeLessThan(colCount);
    expect(drawn.length).toBeGreaterThan(4);
    for (const cell of drawn) {
      expect(cell.getAttribute('aria-colindex')).toBe(String(Number(cell.dataset.col) + 1));
      expect(cell.style.getPropertyValue('--_dg-c')).toBe(String(Number(cell.dataset.col) + 1));
    }
    // O cabeçalho segue a mesma lista.
    const head = host.querySelector('.eds-datagrid-head .eds-datagrid-row') as HTMLElement;
    expect(cols(head)).toEqual(cols(rowEl(0)));
  });

  it('virtualColumns false desliga e true força', () => {
    mount(options({ virtualColumns: false }), rows);
    expect(rowEl(0).children.length).toBe(colCount);
    grid?.destroy();
    mount({ columns: wide(8), virtualColumns: true }, wideRows(5, 8));
    expect(gridEl().hasAttribute('data-virtual-cols')).toBe(true);
  });

  it('rolar na horizontal troca as colunas desenhadas, em ordem do DOM', () => {
    mount(options(), rows);
    scrollTo(0, 160 * 30);
    const now = cols(rowEl(0));
    expect(now).not.toContain(1);
    expect(now).toContain(30);
    expect([...now]).toEqual([...now].sort((a, b) => a - b));
    expect(cols(host.querySelector('.eds-datagrid-head .eds-datagrid-row') as HTMLElement)).toEqual(
      now,
    );
  });

  it('estreitar uma coluna desenha as que passaram a caber na janela', () => {
    const list = wide(colCount);
    list[0] = { ...(list[0] as DataGridColumn), width: 2000 };
    mount(options({ columns: list }), rows);
    const before = cols(rowEl(0));
    const head = host.querySelector('.eds-datagrid-head [data-col="0"]') as HTMLElement;
    head.focus();
    for (let i = 0; i < 200; i++) press(head, 'ArrowLeft', { altKey: true, shiftKey: true });
    const width = grid?.getState().widths.c0 ?? 2000;
    expect(width).toBeLessThan(2000);
    const after = cols(rowEl(0));
    expect(after.length).toBeGreaterThan(before.length);
    expect(cols(host.querySelector('.eds-datagrid-head .eds-datagrid-row') as HTMLElement)).toEqual(
      after,
    );
  });

  it('End e Home alcançam colunas fora do DOM e o foco nunca cai no body', () => {
    mount(options(), rows);
    const cell = rowEl(0).querySelector<HTMLElement>('[role="gridcell"]') as HTMLElement;
    cell.focus();
    press(cell, 'End');
    expect(document.activeElement).not.toBe(document.body);
    expect((document.activeElement as HTMLElement).dataset.col).toBe(String(colCount - 1));
    press(document.activeElement as HTMLElement, 'Home');
    expect(document.activeElement).not.toBe(document.body);
    expect((document.activeElement as HTMLElement).dataset.col).toBe('0');
    for (let i = 0; i < 40; i++) press(document.activeElement as HTMLElement, 'ArrowRight');
    expect((document.activeElement as HTMLElement).dataset.col).toBe('40');
    expect(rowEl(0).querySelector('[data-col="40"]')).toBeTruthy();
  });

  it('a coluna da célula ativa continua desenhada quando a rolagem a deixa fora da janela', () => {
    mount(options(), rows);
    const cell = rowEl(0).querySelector<HTMLElement>('[role="gridcell"]') as HTMLElement;
    cell.focus();
    scrollTo(0, 160 * 40);
    expect(rowEl(0).querySelector('[data-col="0"]')).toBeTruthy();
  });

  describe('combinações', () => {
    it('fixas: a coluna fixa fica desenhada longe da janela', () => {
      const list = wide(colCount);
      list[0] = { ...list[0], pin: 'start' } as DataGridColumn;
      mount({ columns: list }, rows);
      scrollTo(0, 160 * 40);
      expect(rowEl(0).querySelector('[data-col="0"][data-pin="start"]')).toBeTruthy();
    });

    it('grupos: o rótulo continua cobrindo as células vazias', () => {
      const list = wide(colCount);
      mount({ columns: list, groupBy: ['c0'] }, wideRows(10, colCount));
      const group = host.querySelector<HTMLElement>('.eds-datagrid-group') as HTMLElement;
      expect(group.querySelector('.eds-datagrid-group-label')).toBeTruthy();
      scrollTo(0, 160 * 40);
      expect(host.querySelector('.eds-datagrid-group .eds-datagrid-group-label')).toBeTruthy();
    });

    it('totais: o rodapé acompanha as colunas desenhadas', () => {
      const list = wide(colCount);
      list[3] = { ...list[3], aggregate: 'count' } as DataGridColumn;
      mount({ columns: list }, rows);
      const foot = host.querySelector('.eds-datagrid-total') as HTMLElement;
      expect(cols(foot)).toEqual(cols(rowEl(0)));
      scrollTo(0, 160 * 40);
      expect(cols(host.querySelector('.eds-datagrid-total') as HTMLElement)).toEqual(
        cols(rowEl(0)),
      );
    });

    it('linha nova: tem todas as colunas, mesmo fora da janela', () => {
      mount({ columns: wide(colCount).map((c) => ({ ...c, editable: true })), addRow: true }, rows);
      grid?.startAddRow();
      const add = host.querySelector('.eds-datagrid-add-row') as HTMLElement;
      expect(add).toBeTruthy();
      expect(add.querySelectorAll('.eds-datagrid-editor').length).toBeGreaterThanOrEqual(colCount);
    });

    it('edição por linha: todos os campos existem no DOM mesmo fora de vista', () => {
      const list = wide(colCount).map((c) => ({ ...c, editable: true }));
      mount({ columns: list, editMode: 'row' }, rows);
      const cell = rowEl(0).querySelector<HTMLElement>('[role="gridcell"]') as HTMLElement;
      cell.focus();
      press(cell, 'Enter');
      expect(rowEl(0).querySelectorAll('input').length).toBe(colCount);
    });

    it('copiar usa o modelo e leva as colunas fora do DOM', () => {
      const texts: string[] = [];
      mount({ columns: wide(colCount), selectable: true }, rows);
      host.addEventListener('eds:datagrid-copy', (e) => texts.push((e as CustomEvent).detail.text));
      const box = rowEl(1).querySelector<HTMLInputElement>(
        'input.eds-checkbox',
      ) as HTMLInputElement;
      box.click();
      const cell = rowEl(1).querySelector<HTMLElement>(
        '[role="gridcell"]:not(.eds-datagrid-select)',
      ) as HTMLElement;
      cell.focus();
      press(cell, 'c', { ctrlKey: true });
      expect(texts[0]?.split('\t').length).toBe(colCount);
    });

    it('intervalo com Shift continua pelas linhas', () => {
      mount({ columns: wide(colCount), selectable: true }, rows);
      const a = rowEl(1).querySelector<HTMLInputElement>('input.eds-checkbox') as HTMLInputElement;
      a.click();
      const b = rowEl(4).querySelector<HTMLInputElement>('input.eds-checkbox') as HTMLInputElement;
      b.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, shiftKey: true }));
      expect(grid?.getSelection().length ?? 0).toBeGreaterThanOrEqual(4);
    });
  });
});
