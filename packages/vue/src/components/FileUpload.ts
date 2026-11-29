import { initUpload } from '@efds-ui/behavior';
import { defineComponent, h, ref, type PropType } from 'vue';
import { useEdsBehavior } from '../composables/useEdsBehavior';
import { cx } from '../utils/cx';
import { mergeTexts } from '../utils/texts';
import { uid } from '../utils/uid';

export interface FileUploadTexts {
  /** Começo da chamada ("Arraste arquivos aqui ou"). */
  title: string;
  /** Trecho em destaque ("escolha no computador"). */
  link: string;
  /** Nome da lista de arquivos. */
  list: string;
}

/**
 * Envio de arquivos com arrastar e soltar, lista com progresso, tamanho e tipo conferidos, sobre o
 * behavior. Sem `uploadUrl`, os arquivos seguem junto com o formulário (no próprio `input.files`);
 * com `uploadUrl`, o envio é imediato (XHR com progresso) e um hidden leva o id devolvido.
 * `label` é obrigatório (nomeia o campo). Eventos: `change` (arquivos válidos), `progress`,
 * `complete` e `error`.
 */
export const FileUpload = defineComponent({
  name: 'EdsFileUpload',
  props: {
    label: { type: String, required: true },
    /** Dica sobre o que se aceita ("PDF até 5 MB"). */
    hint: { type: String, default: undefined },
    name: { type: String, default: undefined },
    accept: { type: String, default: undefined },
    multiple: { type: Boolean, default: false },
    /** Tamanho máximo por arquivo, em bytes. */
    maxSize: { type: Number, default: undefined },
    /** Envio imediato para esta URL (XHR). */
    uploadUrl: { type: String, default: undefined },
    compact: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    /** Mensagem de erro do campo. */
    error: { type: String, default: undefined },
    texts: { type: Object as PropType<Partial<FileUploadTexts>>, default: undefined },
  },
  emits: {
    change: (_files: File[]) => true,
    progress: (_detail: { file: File; percent: number }) => true,
    complete: (_detail: { file: File; response: unknown }) => true,
    error: (_detail: { file: File; message: string }) => true,
  },
  setup(props, { emit }) {
    const root = ref<HTMLElement | null>(null);
    const id = uid('eds-upload');
    useEdsBehavior(root, {
      init: initUpload,
      events: {
        'upload-change': (files: File[]) => emit('change', files),
        'upload-progress': (detail: { file: File; percent: number }) => emit('progress', detail),
        'upload-complete': (detail: { file: File; response: unknown }) => emit('complete', detail),
        'upload-error': (detail: { file: File; message: string }) => emit('error', detail),
      },
    });
    return () => {
      const t = mergeTexts<FileUploadTexts>(
        {
          title: 'Arraste arquivos aqui ou',
          link: 'escolha no computador',
          list: 'Arquivos selecionados',
        },
        props.texts,
      );
      const hasError = props.error !== undefined && props.error !== '';
      const describedBy =
        [props.hint && `${id}-h`, hasError && `${id}-e`].filter(Boolean).join(' ') || undefined;
      return h('div', { class: 'eds-field' }, [
        h('span', { class: 'eds-label', id: `${id}-l` }, props.label),
        h(
          'div',
          {
            ref: root,
            class: cx('eds-upload', props.compact && 'eds-upload-compact'),
            'data-eds-upload': '',
            'data-eds-max-size': props.maxSize,
            'data-eds-upload-url': props.uploadUrl,
          },
          [
            h('input', {
              id,
              class: 'eds-upload-input',
              type: 'file',
              name: props.name,
              accept: props.accept,
              multiple: props.multiple,
              disabled: props.disabled,
              'aria-labelledby': `${id}-l`,
              'aria-describedby': describedBy,
              'aria-invalid': hasError ? 'true' : undefined,
            }),
            h('label', { class: 'eds-upload-dropzone', for: id }, [
              h(
                'svg',
                {
                  viewBox: '0 0 24 24',
                  fill: 'none',
                  stroke: 'currentColor',
                  'stroke-width': 1.5,
                  'stroke-linecap': 'round',
                  'stroke-linejoin': 'round',
                  'aria-hidden': 'true',
                  focusable: 'false',
                },
                [
                  h('path', { d: 'M7 18a4 4 0 0 1-.6-7.96A6 6 0 0 1 18 9.5 4 4 0 0 1 17 18' }),
                  h('path', { d: 'M12 21v-9m0 0-3 3m3-3 3 3' }),
                ],
              ),
              h('span', { class: 'eds-upload-title' }, [
                `${t.title} `,
                h('span', { class: 'eds-upload-link' }, t.link),
              ]),
              props.hint
                ? h('span', { class: 'eds-upload-hint', id: `${id}-h` }, props.hint)
                : null,
            ]),
            h('ul', { class: 'eds-upload-list', 'aria-label': t.list }),
            h('span', { class: 'eds-visually-hidden', role: 'status' }),
          ],
        ),
        hasError ? h('p', { class: 'eds-error', id: `${id}-e` }, props.error) : null,
      ]);
    };
  },
});
