import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button } from '../Button';
import { Dropdown, DropdownGroup, DropdownItem, DropdownSeparator } from './Dropdown';

/**
 * O jsdom não abre popover e trata o fechado como não focável: tira o atributo `popover` e faz
 * `:popover-open` valer, para o teclado do menu poder mover o foco.
 */
function toggle(menu: HTMLElement, newState: 'open' | 'closed') {
  if (newState === 'open') {
    menu.removeAttribute('popover');
    const original = Element.prototype.matches;
    vi.spyOn(Element.prototype, 'matches').mockImplementation(function (
      this: Element,
      selector: string,
    ) {
      return selector === ':popover-open' ? true : original.call(this, selector);
    });
  }
  fireEvent(menu, Object.assign(new Event('toggle'), { newState, oldState: 'closed' }));
}

afterEach(() => {
  vi.restoreAllMocks();
  // @ts-expect-error: limpeza do stub
  delete HTMLElement.prototype.hidePopover;
});

function setupMenu(onCheckedChange?: (checked: boolean) => void) {
  render(
    <Dropdown menu trigger={<Button>Ações</Button>}>
      <DropdownItem>Editar</DropdownItem>
      <DropdownItem disabled>Duplicar</DropdownItem>
      <DropdownSeparator />
      <DropdownItem kind="checkbox" checked={false} onCheckedChange={onCheckedChange}>
        Negrito
      </DropdownItem>
      <DropdownGroup label="Ordem">
        <DropdownItem kind="radio" checked>
          Crescente
        </DropdownItem>
        <DropdownItem kind="radio" checked={false}>
          Decrescente
        </DropdownItem>
      </DropdownGroup>
    </Dropdown>,
  );
  const trigger = screen.getByRole('button', { name: 'Ações' });
  const menu = document.querySelector<HTMLElement>('.eds-dropdown')!;
  return { trigger, menu };
}

const item = (name: string) => screen.getByText(name, { selector: '[role^=menuitem]' });

describe('Dropdown em modo menu', () => {
  it('usa role="menu", itens menuitem* e aria-haspopup no gatilho', () => {
    const { trigger, menu } = setupMenu();
    expect(menu).toHaveAttribute('role', 'menu');
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    const items = screen.getAllByRole('menuitem', { hidden: true });
    expect(items.map((el) => el.textContent)).toEqual(['Editar', 'Duplicar']);
    const check = screen.getByRole('menuitemcheckbox', { hidden: true });
    expect(check).toHaveAttribute('aria-checked', 'false');
    expect(check).not.toHaveAttribute('popovertarget');
    const radios = screen.getAllByRole('menuitemradio', { hidden: true });
    expect(radios.map((el) => el.getAttribute('aria-checked'))).toEqual(['true', 'false']);
    expect(screen.getByRole('group', { name: 'Ordem', hidden: true })).toBeInTheDocument();
    expect(items[0]).toHaveAttribute('tabindex', '-1');
    expect(items[1]).toHaveAttribute('aria-disabled', 'true');
  });

  it('sem a prop menu o padrão disclosure não muda', () => {
    render(
      <Dropdown trigger={<Button>Ações</Button>}>
        <DropdownItem>Editar</DropdownItem>
      </Dropdown>,
    );
    expect(document.querySelector('.eds-dropdown')).toHaveAttribute('role', 'group');
    expect(screen.getByRole('button', { name: 'Ações' })).not.toHaveAttribute('aria-haspopup');
    expect(screen.getByText('Editar')).not.toHaveAttribute('role');
  });

  it('ao abrir foca o primeiro item; setas, Home, End e digitação movem o foco', async () => {
    const user = userEvent.setup();
    const { menu } = setupMenu();
    toggle(menu, 'open');
    expect(item('Editar')).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(item('Duplicar')).toHaveFocus();
    await user.keyboard('{End}');
    expect(item('Decrescente')).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(item('Editar')).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(item('Decrescente')).toHaveFocus();
    await user.keyboard('{Home}n');
    expect(item('Negrito')).toHaveFocus();
  });

  it('seta no gatilho com o menu aberto foca o último item', async () => {
    const user = userEvent.setup();
    const { trigger, menu } = setupMenu();
    toggle(menu, 'open');
    trigger.focus();
    await user.keyboard('{ArrowUp}');
    expect(item('Decrescente')).toHaveFocus();
  });

  it('Tab fecha o menu', async () => {
    const user = userEvent.setup();
    const hide = vi.fn();
    HTMLElement.prototype.hidePopover = hide;
    const { menu } = setupMenu();
    toggle(menu, 'open');
    await user.keyboard('{Tab}');
    expect(hide).toHaveBeenCalled();
  });

  it('item marcável não fecha o menu e avisa o novo estado', async () => {
    const user = userEvent.setup();
    const hide = vi.fn();
    HTMLElement.prototype.hidePopover = hide;
    const onCheckedChange = vi.fn();
    setupMenu(onCheckedChange);
    await user.click(screen.getByRole('menuitemcheckbox', { hidden: true }));
    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(hide).not.toHaveBeenCalled();
  });

  it('link desabilitado segue menuitem (não vira role=link) e fica fora da ordem de Tab', () => {
    render(
      <Dropdown menu trigger={<Button>Ações</Button>}>
        <DropdownItem href="/a" disabled>
          Abrir
        </DropdownItem>
      </Dropdown>,
    );
    const item = screen.getByRole('menuitem', { name: 'Abrir', hidden: true });
    expect(item).toHaveAttribute('aria-disabled', 'true');
    expect(item).toHaveAttribute('tabindex', '-1');
    expect(screen.queryByRole('link', { hidden: true })).toBeNull();
  });
});
