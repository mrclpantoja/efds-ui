import { initModal } from '@efds-ui/behavior';
import { defineComponent, h, onMounted, ref, watch, type PropType, type Slots } from 'vue';
import { useEdsBehavior } from '../composables/useEdsBehavior';
import { cx } from '../utils/cx';
import { closeGlyph } from '../utils/glyphs';
import { mergeTexts } from '../utils/texts';
import { uid } from '../utils/uid';

export interface DialogShellTexts {
  /** Nome acessível do botão de fechar. */
  close: string;
}

type Part = 'modal' | 'drawer';

const shellProps = {
  /** Abertura (`v-model:open`): `true` chama `showModal()`, `false` chama `close()`. */
  open: { type: Boolean, default: false },
  /** Título (obrigatório: nomeia o diálogo via `aria-labelledby`). */
  title: { type: String, required: true },
  /**
   * Fecha ao clicar no backdrop, só se `pointerdown` e `click` ocorreram no próprio `<dialog>`
   * (WCAG 2.5.2). Em formulário com dados a perder, use `false`.
   */
  closeOnBackdrop: { type: Boolean, default: true },
  texts: { type: Object as PropType<Partial<DialogShellTexts>>, default: undefined },
} as const;

const shellEmits = {
  'update:open': (_open: boolean) => true,
  /** Fechou (botão, Esc, backdrop ou `open=false`); `returnValue` do `<dialog>`. */
  close: (_returnValue: string) => true,
};

interface ShellProps {
  open: boolean;
  title: string;
  closeOnBackdrop: boolean;
  texts?: Partial<DialogShellTexts>;
}

type ShellEmit = (...args: ['update:open', boolean] | ['close', string]) => void;

function useShell(
  part: Part,
  props: ShellProps,
  slots: Slots,
  emit: ShellEmit,
  rootClass: () => string,
) {
  const titleId = uid(`eds-${part}`);
  const dialog = ref<HTMLDialogElement | null>(null);

  const sync = () => {
    const el = dialog.value;
    if (!el) return;
    if (props.open && !el.open) {
      el.showModal();
      el.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    } else if (!props.open && el.open) {
      el.close();
    }
  };
  onMounted(sync);
  watch(() => props.open, sync, { flush: 'post' });

  // Esc, backdrop e `data-eds-close` fecham o <dialog> por conta própria: o modelo acompanha.
  const onClose = (event: Event) => {
    const el = event.currentTarget as HTMLDialogElement;
    if (props.open) emit('update:open', false);
    emit('close', el.returnValue);
  };

  useEdsBehavior(dialog, { init: initModal });

  return () => {
    const t = mergeTexts<DialogShellTexts>({ close: 'Fechar' }, props.texts);
    const footer = slots.footer?.();
    return h(
      'dialog',
      {
        ref: dialog,
        class: rootClass(),
        'aria-labelledby': titleId,
        'data-eds-backdrop': props.closeOnBackdrop ? undefined : 'static',
        onClose,
      },
      [
        h('header', { class: `eds-${part}-header` }, [
          h('h2', { class: `eds-${part}-title`, id: titleId }, props.title),
          h(
            'button',
            {
              type: 'button',
              class: 'eds-button eds-button-ghost eds-button-icon',
              'aria-label': t.close,
              'data-eds-close': '',
            },
            [closeGlyph()],
          ),
        ]),
        h('div', { class: `eds-${part}-body` }, slots.default?.()),
        footer ? h('footer', { class: `eds-${part}-footer` }, footer) : null,
      ],
    );
  };
}

/**
 * Modal sobre `<dialog>` + `showModal()` (foco preso, Esc e retorno de foco nativos), com
 * `v-model:open`. Slots: `default` (corpo) e `footer` (ações). Esc, backdrop e o botão Fechar
 * atualizam o modelo; o behavior emite `eds:modal-open` e `eds:modal-close` no `<dialog>`.
 * `size`: `sm`, `md` (padrão), `lg` ou `full`.
 */
export const Modal = defineComponent({
  name: 'EdsModal',
  props: {
    ...shellProps,
    size: { type: String as PropType<'sm' | 'md' | 'lg' | 'full'>, default: 'md' },
  },
  emits: shellEmits,
  setup(props, { slots, emit }) {
    return useShell('modal', props, slots, emit as ShellEmit, () =>
      cx('eds-modal', props.size !== 'md' && `eds-modal-${props.size}`),
    );
  },
});

/** Drawer: mesmo comportamento do Modal, ancorado na borda (`placement`: `end` ou `start`). */
export const Drawer = defineComponent({
  name: 'EdsDrawer',
  props: {
    ...shellProps,
    placement: { type: String as PropType<'start' | 'end'>, default: 'end' },
  },
  emits: shellEmits,
  setup(props, { slots, emit }) {
    return useShell('drawer', props, slots, emit as ShellEmit, () =>
      cx('eds-drawer', props.placement === 'start' && 'eds-drawer-start'),
    );
  },
});
