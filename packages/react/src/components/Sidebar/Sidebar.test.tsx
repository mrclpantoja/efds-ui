import { createRef } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppShell, AppShellHeader, AppShellNavToggle } from '../AppShell';
import {
  Sidebar,
  SidebarGroup,
  SidebarItem,
  SidebarSection,
  SidebarSwitcher,
  useSidebar,
} from './Sidebar';

/* jsdom não implementa a Popover API (e trata o popover fechado como oculto, daí `hidden: true`): simula só o que o componente usa (hidePopover + `toggle`). */
function fireToggle(nav: HTMLElement, newState: 'open' | 'closed') {
  // O jsdom oculta (e não deixa focar) popover fechado: tirar o atributo emula `:popover-open`.
  if (newState === 'open') nav.removeAttribute('popover');
  const event = new Event('toggle');
  Object.assign(event, { newState, oldState: newState === 'open' ? 'closed' : 'open' });
  act(() => {
    nav.dispatchEvent(event);
  });
}

beforeEach(() => {
  HTMLElement.prototype.hidePopover = function hidePopover(this: HTMLElement) {
    fireToggle(this, 'closed');
  };
});
afterEach(() => {
  // Encerra a espera pela página nova deixada por um teste que navegou.
  window.dispatchEvent(new Event('pointerdown'));
  // @ts-expect-error remoção do polyfill de teste
  delete HTMLElement.prototype.hidePopover;
});

function Layout({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <AppShell
      sidebar={
        <Sidebar brandLabel="Gestão Exemplo" data-testid="nav">
          <SidebarSection title="Geral">
            <SidebarItem href="#dash" current onClick={onNavigate}>
              Dashboard
            </SidebarItem>
            <SidebarItem href="#proj" onClick={onNavigate}>
              Projetos
            </SidebarItem>
          </SidebarSection>
        </Sidebar>
      }
      header={
        <AppShellHeader data-testid="header">
          <AppShellNavToggle />
        </AppShellHeader>
      }
    >
      <h1>Conteúdo</h1>
    </AppShell>
  );
}

describe('Sidebar', () => {
  it('o botão de colapsar aponta para a nav com aria-controls (avulsa e no shell)', () => {
    const { unmount } = render(<Sidebar />);
    const nav = screen.getByLabelText('Principal');
    expect(nav.id).not.toBe('');
    expect(screen.getByRole('button', { name: 'Menu lateral', hidden: true })).toHaveAttribute(
      'aria-controls',
      nav.id,
    );
    unmount();
    render(<Sidebar id="meu-menu" />);
    expect(screen.getByRole('button', { name: 'Menu lateral', hidden: true })).toHaveAttribute(
      'aria-controls',
      'meu-menu',
    );
    cleanup();
    render(<Layout />);
    const shellNav = screen.getByTestId('nav');
    expect(shellNav.id).not.toBe('');
    expect(screen.getByRole('button', { name: 'Menu lateral', hidden: true })).toHaveAttribute(
      'aria-controls',
      shellNav.id,
    );
  });

  it('é um nav popover nomeado, com seção, itens e aria-current', () => {
    const ref = createRef<HTMLElement>();
    render(
      <Sidebar ref={ref} brandIcon={<svg />} brandLabel="Marca" className="extra">
        <SidebarSection title="Geral">
          <SidebarItem href="#a" current icon={<svg data-testid="ic" />}>
            Dashboard
          </SidebarItem>
          <SidebarItem href="#b">Projetos</SidebarItem>
        </SidebarSection>
      </Sidebar>,
    );
    const nav = screen.getByLabelText('Principal');
    expect(nav).toHaveClass('eds-sidebar', 'extra');
    expect(nav).toHaveAttribute('popover', 'auto');
    expect(ref.current).toBe(nav);
    expect(screen.getByText('Geral', { selector: 'p' })).toHaveClass('eds-sidebar-section-title');
    const current = screen.getByRole('link', { name: 'Dashboard', hidden: true });
    expect(current).toHaveClass('eds-sidebar-item');
    expect(current).toHaveAttribute('aria-current', 'page');
    expect(screen.getByText('Dashboard')).toHaveClass('eds-sidebar-label');
    expect(screen.getByRole('link', { name: 'Projetos', hidden: true })).not.toHaveAttribute(
      'aria-current',
    );
    expect(screen.getByTestId('ic')).toBeInTheDocument();
  });

  it('current aceita page e true como string (seção da página filha)', () => {
    render(
      <Sidebar collapsible={false}>
        <SidebarItem href="#a" current="page">
          Um
        </SidebarItem>
        <SidebarItem href="#b" current="true">
          Dois
        </SidebarItem>
      </Sidebar>,
    );
    expect(screen.getByRole('link', { name: 'Um', hidden: true })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'Dois', hidden: true })).toHaveAttribute(
      'aria-current',
      'true',
    );
  });

  it('item sem href é botão', () => {
    render(
      <Sidebar collapsible={false}>
        <SidebarItem>Sair</SidebarItem>
      </Sidebar>,
    );
    const button = screen.getByRole('button', { name: 'Sair', hidden: true });
    expect(button).toHaveClass('eds-sidebar-item');
    expect(button).toHaveAttribute('type', 'button');
  });

  it('colapsar: aria-expanded e aria-controls (id do próprio nav), rótulo fixo e data-collapsed', async () => {
    const user = userEvent.setup();
    const onCollapsedChange = vi.fn();
    render(
      <Sidebar aria-label="Principal" onCollapsedChange={onCollapsedChange}>
        <SidebarItem href="#a">A</SidebarItem>
      </Sidebar>,
    );
    const nav = screen.getByLabelText('Principal');
    const toggle = screen.getByRole('button', { name: 'Menu lateral', hidden: true });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(toggle).toHaveAttribute('aria-controls', nav.id);
    expect(nav).not.toHaveAttribute('data-collapsed');

    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(nav).toHaveAttribute('data-collapsed', 'true');
    expect(toggle).toHaveAccessibleName('Menu lateral');
    expect(toggle).not.toHaveAttribute('title');
    expect(onCollapsedChange).toHaveBeenCalledWith(true);
  });

  it('colapsar controlado', async () => {
    const user = userEvent.setup();
    const onCollapsedChange = vi.fn();
    render(<Sidebar collapsed={false} onCollapsedChange={onCollapsedChange} />);
    await user.click(screen.getByRole('button', { name: 'Menu lateral', hidden: true }));
    expect(onCollapsedChange).toHaveBeenCalledWith(true);
    expect(screen.getByLabelText('Principal')).not.toHaveAttribute('data-collapsed');
  });
});

