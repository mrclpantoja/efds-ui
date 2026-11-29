import { defineComponent, h, type PropType } from 'vue';
import { cx } from '../utils/cx';
import { closeGlyph } from '../utils/glyphs';
import { mergeTexts } from '../utils/texts';

export type AlertTone = 'info' | 'success' | 'warning' | 'danger';

export interface AlertTexts {
  /**
   * Severidade para leitores de tela, antes do título (a cor e o ícone não bastam). Padrão por
   * tom: "Informação:", "Sucesso:", "Atenção:", "Erro:". Passe `false` quando o título já a diz.
   */
  severity: string | false;
  /** Nome acessível do botão de fechar. */
  close: string;
}

const severityDefault: Record<AlertTone, string> = {
  info: 'Informação:',
  success: 'Sucesso:',
  warning: 'Atenção:',
  danger: 'Erro:',
};

/**
 * Aviso persistente e estático (sem `role`). Ao inseri-lo dinamicamente, passe `role="alert"`
 * (urgente) ou `role="status"` (informativo). Com `dismissible`, o botão de fechar emite
 * `dismiss`: o Alert não se remove, quem o monta decide (`v-if`) e leva o foco ao próximo elemento.
 * Slots: `default` (conteúdo), `title`, `actions`.
 */
export const Alert = defineComponent({
  name: 'EdsAlert',
  props: {
    /** Padrão: `info`. O ícone vem do core (decorativo): diga a severidade no texto. */
    tone: { type: String as PropType<AlertTone>, default: 'info' },
    texts: { type: Object as PropType<Partial<AlertTexts>>, default: undefined },
    dismissible: { type: Boolean, default: false },
  },
  emits: { dismiss: () => true },
  setup(props, { slots, emit }) {
    return () => {
      const t = mergeTexts(
        { severity: severityDefault[props.tone], close: 'Fechar aviso' } as AlertTexts,
        props.texts,
      );
      const hidden = t.severity
        ? h('span', { class: 'eds-visually-hidden' }, `${t.severity} `)
        : null;
      const title = slots.title?.();
      return h('div', { class: cx('eds-alert', `eds-alert-${props.tone}`) }, [
        h('div', { class: 'eds-alert-content' }, [
          title ? h('p', { class: 'eds-alert-title' }, [hidden, title]) : hidden,
          slots.default?.(),
        ]),
        slots.actions ? h('div', { class: 'eds-alert-actions' }, slots.actions()) : null,
        props.dismissible
          ? h(
              'button',
              {
                type: 'button',
                class: 'eds-button eds-button-ghost eds-button-sm eds-button-icon eds-alert-close',
                'aria-label': t.close,
                onClick: () => emit('dismiss'),
              },
              [closeGlyph()],
            )
          : null,
      ]);
    };
  },
});
