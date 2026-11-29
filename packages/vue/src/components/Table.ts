import { initTable, initTableFilter } from '@efds-ui/behavior';
import { defineComponent, Fragment, h, ref, type PropType } from 'vue';
import { useEdsBehavior } from '../composables/useEdsBehavior';
import { cx } from '../utils/cx';
import { uid } from '../utils/uid';

export type TableSort = 'none' | 'ascending' | 'descending';

/** `detail` de `eds:table-sort`. */
export interface TableSortDetail {
  /** Índice da célula do cabeçalho (-1 ao limpar a ordenação). */
  column: number;
  label: string;
  /** Direção pedida para a coluna. */
  direction: 'ascending' | 'descending';
  /** `data-eds-col` do cabeçalho (prop `column` do `TableSortHeader`), ou `null`. */
  key: string | null;
  /** `replace`, `toggle`, `add`, `remove` ou `clear`. */
  reason: string;
}

/**
 * Tabela de dados: `div.eds-table-wrap > table.eds-table` + região de status (o behavior anuncia
 * "Ordenado por Cliente, crescente.", "2 pedidos selecionados."). Monte `thead`/`tbody` no slot.
 *
 * - Ordenação: use `TableSortHeader` nas colunas. O behavior reordena as linhas **no DOM**; se as
 *   linhas vêm de dados reativos do Vue, cancele (`@sort="(_d, e) => e.preventDefault()"`),
 *   ordene o array e passe `sort` ao `TableSortHeader`.
 * - Seleção: `Checkbox` com `data-eds-select-all` no cabeçalho e `data-eds-select-row` nas linhas.
 * - Filtro local: `TableFilter` com o `id` desta tabela.
 *
 * `caption` é obrigatório (nomeia a tabela) e fica oculto, salvo com `captionVisible`.
 */
export const Table = defineComponent({
  name: 'EdsTable',
  props: {
    id: { type: String, default: undefined },
    caption: { type: String, required: true },
    captionVisible: { type: Boolean, default: false },
  },
  emits: {
    /** Pedido de ordenação (cancelável pelo evento original). */
    sort: (_detail: TableSortDetail, _event: CustomEvent) => true,
    /** Seleção mudou (`count`, `total`...). */
    selectChange: (_detail: Record<string, unknown>) => true,
  },
  setup(props, { slots, emit }) {
    const table = ref<HTMLTableElement | null>(null);
    const id = props.id ?? uid('eds-table');
    useEdsBehavior(table, {
      init: initTable,
      events: {
        'table-sort': (detail: TableSortDetail, event: CustomEvent) => emit('sort', detail, event),
        'table-select-change': (detail: Record<string, unknown>) => emit('selectChange', detail),
      },
    });
    return () =>
      h(Fragment, [
        h('div', { class: 'eds-table-wrap' }, [
          h('table', { ref: table, id, class: 'eds-table' }, [
            h(
              'caption',
              { class: cx('eds-table-caption', !props.captionVisible && 'eds-visually-hidden') },
              props.caption,
            ),
            slots.default?.(),
          ]),
        ]),
        h('div', { role: 'status', class: 'eds-visually-hidden' }),
      ]);
  },
});

/** Cabeçalho ordenável: `<th scope="col" aria-sort>` com o botão e o ícone de dois chevrons. */
export const TableSortHeader = defineComponent({
  name: 'EdsTableSortHeader',
  props: {
    sort: { type: String as PropType<TableSort>, default: 'none' },
    /** Coluna numérica (alinhada ao fim). */
    numeric: { type: Boolean, default: false },
    /** Id da coluna (`data-eds-col`), devolvido em `sort` como `key`. */
    column: { type: String, default: undefined },
  },
  setup(props, { slots }) {
    return () =>
      h(
        'th',
        {
          scope: 'col',
          'data-eds-col': props.column,
          class: props.numeric ? 'eds-table-num' : undefined,
          'aria-sort': props.sort,
        },
        [
          h('button', { type: 'button', class: 'eds-table-sort' }, [
            slots.default?.(),
            h(
              'svg',
              {
                class: 'eds-table-sort-icon',
                viewBox: '0 0 16 16',
                'aria-hidden': 'true',
                focusable: 'false',
              },
              [
                h('path', { class: 'eds-table-sort-up', d: 'M4.5 6.5 8 3l3.5 3.5' }),
                h('path', { class: 'eds-table-sort-down', d: 'M4.5 9.5 8 13l3.5-3.5' }),
              ],
            ),
          ]),
        ],
      );
  },
});

/**
 * Busca local nas linhas do `tbody` (sem acento nem caixa, com atraso de 150 ms; Esc limpa).
 * `for` é o `id` da `Table`. É um `<input type="search">`: dê um nome com `aria-label`.
 */
export const TableFilter = defineComponent({
  name: 'EdsTableFilter',
  inheritAttrs: false,
  props: { for: { type: String, required: true } },
  setup(props, { attrs }) {
    const input = ref<HTMLInputElement | null>(null);
    useEdsBehavior(input, { init: initTableFilter });
    return () =>
      h('input', {
        type: 'search',
        autocomplete: 'off',
        ...attrs,
        ref: input,
        class: cx('eds-input', attrs.class as string),
        'data-eds-table-filter': props.for,
      });
  },
});
