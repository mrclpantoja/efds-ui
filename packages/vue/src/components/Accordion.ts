import {
  defineComponent,
  h,
  inject,
  provide,
  ref,
  watch,
  type InjectionKey,
  type PropType,
} from 'vue';
import { cx } from '../utils/cx';
import { uid } from '../utils/uid';

const ExclusiveKey: InjectionKey<string | undefined> = Symbol('eds-accordion');

/** Grupo de itens recolhíveis sobre `<details>`: o navegador cuida de tudo, sem JavaScript. */
export const Accordion = defineComponent({
  name: 'EdsAccordion',
  props: {
    /** Só um item aberto por vez (o mesmo `name` em todos os `<details>`, nativo). */
    exclusive: { type: Boolean, default: false },
    /** Sem a borda externa: linhas só entre os itens. */
    flush: { type: Boolean, default: false },
  },
  setup(props, { slots }) {
    const name = uid('eds-accordion');
    provide(ExclusiveKey, props.exclusive ? name : undefined);
    return () =>
      h(
        'div',
        { class: cx('eds-accordion', props.flush && 'eds-accordion-flush') },
        slots.default?.(),
      );
  },
});

/**
 * Item: `<details>` + `<summary>`. `v-model:open` (ou `defaultOpen`) acompanha o estado, inclusive
 * quando outro item do grupo exclusivo o fecha. `disabled`: `aria-disabled` no gatilho, que não
 * alterna. Slot `title` ou prop `title` para o texto do gatilho.
 */
export const AccordionItem = defineComponent({
  name: 'EdsAccordionItem',
  props: {
    title: { type: String, default: undefined },
    open: { type: Boolean as PropType<boolean | undefined>, default: undefined },
    defaultOpen: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
  },
  emits: { 'update:open': (_open: boolean) => true },
  setup(props, { slots, emit }) {
    const name = inject(ExclusiveKey, undefined);
    const isOpen = ref(props.open ?? props.defaultOpen);
    watch(
      () => props.open,
      (value) => {
        if (value !== undefined) isOpen.value = value;
      },
    );
    return () =>
      h(
        'details',
        {
          class: 'eds-accordion-item',
          name,
          open: isOpen.value,
          onToggle: (event: Event) => {
            const next = (event.currentTarget as HTMLDetailsElement).open;
            if (next === isOpen.value) return;
            isOpen.value = next;
            emit('update:open', next);
          },
        },
        [
          h(
            'summary',
            {
              class: 'eds-accordion-trigger',
              'aria-disabled': props.disabled ? 'true' : undefined,
              onClick: (event: MouseEvent) => {
                if (props.disabled) event.preventDefault();
              },
            },
            slots.title ? slots.title() : props.title,
          ),
          h('div', { class: 'eds-accordion-panel' }, slots.default?.()),
        ],
      );
  },
});
