import { initTooltip } from '@efds-ui/behavior';
import { cloneVNode, computed, defineComponent, Fragment, h, ref, type PropType } from 'vue';
import { useEdsBehavior } from '../composables/useEdsBehavior';
import { uid } from '../utils/uid';
import { firstVNode, joinIds } from '../utils/vnodes';

export type Placement = 'top' | 'bottom' | 'start' | 'end';

/**
 * Tooltip (WCAG 1.4.13): hover com atraso e foco mostram, Esc dispensa, o ponteiro pode ir ao balão.
 * Slot `default`: o gatilho, um único elemento focável (recebe `aria-describedby` e
 * `data-eds-tooltip`). Só texto, nunca interativo. O nome do gatilho não vem daqui: botão só de
 * ícone continua exigindo `aria-label`.
 */
export const Tooltip = defineComponent({
  name: 'EdsTooltip',
  props: {
    /** Dica curta. */
    content: { type: String, required: true },
    /** Lado preferido; vira para o oposto quando não cabe. Padrão: `top`. */
    placement: { type: String as PropType<Placement>, default: 'top' },
  },
  setup(props, { slots }) {
    const id = uid('eds-tooltip');
    const tip = ref<HTMLElement | null>(null);
    const trigger = computed(() => tip.value?.previousElementSibling ?? null);
    useEdsBehavior(trigger, { init: initTooltip });
    return () => {
      const child = firstVNode(slots.default?.());
      const own = child?.props?.['aria-describedby'] as string | undefined;
      return h(Fragment, [
        child
          ? cloneVNode(child, {
              'aria-describedby': joinIds(own, id),
              'data-eds-tooltip': props.placement,
            })
          : null,
        h(
          'span',
          { ref: tip, id, class: 'eds-tooltip', role: 'tooltip', popover: 'manual' },
          props.content,
        ),
      ]);
    };
  },
});
