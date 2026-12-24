import {
  cloneElement,
  createElement,
  createContext,
  forwardRef,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type ElementType,
  type HTMLAttributes,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  type SyntheticEvent,
} from 'react';
import { bindMenuKeys, placeMenuFallback } from '@efds-ui/behavior/internal';
import { cx } from '../../utils/cx';
import { AppLink } from '../LinkProvider/AppLink';

interface MenuContextValue {
  menuId: string;
  /** Modo menu (APG Menu Button): itens com papel de menu e foco por setas. */
  menu: boolean;
}

const MenuContext = createContext<MenuContextValue | undefined>(undefined);

type TriggerProps = {
  id?: string;
  popoverTarget?: string;
  'aria-expanded'?: boolean;
  'aria-haspopup'?: 'menu';
};

export interface DropdownProps extends Omit<HTMLAttributes<HTMLDivElement>, 'popover'> {
  /**
   * Gatilho: um `<Button>` (ou elemento que repasse `id`, `popoverTarget` e `aria-expanded`
   * ao botão). Receberá `popovertarget` e `aria-expanded` sincronizado com o menu.
   */
  trigger: ReactElement<TriggerProps>;
  /** Aberto (controlado). Use com `onOpenChange`. */
  open?: boolean;
  /** Aberto ao montar (não controlado). */
  defaultOpen?: boolean;
  /** Chamado quando o popover abre ou fecha (inclusive por Esc e clique fora). */
  onOpenChange?: (open: boolean) => void;
  /**
   * Modo menu (padrão APG Menu Button): `role="menu"`, itens `menuitem*`, foco nos itens por
   * setas, Home/End e digitação; Tab fecha. Sem ele vale o padrão disclosure (navegável por Tab).
   */
  menu?: boolean;
}

/** Estado do popover pelo evento `toggle` (ToggleEvent.newState; `:popover-open` como reserva). */
function isOpen(event: SyntheticEvent<HTMLElement>): boolean {
  const state = (event.nativeEvent as Partial<ToggleEvent>).newState;
  if (state) return state === 'open';
  try {
    return event.currentTarget.matches(':popover-open');
  } catch {
    return false;
  }
}

/**
 * Menu de ações no padrão disclosure (Popover API), sem `role="menu"`: navegável por Tab.
 * O contêiner é `role="group"` nomeado pelo gatilho (uma `div` sem role ignora `aria-labelledby`).
 * Abrir/fechar, Esc, clique fora e retorno de foco são nativos; o `aria-expanded` do gatilho
 * segue o evento `toggle`.
 */
export const Dropdown = forwardRef<HTMLDivElement, DropdownProps>(function Dropdown(
  {
    trigger,
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    menu: menuMode = false,
    className,
    children,
    id,
    onToggle,
    ...rest
  },
  ref,
) {
  const generated = useId();
  const menuId = id ?? `${generated}-menu`;
  const triggerId = trigger.props.id ?? `${generated}-trigger`;
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const initialOpen = useRef(defaultOpen);

  // Aberto ao montar (`defaultOpen`) e, controlado, acompanha `open`.
  useEffect(() => {
    const menu = menuRef.current;
    const wanted = openProp ?? initialOpen.current;
    initialOpen.current = false;
    if (!menu || (openProp === undefined && !wanted) || typeof menu.showPopover !== 'function') {
      return;
    }
    try {
      const shown = menu.matches(':popover-open');
      if (wanted && !shown) menu.showPopover();
      else if (!wanted && shown) menu.hidePopover();
    } catch {
      /* já no estado pedido */
    }
  }, [openProp]);

  // Popover "auto" fecha com Esc e clique fora, mas não quando o foco sai por Tab: com o menu
  // aberto, fecha se o foco for para fora do menu e do gatilho.
  useEffect(() => {
    if (!open) return;
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target as Node | null;
      const menu = menuRef.current;
      if (!menu || !target || menu.contains(target)) return;
      if (document.getElementById(triggerId)?.contains(target)) return;
      hideMenu(menuId);
    };
    document.addEventListener('focusin', onFocusIn);
    return () => document.removeEventListener('focusin', onFocusIn);
  }, [open, menuId, triggerId]);

  // Modo menu: setas, Home/End, digitação e Tab (código comum ao HTML, em @efds-ui/behavior).
  useEffect(() => {
    const menu = menuRef.current;
    if (!menuMode || !menu) return undefined;
    return bindMenuKeys(menu, () => {
      const el = document.getElementById(triggerId);
      return el ? [el] : [];
    });
  }, [menuMode, triggerId]);

  // Sem anchor positioning (Firefox), coloca o menu junto ao gatilho; com suporte não faz nada.
  useEffect(() => {
    const menu = menuRef.current;
    const triggerEl = document.getElementById(triggerId);
    if (!open || !menu || !triggerEl) return undefined;
    return placeMenuFallback(menu, triggerEl);
  }, [open, triggerId]);

  const setRefs = (node: HTMLDivElement | null) => {
    menuRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };

  return (
    <>
      {cloneElement(trigger, {
        id: triggerId,
        popoverTarget: menuId,
        'aria-expanded': open,
        ...(menuMode ? { 'aria-haspopup': 'menu' as const } : {}),
      })}
      <div
        {...rest}
        ref={setRefs}
        id={menuId}
        className={cx('eds-dropdown', className)}
        role={menuMode ? 'menu' : 'group'}
        aria-labelledby={triggerId}
        popover="auto"
        onToggle={(event) => {
          const next = isOpen(event);
          setOpen(next);
          onOpenChange?.(next);
          onToggle?.(event);
        }}
      >
        <MenuContext.Provider value={{ menuId, menu: menuMode }}>{children}</MenuContext.Provider>
      </div>
    </>
  );
});
Dropdown.displayName = 'Dropdown';