describe('AppShell + Sidebar (off-canvas)', () => {
  it('renderiza um único main e o gatilho aponta para a sidebar', () => {
    render(<Layout />);
    expect(screen.getAllByRole('main')).toHaveLength(1);
    const nav = screen.getByTestId('nav');
    const toggle = screen.getByRole('button', { name: 'Abrir navegação' });
    expect(toggle).toHaveAttribute('popovertarget', nav.id);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveClass('eds-app-nav-toggle');
    expect(screen.getByRole('main')).toHaveClass('eds-app-main');
    expect(screen.getByRole('main')).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('link', { name: 'Pular para o conteúdo' })).toHaveAttribute(
      'href',
      `#${screen.getByRole('main').id}`,
    );
  });

  it('ao abrir: aria-expanded, inert em header/main/skip link e foco no item atual', () => {
    render(<Layout />);
    const nav = screen.getByTestId('nav');
    fireToggle(nav, 'open');
    expect(screen.getByTestId('header')).toHaveAttribute('inert');
    expect(screen.getByRole('main', { hidden: true })).toHaveAttribute('inert');
    expect(screen.getByText('Pular para o conteúdo')).toHaveAttribute('inert');
    expect(screen.getByRole('button', { name: 'Abrir navegação', hidden: true })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(screen.getByRole('link', { name: 'Dashboard', hidden: true })).toHaveFocus();
  });

  it('ao abrir numa página filha: o foco vai ao item da seção (aria-current="true")', () => {
    render(
      <AppShell
        sidebar={
          <Sidebar data-testid="nav">
            <SidebarItem href="#a">Painel</SidebarItem>
            <SidebarItem href="#b" current="true">
              Pedidos
            </SidebarItem>
          </Sidebar>
        }
        header={<AppShellHeader />}
      >
        x
      </AppShell>,
    );
    fireToggle(screen.getByTestId('nav'), 'open');
    expect(screen.getByRole('link', { name: 'Pedidos', hidden: true })).toHaveFocus();
  });

  it('ao fechar: remove inert, aria-expanded=false e devolve o foco ao botão', () => {
    render(<Layout />);
    const nav = screen.getByTestId('nav');
    fireToggle(nav, 'open');
    fireToggle(nav, 'closed');
    expect(screen.getByTestId('header')).not.toHaveAttribute('inert');
    expect(screen.getByRole('main')).not.toHaveAttribute('inert');
    const toggle = screen.getByRole('button', { name: 'Abrir navegação' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveFocus();
  });

  it('botão Fechar menu: no cabeçalho, fecha o popover sem JS e não é tratado como gatilho', () => {
    render(<Layout />);
    const nav = screen.getByTestId('nav');
    const close = screen.getByRole('button', { name: 'Fechar menu', hidden: true });
    expect(close).toHaveClass('eds-sidebar-close');
    expect(close.closest('.eds-sidebar-header')).not.toBeNull();
    expect(close).toHaveAttribute('popovertarget', nav.id);
    expect(close).toHaveAttribute('popovertargetaction', 'hide');
    expect(close).not.toHaveAttribute('aria-expanded');
    fireToggle(nav, 'open');
    close.focus();
    fireToggle(nav, 'closed');
    expect(screen.getByRole('button', { name: 'Abrir navegação' })).toHaveFocus();
  });

  it('navegar por um item fecha o off-canvas e leva o foco ao conteúdo', async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    render(<Layout onNavigate={onNavigate} />);
    const nav = screen.getByTestId('nav');
    fireToggle(nav, 'open');
    await user.click(screen.getByRole('link', { name: 'Projetos', hidden: true }));
    expect(onNavigate).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('header')).not.toHaveAttribute('inert');
    expect(screen.getByRole('main')).toHaveFocus();
  });

  it('item clicado com o off-canvas fechado não mexe no foco', async () => {
    const user = userEvent.setup();
    render(<Layout />);
    const link = screen.getByRole('link', { name: 'Projetos', hidden: true });
    await user.click(link);
    expect(screen.getByRole('main')).not.toHaveFocus();
  });
});

