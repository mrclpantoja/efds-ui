import { initPopover } from '@efds-ui/behavior';
import { cloneVNode, computed, defineComponent, Fragment, h, ref, type PropType } from 'vue';
import { useEdsBehavior } from '../composables/useEdsBehavior';
import { usePopoverOpen } from '../composables/usePopoverOpen';
import { cx } from '../utils/cx';
import { uid } from '../utils/uid';
import { firstVNode } from '../utils/vnodes';
import type { Placement } from './Tooltip';

/**
 * Popover nativo (`popover="auto"`): clique fora e Esc fecham sem JS; o behavior posiciona,
 * sincroniza `aria-expanded` e devolve o foco ao gatilho. Conteúdo curto e opcional: nada essencial
 * só aqui. O painel precisa de nome: `title` visível ou `aria-label`.
 * Slots: `trigger` (um botão), `default` (conteúdo) e `actions` (rodapé do painel). `v-model:open`.
 */
export const Popover = defineComponent({
  name: 'EdsPopover',
  inheritAttrs: false,
  props: {
    title: { type: String, default: undefined },
    placement: { type: String as PropType<Placement>, default: 'bottom' },
    open: { type: Boolean as PropType<boolean | undefined>, default: undefined },
  },
  emits: { 'update:open': (_open: boolean) => true },
  setup(props, { slots, emit, attrs }) {
    const id = (attrs.id as string | undefined) ?? uid('eds-popover');
    const titleId = `${id}-title`;
    const panel = ref<HTMLElement | null>(null);
    const trigger = computed(() => panel.value?.previousElementSibling ?? null);
    useEdsBehavior(trigger, { init: initPopover });
    usePopoverOpen(
      panel,
      () => props.open,
      (open) => emit('update:open', open),
    );
    if (props.title === undefined && !attrs['aria-label'] && !attrs['aria-labelledby']) {
      console.warn('[efDS.ui] <Popover> exige title ou aria-label.');
    }
    return () => {
      const button = firstVNode(slots.trigger?.());
      const actions = slots.actions?.();
      return h(Fragment, [
        button
          ? cloneVNode(button, {
              popovertarget: id,
              'aria-expanded': 'false',
              'data-eds-popover': props.placement,
            })
          : null,
        h(
          'div',
          {
            role: 'dialog',
            ...attrs,
            ref: panel,
            id,
            popover: 'auto',
            class: cx('eds-popover', attrs.class as string),
            'aria-labelledby': props.title !== undefined ? titleId : undefined,
          },
          [
            props.title !== undefined
              ? h('h2', { class: 'eds-popover-title', id: titleId }, props.title)
              : null,
            slots.default?.(),
            actions ? h('div', { class: 'eds-popover-actions' }, actions) : null,
          ],
        ),
      ]);
    };
  },
});
