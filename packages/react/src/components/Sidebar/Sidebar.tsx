import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type DetailsHTMLAttributes,
  type ElementType,
  type HTMLAttributes,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from 'react';
import {
  focusMainAfterNavigation,
  followScrollTop,
  isSidebarCompact,
  showSidebarFlyout,
  toggleSidebarOverlay,
  watchSidebarCompact,
  watchSidebarLabels,
} from '@efds-ui/behavior/internal';
import { flushSync } from 'react-dom';
import { cx } from '../../utils/cx';
import { mergeTexts } from '../../utils/texts';
import { SidebarCollapseGlyph } from '../../internal/glyphs-d';
import { mergeRefs } from '../../internal/refs-d';
import { CloseGlyph } from '../../internal/glyphs';
import { useControllable } from '../../internal/useControllable';
import { Dropdown, DropdownGroup, DropdownItem } from '../Dropdown';
import { AppLink } from '../LinkProvider/AppLink';
import { AppShellContext, SidebarSlotContext, useShellState } from '../AppShell/context';

/** Estado da Sidebar para conteúdo próprio dentro dela (`useSidebar`). */
export interface SidebarState {
  /** Compacta de fato, à mão ou pela largura do shell: só ícones à vista. Aberta por cima, `false`. */
  compact: boolean;
  /** Escolha da pessoa no botão de recolher (não muda com a largura). */
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  /** Aberta por cima do conteúdo: painel no celular ou menu expandido entre 768 e 1023px. */
  navOpen: boolean;
  /** Fecha a sidebar aberta por cima; não faz nada nos demais casos. Chame ao navegar por código. */
  closeNav: () => void;
}

interface SidebarContextValue extends SidebarState {
  onNavigate: () => void;
  /** Grupo aberto em painel ao lado do trilho (só na compacta). */
  flyout: string | null;
  setFlyout: (id: string | null) => void;
}

const SidebarContext = createContext<SidebarContextValue | null>(null);

/** Estado da `<Sidebar>` em volta: use em conteúdo próprio (cartão, rodapé) para se adaptar à compacta. */
export function useSidebar(): SidebarState {
  const value = useContext(SidebarContext);
  if (!value) throw new Error('useSidebar deve ser usado dentro de <Sidebar>.');
  const { compact, collapsed, setCollapsed, navOpen, closeNav } = value;
  return { compact, collapsed, setCollapsed, navOpen, closeNav };
}

const useIsoLayoutEffect = typeof document === 'undefined' ? useEffect : useLayoutEffect;

export interface SidebarTexts {
  /** Nome do landmark `<nav>` (o `aria-label` da instância vence). Padrão: "Principal". */
  label: string;
  /** Rótulo do botão de recolher. Padrão: "Menu lateral", igual nos dois estados. */
  collapse: string;
  /** Rótulo do mesmo botão com a sidebar recolhida (ex.: "Expandir menu"). Sem ele vale `collapse`. */
  expand?: string;
  /** Nome do botão de fechar do off-canvas (mobile). */
  close: string;
}

export interface SidebarProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  /** Ícone da marca (cabeçalho da sidebar). */
  brandIcon?: ReactNode;
  /** Nome da marca (some na sidebar compacta, por CSS). */
  brandLabel?: ReactNode;
  /** Seletor de contexto (`<SidebarSwitcher>`), fixo abaixo da marca. */
  switcher?: ReactNode;
  /** Seções (`<SidebarSection>`), grupos e itens: a parte que rola. */
  children?: ReactNode;
  /** Itens do rodapé, antes do botão de colapsar. */
  footer?: ReactNode;
  /** Mostra o botão de colapsar no rodapé. Padrão: `true`. */
  collapsible?: boolean;
  /** Estado colapsado controlado. */
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  /** Escolha da pessoa no botão de recolher; abrir por cima do conteúdo (768 a 1023px) não conta. */
  onCollapsedChange?: (collapsed: boolean) => void;
  /**
   * A sidebar ficou só com ícones ou voltou a ter rótulos, à mão ou pela largura do shell. Chamado
   * também ao montar, com o estado inicial. Dentro dela, use `useSidebar()`.
   */
  onCompactChange?: (compact: boolean) => void;
  /** Textos internos (padrões em pt-BR): `label`, `collapse` ("Menu lateral"), `expand` e `close` ("Fechar menu"). */
  texts?: Partial<SidebarTexts>;
  /** Ícone do botão de colapsar. */
  collapseIcon?: ReactNode;
}

const goToMain = (mainId: string) =>
  focusMainAfterNavigation(
    () =>
      document.getElementById(mainId) ?? document.querySelector<HTMLElement>('main.eds-app-main'),
  );

