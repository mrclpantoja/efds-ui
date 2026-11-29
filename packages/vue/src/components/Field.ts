import { computed, defineComponent, h } from 'vue';
import { provideField } from '../composables/useControl';
import { uid } from '../utils/uid';

/**
 * Rótulo + controle + ajuda/erro. Liga `for`/`id` e `aria-describedby`, e propaga `aria-invalid` e
 * `required` ao Input, Textarea, Select ou Combobox filho. Um único controle no slot.
 * Para grupos de caixas e rádios, use `Fieldset`.
 */
export const Field = defineComponent({
  name: 'EdsField',
  props: {
    /** Rótulo visível (obrigatório: campo sem rótulo não é acessível). */
    label: { type: String, required: true },
    helper: { type: String, default: undefined },
    /** Erro: o controle recebe `aria-invalid="true"` e a descrição. */
    error: { type: String, default: undefined },
    /** Sucesso: o controle recebe `data-valid`. Ignorado se houver `error`. */
    success: { type: String, default: undefined },
    /** `required` real no controle + asterisco no rótulo. */
    required: { type: Boolean, default: false },
    /** id do controle (padrão: gerado). */
    controlId: { type: String, default: undefined },
  },
  setup(props, { slots }) {
    const generated = uid('eds-field');
    const id = computed(() => props.controlId ?? generated);
    const has = (text: string | undefined) => text !== undefined && text !== '';
    const hasHelper = computed(() => has(props.helper));
    const hasError = computed(() => has(props.error));
    const hasSuccess = computed(() => !hasError.value && has(props.success));
    provideField(
      computed(() => ({
        id: id.value,
        labelId: `${id.value}-label`,
        describedBy:
          [
            hasHelper.value && `${id.value}-helper`,
            hasError.value && `${id.value}-error`,
            hasSuccess.value && `${id.value}-success`,
          ]
            .filter(Boolean)
            .join(' ') || undefined,
        invalid: hasError.value,
        valid: hasSuccess.value,
        required: props.required || undefined,
      })),
    );
    return () =>
      h('div', { class: 'eds-field' }, [
        h(
          'label',
          {
            class: 'eds-label',
            id: `${id.value}-label`,
            for: id.value,
            'data-required': props.required ? '' : undefined,
          },
          props.label,
        ),
        slots.default?.(),
        hasHelper.value
          ? h('p', { class: 'eds-helper', id: `${id.value}-helper` }, props.helper)
          : null,
        hasError.value
          ? h('p', { class: 'eds-error', id: `${id.value}-error` }, props.error)
          : null,
        hasSuccess.value
          ? h('p', { class: 'eds-success', id: `${id.value}-success` }, props.success)
          : null,
      ]);
  },
});
