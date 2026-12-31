import { createRef, useState } from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { installPopoverStyle } from '../../test-utils/dom-polyfills';
import { textsPtPT } from '../../locale/pt-PT';
import { LocaleProvider } from '../Locale';
import { Kanban, type KanbanChange, type KanbanColumnData } from '.';

beforeAll(() => {
  installPopoverStyle();
});

const inicial: KanbanColumnData[] = [
  {
    id: 'afazer',
    title: 'A fazer',
    cards: [
      { id: 'c1', label: 'Revisar contrato', description: 'Cláusulas 3 e 4' },
      { id: 'c2', label: 'Enviar proposta' },
    ],
  },
  {
    id: 'fazendo',
    title: 'Em andamento',
    limit: 1,
    cards: [{ id: 'c3', label: 'Montar relatório' }],
  },
  { id: 'feito', title: 'Feito', cards: [] },
];

interface Props {
  onChange?: (columns: KanbanColumnData[], change: KanbanChange) => void;
  onBeforeChange?: (
    change: KanbanChange,
  ) => boolean | string | void | Promise<boolean | string | void>;
  blockOverLimit?: boolean;
}

function Quadro({ onChange, onBeforeChange, blockOverLimit }: Props) {
  const [columns, setColumns] = useState(inicial);
  return (
    <Kanban
      aria-label="Tarefas"
      columns={columns}
      blockOverLimit={blockOverLimit}
      onBeforeChange={onBeforeChange}
      onChange={(next, change) => {
        setColumns(next);
        onChange?.(next, change);
      }}
    />
  );
}

const handle = (name: string) => screen.getByRole('button', { name: `Mover ${name}` });
const ids = (list: HTMLElement) =>
  Array.from(list.querySelectorAll<HTMLElement>('.eds-sortable-item')).map((el) => el.dataset.id);
const list = (name: string) => screen.getByRole('list', { name });
const spoken = () =>
  screen
    .getAllByRole('status')
    .map((el) => el.textContent)
    .join(' ');
const column = (name: string) => screen.getByRole('region', { name });