describe('Sidebar id dentro do AppShell', () => {
  it('o id dado à Sidebar vira o navId: o gatilho aponta para ele', () => {
    render(
      <AppShell
        sidebar={
          <Sidebar id="minha-nav" aria-label="Principal">
            <SidebarItem href="#a">A</SidebarItem>
          </Sidebar>
        }
        header={
          <AppShellHeader>
            <AppShellNavToggle />
          </AppShellHeader>
        }
      >
        conteúdo
      </AppShell>,
    );
    expect(screen.getByLabelText('Principal', { selector: 'nav' })).toHaveAttribute(
      'id',
      'minha-nav',
    );
    expect(screen.getByRole('button', { name: 'Abrir navegação' })).toHaveAttribute(
      'popovertarget',
      'minha-nav',
    );
  });
});

describe('SidebarItem com contador', () => {
  it('mostra o contador e o inclui no nome acessível junto do complemento', () => {
    render(
      <Sidebar>
        <SidebarItem href="#contas" badge={3} badgeLabel="vencidas">
          Contas
        </SidebarItem>
      </Sidebar>,
    );
    const link = screen.getByRole('link', { name: 'Contas 3 vencidas', hidden: true });
    const badge = link.querySelector('.eds-sidebar-badge');
    expect(badge).not.toBeNull();
    expect(badge?.firstChild?.textContent).toBe('3');
    expect(badge?.querySelector('.eds-visually-hidden')).toHaveTextContent('vencidas');
  });

  it('sem badgeLabel o número sozinho entra no nome; sem badge não há contador', () => {
    render(
      <Sidebar>
        <SidebarItem href="#a" badge="12">
          Alertas
        </SidebarItem>
        <SidebarItem href="#b">Outros</SidebarItem>
      </Sidebar>,
    );
    expect(screen.getByRole('link', { name: 'Alertas 12', hidden: true })).toBeInTheDocument();
    expect(
      screen
        .getByRole('link', { name: 'Outros', hidden: true })
        .querySelector('.eds-sidebar-badge'),
    ).toBeNull();
  });

  it('um botão (sem href) também aceita o contador', () => {
    render(
      <Sidebar>
        <SidebarItem badge={0}>Fila</SidebarItem>
      </Sidebar>,
    );
    expect(screen.getByRole('button', { name: 'Fila 0', hidden: true })).toBeInTheDocument();
  });
});

