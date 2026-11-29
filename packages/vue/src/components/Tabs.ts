import { initTabs } from '@efds-ui/behavior';
import {
  computed,
  defineComponent,
  h,
  inject,
  onBeforeUnmount,
  provide,
  reactive,
  ref,
  watch,
  type ComputedRef,
  type InjectionKey,
  type PropType,
} from 'vue';
import { useEdsBehavior } from '../composables/useEdsBehavior';
import { cx } from '../utils/cx';
import { uid } from '../utils/uid';

interface TabEntry {
  value: string;
  disabled: boolean;
}

interface TabsContext {
  base: string;
  active: ComputedRef<string>;
  entries: TabEntry[];
}

const TabsKey: InjectionKey<TabsContext> = Symbol('eds-tabs');

function useTabs(part: string): TabsContext {
  const ctx = inject(TabsKey, null);
  if (!ctx) throw new Error(`<${part}> deve ficar dentro de <Tabs>.`);
  return ctx;
}

/** `value` livre (espaços, acentos) vira id válido; `_<hex>_` é reversível. */
const encode = (value: string) =>
  value.replace(/[^A-Za-z0-9-]/g, (c) => `_${c.charCodeAt(0).toString(16)}_`);
const tabId = (base: string, value: string) => `${base}-tab-${encode(value)}`;
const panelId = (base: string, value: string) => `${base}-panel-${encode(value)}`;

/**
 * Abas com ativação automática, sobre o behavior (setas com volta, Home/End, roving tabindex).
 * `v-model` guarda o `value` da aba ativa; sem ele, `defaultValue` (ou a 1ª aba habilitada).
 * Estrutura: `Tabs > TabList > Tab` e um `TabPanel` por aba, com o mesmo `value`.
 */
export const Tabs = defineComponent({
  name: 'EdsTabs',
  props: {
    modelValue: { type: String, default: undefined },
    defaultValue: { type: String, default: undefined },
    /** As abas dividem a largura da lista. */
    fill: { type: Boolean, default: false },
  },
  emits: {
    'update:modelValue': (_value: string) => true,
    change: (_value: string) => true,
  },
  setup(props, { slots, emit }) {
    const root = ref<HTMLElement | null>(null);
    const base = uid('eds-tabs');
    const selected = ref(props.modelValue ?? props.defaultValue ?? '');
    watch(
      () => props.modelValue,
      (value) => {
        if (value !== undefined) selected.value = value;
      },
    );
    const entries = reactive<TabEntry[]>([]);
    const active = computed(() =>
      entries.some((tab) => tab.value === selected.value)
        ? selected.value
        : (entries.find((tab) => !tab.disabled)?.value ?? ''),
    );
    provide(TabsKey, { base, active, entries });

    useEdsBehavior(root, {
      init: initTabs,
      events: {
        'tabs-change': (detail: { tab: HTMLElement }) => {
          const value = detail.tab.dataset.value;
          if (value === undefined) return;
          selected.value = value;
          emit('update:modelValue', value);
          emit('change', value);
        },
      },
    });

    return () =>
      h(
        'div',
        { ref: root, class: cx('eds-tabs', props.fill && 'eds-tabs-fill') },
        slots.default?.(),
      );
  },
});

/** `role="tablist"`. O nome é obrigatório: passe `aria-label` ou `aria-labelledby`. */
export const TabList = defineComponent({
  name: 'EdsTabList',
  setup(_props, { slots }) {
    return () => h('div', { class: 'eds-tablist', role: 'tablist' }, slots.default?.());
  },
});

/** Aba. `disabled` vira `aria-disabled` (focável por setas, não ativa). */
export const Tab = defineComponent({
  name: 'EdsTab',
  props: {
    /** Identifica a aba e o painel correspondente. */
    value: { type: String, required: true },
    disabled: { type: Boolean, default: false },
  },
  setup(props, { slots }) {
    const ctx = useTabs('Tab');
    const entry = reactive<TabEntry>({ value: props.value, disabled: props.disabled });
    ctx.entries.push(entry);
    watch(
      () => props.disabled,
      (disabled) => {
        entry.disabled = disabled;
      },
    );
    onBeforeUnmount(() => {
      const index = ctx.entries.indexOf(entry);
      if (index >= 0) ctx.entries.splice(index, 1);
    });
    return () => {
      const selected = ctx.active.value === props.value;
      return h(
        'button',
        {
          type: 'button',
          class: 'eds-tab',
          role: 'tab',
          id: tabId(ctx.base, props.value),
          'data-value': props.value,
          'aria-selected': selected ? 'true' : 'false',
          'aria-controls': panelId(ctx.base, props.value),
          'aria-disabled': props.disabled ? 'true' : undefined,
          tabindex: selected ? 0 : -1,
        },
        slots.default?.(),
      );
    };
  },
});

/**
 * Painel: todos ficam montados e os inativos recebem `hidden`. `tabindex="0"` por padrão (padrão
 * APG); se o conteúdo já tem um primeiro focável, passe `tabindex="-1"`.
 */
export const TabPanel = defineComponent({
  name: 'EdsTabPanel',
  inheritAttrs: false,
  props: { value: { type: String as PropType<string>, required: true } },
  setup(props, { slots, attrs }) {
    const ctx = useTabs('TabPanel');
    return () =>
      h(
        'div',
        {
          tabindex: 0,
          ...attrs,
          class: cx('eds-tabpanel', attrs.class as string),
          role: 'tabpanel',
          id: panelId(ctx.base, props.value),
          'aria-labelledby': tabId(ctx.base, props.value),
          hidden: ctx.active.value !== props.value,
        },
        slots.default?.(),
      );
  },
});
