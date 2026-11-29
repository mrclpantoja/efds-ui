import { computed, defineComponent, h } from 'vue';
import { uid } from '../utils/uid';

/**
 * Grupo de caixas ou rádios: `<fieldset class="eds-fieldset">` com `<legend>`, ajuda e erro ligados
 * por `aria-describedby`. Para campos de texto, use `Field`.
 */
export const Fieldset = defineComponent({
  name: 'EdsFieldset',
  props: {
    /** Título do grupo (obrigatório: nomeia o grupo). */
    legend: { type: String, required: true },
    helper: { type: String, default: undefined },
    error: { type: String, default: undefined },
    required: { type: Boolean, default: false },
  },
  setup(props, { slots }) {
    const id = uid('eds-fieldset');
    const hasError = computed(() => props.error !== undefined && props.error !== '');
    const hasHelper = computed(() => props.helper !== undefined && props.helper !== '');
    return () =>
      h(
        'fieldset',
        {
          class: 'eds-fieldset',
          'aria-describedby':
            [hasHelper.value && `${id}-helper`, hasError.value && `${id}-error`]
              .filter(Boolean)
              .join(' ') || undefined,
        },
        [
          h(
            'legend',
            { class: 'eds-legend', 'data-required': props.required ? '' : undefined },
            props.legend,
          ),
          slots.default?.(),
          hasHelper.value
            ? h('p', { class: 'eds-helper', id: `${id}-helper` }, props.helper)
            : null,
          hasError.value ? h('p', { class: 'eds-error', id: `${id}-error` }, props.error) : null,
        ],
      );
  },
});
