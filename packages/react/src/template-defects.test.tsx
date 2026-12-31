import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  Agenda,
  Carousel,
  CarouselSlide,
  DatePicker,
  DialogProvider,
  Dropdown,
  DropdownItem,
  FileViewer,
  Kanban,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  useDialog,
  type KanbanColumnData,
} from './index';
import { installDialogPolyfill, installPopoverStyle } from './test-utils/dom-polyfills';

/** Espelho no React dos defeitos achados ao montar telas completas. */

let restoreDialog: () => void;
beforeAll(() => {
  installPopoverStyle();
  restoreDialog = installDialogPolyfill();
  return () => restoreDialog();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  history.replaceState(null, '', '/');
});

describe('Carousel', () => {
  it('itens sem role="group", com o nome "N de M"', () => {
    render(
      <Carousel label="Obras">
        <CarouselSlide>a</CarouselSlide>
        <CarouselSlide>b</CarouselSlide>
      </Carousel>,
    );
    const first = document.querySelector('.eds-carousel-slide');
    expect(first).toHaveAttribute('aria-label', '1 de 2');
    expect(first).not.toHaveAttribute('role');
    expect(screen.getByRole('list', { name: 'Itens' })).toBeInTheDocument();
  });
});

describe('diálogos', () => {
  function Actions() {
    const dialog = useDialog();
    return (
      <Dropdown trigger={<button type="button">Ações</button>}>
        <DropdownItem onClick={() => void dialog.confirm('Seguir?', 'Aviso', 'warning')}>
          Excluir
        </DropdownItem>
      </Dropdown>
    );
  }

  it('warning começa em Cancelar e o foco não se perde ao fechar', async () => {
    const user = userEvent.setup();
    render(
      <DialogProvider>
        <Actions />
      </DialogProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'Ações' }));
    await user.click(screen.getByRole('button', { name: 'Excluir', hidden: true }));
    const cancel = screen.getByRole('button', { name: 'Cancelar' });
    expect(cancel).toHaveFocus();
    await user.click(cancel);
    // jsdom não tem popover aberto de fato: o item é dado como escondido e o gatilho recebe o foco.
    expect(screen.getByRole('button', { name: 'Ações' })).toHaveFocus();
  });
});

describe('DatePicker', () => {
  it('mês atual todo bloqueado: abre no primeiro dia disponível', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date(2026, 0, 10));
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) });
    render(<DatePicker aria-label="Data" isDateDisabled={(d) => d.getMonth() === 0} />);
    await user.click(screen.getByRole('button', { name: /Escolher data/ }));
    await waitFor(() => expect(document.activeElement).toHaveAttribute('data-date', '2026-02-01'));
  });
});

describe('Agenda', () => {
  it('nome acessível por evento', () => {
    render(
      <Agenda
        defaultMonth="2026-03"
        events={[{ id: '1', title: 'Obra', date: '2026-03-11', label: 'Obra, sala 2' }]}
      />,
    );
    expect(screen.getByRole('button', { name: 'Obra, sala 2' })).toBeInTheDocument();
  });
});

describe('FileViewer', () => {
  const pdf = [{ src: '/f/a.pdf', name: 'A.pdf', type: 'application/pdf' }];

  it('sem header/footer e PDF com 404 vira erro', async () => {
    Object.defineProperty(navigator, 'pdfViewerEnabled', { value: true, configurable: true });
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response('', { status: 404 }))),
    );
    render(<FileViewer items={pdf} pdf="embed" open onClose={() => undefined} />);
    await waitFor(() =>
      expect(document.querySelector('.eds-viewer-stage')).toHaveAttribute('data-state', 'error'),
    );
    expect(document.querySelector('dialog header, dialog footer')).toBeNull();
  });
});

describe('Kanban', () => {
  const start: KanbanColumnData[] = [
    { id: 'a', title: 'A', cards: [{ id: 'c1', label: 'Um' }] },
    { id: 'b', title: 'B', cards: [{ id: 'c2', label: 'Dois' }] },
  ];
  function Board() {
    const [columns, setColumns] = useState(start);
    return (
      <Kanban
        aria-label="Quadro"
        columns={columns}
        onChange={(next) =>
          // O app ordena a coluna pelo rótulo: "Um" vem antes de "Dois" na ordem inversa.
          setColumns(
            next.map((c) => ({
              ...c,
              cards: [...c.cards].sort((x, y) => (y.label ?? '').localeCompare(x.label ?? '')),
            })),
          )
        }
      />
    );
  }

  it('"Mover para…" anuncia a posição depois de o app reordenar', async () => {
    const user = userEvent.setup();
    render(<Board />);
    await user.click(screen.getByRole('button', { name: 'Mover para… (Um)' }));
    await user.click(screen.getByRole('button', { name: 'B', hidden: true }));
    await waitFor(() =>
      expect(
        screen
          .getAllByRole('status')
          .map((el) => el.textContent)
          .join(' '),
      ).toContain('posição 1 de 2'),
    );
  });
});

describe('Tabs hashSync', () => {
  it('abre pelo #, escreve ao escolher e segue hashchange', async () => {
    history.replaceState(null, '', '#dois');
    const user = userEvent.setup();
    render(
      <Tabs defaultValue="um" hashSync>
        <TabList aria-label="Seções">
          <Tab value="um">Um</Tab>
          <Tab value="dois">Dois</Tab>
        </TabList>
        <TabPanel value="um">1</TabPanel>
        <TabPanel value="dois">2</TabPanel>
      </Tabs>,
    );
    expect(screen.getByRole('tab', { name: 'Dois' })).toHaveAttribute('aria-selected', 'true');
    await user.click(screen.getByRole('tab', { name: 'Um' }));
    expect(location.hash).toBe('#um');
    act(() => {
      history.replaceState(null, '', '#dois');
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(screen.getByRole('tab', { name: 'Dois' })).toHaveAttribute('aria-selected', 'true');
  });
});
