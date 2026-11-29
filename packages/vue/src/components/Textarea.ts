import { defineComponent, h, type PropType } from 'vue';
import { useControlAttrs } from '../composables/useControl';
import { cx } from '../utils/cx';

export type TextareaSize = 'sm' | 'md' | 'lg';

/** `<textarea class="eds-textarea">` com `v-model`. Atributos nativos vão para o `<textarea>`. */
export const Textarea = defineComponent({
  name: 'EdsTextarea',
  inheritAttrs: false,
  props: {
    modelValue: { type: String, default: undefined },
    size: { type: String as PropType<TextareaSize>, default: 'md' },
    invalid: { type: Boolean, default: false },
    valid: { type: Boolean, default: false },
    required: { type: Boolean, default: undefined },
  },
  emits: { 'update:modelValue': (_value: string) => true },
  setup(props, { attrs, emit }) {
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
      return h('textarea', {
        ...rest,
        class: cx(
          'eds-textarea',
          props.size !== 'md' && `eds-textarea-${props.size}`,
          klass as string,
        ),
        value: props.modelValue,
        onInput: (event: Event) =>
          emit('update:modelValue', (event.target as HTMLTextAreaElement).value),
        ...control.value,
      });
    };
  },
});
