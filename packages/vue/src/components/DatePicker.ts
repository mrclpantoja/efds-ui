import { initDatepicker } from '@efds-ui/behavior';
import { computed, defineComponent, h, ref, watch, type PropType } from 'vue';
import { useControlAttrs } from '../composables/useControl';
import { useEdsBehavior } from '../composables/useEdsBehavior';
import { cx } from '../utils/cx';
import { mergeTexts } from '../utils/texts';
import { uid } from '../utils/uid';

export interface DatePickerTexts {
  /** Nome do botão que abre o calendário. Padrão: "Escolher data". */
  toggle: string;
}

/**
 * Campo de data com máscara dd/mm/aaaa e calendário em diálogo (padrão APG Date Picker Dialog),
 * sobre o behavior. `v-model` guarda a data em ISO (`aaaa-mm-dd`, ou `''` sem data), que também
 * vai no hidden enviado no formulário (`name`). `min` e `max` em ISO.
 *
 * Limite: mudar `modelValue` por código recria o campo (o behavior é ligado de novo).
 */
export const DatePicker = defineComponent({
  name: 'EdsDatePicker',
  inheritAttrs: false,
  props: {
    modelValue: { type: String, default: undefined },
    name: { type: String, default: undefined },
    min: { type: String, default: undefined },
    max: { type: String, default: undefined },
    placeholder: { type: String, default: 'dd/mm/aaaa' },
    readonly: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    invalid: { type: Boolean, default: false },
    required: { type: Boolean, default: undefined },
    texts: { type: Object as PropType<Partial<DatePickerTexts>>, default: undefined },
  },
  emits: { 'update:modelValue': (_value: string) => true },
  setup(props, { attrs, emit }) {
    const root = ref<HTMLElement | null>(null);
    const fallbackId = uid('eds-date');
    const control = useControlAttrs(() => ({
      id: attrs.id as string | undefined,
      describedBy: attrs['aria-describedby'] as string | undefined,
      invalid: props.invalid,
      required: props.required,
      ariaInvalid: attrs['aria-invalid'],
    }));
    const inputId = computed(() => control.value.id ?? fallbackId);

    const generation = ref(0);
    let last = props.modelValue ?? '';
    watch(
      () => props.modelValue,
      (value) => {
        if ((value ?? '') !== last) {
          last = value ?? '';
          generation.value += 1;
        }
      },
    );
    useEdsBehavior(root, {
      init: initDatepicker,
      rebindOn: generation,
      events: {
        'date-change': (detail: { value: string | null }) => {
          last = detail.value ?? '';
          emit('update:modelValue', last);
        },
      },
    });

    return () => {
      const { class: klass, id: _id, ...rest } = attrs;
      void _id;
      return h(
        'div',
        {
          key: generation.value,
          ref: root,
          class: cx('eds-datepicker', klass as string),
          'data-eds-datepicker': '',
          'data-eds-min': props.min,
          'data-eds-max': props.max,
        },
        [
          h('input', {
            ...rest,
            ...control.value,
            id: inputId.value,
            class: 'eds-input eds-datepicker-input',
            type: 'text',
            inputmode: 'numeric',
            maxlength: 10,
            placeholder: props.placeholder,
            autocomplete: 'off',
            readonly: props.readonly,
            disabled: props.disabled,
          }),
          h('button', {
            type: 'button',
            class: 'eds-datepicker-toggle',
            'aria-label': mergeTexts<DatePickerTexts>({ toggle: 'Escolher data' }, props.texts)
              .toggle,
          }),
          h('input', { type: 'hidden', name: props.name, value: props.modelValue ?? '' }),
          h('div', { class: 'eds-calendar', popover: 'manual' }),
          h('span', { class: 'eds-visually-hidden', role: 'status' }),
        ],
      );
    };
  },
});
