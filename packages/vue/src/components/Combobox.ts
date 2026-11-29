import { initCombobox } from '@efds-ui/behavior';
import { computed, defineComponent, h, ref, watch, type PropType } from 'vue';
import { useControlAttrs, useField } from '../composables/useControl';
import { useEdsBehavior } from '../composables/useEdsBehavior';
import { cx } from '../utils/cx';
import { mergeTexts } from '../utils/texts';
import { uid } from '../utils/uid';

export interface ComboboxOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface ComboboxTexts {
  /** Mensagem sem resultados. */
  empty: string;
  /** Mensagem de carregamento (fonte remota). */
  loading: string;
}

/**
 * Autocomplete (padrão APG list autocomplete) sobre o behavior: filtro sem acento nem caixa, setas,
 * Enter, Esc e anúncio em região de status. `v-model` guarda o `value` da opção escolhida (o campo
 * hidden). Dentro de um `Field`, o rótulo, o `id` e a descrição já ficam ligados.
 *
 * Limite: mudar `modelValue` por código recria o campo (o behavior é ligado de novo).
 * Para fonte remota, passe `source` (URL) em vez de `options`.
 */
export const Combobox = defineComponent({
  name: 'EdsCombobox',
  inheritAttrs: false,
  props: {
    modelValue: { type: String, default: undefined },
    options: { type: Array as PropType<ComboboxOption[]>, default: () => [] },
    /** `name` do campo hidden enviado no formulário. */
    name: { type: String, default: undefined },
    /** Fonte remota (`data-eds-source`): URL que devolve as opções. */
    source: { type: String, default: undefined },
    minChars: { type: Number, default: undefined },
    /** Aceita texto que não está na lista (o hidden acompanha o digitado). */
    freeText: { type: Boolean, default: false },
    readonly: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    invalid: { type: Boolean, default: false },
    required: { type: Boolean, default: undefined },
    /** Nome da lista quando não há `Field` (o `aria-labelledby` do Field vence). */
    listLabel: { type: String, default: undefined },
    texts: { type: Object as PropType<Partial<ComboboxTexts>>, default: undefined },
  },
  emits: {
    'update:modelValue': (_value: string) => true,
    /** Escolha feita: `value` e `label` da opção. */
    change: (_value: string, _label: string) => true,
  },
  setup(props, { attrs, emit }) {
    const root = ref<HTMLElement | null>(null);
    const field = useField();
    const fallbackId = uid('eds-combobox');
    const control = useControlAttrs(() => ({
      id: attrs.id as string | undefined,
      describedBy: attrs['aria-describedby'] as string | undefined,
      invalid: props.invalid,
      required: props.required,
      ariaInvalid: attrs['aria-invalid'],
    }));
    const inputId = computed(() => control.value.id ?? fallbackId);
    const listId = computed(() => `${inputId.value}-lista`);

    // Mudança vinda de fora recria o campo: o behavior lê o valor inicial do hidden.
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
      init: initCombobox,
      rebindOn: generation,
      events: {
        'combobox-change': (detail: { value: string; label: string }) => {
          last = detail.value;
          emit('update:modelValue', detail.value);
          emit('change', detail.value, detail.label);
        },
      },
    });

    return () => {
      const t = mergeTexts<ComboboxTexts>(
        { empty: 'Nenhum resultado', loading: 'Carregando…' },
        props.texts,
      );
      const { class: klass, id: _id, ...rest } = attrs;
      void _id;
      const current = props.options.find((o) => o.value === (props.modelValue ?? ''));
      const labelledBy = field.value.labelId;
      return h(
        'div',
        {
          key: generation.value,
          ref: root,
          class: cx('eds-combobox', klass as string),
          'data-eds-source': props.source,
          'data-eds-min-chars': props.minChars,
          'data-eds-free-text': props.freeText ? '' : undefined,
        },
        [
          h('input', {
            ...rest,
            ...control.value,
            id: inputId.value,
            class: 'eds-input',
            type: 'text',
            role: 'combobox',
            'aria-autocomplete': 'list',
            'aria-expanded': 'false',
            'aria-controls': listId.value,
            autocomplete: 'off',
            value: current?.label ?? '',
            readonly: props.readonly,
            disabled: props.disabled,
          }),
          h('input', { type: 'hidden', name: props.name, value: props.modelValue ?? '' }),
          h('div', { class: 'eds-combobox-popup', popover: 'manual' }, [
            h(
              'ul',
              {
                id: listId.value,
                class: 'eds-combobox-listbox',
                role: 'listbox',
                'aria-labelledby': labelledBy,
                'aria-label': labelledBy ? undefined : props.listLabel,
              },
              props.options.map((option, index) =>
                h(
                  'li',
                  {
                    key: option.value,
                    id: `${listId.value}-${index + 1}`,
                    class: 'eds-combobox-option',
                    role: 'option',
                    'data-value': option.value,
                    'aria-disabled': option.disabled ? 'true' : undefined,
                  },
                  option.label,
                ),
              ),
            ),
            h('p', { class: 'eds-combobox-empty', hidden: true }, t.empty),
            h('p', { class: 'eds-combobox-loading', hidden: true }, [
              h('span', { class: 'eds-spinner eds-spinner-sm', 'aria-hidden': 'true' }),
              ` ${t.loading}`,
            ]),
          ]),
          h('span', { class: 'eds-visually-hidden', role: 'status' }),
        ],
      );
    };
  },
});
