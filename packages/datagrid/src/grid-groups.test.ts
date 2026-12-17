import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDataGrid } from './grid';
import type { DataGrid, DataGridColumn, DataGridOptions, DataGridRow } from './types';

const exported = vi.hoisted(() => ({ data: null as null | { rows: Record<string, unknown>[] } }));
vi.mock('@efds-ui/behavior/export/csv', () => ({
  exportFile: (data: { rows: Record<string, unknown>[] }) => {
    exported.data = data;
    return 'arquivo.csv';
  },
}));

const columns: DataGridColumn[] = [
  { key: 'cidade', label: 'Cidade' },
  { key: 'situacao', label: 'Situação' },
  { key: 'valor', label: 'Valor', type: 'number', aggregate: 'sum' },
];
const data: DataGridRow[] = [
  { id: 1, cidade: 'Pelotas', situacao: 'Pago', valor: 10 },
  { id: 2, cidade: 'Bagé', situacao: 'Aberto', valor: 20 },
  { id: 3, cidade: 'Pelotas', situacao: 'Aberto', valor: 5 },
  { id: 4, cidade: 'Rio Grande', situacao: 'Pago', valor: 1 },
  { id: 5, cidade: 'Bagé', situacao: 'Pago', valor: 4 },
  { id: 6, cidade: 'Pelotas', situacao: 'Aberto', valor: 2 },
];

let host: HTMLElement;
let grid: DataGrid | null = null;

function mount(options: Partial<DataGridOptions> = {}): DataGrid {
  grid = createDataGrid(host, { columns, data, label: 'Cobranças', ...options });
  return grid;
}

const bodyRows = () => host.querySelectorAll<HTMLElement>('.eds-datagrid-body > [role="row"]');
const cell = (row: number, col: number) =>
  host.querySelector<HTMLElement>(`[data-index="${row}"] [data-col="${col}"]`) as HTMLElement;
const header = (col: number) =>
  host.querySelector<HTMLElement>(`.eds-datagrid-head [data-col="${col}"]`) as HTMLElement;
const gridEl = () => host.querySelector('.eds-datagrid-grid') as HTMLElement;
const foot = () => host.querySelector('.eds-datagrid-foot');
const pop = () => host.querySelector('.eds-datagrid-pop') as HTMLElement;
const status = () => host.querySelector('[role="status"]')?.textContent;
const press = (target: Element, key: string, init: KeyboardEventInit = {}) =>
  target.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }),
  );
const choose = (select: HTMLSelectElement, value: string) => {
  select.value = value;
  select.dispatchEvent(new Event('change', { bubbles: true }));
};
const submit = () =>
  pop()
    .querySelector('form')
    ?.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
const conditions = () => pop().querySelectorAll<HTMLElement>('.eds-datagrid-pop-condition');
const valueOf = (cond: Element) => cond.querySelector('input[id$="-v"]') as HTMLInputElement;
const opOf = (cond: Element) => cond.querySelector('select') as HTMLSelectElement;
const buttonByText = (root: ParentNode, text: string) =>
  Array.from(root.querySelectorAll('button')).find((b) => b.textContent === text) as HTMLElement;

beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
});
afterEach(() => {
  grid?.destroy();
  grid = null;
  host.remove();
  vi.restoreAllMocks();
});

