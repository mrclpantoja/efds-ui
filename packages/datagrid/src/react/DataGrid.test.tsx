import { act, render } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { DataGrid } from './DataGrid';
import type { DataGridColumn, SavedView, SortCriterion } from '../types';

const columns: DataGridColumn[] = [
  { key: 'nome', label: 'Nome', editable: true },
  { key: 'valor', label: 'Valor', type: 'number' },
];
const rows = Array.from({ length: 200 }, (_, i) => ({
  id: i + 1,
  nome: `Pessoa ${i + 1}`,
  valor: i,
}));

const press = (target: Element, key: string, init: KeyboardEventInit = {}) =>
  act(() => {
    target.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }),
    );
  });

describe('<DataGrid>', () => {
  it('monta o grid com nome e virtualiza as linhas', () => {
    const { container } = render(<DataGrid columns={columns} rows={rows} label="Pessoas" />);
    const grid = container.querySelector('[role="grid"]');
    expect(grid).toHaveAccessibleName('Pessoas');
    expect(grid).toHaveAttribute('aria-rowcount', '201');
    expect(container.querySelectorAll('.eds-datagrid-body [role="row"]').length).toBeLessThan(40);
    expect(container.firstElementChild).toHaveClass('eds-datagrid');
  });

  it('repassa className e atributos ao elemento raiz', () => {
    const { container } = render(
      <DataGrid columns={columns} rows={rows} className="minha" data-testid="g" />,
    );
    expect(container.firstElementChild).toHaveClass('minha');
    expect(container.firstElementChild).toHaveAttribute('data-testid', 'g');
  });

  it('onSortChange dispara e a ordenação controlada é aplicada', () => {
    const seen: SortCriterion[][] = [];
    function Host() {
      const [sort, setSort] = useState<SortCriterion[]>([
        { key: 'valor', direction: 'descending' },
      ]);
      return (
        <DataGrid
          columns={columns}
          rows={rows}
          sort={sort}
          onSortChange={(next) => {
            seen.push(next);
            setSort(next);
          }}
        />
      );
    }
    const { container } = render(<Host />);
    const first = container.querySelector('.eds-datagrid-body [data-col="1"]');
    expect(first?.textContent).toBe('199');
    const head = container.querySelector('.eds-datagrid-head [data-key="nome"]') as Element;
    press(head, 'Enter');
    expect(seen.at(-1)).toEqual([{ key: 'nome', direction: 'ascending' }]);
    expect(head).toHaveAttribute('aria-sort');
  });

  it('seleção controlada e onSelectedIdsChange', () => {
    const onChange = vi.fn();
    const { container, rerender } = render(
      <DataGrid
        columns={columns}
        rows={rows}
        selectable
        selectedIds={['3']}
        onSelectedIdsChange={onChange}
      />,
    );
    expect(container.querySelector('[data-index="2"]')).toHaveAttribute('aria-selected', 'true');
    (container.querySelector('[data-index="0"] input') as HTMLInputElement).click();
    expect(onChange).toHaveBeenLastCalledWith(expect.arrayContaining(['1', '3']));
    rerender(
      <DataGrid
        columns={columns}
        rows={rows}
        selectable
        selectedIds={[]}
        onSelectedIdsChange={onChange}
      />,
    );
    expect(container.querySelector('[data-index="2"]')).toHaveAttribute('aria-selected', 'false');
  });

  it('trocar rows atualiza a grade; onCellEdit devolvendo false recusa', () => {
    const { container, rerender } = render(
      <DataGrid columns={columns} rows={rows} onCellEdit={() => false} />,
    );
    rerender(<DataGrid columns={columns} rows={rows.slice(0, 5)} onCellEdit={() => false} />);
    expect(container.querySelectorAll('.eds-datagrid-body [role="row"]')).toHaveLength(5);
    const cell = container.querySelector('[data-index="0"] [data-col="0"]') as HTMLElement;
    cell.focus();
    press(cell, 'Enter');
    const input = cell.querySelector('input') as HTMLInputElement;
    input.value = 'Outro';
    press(input, 'Enter');
    expect(container.querySelector('[data-index="0"] [data-col="0"]')?.textContent).toBe(
      'Pessoa 1',
    );
  });

  it('desmonta limpando listeners e o conteúdo', () => {
    const { container, unmount } = render(<DataGrid columns={columns} rows={rows} />);
    const host = container.firstElementChild as HTMLElement;
    unmount();
    expect(host.querySelector('[role="grid"]')).toBeNull();
  });
});

