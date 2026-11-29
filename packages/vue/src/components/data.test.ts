import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { h, nextTick, ref } from 'vue';
import { settle } from '../test-utils/dom';
import { Checkbox } from './Checkbox';
import { Combobox } from './Combobox';
import { DatePicker } from './DatePicker';
import { Field } from './Field';
import { FileUpload } from './FileUpload';
import { Table, TableFilter, TableSortHeader } from './Table';

const rows = [
  ['PED-0001', 'Atelier Exemplo'],
  ['PED-0002', 'Comércio Modelo'],
  ['PED-0003', 'Oficina Fictícia'],
];

function tableSlot(sort: 'none' | 'ascending' | 'descending' = 'none') {
  return () => [
    h('thead', [
      h('tr', [
        h('th', { scope: 'col' }, [
          h(Checkbox, { 'aria-label': 'Selecionar todos', 'data-eds-select-all': '' }),
        ]),
        h(TableSortHeader, { sort, column: 'codigo' }, () => 'Código'),
        h('th', { scope: 'col' }, 'Cliente'),
      ]),
    ]),
    h(
      'tbody',
      rows.map(([codigo, cliente]) =>
        h('tr', { key: codigo }, [
          h('td', [
            h(Checkbox, { 'aria-label': `Selecionar ${codigo}`, 'data-eds-select-row': '' }),
          ]),
          h('td', codigo),
          h('td', cliente),
        ]),
      ),
    ),
  ];
}

describe('Table', () => {
  it('monta o markup do contrato: wrap, caption oculta, ordenação e região de status', () => {
    const wrapper = mount(Table, {
      props: { caption: 'Pedidos recentes' },
      slots: { default: tableSlot('ascending') },
      attachTo: document.body,
    });
    expect(wrapper.find('div.eds-table-wrap > table.eds-table').exists()).toBe(true);
    expect(wrapper.get('caption').classes()).toEqual(['eds-table-caption', 'eds-visually-hidden']);
    const th = wrapper.get('th[aria-sort="ascending"]');
    expect(
      th.find('button.eds-table-sort svg.eds-table-sort-icon path.eds-table-sort-up').exists(),
    ).toBe(true);
    expect(wrapper.find('[role="status"].eds-visually-hidden').exists()).toBe(true);
    wrapper.unmount();
  });

  it('o behavior ordena ao clicar e emite sort (cancelável)', async () => {
    const onSort = vi.fn();
    const wrapper = mount(Table, {
      props: { caption: 'Pedidos', onSort },
      slots: { default: tableSlot() },
      attachTo: document.body,
    });
    await wrapper.get('button.eds-table-sort').trigger('click');
    await settle();
    expect(onSort).toHaveBeenCalledOnce();
    expect(onSort.mock.calls[0]?.[0]).toMatchObject({ key: 'codigo', direction: 'ascending' });
    expect(wrapper.get('th[aria-sort]').attributes('aria-sort')).toBe('ascending');
    wrapper.unmount();
  });

  it('preventDefault no sort cancela a reordenação do DOM', async () => {
    const wrapper = mount(Table, {
      props: {
        caption: 'Pedidos',
        onSort: (_d: unknown, event: CustomEvent) => event.preventDefault(),
      },
      slots: { default: tableSlot() },
      attachTo: document.body,
    });
    const before = wrapper.findAll('tbody tr td:nth-child(2)').map((td) => td.text());
    await wrapper.get('button.eds-table-sort').trigger('click');
    await settle();
    await wrapper.get('button.eds-table-sort').trigger('click');
    await settle();
    expect(wrapper.findAll('tbody tr td:nth-child(2)').map((td) => td.text())).toEqual(before);
    wrapper.unmount();
  });

  it('seleção: marcar uma linha emite select-change com a contagem', async () => {
    const onSelect = vi.fn();
    const wrapper = mount(Table, {
      props: { caption: 'Pedidos', onSelectChange: onSelect },
      slots: { default: tableSlot() },
      attachTo: document.body,
    });
    await wrapper.get('input[data-eds-select-row]').setValue(true);
    await settle();
    expect(onSelect).toHaveBeenCalled();
    expect(onSelect.mock.calls.at(-1)?.[0]).toMatchObject({ count: 1 });
    wrapper.unmount();
  });

  it('TableFilter esconde as linhas que não casam (sem acento nem caixa)', async () => {
    vi.useFakeTimers();
    const wrapper = mount(
      {
        components: { Table, TableFilter },
        setup: () => ({ slot: tableSlot() }),
        render() {
          return h('div', [
            h(TableFilter, { for: 'tabela-pedidos', 'aria-label': 'Buscar pedidos' }),
            h(Table, { id: 'tabela-pedidos', caption: 'Pedidos' }, { default: tableSlot() }),
          ]);
        },
      },
      { attachTo: document.body },
    );
    const input = wrapper.get('input[type="search"]');
    expect(input.attributes('data-eds-table-filter')).toBe('tabela-pedidos');
    await input.setValue('comercio');
    await vi.advanceTimersByTimeAsync(300);
    const hidden = wrapper
      .findAll('tbody tr')
      .map((tr) => (tr.element as HTMLTableRowElement).hidden);
    expect(hidden).toEqual([true, false, true]);
    vi.useRealTimers();
    wrapper.unmount();
  });
});

const cidades = [
  { value: 'poa', label: 'Porto Alegre' },
  { value: 'pel', label: 'Pelotas' },
  { value: 'pot', label: 'Potiraguá', disabled: true },
];

