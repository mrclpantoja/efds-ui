import { defineComponent, h, onMounted, ref, watch, type PropType } from 'vue';
import { useControlAttrs } from '../composables/useControl';
import { cx } from '../utils/cx';

export type CheckboxSize = 'sm' | 'md' | 'lg';

/**
 * `<input type="checkbox" class="eds-checkbox">` com `v-model`: booleano, ou lista quando há
 * `value` e o modelo é um array (marca = inclui o valor). Com texto no slot o `<input>` fica
 * dentro de um `<label class="eds-check">`; sem texto (célula de tabela), use `aria-label`.
 * Atributos nativos vão para o `<input>`.
 */
export const Checkbox = defineComponent({
  name: 'EdsCheckbox',
  inheritAttrs: false,
  props: {
    modelValue: { type: [Boolean, Array] as PropType<boolean | unknown[]>, default: undefined },
    value: { type: [String, Number] as PropType<string | number>, default: undefined },
    /** Estado misto (propriedade DOM). O clique do usuário o desfaz: atualize seu estado. */
    indeterminate: { type: Boolean, default: false },
    size: { type: String as PropType<CheckboxSize>, default: 'md' },
    invalid: { type: Boolean, default: false },
    required: { type: Boolean, default: undefined },
  },
  emits: { 'update:modelValue': (_value: boolean | unknown[]) => true },
  setup(props, { attrs, emit, slots }) {
    const input = ref<HTMLInputElement | null>(null);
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
    const sync = () => {
      if (input.value) input.value.indeterminate = props.indeterminate;
    };
    onMounted(sync);
    watch(() => props.indeterminate, sync);

    const isChecked = () =>
      Array.isArray(props.modelValue)
        ? props.modelValue.includes(props.value)
        : props.modelValue === true;

    return () => {
      const { class: klass, ...rest } = attrs;
      const control$ = control.value;
      const field = h('input', {
        ...rest,
        ref: input,
        type: 'checkbox',
        class: cx(
          'eds-checkbox',
          props.size !== 'md' && `eds-checkbox-${props.size}`,
          // Sem rótulo próprio a classe do autor vai para o próprio campo.
          !slots.default && (klass as string),
        ),
        value: props.value === undefined ? undefined : String(props.value),
        checked: isChecked(),
        onChange: (event: Event) => {
          const checked = (event.target as HTMLInputElement).checked;
          if (Array.isArray(props.modelValue)) {
            const rest$ = props.modelValue.filter((item) => item !== props.value);
            emit('update:modelValue', checked ? [...rest$, props.value] : rest$);
          } else {
            emit('update:modelValue', checked);
          }
        },
        ...control$,
        'data-valid': undefined,
      });
      if (!slots.default) return field;
      return h('label', { class: cx('eds-check', klass as string) }, [field, slots.default()]);
    };
  },
});
