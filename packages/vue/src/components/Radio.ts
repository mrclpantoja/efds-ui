import { defineComponent, h, type PropType } from 'vue';
import { useControlAttrs } from '../composables/useControl';
import { cx } from '../utils/cx';

export type RadioSize = 'sm' | 'md' | 'lg';

/**
 * `<input type="radio" class="eds-radio">` dentro de `<label class="eds-check">`. `v-model` guarda o
 * `value` da opção marcada; repita o mesmo `name` em todas as opções do grupo e use `Fieldset`
 * para nomear o grupo.
 */
export const Radio = defineComponent({
  name: 'EdsRadio',
  inheritAttrs: false,
  props: {
    modelValue: { type: String, default: undefined },
    /** Valor da opção (obrigatório). */
    value: { type: String, required: true },
    size: { type: String as PropType<RadioSize>, default: 'md' },
    invalid: { type: Boolean, default: false },
    required: { type: Boolean, default: undefined },
  },
  emits: { 'update:modelValue': (_value: string) => true },
  setup(props, { attrs, emit, slots }) {
    const control = useControlAttrs(
      () => ({
        id: attrs.id as string | undefined,
        describedBy: attrs['aria-describedby'] as string | undefined,
        invalid: props.invalid,
        required: props.required ?? (attrs.required as boolean | undefined),
        ariaInvalid: attrs['aria-invalid'],
      }),
      { useId: false },
    );
    return () => {
      const { class: klass, ...rest } = attrs;
      return h('label', { class: cx('eds-check', klass as string) }, [
        h('input', {
          ...rest,
          type: 'radio',
          class: cx('eds-radio', props.size !== 'md' && `eds-radio-${props.size}`),
          value: props.value,
          checked: props.modelValue === props.value,
          onChange: () => emit('update:modelValue', props.value),
          ...control.value,
          'data-valid': undefined,
        }),
        slots.default?.(),
      ]);
    };
  },
});
