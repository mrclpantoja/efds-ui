import { defineComponent, h, type PropType, type VNode } from 'vue';
import { chevronLeftGlyph, chevronRightGlyph } from '../utils/glyphs';
import { mergeTexts } from '../utils/texts';

// ---- Breadcrumb ------------------------------------------------------------------------------

export interface BreadcrumbTexts {
  /** Nome do landmark `<nav>` (o `aria-label` da instância vence). Padrão: "Trilha". */
  label: string;
}

/** Trilha de localização: `nav > ol`. Filhos: `BreadcrumbItem`. */
export const Breadcrumb = defineComponent({
  name: 'EdsBreadcrumb',
  props: { texts: { type: Object as PropType<Partial<BreadcrumbTexts>>, default: undefined } },
  setup(props, { slots, attrs }) {
    return () =>
      h(
        'nav',
        {
          class: 'eds-breadcrumb',
          'aria-label':
            (attrs['aria-label'] as string | undefined) ??
            mergeTexts<BreadcrumbTexts>({ label: 'Trilha' }, props.texts).label,
        },
        [h('ol', { class: 'eds-breadcrumb-list' }, slots.default?.())],
      );
  },
});

/**
 * Item da trilha. Com `href`, o texto é um link; com `current`, é `<span aria-current="page">`;
 * sem nenhum dos dois, texto simples.
 */
export const BreadcrumbItem = defineComponent({
  name: 'EdsBreadcrumbItem',
  props: {
    href: { type: String, default: undefined },
    current: { type: Boolean, default: false },
  },
  setup(props, { slots }) {
    return () => {
      let content: VNode | VNode[] | undefined = slots.default?.();
      if (props.current) content = h('span', { 'aria-current': 'page' }, content);
      else if (props.href !== undefined) content = h('a', { href: props.href }, content);
      return h('li', { class: 'eds-breadcrumb-item' }, content);
    };
  },
});

// ---- Pagination ------------------------------------------------------------------------------

export interface PaginationTexts {
  /** `aria-label` do `<nav>`. */
  nav: string;
  previous: string;
  next: string;
  /** Nome acessível do botão/link de cada página. */
  page: (page: number) => string;
  /** Resumo visível ("Página 3 de 25"). */
  info: (page: number, pageCount: number) => string;
}

const paginationTexts: PaginationTexts = {
  nav: 'Paginação',
  previous: 'Anterior',
  next: 'Próxima',
  page: (page) => `Página ${page}`,
  info: (page, pageCount) => `Página ${page} de ${pageCount}`,
};

type Slot = number | 'start-ellipsis' | 'end-ellipsis';

/** Até 7 posições: primeira, última, vizinhas da atual e reticências. */
export function getPaginationSlots(page: number, pageCount: number): Slot[] {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, i) => i + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, 'end-ellipsis', pageCount];
  if (page >= pageCount - 3) {
    return [1, 'start-ellipsis', ...Array.from({ length: 5 }, (_, i) => pageCount - 4 + i)];
  }
  return [1, 'start-ellipsis', page - 1, page, page + 1, 'end-ellipsis', pageCount];
}

/**
 * Paginação controlada: `v-model:page` (1-based). Com `getHref`, os controles são links
 * (`<a href>`); sem ele, botões. Anterior e Próxima no limite ficam `aria-disabled` (focáveis).
 */
export const Pagination = defineComponent({
  name: 'EdsPagination',
  props: {
    page: { type: Number, required: true },
    pageCount: { type: Number, required: true },
    getHref: { type: Function as PropType<(page: number) => string>, default: undefined },
    /** Mostra "Página X de Y". Padrão: `true`. */
    showInfo: { type: Boolean, default: true },
    texts: { type: Object as PropType<Partial<PaginationTexts>>, default: undefined },
  },
  emits: { 'update:page': (_page: number) => true },
  setup(props, { emit }) {
    return () => {
      const labels = mergeTexts(paginationTexts, props.texts);
      const total = Math.max(1, Math.floor(props.pageCount));
      const current = Math.min(Math.max(1, Math.floor(props.page)), total);

      const control = (
        target: number,
        opts: { cls: string; label?: string; disabled?: boolean; isCurrent?: boolean },
        children: (VNode | string | number)[],
      ) => {
        const { disabled = false, isCurrent = false } = opts;
        const common = {
          class: opts.cls,
          'aria-label': opts.label,
          'aria-current': isCurrent ? 'page' : undefined,
          'aria-disabled': disabled ? 'true' : undefined,
          onClick: (event: MouseEvent) => {
            if (disabled || isCurrent) {
              if (disabled) event.preventDefault();
              return;
            }
            emit('update:page', target);
          },
        };
        return props.getHref
          ? h('a', { ...common, href: props.getHref(target) }, children)
          : h('button', { ...common, type: 'button' }, children);
      };

      const items: VNode[] = [
        h('li', [
          control(
            Math.max(1, current - 1),
            { cls: 'eds-pagination-prev', disabled: current <= 1 },
            [chevronLeftGlyph(), h('span', labels.previous)],
          ),
        ]),
      ];
      for (const slot of getPaginationSlots(current, total)) {
        items.push(
          typeof slot === 'number'
            ? h('li', { key: slot }, [
                control(
                  slot,
                  {
                    cls: 'eds-pagination-item',
                    label: labels.page(slot),
                    isCurrent: slot === current,
                  },
                  [slot],
                ),
              ])
            : h('li', { key: slot }, [
                h('span', { class: 'eds-pagination-ellipsis', 'aria-hidden': 'true' }, '…'),
              ]),
        );
      }
      if (props.showInfo) {
        items.push(
          h('li', [h('span', { class: 'eds-pagination-info' }, labels.info(current, total))]),
        );
      }
      items.push(
        h('li', [
          control(
            Math.min(total, current + 1),
            { cls: 'eds-pagination-next', disabled: current >= total },
            [h('span', labels.next), chevronRightGlyph()],
          ),
        ]),
      );
      return h('nav', { class: 'eds-pagination', 'aria-label': labels.nav }, [
        h('ul', { class: 'eds-pagination-list' }, items),
      ]);
    };
  },
});