describe('agrupamento: markup e acessibilidade', () => {
  it('troca grid por treegrid e descreve níveis, posição e contagens', () => {
    mount({ groupBy: ['situacao'] });
    expect(gridEl()).toHaveAttribute('role', 'treegrid');
    // 2 grupos + 6 linhas + total
    expect(gridEl()).toHaveAttribute('aria-rowcount', '10');
    const group = bodyRows()[0] as HTMLElement;
    expect(group).toHaveClass('eds-datagrid-group');
    expect(group).toHaveAttribute('aria-level', '1');
    expect(group).toHaveAttribute('aria-expanded', 'true');
    expect(group).toHaveAttribute('aria-posinset', '1');
    expect(group).toHaveAttribute('aria-setsize', '2');
    expect(group).toHaveAttribute('aria-rowindex', '2');
    expect(group).toHaveAttribute('data-level', '1');
    expect(group.style.getPropertyValue('--_dg-level')).toBe('0');
    const label = cell(0, 0);
    expect(label).toHaveClass('eds-datagrid-group-label');
    expect(label.querySelector('.eds-datagrid-group-icon svg')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    expect(label.querySelector('.eds-datagrid-group-name')?.textContent).toBe('Situação: Aberto');
    expect(label.querySelector('.eds-datagrid-group-count')?.textContent).toBe('(3)');
    // Subtotal: prefixo oculto com o nome da agregação.
    expect(cell(0, 2).querySelector('.eds-visually-hidden')?.textContent).toBe('Soma: ');
    expect(cell(0, 2).textContent).toContain('27');
    expect(cell(0, 1).textContent).toBe('');
    expect(group).not.toHaveAttribute('aria-selected');
    const row = bodyRows()[1] as HTMLElement;
    expect(row).toHaveAttribute('aria-level', '2');
    expect(row).toHaveAttribute('aria-posinset', '1');
    expect(row).toHaveAttribute('aria-setsize', '3');
    expect(row).toHaveAttribute('aria-rowindex', '3');
    expect(row.style.getPropertyValue('--_dg-level')).toBe('1');
  });

  it('sem grupos nada muda e o papel volta a grid', () => {
    mount();
    expect(gridEl()).toHaveAttribute('role', 'grid');
    expect(bodyRows()[0]).not.toHaveAttribute('aria-level');
    grid?.setGroupBy(['situacao']);
    expect(gridEl()).toHaveAttribute('role', 'treegrid');
    grid?.setGroupBy([]);
    expect(gridEl()).toHaveAttribute('role', 'grid');
    expect(bodyRows()[0]).not.toHaveAttribute('aria-level');
  });

  it('até 3 níveis; excedente ignorado com aviso', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    mount({
      columns: [...columns, { key: 'uf', label: 'UF' }],
      groupBy: ['cidade', 'situacao', 'uf', 'valor'],
    });
    expect(grid?.getState().groupBy).toEqual(['cidade', 'situacao', 'uf']);
    expect(warn).toHaveBeenCalled();
  });

  it('groupsExpanded: false abre tudo fechado', () => {
    mount({ groupBy: ['situacao'], groupsExpanded: false });
    expect(bodyRows()).toHaveLength(2);
    expect(bodyRows()[0]).toHaveAttribute('aria-expanded', 'false');
    expect(grid?.getState().collapsed).toHaveLength(2);
  });

  it('o estado aberto/fechado sobrevive a busca e ordenação', () => {
    mount({ groupBy: ['situacao'] });
    grid?.collapseAll();
    grid?.setSearch('Pelotas');
    grid?.setSort([{ key: 'valor', direction: 'descending' }]);
    expect(bodyRows()).toHaveLength(2);
    expect(grid?.getState().collapsed).toHaveLength(2);
    grid?.expandAll();
    expect(bodyRows().length).toBeGreaterThan(2);
  });

  it('modo remoto ignora o agrupamento com aviso e esconde o botão', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    mount({
      data: undefined,
      source: async () => ({ rows: data, total: data.length }),
      groupBy: ['situacao'],
    });
    await vi.waitFor(() => expect(bodyRows().length).toBeGreaterThan(0));
    expect(warn).toHaveBeenCalled();
    expect(gridEl()).toHaveAttribute('role', 'grid');
    expect(host.querySelector<HTMLElement>('.eds-datagrid-group-btn')?.hidden).toBe(true);
  });
});