export type DropdownItemVariant = 'default' | 'danger';

export type DropdownItemKind = 'checkbox' | 'radio';

interface DropdownItemOwnProps {
  /** `danger` para ações destrutivas. Padrão: `default`. */
  variant?: DropdownItemVariant;
  /**
   * Só no modo menu: item marcável (`menuitemcheckbox` ou `menuitemradio`); marcar não fecha o
   * menu. Use com `checked`.
   */
  kind?: DropdownItemKind;
  /** Estado de um item `kind` (controlado: atualize-o em `onCheckedChange`). */
  checked?: boolean;
  /** Chamado ao acionar um item `kind`, com o novo estado (rádio: sempre `true`). */
  onCheckedChange?: (checked: boolean) => void;
}

export type DropdownItemAsButtonProps = DropdownItemOwnProps &
  ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };

export type DropdownItemAsLinkProps = DropdownItemOwnProps &
  AnchorHTMLAttributes<HTMLAnchorElement> & {
    /** Com `href`, o item é um `<a>` (navegação). */
    href: string;
    disabled?: boolean;
  };

export type DropdownItemProps = DropdownItemAsButtonProps | DropdownItemAsLinkProps;

type DropdownItemImplProps = DropdownItemOwnProps &
  HTMLAttributes<HTMLElement> & { href?: string; disabled?: boolean };

/** Fecha o popover do menu (o foco volta ao gatilho de forma síncrona, antes da ação). */
function hideMenu(menuId: string | undefined) {
  if (!menuId) return;
  try {
    document.getElementById(menuId)?.hidePopover();
  } catch {
    /* já fechado ou sem suporte */
  }
}

/**
 * Item do menu: `<button>` (ou `<a>` com `href`). Ao ser acionado fecha o popover **antes** do
 * `onClick`, para que o foco já esteja de volta no gatilho se a ação abrir um modal.
 * `disabled` vira `aria-disabled` (continua focável, não age e não fecha o menu).
 */
export const DropdownItem = forwardRef<HTMLElement, DropdownItemImplProps>(function DropdownItem(
  {
    variant = 'default',
    disabled = false,
    href,
    className,
    onClick,
    kind,
    checked,
    onCheckedChange,
    ...rest
  },
  ref,
) {
  const ctx = useContext(MenuContext);
  const menuId = ctx?.menuId;
  const inMenu = ctx?.menu ?? false;
  const checkable = inMenu && kind !== undefined;
  const isLink = href !== undefined;
  const handleClick = (event: MouseEvent<HTMLElement>) => {
    if (disabled) {
      event.preventDefault();
      return;
    }
    if (checkable) onCheckedChange?.(kind === 'radio' ? true : !checked);
    else hideMenu(menuId);
    onClick?.(event);
  };
  return createElement((isLink ? AppLink : 'button') as ElementType, {
    ...rest,
    ref: ref as Ref<HTMLElement>,
    className: cx(
      'eds-dropdown-item',
      variant === 'danger' && 'eds-dropdown-item-danger',
      className,
    ),
    'aria-disabled': disabled || undefined,
    ...(inMenu
      ? {
          role:
            kind === 'checkbox'
              ? 'menuitemcheckbox'
              : kind === 'radio'
                ? 'menuitemradio'
                : 'menuitem',
          'aria-checked': checkable ? Boolean(checked) : undefined,
          tabIndex: -1,
        }
      : {}),
    ...(isLink
      ? disabled
        ? // Sem href o <a> não é focável nem link: role + tabIndex mantêm o item alcançável (no
          // modo menu ele segue menuitem, com foco por setas).
          inMenu
          ? {}
          : { role: 'link', tabIndex: 0 }
        : { href }
      : {
          type: 'button',
          popoverTarget: disabled || checkable ? undefined : menuId,
          popoverTargetAction: disabled || checkable || !menuId ? undefined : 'hide',
        }),
    onClick: handleClick,
  });
}) as unknown as {
  (props: DropdownItemAsButtonProps & { ref?: Ref<HTMLButtonElement> }): ReactNode;
  (props: DropdownItemAsLinkProps & { ref?: Ref<HTMLAnchorElement> }): ReactNode;
  displayName?: string;
};
DropdownItem.displayName = 'DropdownItem';

export type DropdownSeparatorProps = HTMLAttributes<HTMLHRElement>;

export const DropdownSeparator = forwardRef<HTMLHRElement, DropdownSeparatorProps>(
  function DropdownSeparator({ className, ...rest }, ref) {
    return <hr {...rest} ref={ref} className={cx('eds-dropdown-separator', className)} />;
  },
);
DropdownSeparator.displayName = 'DropdownSeparator';

export interface DropdownGroupProps extends HTMLAttributes<HTMLDivElement> {
  /** Rótulo visível do grupo (nomeia o `role="group"`). */
  label: string;
}

/** Grupo de itens com rótulo visível (`role="group"` nomeado). */
export const DropdownGroup = forwardRef<HTMLDivElement, DropdownGroupProps>(function DropdownGroup(
  { label, children, ...rest },
  ref,
) {
  const labelId = useId();
  return (
    <div {...rest} ref={ref} role="group" aria-labelledby={labelId}>
      <div id={labelId} className="eds-dropdown-label">
        {label}
      </div>
      {children}
    </div>
  );
});
DropdownGroup.displayName = 'DropdownGroup';