/**
 * Navegação principal. `<nav popover>`: no mobile vira off-canvas. Dentro de `<AppShell>` sincroniza
 * `aria-expanded` do gatilho, põe header/main/skip link em `inert` enquanto aberta e cuida do foco.
 */
export const Sidebar = forwardRef<HTMLElement, SidebarProps>(function Sidebar(
  {
    brandIcon,
    brandLabel,
    switcher,
    children,
    footer,
    collapsible = true,
    collapsed,
    defaultCollapsed = false,
    onCollapsedChange,
    onCompactChange,
    texts,
    collapseIcon,
    className,
    'aria-label': ariaLabel,
    ...rest
  },
  ref,
) {
  const uid = useId();
  const local = useShellState(rest.id ?? `${uid}-nav`, '');
  // Só a Sidebar do slot `sidebar` do AppShell usa o estado do shell; fora dele é avulsa.
  const inShellSlot = useContext(SidebarSlotContext);
  const shellContext = useContext(AppShellContext);
  const shell = (inShellSlot ? shellContext : null) ?? local;
  const navRef = useRef<HTMLElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  const [innerCollapsed, setInnerCollapsed] = useState(defaultCollapsed);
  const isCollapsed = collapsed ?? innerCollapsed;
  const setCollapsed = (next: boolean) => {
    if (next === isCollapsed) return;
    if (collapsed === undefined) setInnerCollapsed(next);
    onCollapsedChange?.(next);
  };
  const [compact, setCompact] = useState(isCollapsed);
  const [flyout, setFlyout] = useState<string | null>(null);
  const compactRef = useRef<boolean | null>(null);
  const onCompactChangeRef = useRef(onCompactChange);
  const applyCompact = useCallback((value: boolean) => {
    if (compactRef.current === value) return;
    compactRef.current = value;
    setCompact(value);
    if (!value) setFlyout(null);
    onCompactChangeRef.current?.(value);
  }, []);

  // O estado do shell muda a cada abertura; o listener nativo lê sempre o valor atual.
  // `id` do consumidor vence: o shell o adota como navId (o gatilho aponta para ele).
  const ownId = rest.id;
  const setShellNavId = shell.setNavId;
  useLayoutEffect(() => {
    if (ownId) setShellNavId?.(ownId);
  }, [ownId, setShellNavId]);

  // Tooltip da compacta sem anchor-scope: publica o scrollTop do trilho (ver sidebar.css).
  useEffect(() => {
    const stops = [navRef.current, bodyRef.current].map((el) => (el ? followScrollTop(el) : null));
    return () => stops.forEach((stop) => stop?.());
  }, []);

  // Compacta à mão ou pela largura do shell: só o CSS sabe, o observador traz ao React.
  const shellRef = useRef(shell);
  const setCollapsedRef = useRef(setCollapsed);
  useIsoLayoutEffect(() => {
    shellRef.current = shell;
    setCollapsedRef.current = setCollapsed;
    onCompactChangeRef.current = onCompactChange;
  });
  useIsoLayoutEffect(
    () => (navRef.current ? watchSidebarCompact(navRef.current, applyCompact) : undefined),
    [applyCompact],
  );
  // O observador só avisa depois: ao recolher à mão, o botão já sai com o estado certo.
  useIsoLayoutEffect(() => {
    if (navRef.current) applyCompact(isSidebarCompact(navRef.current));
  }, [isCollapsed, applyCompact]);
  useEffect(() => (navRef.current ? watchSidebarLabels(navRef.current) : undefined), []);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const onToggle = (event: Event) => {
      const current = shellRef.current;
      const open = (event as ToggleEvent).newState === 'open';
      flushSync(() => current.setNavOpen(open));
      applyCompact(isSidebarCompact(nav));
      if (open) {
        // Aberta pelo botão de recolher, que está dentro dela: o foco já está no lugar.
        if (nav.contains(document.activeElement)) return;
        (
          nav.querySelector<HTMLElement>('[aria-current="page"]') ??
          nav.querySelector<HTMLElement>('.eds-sidebar-item[aria-current="true"]') ??
          nav.querySelector<HTMLElement>('a[href], button')
        )?.focus();
      } else if (current.navigatedRef.current) {
        current.navigatedRef.current = false;
        goToMain(current.mainId);
      } else if (document.activeElement === document.body || nav.contains(document.activeElement)) {
        // O gatilho estava inerte: o retorno de foco nativo do popover falha.
        document
          .querySelector<HTMLElement>(`[popovertarget="${current.navId}"]:not(.eds-sidebar-close)`)
          ?.focus();
      }
    };
    nav.addEventListener('toggle', onToggle);
    return () => nav.removeEventListener('toggle', onToggle);
  }, [applyCompact]);

  const { navOpen } = shell;
  const context = useMemo<SidebarContextValue>(
    () => ({
      compact,
      collapsed: isCollapsed,
      setCollapsed: (next) => setCollapsedRef.current(next),
      navOpen,
      closeNav: () => shellRef.current.closeNav(),
      onNavigate: () => {
        const current = shellRef.current;
        if (!current.navOpen) return;
        current.navigatedRef.current = true;
        current.closeNav();
        // Já aqui: o roteador pode trocar o shell inteiro antes de o `toggle` chegar.
        goToMain(current.mainId);
      },
      flyout,
      setFlyout,
    }),
    [compact, isCollapsed, navOpen, flyout],
  );

  // A <nav> sempre tem id: o do consumidor, o do shell (slot) ou o local gerado com useId.
  const navId = ownId ?? shell.navId;
  const hasHeader = brandIcon !== undefined || brandLabel !== undefined;
  const hasFooter = footer !== undefined || collapsible;
  const t = mergeTexts<SidebarTexts>(
    { label: 'Principal', collapse: 'Menu lateral', close: 'Fechar menu' },
    texts,
  );
  // Só aparece no off-canvas aberto (CSS); o navegador fecha o popover sem JS.
  const closeButton = (
    <button
      type="button"
      className="eds-sidebar-close eds-button eds-button-ghost eds-button-icon"
      aria-label={t.close}
      popoverTarget={navId}
      popoverTargetAction="hide"
    >
      <CloseGlyph />
    </button>
  );

  return (
    <SidebarContext.Provider value={context}>
      <nav
        {...rest}
        ref={mergeRefs(navRef, ref)}
        id={navId}
        popover="auto"
        aria-label={ariaLabel ?? t.label}
        data-collapsed={isCollapsed || undefined}
        data-compact={compact || undefined}
        className={cx('eds-sidebar', className)}
      >
        {hasHeader ? (
          <div className="eds-sidebar-header">
            {brandIcon}
            <span className="eds-sidebar-label">{brandLabel}</span>
            {closeButton}
          </div>
        ) : (
          closeButton
        )}
        {switcher}
        <div ref={bodyRef} className="eds-sidebar-body">
          {children}
        </div>
        {hasFooter ? (
          <div className="eds-sidebar-footer">
            {footer}
            {collapsible ? (
              <button
                type="button"
                className="eds-sidebar-item"
                aria-expanded={!compact}
                aria-controls={navId}
                onClick={() => {
                  // Entre 768 e 1023px o shell força o trilho: abre por cima, sem mudar a escolha.
                  if (navRef.current && toggleSidebarOverlay(navRef.current)) return;
                  setCollapsed(!isCollapsed);
                }}
              >
                {collapseIcon ?? <SidebarCollapseGlyph />}
                <span className="eds-sidebar-label">
                  {compact ? (t.expand ?? t.collapse) : t.collapse}
                </span>
              </button>
            ) : null}
          </div>
        ) : null}
      </nav>
    </SidebarContext.Provider>
  );
});
Sidebar.displayName = 'Sidebar';