describe('agrupamento: teclado e foco', () => {
  it('a contagem é só de linhas de dados, não de grupos', () => {
    mount({ groupBy: ['situacao'] });
    expect(host.querySelector('.eds-datagrid-count')?.textContent).toBe('6 linhas.');
    grid?.collapseAll();
    expect(host.querySelector('.eds-datagrid-count')?.textContent).toBe('6 linhas.');
    grid?.setSearch('Pelotas');
    expect(host.querySelector('.eds-datagrid-count')?.textContent).toBe('3 linhas.');
  });

  it('o tab stop inicial é a primeira linha do corpo, não a linha de total', () => {
    mount({ groupBy: ['situacao'] });
    expect(host.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
    expect(cell(0, 0)).toHaveAttribute('tabindex', '0');
    expect(foot()?.querySelector('[tabindex="0"]')).toBeNull();
    expect(host.querySelector('.eds-datagrid-position')?.textContent).toBe(
      'Grupo Situação: Aberto',
    );
  });

  it('Enter e Espaço na primeira célula do primeiro grupo mantêm o foco nela', () => {
    mount({ groupBy: ['situacao'] });
    cell(0, 0).focus();
    press(cell(0, 0), 'Enter');
    expect(document.activeElement).toBe(cell(0, 0));
    expect(foot()?.contains(document.activeElement)).toBe(false);
    press(cell(0, 0), ' ');
    expect(document.activeElement).toBe(cell(0, 0));
  });

  it('Enter e Espaço alternam em qualquer célula da linha; o foco fica onde estava', () => {
    mount({ groupBy: ['situacao'] });
    const onToggle = vi.fn();
    host.addEventListener('eds:datagrid-group-toggle', (e) => onToggle((e as CustomEvent).detail));
    cell(0, 0).focus();
    press(cell(0, 0), 'Enter');
    expect(cell(0, 0).closest('[role="row"]')).toHaveAttribute('aria-expanded', 'false');
    expect(bodyRows()).toHaveLength(5);
    expect(document.activeElement).toBe(cell(0, 0));
    press(cell(0, 0), ' ');
    expect(bodyRows()).toHaveLength(8);
    expect(onToggle.mock.calls.map((c) => c[0].expanded)).toEqual([false, true]);
    cell(0, 2).focus();
    press(cell(0, 2), 'Enter');
    expect(bodyRows()).toHaveLength(5);
    expect(document.activeElement).toBe(cell(0, 2));
  });

  it('as setas continuam movendo entre células e ↑ chega ao grupo', () => {
    mount({ groupBy: ['situacao'] });
    cell(0, 0).focus();
    press(cell(0, 0), 'ArrowRight');
    expect(document.activeElement).toBe(cell(0, 1));
    expect(cell(0, 0).closest('[role="row"]')).toHaveAttribute('aria-expanded', 'true');
    press(cell(0, 1), 'ArrowDown');
    expect(document.activeElement).toBe(cell(1, 1));
    press(cell(1, 1), 'ArrowUp');
    expect(document.activeElement).toBe(cell(0, 1));
  });

  it('se as filhas fecham com o foco nelas, o foco vai ao grupo pai na mesma coluna', () => {
    mount({ groupBy: ['situacao'] });
    cell(2, 1).focus();
    grid?.collapseAll();
    expect(document.activeElement).toBe(cell(0, 1));
    expect(document.activeElement?.closest('[role="row"]')).toHaveClass('eds-datagrid-group');
  });

  it('o foco acompanha a linha quando o agrupamento muda', () => {
    mount();
    cell(1, 0).focus();
    grid?.setGroupBy(['situacao']);
    const active = document.activeElement as HTMLElement;
    expect(active.closest('[role="row"]')).not.toHaveClass('eds-datagrid-group');
    expect(active.textContent).toBe('Bagé');
  });

  it('anuncia abertura e fechamento com o rótulo e a contagem', async () => {
    mount({ groupBy: ['situacao'] });
    cell(0, 0).focus();
    press(cell(0, 0), 'Enter');
    await vi.waitFor(() => expect(status()).toBe('Grupo Situação: Aberto, fechado.'));
    press(cell(0, 0), 'Enter');
    await vi.waitFor(() => expect(status()).toBe('Grupo Situação: Aberto, aberto. 3 linhas.'));
  });

  it('clique em qualquer célula da linha de grupo alterna', () => {
    mount({ groupBy: ['situacao'] });
    cell(0, 1).click();
    expect(bodyRows()).toHaveLength(5);
  });

  it('a posição mostra "Grupo …" na linha de grupo e conta só linhas de dados', () => {
    mount({ groupBy: ['situacao'] });
    cell(0, 0).focus();
    expect(host.querySelector('.eds-datagrid-position')?.textContent).toBe(
      'Grupo Situação: Aberto',
    );
    cell(1, 0).focus();
    expect(host.querySelector('.eds-datagrid-position')?.textContent).toBe('Linha 1 de 6');
  });
});

describe('agrupamento: popover', () => {
  const open = () => (host.querySelector('.eds-datagrid-group-btn') as HTMLButtonElement).click();

  it('níveis em cascata; aplicar, anunciar e devolver o foco ao botão', async () => {
    mount();
    open();
    const selects = pop().querySelectorAll('select');
    expect(selects).toHaveLength(3);
    expect(document.activeElement).toBe(selects[0]);
    expect(selects[1]?.disabled).toBe(true);
    choose(selects[0] as HTMLSelectElement, 'situacao');
    expect(selects[1]?.disabled).toBe(false);
    const level2 = Array.from(selects[1]?.options ?? []).map((o) => o.value);
    expect(level2).not.toContain('situacao');
    choose(selects[1] as HTMLSelectElement, 'cidade');
    submit();
    expect(pop().hidden).toBe(true);
    expect(grid?.getState().groupBy).toEqual(['situacao', 'cidade']);
    expect(document.activeElement).toBe(host.querySelector('.eds-datagrid-group-btn'));
    await vi.waitFor(() => expect(status()).toBe('Agrupado por Situação e Cidade. 2 grupos.'));
  });

  it('sem linhas na vista anuncia "Nenhum grupo"', async () => {
    mount({ data: [] });
    open();
    const selects = pop().querySelectorAll('select');
    choose(selects[0] as HTMLSelectElement, 'situacao');
    submit();
    await vi.waitFor(() => expect(status()).toBe('Agrupado por Situação. Nenhum grupo.'));
  });

  it('Remover agrupamento fecha, anuncia e devolve o foco', async () => {
    mount({ groupBy: ['situacao'] });
    open();
    const selects = pop().querySelectorAll('select');
    expect(selects[0]?.value).toBe('situacao');
    (buttonByText(pop(), 'Remover agrupamento') as HTMLButtonElement).click();
    expect(pop().hidden).toBe(true);
    expect(grid?.getState().groupBy).toEqual([]);
    expect(document.activeElement).toBe(host.querySelector('.eds-datagrid-group-btn'));
    await vi.waitFor(() => expect(status()).toBe('Agrupamento removido.'));
  });

  it('Expandir e Recolher tudo agem na hora, sem fechar nem desabilitar', async () => {
    mount({ groupBy: ['situacao'] });
    open();
    const collapse = buttonByText(pop(), 'Recolher tudo');
    collapse.click();
    expect(pop().hidden).toBe(false);
    expect(bodyRows()).toHaveLength(2);
    expect(collapse).not.toBeDisabled();
    await vi.waitFor(() => expect(status()).toBe('Grupos fechados.'));
    buttonByText(pop(), 'Expandir tudo').click();
    await vi.waitFor(() => expect(status()).toBe('Grupos abertos.'));
    expect(bodyRows()).toHaveLength(8);
  });

  it('sem agrupamento, os botões usam aria-disabled (não disabled)', () => {
    mount();
    open();
    const expand = buttonByText(pop(), 'Expandir tudo');
    expect(expand).toHaveAttribute('aria-disabled', 'true');
    expect(expand).not.toBeDisabled();
  });

  it('Esc fecha sem aplicar e devolve o foco', () => {
    mount();
    open();
    choose(pop().querySelector('select') as HTMLSelectElement, 'cidade');
    press(pop().querySelector('select') as Element, 'Escape');
    expect(pop().hidden).toBe(true);
    expect(grid?.getState().groupBy).toEqual([]);
    expect(document.activeElement).toBe(host.querySelector('.eds-datagrid-group-btn'));
  });

  it('colunas com groupable: false não aparecem; sem nenhuma, o botão some', () => {
    mount({ columns: columns.map((c) => ({ ...c, groupable: false })) });
    expect(host.querySelector<HTMLElement>('.eds-datagrid-group-btn')?.hidden).toBe(true);
  });

  it('emite eds:datagrid-group ao aplicar pelo popover (a API fica quieta)', () => {
    mount();
    const onGroup = vi.fn();
    host.addEventListener('eds:datagrid-group', (e) => onGroup((e as CustomEvent).detail));
    grid?.setGroupBy(['situacao']);
    expect(onGroup).not.toHaveBeenCalled();
    open();
    choose(pop().querySelector('select') as HTMLSelectElement, 'cidade');
    submit();
    expect(onGroup).toHaveBeenCalledWith({ groupBy: ['cidade'] });
  });
});

describe('agrupamento: rótulo cobre as células vazias', () => {
  const group = () => bodyRows()[0] as HTMLElement;
  const col = (el: Element, name: string) => (el as HTMLElement).style.getPropertyValue(name);

  it('cobre as vazias até a primeira com subtotal e grava as colunas de grade', () => {
    mount({ groupBy: ['situacao'] });
    const label = cell(0, 0);
    expect(col(label, '--_dg-col')).toBe('1');
    expect(col(label, '--_dg-span')).toBe('2');
    expect(cell(0, 1)).toHaveAttribute('data-covered');
    expect(col(cell(0, 1), '--_dg-col')).toBe('2');
    expect(cell(0, 2)).not.toHaveAttribute('data-covered');
    // As cobertas seguem no DOM e na navegação por setas.
    cell(0, 0).focus();
    press(cell(0, 0), 'ArrowRight');
    expect(document.activeElement).toBe(cell(0, 1));
    expect(group().children).toHaveLength(3);
  });

  it('conta a coluna de seleção', () => {
    mount({ groupBy: ['situacao'], selectable: true });
    const label = cell(0, 1);
    expect(col(label, '--_dg-col')).toBe('2');
    expect(col(label, '--_dg-span')).toBe('2');
    expect(col(cell(0, 2), '--_dg-col')).toBe('3');
  });

  it('recalcula ao ocultar a coluna com subtotal e ao reagrupar', () => {
    mount({ groupBy: ['situacao'] });
    (
      host.querySelector('.eds-datagrid-actions button:not(.eds-datagrid-group-btn)') as HTMLElement
    ).click();
    const boxes = host.querySelectorAll<HTMLInputElement>('.eds-datagrid-pop-list input');
    boxes[2]?.click();
    expect(col(cell(0, 0), '--_dg-span')).toBe('2');
    boxes[2]?.click();
    expect(col(cell(0, 0), '--_dg-span')).toBe('2');
    boxes[0]?.click();
    expect(col(cell(0, 0), '--_dg-span')).toBe('1');
    grid?.setGroupBy(['cidade']);
    expect(col(cell(0, 0), '--_dg-col')).toBe('1');
  });

  it('não cobre célula com estado de fixação diferente', () => {
    mount({
      groupBy: ['cidade'],
      columns: columns.map((c) => (c.key === 'cidade' ? { ...c, pin: 'start' as const } : c)),
    });
    expect(col(cell(0, 0), '--_dg-span')).toBe('1');
    expect(cell(0, 1)).not.toHaveAttribute('data-covered');
  });
});

describe('totais', () => {
  it('linha de total fixa no fim: índice, rótulo, soma com prefixo oculto e navegável', () => {
    mount({ columns: columns.map((c) => (c.key === 'cidade' ? { ...c, editable: true } : c)) });
    const total = foot();
    expect(total).not.toBeNull();
    expect(total?.parentElement).toBe(gridEl());
    expect(total?.previousElementSibling).toHaveClass('eds-datagrid-body');
    expect(gridEl()).toHaveAttribute('aria-rowcount', '8');
    const row = total?.querySelector('.eds-datagrid-total') as HTMLElement;
    expect(row).toHaveAttribute('aria-rowindex', '8');
    expect(row.children[0]?.textContent).toBe('Total');
    expect(row.children[2]?.querySelector('.eds-visually-hidden')?.textContent).toBe(
      'Total, soma: ',
    );
    expect(row.children[2]?.textContent).toContain('42');
    expect(row.children[0]).toHaveAttribute('aria-readonly', 'true');
    // ↓ da última linha chega nela; Enter não edita.
    cell(5, 0).focus();
    press(cell(5, 0), 'ArrowDown');
    expect(document.activeElement).toBe(row.children[0]);
    press(row.children[0] as Element, 'Enter');
    expect(row.querySelector('input')).toBeNull();
    press(row.children[0] as Element, 'ArrowDown');
    expect(document.activeElement).toBe(row.children[0]);
    cell(0, 0).focus();
    press(cell(0, 0), 'End', { ctrlKey: true });
    expect(document.activeElement).toBe(row.children[2]);
  });

  it('totais acompanham busca e filtro; sem linhas, a linha de total some', () => {
    mount();
    grid?.setSearch('Pelotas');
    expect(foot()?.textContent).toContain('17');
    expect(gridEl()).toHaveAttribute('aria-rowcount', '5');
    grid?.setSearch('inexistente-xyz');
    expect(foot()).toBeNull();
    grid?.setSearch('');
    expect(foot()).not.toBeNull();
  });

  it('totals: false e sem aggregate não têm linha de total', () => {
    mount({ totals: false });
    expect(foot()).toBeNull();
    grid?.destroy();
    mount({ columns: columns.map((c) => ({ ...c, aggregate: undefined })) });
    expect(foot()).toBeNull();
  });

  it('primeira coluna agregada: o "Total" vai como prefixo oculto da própria célula', () => {
    mount({ columns: [{ key: 'valor', label: 'Valor', type: 'number', aggregate: 'sum' }] });
    const first = foot()?.querySelector('.eds-datagrid-total')?.children[0] as HTMLElement;
    expect(first.querySelector('.eds-visually-hidden')?.textContent).toBe('Total, soma: ');
  });

  it('remoto: mostra page.totals do servidor e nada somado sem eles', async () => {
    mount({
      data: undefined,
      source: async () => ({ rows: data, total: 6, totals: { valor: 999 } }),
    });
    await vi.waitFor(() => expect(foot()).not.toBeNull());
    expect(foot()?.textContent).toContain('999');
    expect(gridEl()).toHaveAttribute('aria-rowcount', '8');
    grid?.destroy();
    mount({ data: undefined, source: async () => ({ rows: data, total: 6 }) });
    await vi.waitFor(() => expect(bodyRows().length).toBeGreaterThan(0));
    expect(foot()).toBeNull();
  });

  it('exportação acrescenta a linha de total; exportTotals: false e JSON não', async () => {
    mount({ exportFormats: ['csv'] });
    await grid?.export('csv');
    expect(exported.data?.rows).toHaveLength(7);
    expect(exported.data?.rows.at(-1)).toEqual({ cidade: 'Total', valor: 42 });
    grid?.destroy();
    exported.data = null;
    mount({ exportTotals: false });
    await grid?.export('csv');
    expect((exported as { data: { rows: unknown[] } | null }).data?.rows).toHaveLength(6);
  });

  it('agrupado, a exportação leva só as linhas de dados (e o total)', async () => {
    mount({ groupBy: ['situacao'] });
    await grid?.export('csv');
    expect(exported.data?.rows).toHaveLength(7);
  });
});

describe('filtros: chips', () => {
  const filtered = {
    valor: { op: 'gt', value: '5' },
    cidade: { op: 'startsWith', value: 'Pel' },
  } as const;

  it('um chip por coluna, com nome acessível de remoção, e "Limpar filtros" fora do ul', () => {
    mount();
    grid?.setFilters({ ...filtered });
    const bar = host.querySelector('.eds-datagrid-filters') as HTMLElement;
    expect(bar).toHaveAttribute('role', 'group');
    expect(bar).toHaveAttribute('aria-label', 'Filtros ativos');
    const chips = bar.querySelectorAll('ul > li > .eds-chip');
    expect(Array.from(chips, (c) => c.textContent)).toEqual([
      'Cidade: começa com Pel',
      'Valor: maior que 5',
    ]);
    const remove = chips[1]?.querySelector('button') as HTMLElement;
    expect(remove).toHaveAttribute('aria-label', 'Remover filtro de Valor');
    expect(remove.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(bar.lastElementChild?.tagName).toBe('BUTTON');
    expect(bar.lastElementChild?.textContent).toBe('Limpar filtros');
    expect(header(2).querySelector('.eds-datagrid-filter-btn')).toHaveAttribute(
      'aria-label',
      'Filtrar Valor. Ativo: maior que 5',
    );
  });

  it('remover um chip foca o do lado; anuncia e filtra', async () => {
    mount();
    grid?.setFilters({ ...filtered });
    const first = host.querySelector('.eds-datagrid-chip-remove[data-key="cidade"]') as HTMLElement;
    first.click();
    expect(document.activeElement).toBe(
      host.querySelector('.eds-datagrid-chip-remove[data-key="valor"]'),
    );
    expect(grid?.getState().filters).toEqual({ valor: filtered.valor });
    await vi.waitFor(() => expect(status()).toBe('Filtro de Cidade removido. 2 linhas.'));
  });

  it('remover o último chip foca o botão de filtro do cabeçalho; sem chips a faixa some', () => {
    mount();
    grid?.setFilters({ valor: filtered.valor });
    (host.querySelector('.eds-datagrid-chip-remove') as HTMLElement).click();
    expect(document.activeElement).toBe(header(2).querySelector('.eds-datagrid-filter-btn'));
    expect(host.querySelector('.eds-datagrid-filters')).toBeNull();
  });

  it('Limpar filtros foca o filtro da primeira coluna filtrada e anuncia', async () => {
    mount();
    grid?.setFilters({ ...filtered });
    buttonByText(
      host.querySelector('.eds-datagrid-filters') as HTMLElement,
      'Limpar filtros',
    ).click();
    expect(grid?.getState().filters).toEqual({});
    expect(document.activeElement).toBe(header(0).querySelector('.eds-datagrid-filter-btn'));
    await vi.waitFor(() => expect(status()).toBe('Filtros removidos. 6 linhas.'));
  });

  it('coluna oculta: o foco vai à célula ativa, nunca ao body', () => {
    mount({ columns: columns.map((c) => (c.key === 'valor' ? { ...c, hidden: true } : c)) });
    grid?.setFilters({ valor: filtered.valor });
    (host.querySelector('.eds-datagrid-chip-remove') as HTMLElement).click();
    expect(document.activeElement).not.toBe(document.body);
    expect(host.contains(document.activeElement)).toBe(true);
  });

  it('filterChips: false não mostra a faixa', () => {
    mount({ filterChips: false });
    grid?.setFilters({ valor: filtered.valor });
    expect(host.querySelector('.eds-datagrid-filters')).toBeNull();
  });
});

describe('filtros: popover com operadores', () => {
  const openValor = () => press(header(2), 'F4');

  it('abre com o operador padrão do tipo e foco nele; E/OU só com duas condições', () => {
    mount();
    openValor();
    expect(document.activeElement).toBe(opOf(conditions()[0] as Element));
    expect(opOf(conditions()[0] as Element).value).toBe('eq');
    expect(pop().querySelector('.eds-datagrid-pop-logic')).toBeNull();
    expect(conditions()[0]).toHaveAttribute('aria-label', 'Condição 1');
    expect(conditions()[0]?.querySelector('button')).toBeNull();
  });

  it('between mostra De e Até; empty esconde o valor; trocar preserva o valor', () => {
    mount();
    openValor();
    const cond = conditions()[0] as HTMLElement;
    valueOf(cond).value = '10';
    choose(opOf(cond), 'between');
    const from = cond.querySelector('input[id$="-from"]') as HTMLInputElement;
    expect(from.value).toBe('10');
    expect(from.closest('[hidden]')).toBeNull();
    expect(from.labels?.[0]?.textContent).toBe('De');
    expect(
      (cond.querySelector('input[id$="-to"]') as HTMLInputElement).labels?.[0]?.textContent,
    ).toBe('Até');
    choose(opOf(cond), 'empty');
    expect(valueOf(cond).closest('[hidden]')).not.toBeNull();
    expect(document.activeElement).toBe(opOf(cond));
  });

  it('uma condição segue o formato antigo quando existe (contém, faixa)', () => {
    mount();
    openValor();
    const cond = conditions()[0] as HTMLElement;
    choose(opOf(cond), 'between');
    (cond.querySelector('input[id$="-from"]') as HTMLInputElement).value = '5';
    (cond.querySelector('input[id$="-to"]') as HTMLInputElement).value = '20';
    submit();
    expect(grid?.getState().filters.valor).toEqual({ gte: '5', lte: '20' });
    press(header(0), 'F4');
    valueOf(conditions()[0] as Element).value = 'pel';
    submit();
    expect(grid?.getState().filters.cidade).toBe('pel');
  });

  it('duas condições: adicionar foca o operador da 2, o botão some e há ligação E/OU', async () => {
    mount();
    openValor();
    const first = conditions()[0] as HTMLElement;
    choose(opOf(first), 'gt');
    valueOf(first).value = '4';
    buttonByText(pop(), 'Adicionar condição').click();
    expect(conditions()).toHaveLength(2);
    const second = conditions()[1] as HTMLElement;
    expect(document.activeElement).toBe(opOf(second));
    expect(second).toHaveAttribute('aria-label', 'Condição 2');
    expect(buttonByText(pop(), 'Adicionar condição')).toBeUndefined();
    expect(pop().querySelector('legend')?.textContent).toBe('Ligação entre as condições');
    expect(pop().querySelector('.eds-datagrid-pop-logic')?.textContent).toContain('Todas (E)');
    expect(pop().querySelector('.eds-datagrid-pop-logic')?.textContent).toContain('Qualquer (OU)');
    expect(buttonByText(pop(), 'Remover condição 1')).toBeDefined();
    expect(buttonByText(pop(), 'Remover condição 2')).toBeDefined();
    // ordem do DOM = ordem visual
    const order = Array.from(pop().querySelector('form')?.children ?? []).map((n) => n.className);
    expect(order.indexOf('eds-datagrid-pop-logic')).toBe(
      order.indexOf('eds-datagrid-pop-condition') + 1,
    );
    await vi.waitFor(() => expect(status()).toBe('Condição 2 adicionada.'));
    choose(opOf(second), 'lt');
    valueOf(second).value = '15';
    (pop().querySelector('input[value="or"]') as HTMLInputElement).click();
    submit();
    expect(grid?.getState().filters.valor).toEqual({
      logic: 'or',
      conditions: [
        { op: 'gt', value: '4' },
        { op: 'lt', value: '15' },
      ],
    });
    // 'gt 4 ou lt 15' deixa todas passarem
    expect(grid?.getState().total).toBe(6);
    expect(document.activeElement).toBe(header(2).querySelector('.eds-datagrid-filter-btn'));
    await vi.waitFor(() =>
      expect(status()).toBe('Filtro em Valor: maior que 4 ou menor que 15. 6 linhas.'),
    );
  });

  it('remover a condição 2 foca "Adicionar condição"; remover a 1 foca o operador da que subiu', async () => {
    mount();
    grid?.setFilters({
      valor: {
        logic: 'and',
        conditions: [
          { op: 'gt', value: '1' },
          { op: 'lt', value: '30' },
        ],
      },
    });
    openValor();
    expect(conditions()).toHaveLength(2);
    buttonByText(pop(), 'Remover condição 2').click();
    expect(document.activeElement).toBe(buttonByText(pop(), 'Adicionar condição'));
    expect(pop().querySelector('.eds-datagrid-pop-logic')).toBeNull();
    await vi.waitFor(() => expect(status()).toBe('Condição removida.'));
    buttonByText(pop(), 'Adicionar condição').click();
    choose(opOf(conditions()[1] as Element), 'lt');
    buttonByText(pop(), 'Remover condição 1').click();
    expect(conditions()).toHaveLength(1);
    expect(document.activeElement).toBe(opOf(conditions()[0] as Element));
    expect(conditions()[0]).toHaveAttribute('aria-label', 'Condição 1');
  });

  it('erros: valor faltando com duas condições, número ilegível e limites', () => {
    mount();
    openValor();
    const first = conditions()[0] as HTMLElement;
    choose(opOf(first), 'gt');
    valueOf(first).value = 'abc';
    submit();
    let error = pop().querySelector('p.eds-error');
    expect(error?.textContent).toBe('Informe um número.');
    expect(valueOf(first)).toHaveAttribute('aria-invalid', 'true');
    expect(valueOf(first).getAttribute('aria-describedby')).toBe(error?.id);
    expect(error?.closest('.eds-datagrid-pop-field')).not.toBeNull();
    expect(document.activeElement).toBe(valueOf(first));
    expect(grid?.getState().filters).toEqual({});
    valueOf(first).value = '3';
    buttonByText(pop(), 'Adicionar condição').click();
    submit();
    error = pop().querySelector('p.eds-error');
    expect(error?.textContent).toBe('Condição 2: Informe um valor ou remova a condição.');
    expect(document.activeElement).toBe(valueOf(conditions()[1] as Element));
    expect(pop().querySelectorAll('p.eds-error')).toHaveLength(1);
    buttonByText(pop(), 'Remover condição 2').click();
    expect(pop().querySelector('p.eds-error')).toBeNull();
    choose(opOf(conditions()[0] as Element), 'between');
    const from = conditions()[0]?.querySelector('input[id$="-from"]') as HTMLInputElement;
    const to = conditions()[0]?.querySelector('input[id$="-to"]') as HTMLInputElement;
    from.value = '5';
    to.value = '';
    submit();
    expect(pop().querySelector('p.eds-error')?.textContent).toBe('Informe os dois limites.');
    to.value = '2';
    submit();
    expect(pop().querySelector('p.eds-error')?.textContent).toBe(
      'O limite inicial deve ser menor ou igual ao final.',
    );
    expect(pop().querySelectorAll('p.eds-error')).toHaveLength(1);
  });

  it('uma condição sem valor equivale a Limpar', () => {
    mount();
    grid?.setFilters({ valor: { op: 'gt', value: '3' } });
    openValor();
    valueOf(conditions()[0] as Element).value = '';
    submit();
    expect(grid?.getState().filters).toEqual({});
  });

  it('Enter em select, rádio e caixa não aplica; em campo de texto aplica', () => {
    mount();
    openValor();
    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    opOf(conditions()[0] as Element).dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    const typed = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    valueOf(conditions()[0] as Element).dispatchEvent(typed);
    expect(typed.defaultPrevented).toBe(false);
  });

  it('coluna com opções: fieldset com legenda, caixas, in/notIn', () => {
    mount({
      columns: columns.map((c) =>
        c.key === 'situacao'
          ? {
              ...c,
              options: [
                { value: 'Pago', label: 'Pago' },
                { value: 'Aberto', label: 'Aberto' },
              ],
            }
          : c,
      ),
    });
    press(header(1), 'F4');
    const cond = conditions()[0] as HTMLElement;
    expect(opOf(cond).value).toBe('in');
    const box = cond.querySelector('fieldset') as HTMLElement;
    expect(box.querySelector('legend')?.textContent).toBe('Situação');
    (box.querySelector('input[value="Pago"]') as HTMLInputElement).click();
    submit();
    expect(grid?.getState().filters.situacao).toEqual(['Pago']);
    expect(grid?.getState().total).toBe(3);
  });

  it('o filtro com operadores filtra de verdade (vazio, E, notIn)', () => {
    mount();
    grid?.setFilters({
      cidade: { op: 'notEmpty' },
      valor: {
        logic: 'and',
        conditions: [
          { op: 'gte', value: '4' },
          { op: 'lt', value: '20' },
        ],
      },
    });
    expect(grid?.getState().total).toBe(3);
  });
});

describe('revisão de UX: ARIA, foco e falas', () => {
  it('grade editável: células de grupo e de total levam aria-readonly', () => {
    mount({
      groupBy: ['situacao'],
      columns: columns.map((c) => (c.key === 'cidade' ? { ...c, editable: true } : c)),
    });
    const groupCells = host.querySelectorAll('.eds-datagrid-group [role="gridcell"]');
    expect(groupCells.length).toBeGreaterThan(0);
    for (const c of groupCells) expect(c).toHaveAttribute('aria-readonly', 'true');
    for (const c of foot()?.querySelectorAll('[role="gridcell"]') ?? [])
      expect(c).toHaveAttribute('aria-readonly', 'true');
  });

  it('grade sem edição não marca aria-readonly nas linhas de grupo', () => {
    mount({ groupBy: ['situacao'] });
    expect(host.querySelector('.eds-datagrid-group [aria-readonly]')).toBeNull();
  });

  it('Esc no filtro aberto pelo botão devolve o foco ao botão; pelo teclado, à célula', () => {
    mount();
    const button = header(2).querySelector('.eds-datagrid-filter-btn') as HTMLElement;
    button.click();
    expect(button).toHaveAttribute('aria-expanded', 'true');
    press(pop().querySelector('select') as Element, 'Escape');
    expect(pop().hidden).toBe(true);
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(document.activeElement).toBe(button);
  });

  it('erro com o foco já no campo inválido vai também à região de fala', async () => {
    mount();
    press(header(2), 'F4');
    const first = conditions()[0] as HTMLElement;
    choose(opOf(first), 'gt');
    valueOf(first).value = 'abc';
    valueOf(first).focus();
    submit();
    expect(document.activeElement).toBe(valueOf(first));
    await vi.waitFor(() => expect(status()).toBe('Informe um número.'));
  });

  it('agrupa o valor vazio por último também na ordenação decrescente', () => {
    mount({
      groupBy: ['situacao'],
      data: [...data, { id: 7, cidade: 'Jaguarão', situacao: '', valor: 3 }],
    });
    grid?.setSort([{ key: 'situacao', direction: 'descending' }]);
    const labels = Array.from(
      host.querySelectorAll('.eds-datagrid-group .eds-datagrid-group-name'),
      (n) => n.textContent,
    );
    expect(labels).toEqual(['Situação: Pago', 'Situação: Aberto', 'Situação: (vazio)']);
  });

  it('busca com o foco numa linha de dados do grupo mantém o foco na grade', async () => {
    mount({ groupBy: ['situacao'] });
    cell(1, 0).focus();
    grid?.setSearch('Bagé');
    expect(host.contains(document.activeElement)).toBe(true);
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement?.textContent).toBe('Bagé');
  });

  it('Ctrl+End chega ao total e ↑ volta à última linha de dados', () => {
    mount({ groupBy: ['situacao'] });
    cell(0, 0).focus();
    press(cell(0, 0), 'End', { ctrlKey: true });
    const total = foot()?.querySelector('[data-col="2"]') as HTMLElement;
    expect(document.activeElement).toBe(total);
    press(total, 'ArrowUp');
    expect(document.activeElement).not.toBe(total);
    expect(document.activeElement?.closest('.eds-datagrid-body')).not.toBeNull();
  });
});

describe('correções da revisão', () => {
  it('editar a coluna agrupada para um grupo fechado leva o foco a esse grupo', () => {
    mount({
      groupBy: ['situacao'],
      groupsExpanded: false,
      columns: columns.map((c) => (c.key === 'situacao' ? { ...c, editable: true } : c)),
    });
    cell(0, 0).focus();
    press(cell(0, 0), 'Enter'); // abre "Aberto"
    expect(bodyRows()).toHaveLength(5);
    cell(1, 1).focus();
    press(cell(1, 1), 'Enter');
    const input = cell(1, 1).querySelector('input') as HTMLInputElement;
    input.value = 'Pago';
    press(input, 'Enter');
    const focused = document.activeElement?.closest('[role="row"]');
    expect(focused).toHaveClass('eds-datagrid-group');
    expect(focused?.textContent).toContain('Pago');
  });

  it('popover mantém as condições além das 2 exibidas e avisa', () => {
    const third = { op: 'contains', value: 'x' } as const;
    mount();
    grid?.setFilters({
      cidade: {
        logic: 'or',
        conditions: [{ op: 'contains', value: 'Pel' }, { op: 'contains', value: 'Bag' }, third],
      },
    });
    (header(0).querySelector('.eds-datagrid-filter-btn') as HTMLElement).click();
    expect(conditions()).toHaveLength(2);
    expect(pop().querySelector('.eds-datagrid-pop-note')?.textContent).toBe(
      'Mais 1 condição deste filtro continua valendo.',
    );
    submit();
    const filter = grid?.getState().filters.cidade as { conditions: unknown[] };
    expect(filter.conditions).toHaveLength(3);
    expect(filter.conditions[2]).toEqual(third);
  });

  it('remover chip com aspas na chave da coluna não lança e foca o vizinho', () => {
    const odd: DataGridColumn[] = [
      { key: 'obs"x', label: 'Obs' },
      { key: 'cidade', label: 'Cidade' },
    ];
    mount({
      columns: odd,
      data: [{ 'obs"x': 'a', cidade: 'Pelotas' }],
    });
    grid?.setFilters({ 'obs"x': 'a', cidade: 'Pel' });
    const removes = host.querySelectorAll<HTMLElement>('.eds-datagrid-chip-remove');
    expect(() => removes[1]?.click()).not.toThrow();
    expect(document.activeElement).toHaveAttribute('data-key', 'obs"x');
  });

  it('remoto: exportação só leva o total do servidor se todas as linhas estiverem carregadas', async () => {
    mount({
      data: undefined,
      source: async () => ({ rows: data.slice(0, 3), total: 6, totals: { valor: 999 } }),
    });
    await vi.waitFor(() => expect(foot()).not.toBeNull());
    exported.data = null;
    await grid?.export('csv');
    expect((exported as { data: { rows: unknown[] } | null }).data?.rows).toHaveLength(3);
    grid?.destroy();
    mount({
      data: undefined,
      source: async () => ({ rows: data, total: 6, totals: { valor: 42 } }),
    });
    await vi.waitFor(() => expect(foot()).not.toBeNull());
    await grid?.export('csv');
    expect((exported as { data: { rows: unknown[] } | null }).data?.rows.at(-1)).toEqual({
      cidade: 'Total',
      valor: 42,
    });
  });

  it('aggregateFormat formata o total na tela e na exportação', async () => {
    mount({
      columns: columns.map((c) =>
        c.key === 'valor' ? { ...c, aggregateFormat: (v: unknown) => `${String(v)} un.` } : c,
      ),
    });
    expect(foot()?.textContent).toContain('42 un.');
    await grid?.export('csv');
    expect(exported.data?.rows.at(-1)).toEqual({ cidade: 'Total', valor: '42 un.' });
  });
});
