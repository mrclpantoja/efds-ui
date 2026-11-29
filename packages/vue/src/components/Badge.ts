import { defineComponent, h, type PropType } from 'vue';
import { cx } from '../utils/cx';

export type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';
export type BadgeSize = 'sm' | 'md' | 'lg';

/** Rótulo informativo, não interativo. A cor nunca é o único sinal: o texto diz a situação. */
export const Badge = defineComponent({
  name: 'EdsBadge',
  props: {
    tone: { type: String as PropType<BadgeTone>, default: 'neutral' },
    size: { type: String as PropType<BadgeSize>, default: 'md' },
    /** Ponto + texto, sem fundo. */
    dot: { type: Boolean, default: false },
  },
  setup(props, { slots }) {
    return () =>
      h(
        'span',
        {
          class: cx(
            'eds-badge',
            `eds-badge-${props.tone}`,
            props.size !== 'md' && `eds-badge-${props.size}`,
            props.dot && 'eds-badge-dot',
          ),
        },
        slots.default?.(),
      );
  },
});
