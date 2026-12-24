import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { h, nextTick, ref } from 'vue';
import { settle } from '../test-utils/dom';
import { Accordion, AccordionItem } from './Accordion';
import {
  AppShell,
  AppShellHeader,
  AppShellNavToggle,
  Sidebar,
  SidebarGroup,
  SidebarItem,
  SidebarSection,
} from './AppShell';
import { Button } from './Button';
import { Dropdown, DropdownItem, DropdownSeparator } from './Dropdown';
import { Breadcrumb, BreadcrumbItem, Pagination } from './Navigation';
import { Popover } from './Popover';
import { Tab, TabList, TabPanel, Tabs } from './Tabs';
import { Tooltip } from './Tooltip';

const tabsTemplate = `
  <Tabs v-model="active">
    <TabList aria-label="Seções">
      <Tab value="resumo">Resumo</Tab>
      <Tab value="itens">Itens</Tab>
      <Tab value="anexos" disabled>Anexos</Tab>
    </TabList>
    <TabPanel value="resumo">Painel resumo</TabPanel>
    <TabPanel value="itens">Painel itens</TabPanel>
    <TabPanel value="anexos">Painel anexos</TabPanel>
  </Tabs>`;

describe('Tabs', () => {
  const mountTabs = (initial: string | undefined) => {
    const active = ref(initial);
    const wrapper = mount(
      {
        components: { Tabs, TabList, Tab, TabPanel },
        setup: () => ({ active }),
        template: tabsTemplate,
      },
      { attachTo: document.body },
    );
    return { active, wrapper };
  };

  it('monta o markup do contrato: roving tabindex, aria-controls e painéis ocultos', () => {
    const { wrapper } = mountTabs('resumo');
    const tabs = wrapper.findAll('[role="tab"]');
    expect(tabs).toHaveLength(3);
    expect(tabs.map((t) => t.attributes('aria-selected'))).toEqual(['true', 'false', 'false']);
    expect(tabs.map((t) => t.attributes('tabindex'))).toEqual(['0', '-1', '-1']);
    expect(tabs[2]?.attributes('aria-disabled')).toBe('true');
    const panels = wrapper.findAll('[role="tabpanel"]');
    expect(panels.map((p) => p.attributes('hidden') !== undefined)).toEqual([false, true, true]);
    expect(tabs[0]?.attributes('aria-controls')).toBe(panels[0]?.attributes('id'));
    expect(panels[0]?.attributes('aria-labelledby')).toBe(tabs[0]?.attributes('id'));
    expect(wrapper.get('[role="tablist"]').attributes('aria-label')).toBe('Seções');
    wrapper.unmount();
  });

  it('sem valor, a primeira aba habilitada fica ativa', () => {
    const { wrapper } = mountTabs(undefined);
    expect(wrapper.findAll('[role="tab"]')[0]?.attributes('aria-selected')).toBe('true');
    wrapper.unmount();
  });

  it('clique troca a aba, atualiza o v-model e mostra o painel', async () => {
    const { active, wrapper } = mountTabs('resumo');
    await wrapper.findAll('[role="tab"]')[1]?.trigger('click');
    await settle();
    expect(active.value).toBe('itens');
    expect(wrapper.findAll('[role="tab"]').map((t) => t.attributes('aria-selected'))).toEqual([
      'false',
      'true',
      'false',
    ]);
    expect(
      wrapper.findAll('[role="tabpanel"]').map((p) => p.attributes('hidden') !== undefined),
    ).toEqual([true, false, true]);
    wrapper.unmount();
  });

  it('seta para a direita ativa a próxima aba (behavior) e aba desabilitada não ativa', async () => {
    const { active, wrapper } = mountTabs('resumo');
    const tabs = wrapper.findAll('[role="tab"]');
    tabs[0]?.element.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }),
    );
    await settle();
    expect(active.value).toBe('itens');
    tabs[1]?.element.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }),
    );
    await settle();
    expect(active.value).toBe('itens');
    wrapper.unmount();
  });

  it('v-model trocado por código reflete nas abas e painéis', async () => {
    const { active, wrapper } = mountTabs('resumo');
    active.value = 'itens';
    await nextTick();
    expect(wrapper.findAll('[role="tab"]')[1]?.attributes('aria-selected')).toBe('true');
    expect(wrapper.findAll('[role="tabpanel"]')[1]?.attributes('hidden')).toBeUndefined();
    wrapper.unmount();
  });
});

