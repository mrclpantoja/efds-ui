import { computed, defineComponent, h, ref, type PropType } from 'vue';
import { initMask } from '@efds-ui/behavior';
import { useControlAttrs } from '../composables/useControl';
import { useEdsBehavior } from '../composables/useEdsBehavior';
import { cx } from '../utils/cx';

export type InputSize = 'sm' | 'md' | 'lg';

/** Máscaras prontas; qualquer outra string é um padrão (`0` dígito, `A` letra, `*` qualquer). */
export type InputMaskName =
  | 'telefone'
  | 'cpf'
  | 'cnpj'
  | 'cpf-cnpj'
  | 'cep'
  | 'moeda'
  | 'numero'
  | 'hora'
  | 'competencia'
  | 'processo';

interface MaskChange {
  value: string;
  raw: string;
}

/**
 * `<input class="eds-input">` com `v-model` (o valor do campo; com `mask`, o mascarado).
 * `mask` liga a máscara de entrada do behavior (`data-eds-mask`); `unmask` envia só os caracteres
 * significativos num hidden com o mesmo `name`. A máscara não valida. Atributos nativos
 * (`type`, `name`, `placeholder`...) vão para o `<input>`.
 */
export const Input = defineComponent({
  name: 'EdsInput',
  inheritAttrs: false,
  props: {
    modelValue: { type: [String, Number] as PropType<string | number>, default: undefined },
    size: { type: String as PropType<InputSize>, default: 'md' },
    invalid: { type: Boolean, default: false },
    valid: { type: Boolean, default: false },
    required: { type: Boolean, default: undefined },
    mask: {
      type: String as PropType<InputMaskName | (string & Record<never, never>)>,
      default: undefined,
    },
    /** Casas decimais de `moeda` e `numero`. */
    maskDecimals: { type: Number, default: undefined },
    maskPrefix: { type: String, default: undefined },
    maskNegative: { type: Boolean, default: false },
    /** Com `name`, o campo visível perde o `name` e um hidden leva o valor limpo. */
    unmask: { type: Boolean, default: false },
  },
  emits: {
    'update:modelValue': (_value: string) => true,
    /** Valor mascarado e valor limpo, a cada alteração (só com `mask`). */
    maskChange: (_masked: string, _raw: string) => true,
  },
  setup(props, { attrs, emit }) {
    const el = ref<HTMLInputElement | null>(null);
    const control = useControlAttrs(() => ({
      id: attrs.id as string | undefined,
      describedBy: attrs['aria-describedby'] as string | undefined,
      invalid: props.invalid,
      valid: props.valid,
      required: props.required ?? (attrs.required as boolean | undefined),
      ariaInvalid: attrs['aria-invalid'],
    }));
    // A máscara muda o valor depois do `input`: o v-model lê o valor já mascarado.
    useEdsBehavior(el, {
      init: initMask,
      events: {
        'mask-change': (detail: MaskChange) => {
          emit('update:modelValue', detail.value);
          emit('maskChange', detail.value, detail.raw);
        },
      },
    });
    const maskAttrs = computed(() =>
      props.mask === undefined
        ? {}
        : {
            'data-eds-mask': props.mask,
            'data-eds-mask-decimals': props.maskDecimals,
            'data-eds-mask-prefix': props.maskPrefix,
            'data-eds-mask-negative': props.maskNegative ? '' : undefined,
            'data-eds-mask-unmask': props.unmask ? '' : undefined,
          },
    );
    return () => {
      const { class: klass, ...rest } = attrs;
      return h('input', {
        ...rest,
        ...maskAttrs.value,
        ref: el,
        class: cx('eds-input', props.size !== 'md' && `eds-input-${props.size}`, klass as string),
        value: props.modelValue,
        onInput: (event: Event) => {
          // Com máscara, quem avisa é o `eds:mask-change` (valor já mascarado).
          if (props.mask === undefined) {
            emit('update:modelValue', (event.target as HTMLInputElement).value);
          }
        },
        ...control.value,
      });
    };
  },
});