export interface SidebarSectionProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Título do grupo. */
  title?: ReactNode;
}

/** Grupo de itens com título opcional. */
export const SidebarSection = forwardRef<HTMLDivElement, SidebarSectionProps>(
  function SidebarSection({ title, className, children, ...rest }, ref) {
    return (
      <div {...rest} ref={ref} className={cx('eds-sidebar-section', className)}>
        {title !== undefined ? <p className="eds-sidebar-section-title">{title}</p> : null}
        {children}
      </div>
    );
  },
);
SidebarSection.displayName = 'SidebarSection';

interface SidebarItemOwnProps {
  /** Ícone (decorativo). */
  icon?: ReactNode;
  /**
   * `true` ou `'page'`: página atual (`aria-current="page"`). `'true'`: item da seção, quando a
   * página aberta é filha dele (`aria-current="true"`), com o mesmo destaque.
   */
  current?: boolean | 'page' | 'true';
  /** Contador ao fim do item (ex.: `3`). Na sidebar compacta vira um ponto sobre o ícone. */
  badge?: ReactNode;
  /** Complemento do contador no nome acessível, oculto na tela (ex.: `vencidas`). */
  badgeLabel?: ReactNode;
}

export type SidebarItemAsLinkProps = SidebarItemOwnProps &
  AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };
export type SidebarItemAsButtonProps = SidebarItemOwnProps &
  ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };
export type SidebarItemProps = SidebarItemAsLinkProps | SidebarItemAsButtonProps;

/** Contador do item ou do grupo, com o complemento só para leitor de tela. */
function renderBadge(badge: ReactNode, badgeLabel: ReactNode): ReactNode {
  if (badge === undefined || badge === null || badge === false) return null;
  return (
    <>
      {/* Espaço: em flex não é desenhado, mas separa as palavras do nome acessível. */}{' '}
      <span className="eds-sidebar-badge">
        {badge}
        {badgeLabel ? (
          <>
            {' '}
            <span className="eds-visually-hidden">{badgeLabel}</span>
          </>
        ) : null}
      </span>
    </>
  );
}

type SidebarItemImplProps = SidebarItemOwnProps &
  HTMLAttributes<HTMLElement> & { href?: string; type?: 'button' | 'submit' | 'reset' };

/**
 * Item de navegação: `<a>` com `href` (ou o link do roteador, com `LinkProvider`); sem `href`,
 * `<button>`. Links fecham o off-canvas.
 */
export const SidebarItem = forwardRef<HTMLElement, SidebarItemImplProps>(function SidebarItem(
  { icon, current = false, badge, badgeLabel, href, type, className, onClick, children, ...rest },
  ref,
) {
  const sidebar = useContext(SidebarContext);
  const isLink = href !== undefined;
  const handleClick = (event: MouseEvent<HTMLElement>) => {
    onClick?.(event);
    if (isLink) sidebar?.onNavigate();
  };
  const Tag = (isLink ? AppLink : 'button') as ElementType;
  return (
    <Tag
      aria-current={current === 'true' ? 'true' : current ? 'page' : undefined}
      {...rest}
      ref={ref}
      className={cx('eds-sidebar-item', className)}
      {...(isLink ? { href } : { type: type ?? 'button' })}
      onClick={handleClick}
    >
      {icon}
      <span className="eds-sidebar-label">{children}</span>
      {renderBadge(badge, badgeLabel)}
    </Tag>
  );
}) as unknown as {
  (props: SidebarItemAsLinkProps & { ref?: Ref<HTMLAnchorElement> }): ReactNode;
  (props: SidebarItemAsButtonProps & { ref?: Ref<HTMLButtonElement> }): ReactNode;
  displayName?: string;
};
SidebarItem.displayName = 'SidebarItem';

export interface SidebarGroupProps extends Omit<
  DetailsHTMLAttributes<HTMLDetailsElement>,
  'open' | 'onToggle' | 'children'
> {
  /** Título do grupo (nome do botão que o abre). */
  label: ReactNode;
  /** Ícone (decorativo). Sem ele o grupo fica sem pista na sidebar compacta. */
  icon?: ReactNode;
  /** Contador ao fim do título. */
  badge?: ReactNode;
  /** Complemento do contador no nome acessível (ex.: `pendentes`). */
  badgeLabel?: ReactNode;
  /** Aberto (controlado). Use com `onOpenChange`. */
  open?: boolean;
  /** Aberto ao montar: em geral, o grupo que contém a página atual. */
  defaultOpen?: boolean;
  /** Só com os rótulos à vista: o painel da sidebar compacta não muda esta escolha. */
  onOpenChange?: (open: boolean) => void;
  /** `<SidebarItem>`s. */
  children?: ReactNode;
}

/**
 * Grupo recolhível de itens (`<details>` nativo). Na sidebar compacta, os itens abrem num painel ao
 * lado do trilho, que fecha com Esc, ao sair dele ou ao escolher.
 */
export const SidebarGroup = forwardRef<HTMLDetailsElement, SidebarGroupProps>(function SidebarGroup(
  {
    label,
    icon,
    badge,
    badgeLabel,
    open,
    defaultOpen = false,
    onOpenChange,
    className,
    children,
    ...rest
  },
  ref,
) {
  const id = useId();
  const sidebar = useContext(SidebarContext);
  const groupRef = useRef<HTMLDetailsElement>(null);
  const [isOpen, setOpen] = useControllable<boolean>(open, defaultOpen, onOpenChange);
  const compact = sidebar?.compact ?? false;
  const inFlyout = compact && sidebar?.flyout === id;
  const setFlyout = sidebar?.setFlyout;

  useEffect(() => {
    const group = groupRef.current;
    if (!inFlyout || !group) return undefined;
    return showSidebarFlyout(group, (returnFocus) => {
      if (returnFocus) group.querySelector('summary')?.focus();
      setFlyout?.(null);
    });
  }, [inFlyout, setFlyout]);

  return (
    <details
      {...rest}
      ref={mergeRefs(groupRef, ref)}
      className={cx('eds-sidebar-group', className)}
      open={compact ? inFlyout : isOpen}
      data-flyout={inFlyout ? '' : undefined}
      // O navegador também abre sozinho (busca na página, link para âncora): o estado acompanha.
      onToggle={(event) => {
        const now = event.currentTarget.open;
        if (event.target === event.currentTarget && !compact && now !== isOpen) setOpen(now);
      }}
    >
      <summary
        className="eds-sidebar-item"
        onClick={(event) => {
          event.preventDefault();
          if (compact) setFlyout?.(inFlyout ? null : id);
          else setOpen(!isOpen);
        }}
      >
        {icon}
        <span className="eds-sidebar-label">{label}</span>
        {renderBadge(badge, badgeLabel)}
      </summary>
      <div className="eds-sidebar-group-items">{children}</div>
    </details>
  );
});
SidebarGroup.displayName = 'SidebarGroup';