describe('Dropdown', () => {
  const build = (open?: boolean) =>
    mount(
      {
        components: { Dropdown, DropdownItem, DropdownSeparator, Button },
        setup: () => ({ open: ref(open) }),
        template: `
        <Dropdown v-model:open="open">
          <template #trigger><Button>Ações</Button></template>
          <DropdownItem>Editar</DropdownItem>
          <DropdownItem disabled>Duplicar</DropdownItem>
          <DropdownSeparator />
          <DropdownItem variant="danger">Excluir</DropdownItem>
        </Dropdown>`,
      },
      { attachTo: document.body },
    );

  it('liga gatilho e menu por id, popovertarget e aria-labelledby', () => {
    const wrapper = build();
    const trigger = wrapper.get('button.eds-button');
    const menu = wrapper.get('div.eds-dropdown');
    expect(trigger.attributes('popovertarget')).toBe(menu.attributes('id'));
    expect(menu.attributes('aria-labelledby')).toBe(trigger.attributes('id'));
    expect(menu.attributes('popover')).toBe('auto');
    expect(menu.attributes('role')).toBe('group');
    const items = wrapper.findAll('.eds-dropdown-item');
    expect(items[0]?.attributes('popovertargetaction')).toBe('hide');
    expect(items[1]?.attributes('aria-disabled')).toBe('true');
    expect(items[1]?.attributes('popovertarget')).toBeUndefined();
    expect(items[2]?.classes()).toContain('eds-dropdown-item-danger');
    expect(wrapper.find('hr.eds-dropdown-separator').exists()).toBe(true);
    wrapper.unmount();
  });

  it('o behavior sincroniza aria-expanded e o v-model acompanha o toggle', async () => {
    const wrapper = build(false);
    const trigger = wrapper.get('button.eds-button').element;
    const menu = wrapper.get('div.eds-dropdown').element as HTMLElement;
    menu.showPopover();
    await settle();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    menu.hidePopover();
    await settle();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    wrapper.unmount();
  });

  it('abre por código com v-model:open', async () => {
    const open = ref(false);
    const wrapper = mount(
      {
        components: { Dropdown, DropdownItem, Button },
        setup: () => ({ open }),
        template:
          '<Dropdown v-model:open="open"><template #trigger><Button>A</Button></template><DropdownItem>x</DropdownItem></Dropdown>',
      },
      { attachTo: document.body },
    );
    open.value = true;
    await nextTick();
    expect((wrapper.get('div.eds-dropdown').element as HTMLElement).matches(':popover-open')).toBe(
      true,
    );
    (wrapper.get('div.eds-dropdown').element as HTMLElement).hidePopover();
    await settle();
    expect(open.value).toBe(false);
    wrapper.unmount();
  });
});

describe('Tooltip e Popover', () => {
  it('Tooltip liga o gatilho ao balão por aria-describedby e data-eds-tooltip', () => {
    const wrapper = mount(Tooltip, {
      props: { content: 'Editar pedido', placement: 'bottom' },
      slots: {
        default: () =>
          h(Button, { iconOnly: true, 'aria-label': 'Editar', 'aria-describedby': 'ja' }),
      },
      attachTo: document.body,
    });
    const trigger = wrapper.get('button');
    const tip = wrapper.get('span.eds-tooltip');
    expect(tip.attributes('role')).toBe('tooltip');
    expect(tip.attributes('popover')).toBe('manual');
    expect(trigger.attributes('aria-describedby')).toBe(`ja ${tip.attributes('id')}`);
    expect(trigger.attributes('data-eds-tooltip')).toBe('bottom');
    wrapper.unmount();
  });

  it('Popover liga gatilho e painel e acompanha o toggle em v-model:open', async () => {
    const open = ref(false);
    const wrapper = mount(
      {
        components: { Popover, Button },
        setup: () => ({ open }),
        template: `
        <Popover v-model:open="open" title="Pedido PED-0001">
          <template #trigger><Button>Detalhes</Button></template>
          Conteúdo
          <template #actions><Button size="sm">Fechar</Button></template>
        </Popover>`,
      },
      { attachTo: document.body },
    );
    const trigger = wrapper.get('button');
    const panel = wrapper.get('div.eds-popover');
    expect(trigger.attributes('popovertarget')).toBe(panel.attributes('id'));
    expect(trigger.attributes('data-eds-popover')).toBe('bottom');
    expect(panel.attributes('role')).toBe('dialog');
    expect(panel.attributes('aria-labelledby')).toBe(
      wrapper.get('h2.eds-popover-title').attributes('id'),
    );
    expect(wrapper.find('.eds-popover-actions').exists()).toBe(true);
    open.value = true;
    await nextTick();
    await settle();
    expect(trigger.attributes('aria-expanded')).toBe('true');
    (panel.element as HTMLElement).hidePopover();
    await settle();
    expect(open.value).toBe(false);
    wrapper.unmount();
  });
});

describe('Accordion', () => {
  it('monta details/summary, exclusivo usa o mesmo name e acompanha o toggle', async () => {
    const open = ref(false);
    const wrapper = mount({
      components: { Accordion, AccordionItem },
      setup: () => ({ open }),
      template: `
        <Accordion exclusive flush>
          <AccordionItem title="Primeiro" v-model:open="open">Um</AccordionItem>
          <AccordionItem title="Segundo" default-open>Dois</AccordionItem>
          <AccordionItem title="Terceiro" disabled>Três</AccordionItem>
        </Accordion>`,
    });
    expect(wrapper.get('div').classes()).toEqual(['eds-accordion', 'eds-accordion-flush']);
    const items = wrapper.findAll('details.eds-accordion-item');
    expect(items).toHaveLength(3);
    expect(new Set(items.map((i) => i.attributes('name'))).size).toBe(1);
    expect(items[1]?.attributes('open')).toBeDefined();
    expect(items[2]?.get('summary').attributes('aria-disabled')).toBe('true');
    const details = items[0]?.element as HTMLDetailsElement;
    details.open = true;
    details.dispatchEvent(new Event('toggle'));
    await nextTick();
    expect(open.value).toBe(true);
  });
});

