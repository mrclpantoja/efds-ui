import { createContext, useMemo, type ElementType, type ReactNode } from 'react';

export interface LinkContextValue {
  component?: ElementType;
  navigate?: (href: string) => void;
}

export const LinkContext = createContext<LinkContextValue>({});

export interface LinkProviderProps {
  /**
   * Componente de link do roteador, que recebe `href`, `className`, `onClick`, `children`, `ref` e os
   * demais atributos do `<a>`. Inertia e Next.js: o próprio `Link`. React Router: um `Link` que passe
   * `href` como `to`.
   */
  component?: ElementType;
  /**
   * Navegação por código. É o que a `CommandPalette` usa ao escolher um item com `href`; sem
   * `component`, também os cliques comuns nos links passam por aqui.
   */
  navigate?: (href: string) => void;
  children?: ReactNode;
}

/**
 * Liga os links dos componentes ao roteador da aplicação: Sidebar, Navbar, Breadcrumb, Pagination,
 * Button, Dropdown, Card, Stepper, Agenda, notificações e `CommandPalette` deixam de recarregar a
 * página. Continuam como `<a>` comum: outra origem, âncora da própria página (`#…`), `target`,
 * `download` e `rel="external"` (use-o para telas da mesma origem fora do roteador).
 */
export function LinkProvider({ component, navigate, children }: LinkProviderProps) {
  const value = useMemo(() => ({ component, navigate }), [component, navigate]);
  return <LinkContext.Provider value={value}>{children}</LinkContext.Provider>;
}
LinkProvider.displayName = 'LinkProvider';
