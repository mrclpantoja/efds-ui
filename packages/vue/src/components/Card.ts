import { defineComponent, h, type PropType } from 'vue';
import { cx } from '../utils/cx';

export type CardVariant = 'default' | 'outlined' | 'elevated';

/** Superfície de conteúdo (`<article class="eds-card">`). */
export const Card = defineComponent({
  name: 'EdsCard',
  props: {
    variant: { type: String as PropType<CardVariant>, default: 'default' },
    /** Card inteiro clicável. Exige um `CardLink` dentro do título. */
    interactive: { type: Boolean, default: false },
    /** Alinha header, corpo e rodapé entre cards vizinhos de um grid (subgrid). */
    subgrid: { type: Boolean, default: false },
  },
  setup(props, { slots }) {
    return () =>
      h(
        'article',
        {
          class: cx(
            'eds-card',
            props.variant !== 'default' && `eds-card-${props.variant}`,
            props.interactive && 'eds-card-interactive',
            props.subgrid && 'eds-card-subgrid',
          ),
        },
        slots.default?.(),
      );
  },
});

function part(name: string, tag: string, cls: string) {
  return defineComponent({
    name,
    setup(_props, { slots }) {
      return () => h(tag, { class: cls }, slots.default?.());
    },
  });
}

export const CardHeader = part('EdsCardHeader', 'header', 'eds-card-header');
export const CardBody = part('EdsCardBody', 'div', 'eds-card-body');
export const CardFooter = part('EdsCardFooter', 'footer', 'eds-card-footer');
/** Ações do cabeçalho (ex.: botão de dispensar). */
export const CardActions = part('EdsCardActions', 'div', 'eds-card-actions');

/** Título do card; o nível (`h3` por padrão) segue a hierarquia da página. */
export const CardTitle = defineComponent({
  name: 'EdsCardTitle',
  props: { level: { type: Number as PropType<2 | 3 | 4 | 5 | 6>, default: 3 } },
  setup(props, { slots }) {
    return () => h(`h${props.level}`, { class: 'eds-card-title' }, slots.default?.());
  },
});

/** Link esticado: o `::after` cobre o card. Use dentro de `CardTitle`, com `Card interactive`. */
export const CardLink = defineComponent({
  name: 'EdsCardLink',
  props: { href: { type: String, default: undefined } },
  setup(props, { slots }) {
    return () => h('a', { class: 'eds-card-link', href: props.href }, slots.default?.());
  },
});