describe('Breadcrumb e Pagination', () => {
  it('Breadcrumb marca a página atual e usa o nome padrão', () => {
    const wrapper = mount(Breadcrumb, {
      slots: {
        default: () => [
          h(BreadcrumbItem, { href: '/' }, () => 'Dashboard'),
          h(BreadcrumbItem, { current: true }, () => 'Ana Souza'),
        ],
      },
    });
    expect(wrapper.attributes('aria-label')).toBe('Trilha');
    expect(wrapper.get('li:first-child a').attributes('href')).toBe('/');
    expect(wrapper.get('li:last-child span').attributes('aria-current')).toBe('page');
  });

  it('Pagination marca a atual, desabilita Anterior na primeira e emite a página', async () => {
    const wrapper = mount(Pagination, { props: { page: 1, pageCount: 3 } });
    expect(wrapper.attributes('aria-label')).toBe('Paginação');
    expect(wrapper.get('.eds-pagination-prev').attributes('aria-disabled')).toBe('true');
    expect(wrapper.get('[aria-current="page"]').text()).toBe('1');
    expect(wrapper.get('.eds-pagination-info').text()).toBe('Página 1 de 3');
    await wrapper.get('[aria-label="Página 2"]').trigger('click');
    expect(wrapper.emitted('update:page')?.[0]).toEqual([2]);
    await wrapper.get('.eds-pagination-prev').trigger('click');
    expect(wrapper.emitted('update:page')).toHaveLength(1);
  });

  it('Pagination com getHref usa links', () => {
    const wrapper = mount(Pagination, {
      props: { page: 2, pageCount: 20, getHref: (p) => `?p=${p}` },
    });
    expect(wrapper.get('[aria-label="Página 3"]').element.tagName).toBe('A');
    expect(wrapper.get('[aria-label="Página 3"]').attributes('href')).toBe('?p=3');
    expect(wrapper.findAll('.eds-pagination-ellipsis')).toHaveLength(1);
  });
});

describe('AppShell e Sidebar', () => {
  it('sidebar: grupo recolhível dentro da área que rola; seletor e rodapé fora dela', () => {
    const wrapper = mount(Sidebar, {
      slots: {
        switcher: () => h('button', { class: 'eds-sidebar-item' }, 'Pessoal'),
        default: () =>
          h(SidebarGroup, { label: 'Folha', defaultOpen: true }, () =>
            h(SidebarItem, { href: '/calculo' }, () => 'Cálculo'),
          ),
        footer: () => 'Rodapé',
      },
    });
    const group = wrapper.get('.eds-sidebar-body > details.eds-sidebar-group');
    expect(group.attributes('open')).toBeDefined();
    expect(group.get('summary').text()).toBe('Folha');
    expect(group.get('.eds-sidebar-group-items a').attributes('href')).toBe('/calculo');
    expect(wrapper.find('.eds-sidebar-switcher + .eds-sidebar-body').exists()).toBe(true);
    expect(wrapper.get('.eds-sidebar-body + .eds-sidebar-footer').text()).toBe('Rodapé');
  });

  it('monta o shell: skip link, sidebar popover, header com toggle e main', () => {
    const wrapper = mount(AppShell, {
      slots: {
        sidebar: () =>
          h(Sidebar, { brandLabel: 'Gestão Exemplo' }, () =>
            h(SidebarSection, { title: 'Geral' }, () => [
              h(SidebarItem, { href: '/dashboard', current: true }, () => 'Dashboard'),
              h(SidebarItem, { href: '/usuarios' }, () => 'Usuários'),
            ]),
          ),
        header: () => h(AppShellHeader, null, () => h(AppShellNavToggle)),
        default: () => h('h1', 'Dashboard'),
      },
      attachTo: document.body,
    });
    const nav = wrapper.get('nav.eds-sidebar');
    const main = wrapper.get('main.eds-app-main');
    expect(wrapper.get('a.eds-skip-link').attributes('href')).toBe(`#${main.attributes('id')}`);
    expect(main.attributes('tabindex')).toBe('-1');
    expect(nav.attributes('popover')).toBe('auto');
    expect(nav.attributes('aria-label')).toBe('Principal');
    expect(wrapper.get('.eds-sidebar-close').attributes('popovertarget')).toBe(
      nav.attributes('id'),
    );
    expect(
      wrapper.get('header.eds-app-header button.eds-app-nav-toggle').attributes('popovertarget'),
    ).toBe(nav.attributes('id'));
    expect(wrapper.get('.eds-sidebar-item[aria-current="page"] .eds-sidebar-label').text()).toBe(
      'Dashboard',
    );
    expect(wrapper.get('.eds-sidebar-section-title').text()).toBe('Geral');
    wrapper.unmount();
  });
});
