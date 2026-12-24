import { initSidebar } from '@efds-ui/behavior';
import { defineComponent, h, inject, provide, ref, type InjectionKey, type PropType } from 'vue';
import { useEdsBehavior } from '../composables/useEdsBehavior';
import { cx } from '../utils/cx';
import { closeGlyph, menuGlyph } from '../utils/glyphs';
import { mergeTexts } from '../utils/texts';
import { uid } from '../utils/uid';

interface ShellContext {
  navId: string;
  mainId: string;
}

const ShellKey: InjectionKey<ShellContext> = Symbol('eds-app-shell');

export interface AppShellTexts {
  /** Texto do skip link. */
  skipLink: string;
}

/**
 * App shell: grade sidebar | header + main do core. Renderiza o único `<main>` da página. O
 * behavior da Sidebar cuida do off-canvas (header, main e skip link ficam `inert` com ele aberto).
 * Slots: `banner`, `sidebar` (uma `Sidebar`), `header` (um `AppShellHeader`) e `default` (a página).
 */
export const AppShell = defineComponent({
  name: 'EdsAppShell',
  props: {
    /** id do `<main>` (padrão: gerado). */
    mainId: { type: String, default: undefined },
    /** id da sidebar (padrão: gerado); a `Sidebar` e o `AppShellNavToggle` o usam. */
    navId: { type: String, default: undefined },
    texts: { type: Object as PropType<Partial<AppShellTexts>>, default: undefined },
  },
  setup(props, { slots }) {
    const root = ref<HTMLElement | null>(null);
    const ctx: ShellContext = {
      navId: props.navId ?? uid('eds-nav'),
      mainId: props.mainId ?? uid('eds-main'),
    };
    provide(ShellKey, ctx);
    useEdsBehavior(root, { init: initSidebar });
    return () =>
      h('div', { ref: root, class: 'eds-app' }, [
        h(
          'a',
          {
            class: 'eds-skip-link',
            href: `#${ctx.mainId}`,
            onClick: (event: MouseEvent) => {
              event.preventDefault();
              document.getElementById(ctx.mainId)?.focus();
            },
          },
          mergeTexts({ skipLink: 'Pular para o conteúdo' }, props.texts).skipLink,
        ),
        slots.banner?.(),
        slots.sidebar?.(),
        slots.header?.(),
        h('main', { class: 'eds-app-main', id: ctx.mainId, tabindex: -1 }, slots.default?.()),
      ]);
  },
});

/** Topo do shell: `<header class="eds-app-header eds-navbar">`. */
export const AppShellHeader = defineComponent({
  name: 'EdsAppShellHeader',
  setup(_props, { slots }) {
    return () => h('header', { class: 'eds-app-header eds-navbar' }, slots.default?.());
  },
});

/** Botão de menu que abre a sidebar off-canvas (visível só abaixo de 768px, por CSS). */
export const AppShellNavToggle = defineComponent({
  name: 'EdsAppShellNavToggle',
  props: { label: { type: String, default: 'Abrir navegação' } },
  setup(props) {
    const shell = inject(ShellKey, undefined);
    return () =>
      h(
        'button',
        {
          type: 'button',
          class: 'eds-button eds-button-ghost eds-button-icon eds-app-nav-toggle',
          'aria-label': props.label,
          'aria-expanded': 'false',
          popovertarget: shell?.navId,
        },
        [menuGlyph()],
      );
  },
});

export interface SidebarTexts {
  /** Nome do landmark `<nav>` (o `aria-label` da instância vence). Padrão: "Principal". */
  label: string;
  /** Nome do botão de fechar o menu móvel. Padrão: "Fechar menu". */
  close: string;
}

/**
 * Navegação principal: `<nav class="eds-sidebar" popover>`; no mobile vira off-canvas. Dentro de um
 * `AppShell` usa o id dele. Slots: `brand` (ícone da marca), `switcher` (botão `.eds-sidebar-item` e
 * o seu `.eds-dropdown`), `default` (`SidebarSection`s e `SidebarGroup`s, a parte que rola) e `footer`. `brandLabel` é o nome do sistema.
 */
