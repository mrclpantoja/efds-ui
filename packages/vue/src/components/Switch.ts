import { defineComponent, h, type PropType } from 'vue';
import { useControlAttrs } from '../composables/useControl';
import { cx } from '../utils/cx';

export type SwitchSize = 'sm' | 'md' | 'lg';

/**
 * `<input type="checkbox" role="switch" class="eds-switch">` com `v-model` booleano, dentro de
 * `<label class="eds-check">`. O texto do slot descreve o estado ligado, não uma ação.
 */
export const Switch = defineComponent({
  name: 'EdsSwitch',
  inheritAttrs: false,
  props: {
    modelValue: { type: Boolean, default: false },
    size: { type: String as PropType<SwitchSize>, default: 'md' },
    invalid: { type: Boolean, default: false },
    required: { type: Boolean, default: undefined },
  },
  emits: { 'update:modelValue': (_value: boolean) => true },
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
          type: 'checkbox',
          role: 'switch',
          class: cx('eds-switch', props.size !== 'md' && `eds-switch-${props.size}`),
          checked: props.modelValue,
          onChange: (event: Event) =>
            emit('update:modelValue', (event.target as HTMLInputElement).checked),
          ...control.value,
          'data-valid': undefined,
        }),
        slots.default?.(),
      ]);
    };
  },
});
