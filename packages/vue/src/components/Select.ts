import { defineComponent, h, type PropType } from 'vue';
import { useControlAttrs } from '../composables/useControl';
import { cx } from '../utils/cx';

export type SelectSize = 'sm' | 'md' | 'lg';

const BLOCKED_KEYS = new Set([
  'ArrowDown',
  'ArrowUp',
  'ArrowLeft',
  'ArrowRight',
  'Home',
  'End',
  'PageUp',
  'PageDown',
  ' ',
]);

/**
 * `<select class="eds-select">` nativo com `v-model`. Passe `<option>`/`<optgroup>` no slot.
 * Só leitura (`readonly`): o `<select>` não tem o atributo, então a lista não abre e o valor
 * não muda, mas o campo continua focável e vai no envio.
 */
export const Select = defineComponent({
  name: 'EdsSelect',
  inheritAttrs: false,
  props: {
    modelValue: { type: [String, Number] as PropType<string | number>, default: undefined },
    size: { type: String as PropType<SelectSize>, default: 'md' },
    invalid: { type: Boolean, default: false },
    valid: { type: Boolean, default: false },
    required: { type: Boolean, default: undefined },
    readonly: { type: Boolean, default: false },
  },
  emits: { 'update:modelValue': (_value: string) => true },
  setup(props, { attrs, emit, slots }) {
    const control = useControlAttrs(() => ({
      id: attrs.id as string | undefined,
      describedBy: attrs['aria-describedby'] as string | undefined,
      invalid: props.invalid,
      valid: props.valid,
      required: props.required ?? (attrs.required as boolean | undefined),
      ariaInvalid: attrs['aria-invalid'],
    }));
    return () => {
      const { class: klass, ...rest } = attrs;
      return h(
        'select',
        {
          ...rest,
          class: cx(
            'eds-select',
            props.size !== 'md' && `eds-select-${props.size}`,
            klass as string,
          ),
          value: props.modelValue,
          onChange: (event: Event) =>
            emit('update:modelValue', (event.target as HTMLSelectElement).value),
          'aria-readonly': props.readonly || undefined,
          onMousedown: (event: MouseEvent) => {
            if (!props.readonly) return;
            event.preventDefault();
            (event.currentTarget as HTMLElement).focus();
          },
          onKeydown: (event: KeyboardEvent) => {
            if (!props.readonly) return;
            const typeahead =
              event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey;
            if (BLOCKED_KEYS.has(event.key) || typeahead) event.preventDefault();
          },
          ...control.value,
        },
        slots.default?.(),
      );
    };
  },
});