export const Sidebar = defineComponent({
  name: 'EdsSidebar',
  inheritAttrs: false,
  props: {
    brandLabel: { type: String, default: undefined },
    texts: { type: Object as PropType<Partial<SidebarTexts>>, default: undefined },
  },
  setup(props, { slots, attrs }) {
    const shell = inject(ShellKey, undefined);
    const navId = shell?.navId ?? (attrs.id as string | undefined) ?? uid('eds-nav');
    return () => {
      const t = mergeTexts<SidebarTexts>({ label: 'Principal', close: 'Fechar menu' }, props.texts);
      const footer = slots.footer?.();
      return h(
        'nav',
        {
          ...attrs,
          id: navId,
          class: cx('eds-sidebar', attrs.class as string),
          popover: 'auto',
          'aria-label': (attrs['aria-label'] as string | undefined) ?? t.label,
        },
        [
          h('div', { class: 'eds-sidebar-header' }, [
            slots.brand?.(),
            props.brandLabel !== undefined
              ? h('span', { class: 'eds-sidebar-label' }, props.brandLabel)
              : null,
            h(
              'button',
              {
                type: 'button',
                class: 'eds-sidebar-close eds-button eds-button-ghost eds-button-icon',
                popovertarget: navId,
                popovertargetaction: 'hide',
                'aria-label': t.close,
              },
              [closeGlyph()],
            ),
          ]),
          slots.switcher ? h('div', { class: 'eds-sidebar-switcher' }, slots.switcher()) : null,
          h('div', { class: 'eds-sidebar-body' }, slots.default?.()),
          footer ? h('div', { class: 'eds-sidebar-footer' }, footer) : null,
        ],
      );
    };
  },
});

/** Grupo de itens com título opcional. */
export const SidebarSection = defineComponent({
  name: 'EdsSidebarSection',
  props: { title: { type: String, default: undefined } },
  setup(props, { slots }) {
    return () =>
      h('div', { class: 'eds-sidebar-section' }, [
        props.title !== undefined
          ? h('p', { class: 'eds-sidebar-section-title' }, props.title)
          : null,
        slots.default?.(),
      ]);
  },
});

/** Item de navegação (`<a>`). `current` marca a página atual (`aria-current="page"`). Slot `icon`. */
export const SidebarItem = defineComponent({
  name: 'EdsSidebarItem',
  props: {
    href: { type: String, required: true },
    current: { type: Boolean, default: false },
  },
  setup(props, { slots }) {
    return () =>
      h(
        'a',
        {
          class: 'eds-sidebar-item',
          href: props.href,
          'aria-current': props.current ? 'page' : undefined,
        },
        [slots.icon?.(), h('span', { class: 'eds-sidebar-label' }, slots.default?.())],
      );
  },
});

/**
 * Grupo recolhível de itens (`<details>` nativo). Na sidebar compacta o behavior abre os itens num
 * painel ao lado do trilho. Slots: `icon` e `default` (`SidebarItem`s).
 */
export const SidebarGroup = defineComponent({
  name: 'EdsSidebarGroup',
  props: {
    label: { type: String, required: true },
    /** Aberto ao montar: em geral, o grupo que contém a página atual. */
    defaultOpen: { type: Boolean, default: false },
  },
  setup(props, { slots }) {
    const open = props.defaultOpen;
    return () =>
      h('details', { class: 'eds-sidebar-group', open }, [
        h('summary', { class: 'eds-sidebar-item' }, [
          slots.icon?.(),
          h('span', { class: 'eds-sidebar-label' }, props.label),
        ]),
        h('div', { class: 'eds-sidebar-group-items' }, slots.default?.()),
      ]);
  },
});