describe('<DataGrid> copiar, posição e rótulo', () => {
  it('rowLabel, position e onBeforeCopy chegam ao núcleo', async () => {
    const written: string[] = [];
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (t: string) => void written.push(t) },
    });
    const onBeforeCopy = vi.fn(() => undefined);
    const { container, rerender } = render(
      <DataGrid
        columns={columns}
        rows={rows}
        selectable
        rowLabel={(r) => `registro ${String(r.id)}`}
        onBeforeCopy={onBeforeCopy}
      />,
    );
    expect(container.querySelector('[data-index="0"] input.eds-checkbox')).toHaveAttribute(
      'aria-label',
      'Selecionar registro 1',
    );
    const cell = container.querySelector('[data-index="1"] [data-col="1"]') as HTMLElement;
    cell.focus();
    expect(container.querySelector('.eds-datagrid-position')?.textContent).toBe('Linha 2 de 200');
    press(cell, 'c', { ctrlKey: true });
    await vi.waitFor(() => expect(written).toEqual(['Pessoa 2']));
    expect(onBeforeCopy).toHaveBeenCalledWith(expect.objectContaining({ scope: 'cell' }));

    rerender(<DataGrid columns={columns} rows={rows} selectable onBeforeCopy={() => false} />);
    written.length = 0;
    const again = container.querySelector('[data-index="1"] [data-col="1"]') as HTMLElement;
    again.focus();
    press(again, 'c', { ctrlKey: true });
    await Promise.resolve();
    expect(written).toEqual([]);
    Reflect.deleteProperty(navigator, 'clipboard');
  });

  it('position={false} e copy={false}', () => {
    const { container } = render(
      <DataGrid columns={columns} rows={rows} position={false} copy={false} />,
    );
    expect(container.querySelector('.eds-datagrid-position')).toBeNull();
  });
});

describe('<DataGrid> agrupamento, totais e filtros', () => {
  const grouped: DataGridColumn[] = [
    { key: 'faixa', label: 'Faixa' },
    { key: 'valor', label: 'Valor', type: 'number', aggregate: 'sum' },
  ];
  const data = Array.from({ length: 6 }, (_, i) => ({
    id: i + 1,
    faixa: i % 2 === 0 ? 'A' : 'B',
    valor: i + 1,
  }));

  it('groupBy controlado: aplica, reage ao popover e avisa onGroupByChange', () => {
    const seen: string[][] = [];
    function Host() {
      const [groupBy, setGroupBy] = useState<string[]>(['faixa']);
      return (
        <>
          <button onClick={() => setGroupBy([])}>limpar</button>
          <DataGrid
            columns={grouped}
            rows={data}
            groupBy={groupBy}
            onGroupByChange={(g) => {
              seen.push(g);
              setGroupBy(g);
            }}
          />
        </>
      );
    }
    const { container, getByText } = render(<Host />);
    expect(container.querySelector('[role="treegrid"]')).not.toBeNull();
    expect(container.querySelectorAll('.eds-datagrid-group')).toHaveLength(2);
    act(() => getByText('limpar').click());
    expect(container.querySelector('[role="grid"]')).not.toBeNull();
    expect(container.querySelector('.eds-datagrid-group')).toBeNull();
    act(() => {
      (container.querySelector('.eds-datagrid-group-btn') as HTMLButtonElement).click();
    });
    const select = container.querySelector('.eds-datagrid-pop select') as HTMLSelectElement;
    act(() => {
      select.value = 'faixa';
      select.dispatchEvent(new Event('change', { bubbles: true }));
      container
        .querySelector('.eds-datagrid-pop form')
        ?.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    });
    expect(seen).toEqual([['faixa']]);
    expect(container.querySelector('[role="treegrid"]')).not.toBeNull();
  });

  it('groupsExpanded, totals e filterChips chegam ao núcleo', () => {
    const { container } = render(
      <DataGrid
        columns={grouped}
        rows={data}
        groupBy={['faixa']}
        groupsExpanded={false}
        totals={false}
        filterChips={false}
        filters={{ valor: { op: 'gt', value: '2' } }}
      />,
    );
    expect(container.querySelectorAll('.eds-datagrid-body [role="row"]')).toHaveLength(2);
    expect(container.querySelector('.eds-datagrid-foot')).toBeNull();
    expect(container.querySelector('.eds-datagrid-filters')).toBeNull();
  });

  it('mostra a linha de total por padrão', () => {
    const { container } = render(<DataGrid columns={grouped} rows={data} />);
    expect(container.querySelector('.eds-datagrid-foot')?.textContent).toContain('21');
  });
});

