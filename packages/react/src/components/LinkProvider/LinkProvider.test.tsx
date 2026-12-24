import { forwardRef, type AnchorHTMLAttributes } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  BreadcrumbItem,
  Button,
  CardLink,
  DropdownItem,
  NavbarBrand,
  NavbarLink,
  Pagination,
  SidebarItem,
} from '../..';
import { LinkProvider } from '.';
import { isRoutable } from './routable';

const RouterLink = forwardRef<HTMLAnchorElement, AnchorHTMLAttributes<HTMLAnchorElement>>(
  function RouterLink({ children, ...rest }, ref) {
    return (
      <a {...rest} ref={ref} data-router="">
        {children}
      </a>
    );
  },
);

describe('LinkProvider', () => {
  it('isRoutable: só mesma origem, mesma aba, sem download, âncora nem rel=external', () => {
    expect(isRoutable({ href: '/pedidos' })).toBe(true);
    expect(isRoutable({ href: '?pagina=2' })).toBe(true);
    expect(isRoutable({ href: `${location.origin}/pedidos` })).toBe(true);
    expect(isRoutable({ href: '/pedidos', target: '_self', download: false })).toBe(true);
    for (const link of [
      { href: undefined },
      { href: '' },
      { href: '#topo' },
      { href: '//outro.exemplo/x' },
      { href: '/\\outro.exemplo/x' },
      { href: 'https://outro.exemplo/' },
      { href: 'mailto:contato@exemplo.com' },
      { href: 'javascript:alert(1)' },
      { href: '/a', target: '_blank' },
      { href: '/a.pdf', download: true },
      { href: '/a.pdf', download: '' },
      { href: '/legado', rel: 'noopener external' },
    ]) {
      expect(isRoutable(link), JSON.stringify(link)).toBe(false);
    }
  });

  it('os componentes com href usam o link do roteador, com as classes e o ARIA de sempre', () => {
    render(
      <LinkProvider component={RouterLink}>
        <Button href="/a">Botão</Button>
        <NavbarBrand href="/b">Marca</NavbarBrand>
        <NavbarLink href="/c">Navbar</NavbarLink>
        <CardLink href="/d">Cartão</CardLink>
        <SidebarItem href="/e" current>
          Sidebar
        </SidebarItem>
        <DropdownItem href="/f">Menu</DropdownItem>
        <ol>
          <BreadcrumbItem href="/g">Trilha</BreadcrumbItem>
        </ol>
        <Pagination page={1} pageCount={2} getHref={(p) => `?pagina=${p}`} />
      </LinkProvider>,
    );
    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(11);
    for (const link of links) expect(link).toHaveAttribute('data-router');
    expect(screen.getByRole('link', { name: 'Botão' })).toHaveClass('eds-button');
    expect(screen.getByRole('link', { name: 'Sidebar' })).toHaveAttribute('aria-current', 'page');
  });

  it('sem provedor, ou fora do alcance do roteador, continua <a> comum', () => {
    const { unmount } = render(<Button href="/a">A</Button>);
    expect(screen.getByRole('link')).not.toHaveAttribute('data-router');
    unmount();
    render(
      <LinkProvider component={RouterLink}>
        <Button href="https://outro.exemplo/">Externo</Button>
        <Button href="/a" target="_blank">
          Nova aba
        </Button>
      </LinkProvider>,
    );
    for (const link of screen.getAllByRole('link')) expect(link).not.toHaveAttribute('data-router');
  });

  it('só com navigate: clique comum passa pelo roteador; Ctrl+clique e preventDefault não', () => {
    const navigate = vi.fn();
    render(
      <LinkProvider navigate={navigate}>
        <Button href="/a">A</Button>
        <Button href="/b" onClick={(event) => event.preventDefault()}>
          B
        </Button>
        <Button href="/c" disabled>
          C
        </Button>
      </LinkProvider>,
    );
    expect(fireEvent.click(screen.getByText('A'))).toBe(false);
    expect(navigate).toHaveBeenCalledExactlyOnceWith('/a');
    fireEvent.click(screen.getByText('A'), { ctrlKey: true });
    fireEvent.click(screen.getByText('B'));
    fireEvent.click(screen.getByText('C'));
    expect(navigate).toHaveBeenCalledOnce();
  });
});
