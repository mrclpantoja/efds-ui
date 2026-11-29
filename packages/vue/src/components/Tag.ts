import { defineComponent, h, type PropType } from 'vue';
import { cx } from '../utils/cx';
import { mergeTexts } from '../utils/texts';

export type TagTone = 'neutral' | 'accent' | 'info' | 'success' | 'warning' | 'danger';

export interface TagTexts {
  /** Nome do botão de remover (recebe o texto da tag). Padrão: "Remover {texto}". */
  remove: (label: string) => string;
}

/**
 * Rótulo de classificação (área, categoria, marcador). Não é interativo: só o botão de remover
 * recebe foco. Com `removable`, emite `remove`; o nome do botão vem de `removeLabel` ou do texto
 * do slot (string). Badge diz o estado de um registro; Tag classifica.
 */
export const Tag = defineComponent({
  name: 'EdsTag',
  props: {
    tone: { type: String as PropType<TagTone>, default: 'neutral' },
    removable: { type: Boolean, default: false },
    /** Nome acessível do botão de remover (padrão: "Remover {texto}"). */
    removeLabel: { type: String, default: undefined },
    texts: { type: Object as PropType<Partial<TagTexts>>, default: undefined },
  },
  emits: { remove: () => true },
  setup(props, { slots, emit }) {
    return () => {
      const content = slots.default?.();
      const text = (content ?? [])
        .map((node) => (typeof node.children === 'string' ? node.children : ''))
        .join('')
        .trim();
      const t = mergeTexts<TagTexts>({ remove: (label) => `Remover ${label}` }, props.texts);
      return h(
        'span',
        { class: cx('eds-tag', props.tone !== 'neutral' && `eds-tag-${props.tone}`) },
        [
          content,
          props.removable
            ? h('button', {
                type: 'button',
                class: 'eds-tag-remove',
                'aria-label': props.removeLabel ?? t.remove(text),
                onClick: () => emit('remove'),
              })
            : null,
        ],
      );
    };
  },
});