describe('<DataGrid> lote e edição por linha', () => {
  const editColumns: DataGridColumn[] = [
    { key: 'nome', label: 'Nome', editable: true },
    { key: 'valor', label: 'Valor', type: 'number', editable: true },
  ];
  const actions = [{ id: 'a', label: 'Arquivar' }];
  const type = (input: HTMLInputElement, value: string) =>
    act(() => {
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  const openRow = (container: HTMLElement) => {
    const cell = container.querySelector('[data-index="0"] [data-col="0"]') as HTMLElement;
    cell.focus();
    press(cell, 'Enter');
    return container.querySelector('[data-index="0"] [data-col="0"] input') as HTMLInputElement;
  };

  it('onRowEdit devolvendo uma Promise espera o servidor e resolve grava', async () => {
    let done!: () => void;
    const onRowEdit = vi.fn(() => new Promise<void>((r) => (done = r)));
    const { container } = render(
      <DataGrid columns={editColumns} rows={rows} editMode="row" onRowEdit={onRowEdit} />,
    );
    const input = openRow(container);
    type(input, 'Maria');
    press(input, 'Enter');
    expect(onRowEdit).toHaveBeenCalledTimes(1);
    expect(container.querySelector('.eds-datagrid-edit')).toHaveAttribute('aria-busy', 'true');
    await act(async () => done());
    expect(container.querySelector('.eds-datagrid-edit')).toBeNull();
    expect(container.querySelector('[data-index="0"] [data-col="0"]')?.textContent).toBe('Maria');
  });

  it('onRowEdit com Promise rejeitada mostra o erro por campo', async () => {
    const onRowEdit = () =>
      Promise.reject(Object.assign(new Error('x'), { errors: { nome: ['Já existe.'] } }));
    const { container } = render(
      <DataGrid columns={editColumns} rows={rows} editMode="row" onRowEdit={onRowEdit} />,
    );
    const input = openRow(container);
    type(input, 'Maria');
    press(input, 'Enter');
    await act(async () => {
      await Promise.resolve();
    });
    await vi.waitFor(() =>
      expect(container.querySelector('.eds-datagrid-edit li button')?.textContent).toBe(
        'Nome: Já existe.',
      ),
    );
  });

  it('onRowEdit devolvendo false mantém a linha em edição', () => {
    const { container } = render(
      <DataGrid columns={editColumns} rows={rows} editMode="row" onRowEdit={() => false} />,
    );
    const input = openRow(container);
    type(input, 'Maria');
    press(input, 'Enter');
    expect(container.querySelector('.eds-datagrid-edit')).not.toBeNull();
    expect(container.querySelector('[data-index="0"] [data-col="0"] input')).toHaveValue('Maria');
  });

  it('onCellEdit aceita Promise', async () => {
    let done!: () => void;
    const { container } = render(
      <DataGrid
        columns={editColumns}
        rows={rows}
        onCellEdit={() => new Promise<void>((r) => (done = r))}
      />,
    );
    const input = openRow(container);
    type(input, 'Maria');
    press(input, 'Enter');
    expect(input.readOnly).toBe(true);
    await act(async () => done());
    expect(container.querySelector('[data-index="0"] [data-col="0"]')?.textContent).toBe('Maria');
  });

  it('onBulkAction: false cancela, Promise vira respondWith, resolver com false só destrava', async () => {
    let result: unknown = false;
    const onBulkAction = vi.fn(() => result as boolean);
    const onSelectionChange = vi.fn();
    const { container } = render(
      <DataGrid
        columns={editColumns}
        rows={rows}
        selectable
        bulkActions={actions}
        onBulkAction={onBulkAction}
        onSelectionChange={onSelectionChange}
      />,
    );
    (container.querySelector('[data-index="0"] input') as HTMLInputElement).click();
    expect(onSelectionChange).toHaveBeenLastCalledWith({ scope: 'ids', ids: ['1'], count: 1 });
    const run = () =>
      (container.querySelector('.eds-table-bulk-actions button') as HTMLElement).click();
    run();
    expect(container.querySelector('.eds-datagrid-bulk')).not.toHaveAttribute('aria-busy');
    // Promise resolvida com false: destrava e mantém a seleção.
    result = Promise.resolve(false);
    await act(async () => run());
    await vi.waitFor(() =>
      expect(container.querySelector('.eds-datagrid-bulk')).not.toHaveAttribute('aria-busy'),
    );
    expect((container.querySelector('[data-index="0"] input') as HTMLInputElement).checked).toBe(
      true,
    );
    // Promise resolvida: limpa a seleção.
    result = Promise.resolve();
    await act(async () => run());
    await vi.waitFor(() =>
      expect((container.querySelector('[data-index="0"] input') as HTMLInputElement).checked).toBe(
        false,
      ),
    );
    expect(onSelectionChange).toHaveBeenLastCalledWith({ scope: 'ids', ids: [], count: 0 });
  });

  it('trocar a identidade de bulkActions e validateRow a cada render não recria a grade nem perde edição ou seleção', () => {
    const view = (extra: number) => (
      <DataGrid
        columns={editColumns}
        rows={rows}
        selectable
        editMode="row"
        bulkActions={[{ id: 'a', label: 'Arquivar' }]}
        validateRow={() => (extra > 99 ? { nome: 'x' } : null)}
        onRowEdit={() => false}
      />
    );
    const { container, rerender } = render(view(1));
    const host = container.firstElementChild as HTMLElement;
    const grid = container.querySelector('.eds-datagrid-grid');
    (container.querySelector('[data-index="1"] input') as HTMLInputElement).click();
    const cell = container.querySelector('[data-index="0"] [data-col="1"]') as HTMLElement;
    cell.focus();
    press(cell, 'Enter');
    const input = container.querySelector(
      '[data-index="0"] [data-col="1"] input',
    ) as HTMLInputElement;
    type(input, 'Rascunho');
    const button = container.querySelector('.eds-table-bulk-actions button');
    rerender(view(2));
    rerender(view(3));
    expect(container.firstElementChild).toBe(host);
    expect(container.querySelector('.eds-datagrid-grid')).toBe(grid);
    expect(container.querySelector('[data-index="0"] [data-col="1"] input')).toBe(input);
    expect(input).toHaveValue('Rascunho');
    expect(container.querySelector('[data-index="1"]')).toHaveAttribute('aria-selected', 'true');
    expect(container.querySelector('.eds-table-bulk-actions button')).toBe(button);
  });

  it('validateRow mais recente é o usado', () => {
    const { container, rerender } = render(
      <DataGrid columns={editColumns} rows={rows} editMode="row" validateRow={() => null} />,
    );
    rerender(
      <DataGrid
        columns={editColumns}
        rows={rows}
        editMode="row"
        validateRow={() => ({ nome: 'Bloqueado.' })}
      />,
    );
    const input = openRow(container);
    type(input, 'Maria');
    press(input, 'Enter');
    expect(container.querySelector('.eds-datagrid-edit li button')?.textContent).toBe(
      'Nome: Bloqueado.',
    );
  });

  it('o conteúdo de bulkActions trocado atualiza os botões', () => {
    const { container, rerender } = render(
      <DataGrid columns={editColumns} rows={rows} selectable bulkActions={actions} />,
    );
    (container.querySelector('[data-index="0"] input') as HTMLInputElement).click();
    rerender(
      <DataGrid
        columns={editColumns}
        rows={rows}
        selectable
        bulkActions={[{ id: 'b', label: 'Outra' }]}
      />,
    );
    expect(container.querySelector('.eds-table-bulk-actions button')?.textContent).toBe('Outra');
  });
});

describe('<DataGrid> linha nova e visões', () => {
  const addCols: DataGridColumn[] = [
    { key: 'nome', label: 'Nome', editable: true },
    { key: 'cidade', label: 'Cidade', editableOnAdd: true, defaultValue: 'Pelotas' },
  ];
  const type = (input: HTMLInputElement, value: string) =>
    act(() => {
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  const addInputs = (c: HTMLElement) =>
    Array.from(c.querySelectorAll<HTMLInputElement>('.eds-datagrid-add-row .eds-datagrid-editor'));

  it('addRow mostra o botão e onRowAdd recebe os valores; false mantém a linha aberta', () => {
    const onRowAdd = vi.fn(() => false);
    const { container } = render(
      <DataGrid columns={addCols} rows={rows} addRow onRowAdd={onRowAdd} />,
    );
    const button = container.querySelector('.eds-datagrid-add-btn') as HTMLButtonElement;
    expect(button.hidden).toBe(false);
    act(() => button.click());
    const [nome, cidade] = addInputs(container);
    expect(cidade?.value).toBe('Pelotas');
    type(nome as HTMLInputElement, 'Ana');
    press(nome as Element, 'Enter');
    expect(onRowAdd).toHaveBeenCalledTimes(1);
    expect((onRowAdd.mock.calls[0] as unknown[])[0]).toMatchObject({
      values: { nome: 'Ana', cidade: 'Pelotas' },
    });
    expect(container.querySelector('.eds-datagrid-add-row')).not.toBeNull();
  });

  it('onRowAdd devolvendo Promise espera e resolver inclui a linha', async () => {
    const { container } = render(
      <DataGrid
        columns={addCols}
        rows={rows}
        addRow
        onRowAdd={() => Promise.resolve({ id: 'novo-1' })}
      />,
    );
    act(() => (container.querySelector('.eds-datagrid-add-btn') as HTMLButtonElement).click());
    type(addInputs(container)[0] as HTMLInputElement, 'Zoe');
    press(addInputs(container)[0] as Element, 'Enter');
    await vi.waitFor(() => expect(container.querySelector('.eds-datagrid-add-row')).toBeNull());
    expect(container.querySelector('[role="grid"]')).toHaveAttribute('aria-rowcount', '202');
  });

  it('validateRow recebe null na linha nova', () => {
    const validateRow = vi.fn(() => null);
    const { container } = render(
      <DataGrid columns={addCols} rows={rows} addRow validateRow={validateRow} />,
    );
    act(() => (container.querySelector('.eds-datagrid-add-btn') as HTMLButtonElement).click());
    press(addInputs(container)[0] as Element, 'Enter');
    expect(validateRow).toHaveBeenCalledWith(expect.objectContaining({ cidade: 'Pelotas' }), null);
  });

  it('views: onViewChange avisa e a lista controlada vence a da grade', () => {
    const onViewChange = vi.fn();
    const onChange = vi.fn();
    function Host() {
      const [list, setList] = useState<SavedView[]>([{ name: 'A', state: { search: 'Pessoa 1' } }]);
      return (
        <>
          <button
            type="button"
            data-testid="troca"
            onClick={() => setList([{ name: 'B', state: {} }])}
          />
          <DataGrid
            columns={addCols}
            rows={rows}
            views={{
              list,
              onChange: (next, detail) => {
                onChange(next, detail);
                setList(next);
              },
            }}
            onViewChange={onViewChange}
          />
        </>
      );
    }
    const { container, getByTestId } = render(<Host />);
    act(() => (container.querySelector('.eds-datagrid-views-btn') as HTMLButtonElement).click());
    expect(container.querySelector('[data-view="A"]')).not.toBeNull();
    act(() => (container.querySelector('[data-view="A"]') as HTMLElement).click());
    expect(onViewChange.mock.lastCall?.[0]).toMatchObject({ name: 'A', reason: 'apply' });
    act(() => getByTestId('troca').click());
    act(() => (container.querySelector('.eds-datagrid-views-btn') as HTMLButtonElement).click());
    expect(container.querySelector('[data-view="A"]')).toBeNull();
    expect(container.querySelector('[data-view="B"]')).not.toBeNull();
  });
});