describe('Sidebar: scrollTop do trilho', () => {
  it('sem anchor-scope, publica o scrollTop em --_sidebar-scroll', () => {
    vi.stubGlobal('CSS', { supports: () => false });
    const { container } = render(
      <Sidebar aria-label="Principal" collapsible={false}>
        <SidebarSection>
          <SidebarItem href="/a">A</SidebarItem>
        </SidebarSection>
      </Sidebar>,
    );
    const nav = container.querySelector('nav') as HTMLElement;
    expect(nav.style.getPropertyValue('--_sidebar-scroll')).toBe('0px');
    nav.scrollTop = 30;
    act(() => {
      nav.dispatchEvent(new Event('scroll'));
    });
    expect(nav.style.getPropertyValue('--_sidebar-scroll')).toBe('30px');
    vi.unstubAllGlobals();
  });
});

describe('Sidebar 1.8: corpo, grupos, seletor e useSidebar', () => {
  const summary = (name: string) => screen.getByText(name).closest('summary') as HTMLElement;
  const details = (name: string) => summary(name).parentElement as HTMLDetailsElement;

  function Probe() {
    const { compact, collapsed, setCollapsed } = useSidebar();
    return (
      <button type="button" onClick={() => setCollapsed(!collapsed)}>
        {compact ? 'compacta' : 'larga'}
      </button>
    );
  }

  function Nav({ onOpenChange }: { onOpenChange?: (open: boolean) => void }) {
    return (
      <Sidebar footer={<Probe />}>
        <SidebarGroup label="Folha" defaultOpen onOpenChange={onOpenChange} badge={2}>
          <SidebarItem href="#calculo">Cálculo</SidebarItem>
        </SidebarGroup>
        <SidebarGroup label="Cadastros">
          <SidebarItem href="#cargos">Cargos</SidebarItem>
        </SidebarGroup>
      </Sidebar>
    );
  }

  it('só o conteúdo fica na área que rola; rodapé e seletor ficam fora dela', () => {
    render(
      <Sidebar
        footer={<span>Rodapé</span>}
        switcher={
          <SidebarSwitcher label="Módulo" value="a" items={[{ value: 'a', label: 'RH' }]} />
        }
      >
        <SidebarItem href="#a">Item</SidebarItem>
      </Sidebar>,
    );
    const body = document.querySelector('.eds-sidebar-body') as HTMLElement;
    expect(body).toContainElement(screen.getByText('Item'));
    expect(body).not.toContainElement(screen.getByText('Rodapé'));
    expect(body.previousElementSibling).toHaveClass('eds-sidebar-switcher');
  });

  it('grupo: abre e fecha com o título, controlado ou não', () => {
    const onOpenChange = vi.fn();
    render(<Nav onOpenChange={onOpenChange} />);
    expect(details('Folha').open).toBe(true);
    fireEvent.click(summary('Folha'));
    expect(details('Folha').open).toBe(false);
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
    expect(details('Cadastros').open).toBe(false);
  });

  it('compacta: grupos viram painel, um por vez, e a escolha anterior volta ao expandir', async () => {
    const onOpenChange = vi.fn();
    render(<Nav onOpenChange={onOpenChange} />);
    // O jsdom oculta (e não deixa focar) popover fechado.
    document.querySelector('nav')?.removeAttribute('popover');
    fireEvent.click(screen.getByText('larga'));
    await waitFor(() => expect(screen.getByText('compacta')).toBeInTheDocument());
    expect(details('Folha').open).toBe(false);
    fireEvent.click(summary('Folha'));
    expect(details('Folha')).toHaveAttribute('data-flyout');
    fireEvent.click(summary('Cadastros'));
    expect(details('Folha').open).toBe(false);
    expect(details('Cadastros').open).toBe(true);
    fireEvent.keyDown(screen.getByText('Cargos'), { key: 'Escape' });
    expect(details('Cadastros').open).toBe(false);
    expect(summary('Cadastros')).toHaveFocus();
    fireEvent.click(screen.getByText('compacta'));
    await waitFor(() => expect(details('Folha').open).toBe(true));
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('onCompactChange avisa o estado inicial e cada mudança', async () => {
    const onCompactChange = vi.fn();
    const { rerender } = render(<Sidebar collapsed onCompactChange={onCompactChange} />);
    expect(onCompactChange).toHaveBeenCalledExactlyOnceWith(true);
    rerender(<Sidebar collapsed={false} onCompactChange={onCompactChange} />);
    expect(onCompactChange.mock.calls).toEqual([[true], [false]]);
    await act(async () => undefined);
    expect(onCompactChange).toHaveBeenCalledTimes(2);
  });

  it('com o trilho forçado pela largura, o botão abre por cima e não muda a escolha', async () => {
    const user = userEvent.setup();
    const showPopover = vi.fn();
    HTMLElement.prototype.showPopover = showPopover;
    const onCollapsedChange = vi.fn();
    render(<Sidebar aria-label="Principal" onCollapsedChange={onCollapsedChange} />);
    screen.getByLabelText('Principal').style.setProperty('--_sidebar-over', '1');
    await user.click(screen.getByRole('button', { name: 'Menu lateral', hidden: true }));
    expect(showPopover).toHaveBeenCalledOnce();
    expect(onCollapsedChange).not.toHaveBeenCalled();
    // @ts-expect-error remoção do simulador
    delete HTMLElement.prototype.showPopover;
  });

  it('depois de navegar pelo off-canvas, o foco segue o main que o roteador montou', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Layout key="a" />);
    const nav = screen.getByTestId('nav');
    fireToggle(nav, 'open');
    await user.click(screen.getByRole('link', { name: 'Projetos' }));
    expect(screen.getByRole('main')).toHaveFocus();
    const before = screen.getByRole('main');
    rerender(<Layout key="b" />);
    expect(screen.getByRole('main')).not.toBe(before);
    await waitFor(() => expect(screen.getByRole('main')).toHaveFocus());
  });

  it('texts.expand troca o rótulo do botão quando recolhida', async () => {
    const user = userEvent.setup();
    render(<Sidebar texts={{ collapse: 'Recolher', expand: 'Expandir' }} />);
    const button = document.querySelector('[aria-expanded]') as HTMLElement;
    expect(button).toHaveTextContent('Recolher');
    await user.click(button);
    expect(button).toHaveTextContent('Expandir');
  });

  it('seletor: nome com o prefixo, atual marcado e escolha avisada uma vez', () => {
    const onValueChange = vi.fn();
    render(
      <SidebarSwitcher
        label="Módulo"
        value="rh"
        onValueChange={onValueChange}
        items={[
          { value: 'rh', label: 'Pessoal', description: 'Folha e cadastro' },
          { value: 'fin', label: 'Financeiro' },
        ]}
      />,
    );
    const trigger = document.querySelector('button.eds-sidebar-item') as HTMLElement;
    expect(trigger).toHaveAccessibleName('Módulo: Pessoal');
    const items = Array.from(document.querySelectorAll<HTMLElement>('.eds-dropdown-item'));
    expect(items[0]).toHaveAttribute('aria-current', 'true');
    expect(items[1]).not.toHaveAttribute('aria-current');
    fireEvent.click(items[0] as HTMLElement);
    expect(onValueChange).not.toHaveBeenCalled();
    fireEvent.click(items[1] as HTMLElement);
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(
      'fin',
      expect.objectContaining({ label: 'Financeiro' }),
    );
  });

  it('seletor com grupos: cada área nomeada, na ordem em que aparece, e os sem grupo antes', () => {
    const onValueChange = vi.fn();
    render(
      <SidebarSwitcher
        label="Módulo"
        value="rh"
        onValueChange={onValueChange}
        items={[
          { value: 'rh', label: 'Pessoal', group: 'Pessoas' },
          { value: 'fin', label: 'Financeiro', group: 'Finanças' },
          { value: 'inicio', label: 'Início' },
          { value: 'ponto', label: 'Ponto', group: 'Pessoas' },
        ]}
      />,
    );
    const labels = Array.from(document.querySelectorAll('.eds-dropdown-item'), (el) =>
      el.textContent?.trim(),
    );
    expect(labels).toEqual(['Início', 'Pessoal', 'Ponto', 'Financeiro']);
    const pessoas = screen.getByRole('group', { name: 'Pessoas', hidden: true });
    expect(pessoas.querySelectorAll('.eds-dropdown-item')).toHaveLength(2);
    expect(pessoas.querySelector('[aria-current="true"]')).toHaveTextContent('Pessoal');
    expect(screen.getByText('Início').closest('[aria-labelledby]')).not.toBe(pessoas);
    fireEvent.click(screen.getByText('Financeiro'));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(
      'fin',
      expect.objectContaining({ group: 'Finanças' }),
    );
  });

  it('useSidebar fora da Sidebar avisa', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Probe />)).toThrow('useSidebar deve ser usado dentro de <Sidebar>.');
    vi.restoreAllMocks();
  });
});
