import { initDropdown } from '@efds-ui/behavior';
import {
  cloneVNode,
  defineComponent,
  Fragment,
  h,
  inject,
  provide,
  ref,
  type InjectionKey,
  type PropType,
} from 'vue';
import { useEdsBehavior } from '../composables/useEdsBehavior';
import { usePopoverOpen } from '../composables/usePopoverOpen';
import { cx } from '../utils/cx';
import { uid } from '../utils/uid';
import { firstVNode } from '../utils/vnodes';

const MenuKey: InjectionKey<string> = Symbol('eds-dropdown');

/**
 * Menu de ações no padrão disclosure (sem `role="menu"`, navegável por Tab), sobre a Popover API.
 * Slot `trigger`: um único botão (ou `Button`), que recebe `id`, `popovertarget` e `aria-expanded`.
 * Slot `default`: `DropdownItem`s. `v-model:open` abre e fecha por código; o clique fora, o Esc e a
 * escolha de um item devolvem o estado.
 */
export const Dropdown = defineComponent({
  name: 'EdsDropdown',
  inheritAttrs: false,
  props: {
    open: { type: Boolean as PropType<boolean | undefined>, default: undefined },
  },
  emits: { 'update:open': (_open: boolean) => true },
  setup(props, { slots, emit, attrs }) {
    const menuId = (attrs.id as string | undefined) ?? uid('eds-dropdown');
    const triggerId = uid('eds-dropdown-trigger');
    const menu = ref<HTMLElement | null>(null);
    provide(MenuKey, menuId);
    useEdsBehavior(menu, { init: initDropdown });
    usePopoverOpen(
      menu,
      () => props.open,
      (open) => emit('update:open', open),
    );
    return () => {
      const trigger = firstVNode(slots.trigger?.());
      const id = (trigger?.props?.id as string | undefined) ?? triggerId;
      return h(Fragment, [
        trigger
          ? cloneVNode(trigger, { id, popovertarget: menuId, 'aria-expanded': 'false' })
          : null,
        h(
          'div',
          {
            ...attrs,
            ref: menu,
            id: menuId,
            class: cx('eds-dropdown', attrs.class as string),
            role: 'group',
            'aria-labelledby': id,
            popover: 'auto',
          },
          slots.default?.(),
        ),
      ]);
    };
  },
});

/**
 * Item do menu: `<button>` (ou `<a>` com `href`). Escolher fecha o menu. `variant="danger"` para
 * ações destrutivas; `disabled` vira `aria-disabled` (focável, sem ação).
 */
export const DropdownItem = defineComponent({
  name: 'EdsDropdownItem',
  props: {
    variant: { type: String as PropType<'default' | 'danger'>, default: 'default' },
    disabled: { type: Boolean, default: false },
    href: { type: String, default: undefined },
  },
  setup(props, { slots }) {
    const menuId = inject(MenuKey, undefined);
    return () =>
      h(
        props.href !== undefined ? 'a' : 'button',
        {
          class: cx('eds-dropdown-item', props.variant === 'danger' && 'eds-dropdown-item-danger'),
          ...(props.href !== undefined ? { href: props.href } : { type: 'button' }),
          'aria-disabled': props.disabled ? 'true' : undefined,
          ...(props.disabled || !menuId
            ? {}
            : { popovertarget: menuId, popovertargetaction: 'hide' }),
        },
        slots.default?.(),
      );
  },
});

/** Separador entre grupos de itens. */
export const DropdownSeparator = defineComponent({
  name: 'EdsDropdownSeparator',
  setup() {
    return () => h('hr', { class: 'eds-dropdown-separator' });
  },
});