export interface SidebarSwitcherItem {
  /** Identificador do contexto. */
  value: string;
  label: string;
  /** Linha de apoio, abaixo do rótulo. */
  description?: string;
  /** Título do grupo (ex.: a área do módulo); itens sem grupo vêm antes, sem título. */
  group?: string;
  /** Ícone (decorativo). O do item atual aparece no seletor. */
  icon?: ReactNode;
  /** Com `href`, escolher navega (pelo roteador, com `LinkProvider`). */
  href?: string;
  disabled?: boolean;
}

export interface SidebarSwitcherProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** O que se escolhe (ex.: "Módulo"): entra no nome do botão, sem aparecer na tela. */
  label: string;
  items: readonly SidebarSwitcherItem[];
  /** Contexto atual. */
  value: string;
  onValueChange?: (value: string, item: SidebarSwitcherItem) => void;
}

type SwitcherTriggerProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon?: ReactNode;
  prefix: string;
  text: string;
};

function SwitcherTrigger({ icon, prefix, text, ...rest }: SwitcherTriggerProps) {
  return (
    <button {...rest} type="button" className="eds-sidebar-item">
      {icon}
      <span className="eds-sidebar-label">
        <span className="eds-visually-hidden">{prefix}:</span> {text}
      </span>
    </button>
  );
}

/** Troca de módulo, organização ou unidade, no topo da sidebar. Passe na prop `switcher`. */
export const SidebarSwitcher = forwardRef<HTMLDivElement, SidebarSwitcherProps>(
  function SidebarSwitcher({ label, items, value, onValueChange, className, ...rest }, ref) {
    const sidebar = useContext(SidebarContext);
    const current = items.find((item) => item.value === value);
    // Sem grupo primeiro (depois de um grupo, pareceriam parte dele); os grupos na ordem em que aparecem.
    const byGroup = new Map<string | undefined, SidebarSwitcherItem[]>([[undefined, []]]);
    for (const item of items) {
      const list = byGroup.get(item.group);
      if (list) list.push(item);
      else byGroup.set(item.group, [item]);
    }
    const blocks = Array.from(byGroup);

    const renderItem = (item: SidebarSwitcherItem) => {
      const choose = () => {
        if (item.value !== value) onValueChange?.(item.value, item);
        if (item.href !== undefined) sidebar?.onNavigate();
      };
      const common = {
        disabled: item.disabled,
        'aria-current': item.value === value ? ('true' as const) : undefined,
        onClick: choose,
      };
      const content = (
        <>
          {item.icon}
          <span className="eds-dropdown-item-text">
            {item.label}
            {item.description ? (
              <>
                {' '}
                <span className="eds-dropdown-item-description">{item.description}</span>
              </>
            ) : null}
          </span>
        </>
      );
      return item.href !== undefined ? (
        <DropdownItem key={item.value} {...common} href={item.href}>
          {content}
        </DropdownItem>
      ) : (
        <DropdownItem key={item.value} {...common}>
          {content}
        </DropdownItem>
      );
    };

    return (
      <div {...rest} ref={ref} className={cx('eds-sidebar-switcher', className)}>
        <Dropdown
          trigger={
            <SwitcherTrigger icon={current?.icon} prefix={label} text={current?.label ?? label} />
          }
        >
          {blocks.map(([group, list]) =>
            group === undefined ? (
              list.map(renderItem)
            ) : (
              <DropdownGroup key={`group:${group}`} label={group}>
                {list.map(renderItem)}
              </DropdownGroup>
            ),
          )}
        </Dropdown>
      </div>
    );
  },
);
SidebarSwitcher.displayName = 'SidebarSwitcher';
