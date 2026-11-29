import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Table, TableBody, TableHead, TableHeaderCell, TableRow } from './Table';
import { TableEditableCell, type TableEditableCellProps } from './TableEditableCell';

function Grid({
  advance,
  onCommit = () => undefined,
}: {
  advance?: 'down';
  onCommit?: TableEditableCellProps['onCommit'];
}) {
  const rows = [
    { id: 'L1', a: '1', b: '2', hidden: false },
    { id: 'L2', a: '3', b: '4', hidden: true },
    { id: 'L3', a: '5', b: '6', hidden: false },
  ];
  return (
    <Table caption="Itens" editAdvance={advance} onSortChange={() => undefined}>
      <TableHead>
        <TableRow>
          <TableHeaderCell>Linha</TableHeaderCell>
          <TableHeaderCell>A</TableHeaderCell>
          <TableHeaderCell>B</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {rows.map((r) => (
          <TableRow key={r.id} hidden={r.hidden}>
            <td>{r.id}</td>
            <TableEditableCell
              field="a"
              value={r.a}
              columnLabel="A"
              rowLabel={r.id}
              onCommit={onCommit}
            />
            <TableEditableCell
              field="b"
              value={r.b}
              columnLabel="B"
              rowLabel={r.id}
              onCommit={onCommit}
            />
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

const opener = (col: string, row: string) =>
  screen.getByRole('button', { name: new RegExp(`editar ${col} de ${row}`) });
const editorOf = (col: string, row: string) =>
  screen.getByRole('textbox', { name: `${col} de ${row}` });

describe('Table editAdvance', () => {
  it('renderiza data-eds-edit-advance e, sem a prop, Enter só confirma', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Grid />);
    expect(document.querySelector('table')).not.toHaveAttribute('data-eds-edit-advance');
    await user.click(opener('A', 'L1'));
    await user.keyboard('{Control>}a{/Control}9{Enter}');
    await waitFor(() => expect(opener('A', 'L1')).toHaveFocus());
    expect(screen.queryByRole('textbox')).toBeNull();
    unmount();
    render(<Grid advance="down" />);
    expect(document.querySelector('table')).toHaveAttribute('data-eds-edit-advance', 'down');
  });

  it('Enter confirma e abre a mesma coluna na próxima linha visível', async () => {
    const user = userEvent.setup();
    const onCommit = vi.fn();
    render(<Grid advance="down" onCommit={onCommit} />);
    await user.click(opener('A', 'L1'));
    await user.keyboard('{Control>}a{/Control}9{Enter}');
    expect(onCommit).toHaveBeenCalledWith('9', '1');
    await waitFor(() => expect(editorOf('A', 'L3')).toHaveFocus());
  });

  it('na última linha só confirma; Shift+Enter sobe', async () => {
    const user = userEvent.setup();
    render(<Grid advance="down" />);
    await user.click(opener('B', 'L3'));
    await user.keyboard('{Control>}a{/Control}7{Shift>}{Enter}{/Shift}');
    await waitFor(() => expect(editorOf('B', 'L1')).toHaveFocus());
    await user.keyboard('{Escape}');
    await user.click(opener('B', 'L3'));
    await user.keyboard('{Control>}a{/Control}8{Enter}');
    await waitFor(() => expect(opener('B', 'L3')).toHaveFocus());
  });

  it('Tab segue a linha e quebra para a próxima; Shift+Tab volta', async () => {
    const user = userEvent.setup();
    render(<Grid advance="down" />);
    await user.click(opener('A', 'L1'));
    await user.keyboard('{Tab}');
    await waitFor(() => expect(editorOf('B', 'L1')).toHaveFocus());
    await user.keyboard('{Tab}');
    await waitFor(() => expect(editorOf('A', 'L3')).toHaveFocus());
    await user.keyboard('{Shift>}{Tab}{/Shift}');
    await waitFor(() => expect(editorOf('B', 'L1')).toHaveFocus());
  });

  it('inválido ou recusado pelo servidor não avança', async () => {
    const user = userEvent.setup();
    render(<Grid advance="down" onCommit={() => Promise.reject(new Error('Não.'))} />);
    await user.click(opener('A', 'L1'));
    await user.keyboard('{Control>}a{/Control}9{Enter}');
    await screen.findByText('Não.');
    expect(editorOf('A', 'L1')).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'A de L3' })).toBeNull();
  });

  it('não avança para coluna oculta; Tab salta a oculta', async () => {
    const user = userEvent.setup();
    render(<Grid advance="down" />);
    for (const row of Array.from(document.querySelectorAll('tr'))) {
      (row.cells[2] as HTMLElement).hidden = true;
    }
    await user.click(opener('A', 'L1'));
    await user.keyboard('{Tab}');
    await waitFor(() => expect(editorOf('A', 'L3')).toHaveFocus());
  });

  it('confirmação demorada: se o usuário foi para outro lugar, não avança', async () => {
    const user = userEvent.setup();
    let done: () => void = () => undefined;
    render(
      <>
        <Grid advance="down" onCommit={() => new Promise<void>((r) => (done = r))} />
        <input aria-label="fora" />
      </>,
    );
    await user.click(opener('A', 'L1'));
    await user.keyboard('{Control>}a{/Control}9{Enter}');
    screen.getByLabelText('fora').focus();
    done();
    await waitFor(() => expect(opener('A', 'L1')).toBeInTheDocument());
    await new Promise((r) => setTimeout(r, 30));
    expect(screen.queryByRole('textbox', { name: 'A de L3' })).toBeNull();
    expect(screen.getByLabelText('fora')).toHaveFocus();
  });

  it('erro tardio não rouba o foco de quem já saiu da célula', async () => {
    const user = userEvent.setup();
    let reject: (e: Error) => void = () => undefined;
    render(
      <>
        <Grid onCommit={() => new Promise<void>((_, rej) => (reject = rej))} />
        <input aria-label="fora" />
      </>,
    );
    await user.click(opener('A', 'L1'));
    await user.keyboard('{Control>}a{/Control}9{Enter}');
    const outside = screen.getByLabelText('fora');
    outside.focus();
    reject(new Error('Acima do limite.'));
    await screen.findByText('Acima do limite.');
    expect(outside).toHaveFocus();
    expect(document.querySelector('[role="status"]')).toHaveTextContent(
      'Erro em A: Acima do limite. A célula continua em edição.',
    );
  });
});