describe('Kanban', () => {
  it('monta colunas com título, contador, lista nomeada e cartões com pegador', () => {
    render(<Quadro />);
    expect(screen.getByRole('heading', { name: 'A fazer' })).toBeInTheDocument();
    expect(column('A fazer').querySelector('.eds-kanban-count')).toHaveTextContent('2');
    expect(column('Em andamento').querySelector('.eds-kanban-count')).toHaveTextContent('1 de 1');
    expect(ids(list('A fazer'))).toEqual(['c1', 'c2']);
    expect(list('A fazer')).toHaveClass('eds-sortable', 'eds-kanban-list');
    expect(list('A fazer').querySelector('.eds-sortable-item')).toHaveClass('eds-kanban-card');
    expect(screen.getByText('Cláusulas 3 e 4')).toHaveClass('eds-kanban-card-text');
    expect(list('Feito')).toHaveAttribute('data-eds-empty', 'Nenhum cartão');
  });

  it('teclado: → pega o cartão para a coluna vizinha, cita a coluna e chama onChange ao soltar', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Quadro onChange={onChange} />);
    handle('Revisar contrato').focus();
    await user.keyboard(' {ArrowRight}');
    expect(spoken()).toContain('Movido para Em andamento, posição 1 de 2.');
    expect(onChange).not.toHaveBeenCalled();
    await user.keyboard(' ');
    expect(spoken()).toContain('Revisar contrato solto em Em andamento, posição 1 de 2.');
    expect(onChange).toHaveBeenCalledTimes(1);
    const [next, change] = onChange.mock.calls[0] as [KanbanColumnData[], KanbanChange];
    expect(change).toEqual({ id: 'c1', from: 'afazer', to: 'fazendo', fromIndex: 0, toIndex: 0 });
    expect(next.map((c) => c.cards.map((x) => x.id))).toEqual([['c2'], ['c1', 'c3'], []]);
    expect(ids(list('Em andamento'))).toEqual(['c1', 'c3']);
  });

  it('PageDown também troca de coluna', async () => {
    const user = userEvent.setup();
    render(<Quadro />);
    handle('Enviar proposta').focus();
    await user.keyboard(' {PageDown}{PageDown} ');
    expect(ids(list('Feito'))).toEqual(['c2']);
  });

  it('passando do limite mostra o aviso em texto e marca a coluna', async () => {
    const user = userEvent.setup();
    render(<Quadro />);
    expect(column('Em andamento')).not.toHaveAttribute('data-over');
    handle('Revisar contrato').focus();
    await user.keyboard(' {ArrowRight} ');
    expect(column('Em andamento')).toHaveAttribute('data-over');
    const warning = column('Em andamento').querySelector('.eds-kanban-warning') as HTMLElement;
    expect(warning).toBeVisible();
    expect(warning).toHaveTextContent('Limite excedido: 2 de 1.');
    await waitFor(() =>
      expect(spoken()).toContain('Em andamento: limite excedido, 2 de 1 cartões.'),
    );
  });

  it('onBeforeChange false recusa: o cartão fica, onChange não é chamado e a recusa é falada', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Quadro onChange={onChange} onBeforeChange={() => false} />);
    handle('Revisar contrato').focus();
    await user.keyboard(' {ArrowRight} ');
    expect(onChange).not.toHaveBeenCalled();
    expect(ids(list('A fazer'))).toEqual(['c1', 'c2']);
    expect(ids(list('Em andamento'))).toEqual(['c3']);
    await waitFor(() => expect(spoken()).toContain('Movimento recusado.'));
    // Só a recusa: o leitor não ouve "solto em" antes dela.
    expect(spoken()).not.toContain('solto em');
  });

  it('onBeforeChange com promise: cartão se move, fica ocupado e a fala só vem depois do aceite', async () => {
    const user = userEvent.setup();
    let done: (v?: boolean) => void = () => undefined;
    const onChange = vi.fn();
    render(
      <Quadro
        onChange={onChange}
        onBeforeChange={() => new Promise<boolean | void>((resolve) => (done = resolve))}
      />,
    );
    handle('Revisar contrato').focus();
    await user.keyboard(' {ArrowRight} ');
    await waitFor(() => expect(ids(list('Em andamento'))).toContain('c1'));
    const card = document.querySelector('[data-id="c1"]') as HTMLElement;
    expect(card).toHaveAttribute('aria-busy', 'true');
    expect(card).toHaveAttribute('data-eds-disabled');
    expect(spoken()).not.toContain('solto em');
    done();
    await waitFor(() => expect(card).not.toHaveAttribute('aria-busy'));
    await waitFor(() => expect(spoken()).toContain('solto em Em andamento'));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('promise rejeitada devolve o cartão (onChange com as colunas de antes) e fala só a recusa', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Quadro
        onChange={onChange}
        onBeforeChange={() => Promise.reject(new Error('Servidor recusou.'))}
      />,
    );
    handle('Revisar contrato').focus();
    await user.keyboard(' {ArrowRight} ');
    await waitFor(() => expect(spoken()).toContain('Servidor recusou.'));
    await waitFor(() => expect(ids(list('A fazer'))).toEqual(['c1', 'c2']));
    expect(ids(list('Em andamento'))).toEqual(['c3']);
    expect(spoken()).not.toContain('solto em');
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(document.querySelector('[data-id="c1"]')).not.toHaveAttribute('aria-busy');
  });

  it('recusa tardia devolve só o cartão recusado: movimentos de outros cartões ficam', async () => {
    const user = userEvent.setup();
    let reject: (e: Error) => void = () => undefined;
    let first = true;
    render(
      <Quadro
        onBeforeChange={() => {
          if (!first) return undefined;
          first = false;
          return new Promise<boolean | void>((_, rej) => (reject = rej));
        }}
      />,
    );
    handle('Revisar contrato').focus();
    await user.keyboard(' {ArrowRight} ');
    await waitFor(() => expect(ids(list('Em andamento'))).toContain('c1'));
    // Enquanto A espera, B vai para Feito.
    handle('Enviar proposta').focus();
    await user.keyboard(' {ArrowRight}{ArrowRight} ');
    await waitFor(() => expect(ids(list('Feito'))).toEqual(['c2']));
    reject(new Error('Recusado.'));
    await waitFor(() => expect(ids(list('A fazer'))).toEqual(['c1']));
    expect(ids(list('Feito'))).toEqual(['c2']);
    expect(ids(list('Em andamento'))).toEqual(['c3']);
  });

  it('"Mover para…" não abre outro movimento com o cartão ocupado; espera longa anuncia "Salvando…"', async () => {
    const before = vi.fn(() => new Promise<boolean | void>(() => undefined));
    render(<Quadro onBeforeChange={before} />);
    const card = () => document.querySelector('[data-id="c1"]') as HTMLElement;
    fireEvent.click(within(card()).getByRole('button', { name: 'Feito', hidden: true }));
    expect(before).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(card()).toHaveAttribute('aria-busy', 'true'));
    fireEvent.click(within(card()).getByRole('button', { name: 'Em andamento', hidden: true }));
    expect(before).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(spoken()).toContain('Salvando…'), { timeout: 1500 });
  });

  it('promise que resolve false também recusa, com a mensagem padrão', async () => {
    const user = userEvent.setup();
    render(<Quadro onBeforeChange={() => Promise.resolve(false)} />);
    handle('Revisar contrato').focus();
    await user.keyboard(' {ArrowRight} ');
    await waitFor(() => expect(spoken()).toContain('Movimento recusado.'));
    await waitFor(() => expect(ids(list('A fazer'))).toEqual(['c1', 'c2']));
  });

  it('onBeforeChange devolve o motivo e ele é falado', async () => {
    const user = userEvent.setup();
    const before = vi.fn((change: KanbanChange) =>
      change.to === 'feito' ? 'Falta aprovação.' : undefined,
    );
    const onChange = vi.fn();
    render(<Quadro onChange={onChange} onBeforeChange={before} />);
    handle('Enviar proposta').focus();
    await user.keyboard(' {PageDown}{PageDown} ');
    expect(before).toHaveBeenCalledWith({
      id: 'c2',
      from: 'afazer',
      to: 'feito',
      fromIndex: 1,
      toIndex: 0,
    });
    expect(onChange).not.toHaveBeenCalled();
    await waitFor(() => expect(spoken()).toContain('Falta aprovação.'));
    expect(ids(list('Feito'))).toEqual([]);
  });

  it('blockOverLimit recusa soltar na coluna cheia, sem chamar onBeforeChange', async () => {
    const user = userEvent.setup();
    const before = vi.fn();
    const onChange = vi.fn();
    render(<Quadro blockOverLimit onChange={onChange} onBeforeChange={before} />);
    handle('Revisar contrato').focus();
    await user.keyboard(' {ArrowRight} ');
    expect(before).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(spoken()).toContain('Movimento recusado: Em andamento atingiu o limite de 1.'),
    );
  });

  it('menu "Mover para…": move ao fim da coluna e devolve o foco ao pegador', async () => {
    const onChange = vi.fn();
    render(<Quadro onChange={onChange} />);
    const card = list('A fazer').querySelector('[data-id="c1"]') as HTMLElement;
    // O botão tem o nome "Mover para…" e o cartão no complemento oculto.
    expect(within(card).getByRole('button', { name: 'Mover para… (Revisar contrato)' })).toBe(
      within(card).getAllByRole('button')[1],
    );
    // Sem a coluna de origem entre as opções.
    const options = within(card)
      .getAllByRole('button', { hidden: true })
      .map((b) => b.textContent);
    expect(options).toEqual(expect.arrayContaining(['Em andamento', 'Feito']));
    expect(options).not.toContain('A fazer');
    fireEvent.click(within(card).getByRole('button', { name: 'Em andamento', hidden: true }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0]![1]).toEqual({
      id: 'c1',
      from: 'afazer',
      to: 'fazendo',
      fromIndex: 0,
      toIndex: 1,
    });
    expect(ids(list('Em andamento'))).toEqual(['c3', 'c1']);
    await waitFor(() => expect(handle('Revisar contrato')).toHaveFocus());
    // A fala sai um tick depois, para ler a ordem que o app deixou.
    await waitFor(() => expect(spoken()).toContain('Movido para Em andamento, posição 2 de 2.'));
  });

  it('moveMenu={false} tira o menu', () => {
    render(<Kanban columns={inicial} moveMenu={false} />);
    expect(screen.queryByRole('button', { name: /Mover para…/ })).toBeNull();
  });

  it('encaminha ref e className ao quadro; renderCard troca o conteúdo', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Kanban
        ref={ref}
        className="meu"
        columns={inicial}
        renderCard={(card) => <strong data-testid="c">{card.id}</strong>}
      />,
    );
    expect(ref.current).toHaveClass('eds-kanban', 'meu');
    expect(screen.getAllByTestId('c')).toHaveLength(3);
  });

  it('textos trocados pela prop texts', async () => {
    const user = userEvent.setup();
    render(
      <Kanban
        columns={inicial}
        texts={{
          empty: 'Vazio',
          count: (n) => `${n} cartões`,
          moveTo: 'Enviar para…',
          movedToList: (l, p, s) => `Foi para ${l} (${p}/${s}).`,
        }}
      />,
    );
    expect(list('Feito')).toHaveAttribute('data-eds-empty', 'Vazio');
    expect(column('A fazer').querySelector('.eds-kanban-count')).toHaveTextContent('2 cartões');
    expect(screen.getAllByRole('button', { name: /Enviar para…/ })).toHaveLength(3);
    handle('Revisar contrato').focus();
    await user.keyboard(' {ArrowRight}');
    expect(spoken()).toContain('Foi para Em andamento (1/2).');
  });
});

describe('Kanban em pt-PT (experimental)', () => {
  it('o LocaleProvider com textsPtPT troca as falas do quadro', async () => {
    const user = userEvent.setup();
    render(
      <LocaleProvider locale="pt-PT" texts={textsPtPT}>
        <Kanban columns={inicial} />
      </LocaleProvider>,
    );
    handle('Revisar contrato').focus();
    await user.keyboard(' {ArrowRight}');
    await user.keyboard(' ');
    expect(spoken()).toContain('Revisar contrato largado em Em andamento, posição 1 de 2.');
  });

  it('as instruções do Sortable também vêm em pt-PT', () => {
    render(
      <LocaleProvider locale="pt-PT" texts={textsPtPT}>
        <Kanban columns={inicial} />
      </LocaleProvider>,
    );
    expect(
      screen.getByText(
        'A barra de espaço agarra o item; as setas movem-no; a barra de espaço larga-o; Esc cancela.',
        {
          exact: false,
        },
      ),
    ).toBeInTheDocument();
  });
});
