import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TableViews } from './TableViews';
import { useTableViews } from './useTableViews';
import type { ViewState } from '@efds-ui/behavior/export';

// O jsdom esconde `[popover]`: o conteúdo precisa estar visível para as consultas por papel.
const style = document.createElement('style');
style.textContent = '[popover] { display: block !important; }';
document.head.append(style);

function Host({
  onApply,
  extra,
}: {
  onApply?: (s: ViewState | null, n: string | null) => void;
  extra?: Parameters<typeof useTableViews>[0] extends infer O ? Partial<O> : never;
}) {
  const [search, setSearch] = useState('');
  const controller = useTableViews({
    storageKey: 'r1',
    state: { search },
    onApply: (state, name) => {
      setSearch(state?.search ?? '');
      onApply?.(state, name);
    },
    ...extra,
  });
  return (
    <>
      <input aria-label="busca" value={search} onChange={(e) => setSearch(e.target.value)} />
      <TableViews controller={controller} />
    </>
  );
}

const open = () => fireEvent.click(screen.getByRole('button', { name: /Visões|Visão:/ }));
const saveAs = (name: string) => {
  open();
  fireEvent.click(screen.getByRole('button', { name: 'Salvar visão atual…' }));
  fireEvent.change(screen.getByLabelText('Nome da visão'), { target: { value: name } });
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
};

beforeEach(() => localStorage.clear());

describe('<TableViews> e useTableViews', () => {
  it('salva a busca, guarda no navegador e marca a visão atual no botão', () => {
    render(<Host />);
    fireEvent.change(screen.getByLabelText('busca'), { target: { value: 'ana' } });
    saveAs('Só Ana');
    expect(screen.getAllByRole('button', { name: 'Visão: Só Ana' }).length).toBeGreaterThan(0);
    expect(JSON.parse(localStorage.getItem('eds:views:r1') ?? '{}').views[0].state.search).toBe(
      'ana',
    );
  });

  it('aplicar chama onApply com o estado e mostra "(alterada)" depois de mexer', () => {
    const onApply = vi.fn();
    render(<Host onApply={onApply} />);
    fireEvent.change(screen.getByLabelText('busca'), { target: { value: 'ana' } });
    saveAs('Ana');
    fireEvent.change(screen.getByLabelText('busca'), { target: { value: '' } });
    open();
    fireEvent.click(document.querySelector('[data-view="Ana"]') as HTMLElement);
    expect(onApply).toHaveBeenLastCalledWith({ search: 'ana' }, 'Ana');
    expect((screen.getByLabelText('busca') as HTMLInputElement).value).toBe('ana');
    fireEvent.change(screen.getByLabelText('busca'), { target: { value: 'outra' } });
    expect(screen.getAllByRole('button', { name: /Ana \(alterada\)/ }).length).toBeGreaterThan(0);
  });

  it('nome repetido mostra o erro visível e ligado ao campo', () => {
    render(<Host />);
    saveAs('Uma');
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Salvar visão atual…' }));
    fireEvent.change(screen.getByLabelText('Nome da visão'), { target: { value: 'uma' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Já existe uma visão com este nome.');
    expect(screen.getByLabelText('Nome da visão')).toHaveAttribute('aria-invalid', 'true');
  });

  it('exclui com confirmação e avisa do armazenamento no navegador', () => {
    render(<Host />);
    saveAs('Apagar');
    open();
    expect(screen.getByText(/guardadas neste navegador/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Excluir Apagar' }));
    expect(screen.getByText('Excluir a visão Apagar?')).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Excluir' })[0] as HTMLElement);
    expect(JSON.parse(localStorage.getItem('eds:views:r1') ?? '{}').views).toEqual([]);
  });

  it('modo controlado: onListChange recebe a lista e nada vai ao armazenamento', () => {
    const onListChange = vi.fn();
    render(<Host extra={{ storageKey: undefined, list: [], onListChange } as never} />);
    saveAs('Nuvem');
    expect(onListChange).toHaveBeenCalledTimes(1);
    expect((onListChange.mock.calls[0]?.[0] as { name: string }[])[0]?.name).toBe('Nuvem');
    expect(localStorage.length).toBe(0);
  });

  it('presets são fixos, sem renomear nem excluir', () => {
    render(<Host extra={{ presets: [{ name: 'Fixa', state: { search: 'x' } }] } as never} />);
    open();
    expect(screen.getByText('fixa')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Renomear Fixa|Excluir Fixa/ })).toBeNull();
    act(() => (document.querySelector('[data-view="Fixa"]') as HTMLElement).click());
    expect((screen.getByLabelText('busca') as HTMLInputElement).value).toBe('x');
  });
});

describe('<TableViews>: foco e falas', () => {
  const said = () => screen.getByRole('status').textContent;
  const tick = () => act(async () => {});

  it('salvar, renomear e excluir devolvem o foco ao painel e anunciam', async () => {
    render(<Host />);
    saveAs(' Minha ');
    await tick();
    expect(document.activeElement).toHaveAttribute('data-view', 'Minha');
    expect(said()).toBe('Visão salva: Minha.');

    fireEvent.click(screen.getByRole('button', { name: 'Renomear Minha' }));
    expect(document.activeElement).toBe(screen.getByLabelText('Nome da visão'));
    fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Renomear Minha' }));

    fireEvent.click(screen.getByRole('button', { name: 'Excluir Minha' }));
    expect(screen.getByRole('group', { name: 'Excluir a visão Minha?' })).toContainElement(
      document.activeElement as HTMLElement,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Excluir' }));
    await tick();
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Salvar visão atual…' }),
    );
    expect(said()).toBe('Visão excluída: Minha.');
  });

  it('sem busca nem filtros guardados, o aviso não fala deles', () => {
    render(<Host extra={{ include: ['sort', 'columns'] } as never} />);
    open();
    expect(screen.getByText('As visões ficam guardadas neste navegador.')).toBeInTheDocument();
  });
});