describe('Combobox', () => {
  it('monta o markup do contrato dentro de um Field', () => {
    const wrapper = mount(Field, {
      props: { label: 'Cidade' },
      slots: { default: () => h(Combobox, { options: cidades, name: 'cidade' }) },
      attachTo: document.body,
    });
    const input = wrapper.get('input[role="combobox"]');
    const list = wrapper.get('ul[role="listbox"]');
    expect(wrapper.get('label.eds-label').attributes('for')).toBe(input.attributes('id'));
    expect(input.attributes('aria-controls')).toBe(list.attributes('id'));
    expect(list.attributes('aria-labelledby')).toBe(
      wrapper.get('label.eds-label').attributes('id'),
    );
    expect(wrapper.get('input[type="hidden"]').attributes('name')).toBe('cidade');
    const options = wrapper.findAll('li[role="option"]');
    expect(options.map((o) => o.attributes('data-value'))).toEqual(['poa', 'pel', 'pot']);
    expect(options[2]?.attributes('aria-disabled')).toBe('true');
    expect(wrapper.find('.eds-combobox-popup[popover="manual"]').exists()).toBe(true);
    expect(wrapper.find('[role="status"]').exists()).toBe(true);
    wrapper.unmount();
  });

  it('escolher uma opção atualiza o v-model e emite change', async () => {
    const model = ref('');
    const wrapper = mount(
      {
        components: { Combobox },
        setup: () => ({ model, cidades }),
        template: '<Combobox v-model="model" :options="cidades" list-label="Cidade" />',
      },
      { attachTo: document.body },
    );
    const input = wrapper.get('input[role="combobox"]');
    await input.trigger('focus');
    await input.setValue('pel');
    await settle();
    await input.trigger('keydown', { key: 'ArrowDown' });
    await input.trigger('keydown', { key: 'Enter' });
    await settle();
    expect(model.value).toBe('pel');
    expect((input.element as HTMLInputElement).value).toBe('Pelotas');
    wrapper.unmount();
  });

  it('valor inicial mostra o rótulo da opção e mudança externa recria o campo', async () => {
    const model = ref('poa');
    const wrapper = mount(
      {
        components: { Combobox },
        setup: () => ({ model, cidades }),
        template: '<Combobox v-model="model" :options="cidades" />',
      },
      { attachTo: document.body },
    );
    expect((wrapper.get('input[role="combobox"]').element as HTMLInputElement).value).toBe(
      'Porto Alegre',
    );
    model.value = 'pel';
    await nextTick();
    await settle();
    expect((wrapper.get('input[role="combobox"]').element as HTMLInputElement).value).toBe(
      'Pelotas',
    );
    expect((wrapper.get('input[type="hidden"]').element as HTMLInputElement).value).toBe('pel');
    wrapper.unmount();
  });
});

describe('DatePicker', () => {
  it('monta o markup do contrato e mostra a data inicial em dd/mm/aaaa', () => {
    const wrapper = mount(DatePicker, {
      props: { modelValue: '2026-03-15', name: 'vencimento' },
      attachTo: document.body,
    });
    expect(wrapper.attributes('data-eds-datepicker')).toBeDefined();
    const text = wrapper.get('input.eds-datepicker-input');
    expect(text.attributes('maxlength')).toBe('10');
    expect((text.element as HTMLInputElement).value).toBe('15/03/2026');
    expect(wrapper.get('input[type="hidden"]').attributes('name')).toBe('vencimento');
    expect(wrapper.get('button.eds-datepicker-toggle').attributes('aria-label')).toContain(
      'Escolher data',
    );
    expect(wrapper.find('.eds-calendar[popover="manual"]').exists()).toBe(true);
    wrapper.unmount();
  });

  it('digitar uma data válida atualiza o v-model em ISO', async () => {
    const model = ref('');
    const wrapper = mount(
      {
        components: { DatePicker },
        setup: () => ({ model }),
        template: '<DatePicker v-model="model" min="2026-01-01" />',
      },
      { attachTo: document.body },
    );
    const input = wrapper.get('input.eds-datepicker-input');
    await input.setValue('26/12/2026');
    await settle();
    expect(model.value).toBe('2026-12-26');
    wrapper.unmount();
  });
});

describe('FileUpload', () => {
  it('monta o markup do contrato com rótulo, dica e erro ligados', () => {
    const wrapper = mount(FileUpload, {
      props: {
        label: 'Laudo',
        hint: 'PDF até 5 MB',
        name: 'laudo',
        accept: '.pdf',
        maxSize: 5242880,
        error: 'Anexe o laudo',
      },
      attachTo: document.body,
    });
    const input = wrapper.get('input[type="file"].eds-upload-input');
    expect(input.attributes('aria-labelledby')).toBe(
      wrapper.get('span.eds-label').attributes('id'),
    );
    const described = input.attributes('aria-describedby')?.split(' ') ?? [];
    expect(described).toHaveLength(2);
    expect(input.attributes('aria-invalid')).toBe('true');
    expect(wrapper.get('[data-eds-upload]').attributes('data-eds-max-size')).toBe('5242880');
    expect(wrapper.get('label.eds-upload-dropzone').attributes('for')).toBe(input.attributes('id'));
    expect(wrapper.get('ul.eds-upload-list').attributes('aria-label')).toBe(
      'Arquivos selecionados',
    );
    expect(wrapper.get('p.eds-error').text()).toBe('Anexe o laudo');
    wrapper.unmount();
  });

  it('emite change com os arquivos válidos escolhidos', async () => {
    const wrapper = mount(FileUpload, {
      props: { label: 'Anexos', multiple: true },
      attachTo: document.body,
    });
    const input = wrapper.get('input[type="file"]').element as HTMLInputElement;
    const file = new File(['x'], 'laudo.pdf', { type: 'application/pdf' });
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await settle();
    expect(wrapper.emitted('change')?.[0]?.[0]).toEqual([file]);
    wrapper.unmount();
  });
});
