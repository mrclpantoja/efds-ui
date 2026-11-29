import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { h, ref } from 'vue';
import { settle } from '../test-utils/dom';
import { Button } from './Button';
import { Checkbox } from './Checkbox';
import { Field } from './Field';
import { Fieldset } from './Fieldset';
import { Input } from './Input';
import { Radio } from './Radio';
import { Select } from './Select';
import { Switch } from './Switch';
import { Textarea } from './Textarea';

describe('Button', () => {
  it('monta as classes do core e o tipo padrão', () => {
    const wrapper = mount(Button, {
      props: { variant: 'primary', size: 'lg' },
      slots: { default: 'Salvar' },
    });
    const button = wrapper.get('button');
    expect(button.classes()).toEqual(['eds-button', 'eds-button-primary', 'eds-button-lg']);
    expect(button.attributes('type')).toBe('button');
    expect(button.text()).toBe('Salvar');
  });

  it('secondary e md não geram classes extras', () => {
    const wrapper = mount(Button, { slots: { default: 'Cancelar' } });
    expect(wrapper.classes()).toEqual(['eds-button', 'eds-button-secondary']);
  });

  it('loading põe aria-busy, ignora o clique e mantém o foco possível', async () => {
    const onClick = vi.fn();
    const wrapper = mount(Button, {
      props: { loading: true, onClick },
      slots: { default: 'Enviar' },
    });
    await wrapper.trigger('click');
    expect(onClick).not.toHaveBeenCalled();
    expect(wrapper.attributes('aria-busy')).toBe('true');
    expect(wrapper.attributes('disabled')).toBeUndefined();
  });

  it('emite click quando livre', async () => {
    const wrapper = mount(Button, { slots: { default: 'Ok' } });
    await wrapper.trigger('click');
    expect(wrapper.emitted('click')).toHaveLength(1);
  });

  it('com href vira link com aria-disabled quando desabilitado', () => {
    const wrapper = mount(Button, {
      props: { href: '/x', disabled: true },
      slots: { default: 'Ir' },
    });
    expect(wrapper.element.tagName).toBe('A');
    expect(wrapper.attributes('aria-disabled')).toBe('true');
    expect(wrapper.attributes('tabindex')).toBe('-1');
  });

  it('iconOnly sem aria-label avisa no console', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    mount(Button, { props: { iconOnly: true } });
    expect(warn).toHaveBeenCalledOnce();
    warn.mockClear();
    const ok = mount(Button, { props: { iconOnly: true }, attrs: { 'aria-label': 'Editar' } });
    expect(warn).not.toHaveBeenCalled();
    expect(ok.classes()).toContain('eds-button-icon');
  });
});

describe('Field', () => {
  it('liga rótulo, ajuda e erro ao controle por for/id e aria-describedby', () => {
    const wrapper = mount(Field, {
      props: {
        label: 'Nome',
        helper: 'Como no documento',
        error: 'Informe o nome',
        required: true,
      },
      slots: { default: () => h(Input) },
    });
    const label = wrapper.get('label.eds-label');
    const input = wrapper.get('input');
    expect(label.attributes('for')).toBe(input.attributes('id'));
    expect(label.attributes('data-required')).toBeDefined();
    const id = input.attributes('id');
    expect(input.attributes('aria-describedby')).toBe(`${id}-helper ${id}-error`);
    expect(input.attributes('aria-invalid')).toBe('true');
    expect(input.attributes('required')).toBeDefined();
    expect(wrapper.get('p.eds-error').text()).toBe('Informe o nome');
  });

  it('erro vazio conta como ausente e sucesso marca data-valid', () => {
    const wrapper = mount(Field, {
      props: { label: 'CPF', error: '', success: 'Confere' },
      slots: { default: () => h(Input) },
    });
    const input = wrapper.get('input');
    expect(input.attributes('aria-invalid')).toBeUndefined();
    expect(input.attributes('data-valid')).toBeDefined();
    expect(wrapper.find('p.eds-error').exists()).toBe(false);
  });

  it('funciona com Textarea e Select', () => {
    const wrapper = mount(Field, {
      props: { label: 'Obs', error: 'Obrigatório' },
      slots: { default: () => h(Textarea) },
    });
    expect(wrapper.get('textarea').attributes('aria-invalid')).toBe('true');
    const select = mount(Field, {
      props: { label: 'UF', error: 'Escolha' },
      slots: { default: () => h(Select, null, () => h('option', { value: 'RS' }, 'RS')) },
    });
    expect(select.get('select').attributes('aria-invalid')).toBe('true');
  });
});

describe('Input', () => {
  it('v-model: lê e escreve o valor', async () => {
    const model = ref('Ana');
    const wrapper = mount({
      components: { Input },
      setup: () => ({ model }),
      template: '<Input v-model="model" size="sm" placeholder="Nome" />',
    });
    const input = wrapper.get('input');
    expect(input.classes()).toEqual(['eds-input', 'eds-input-sm']);
    expect((input.element as HTMLInputElement).value).toBe('Ana');
    await input.setValue('Bia');
    expect(model.value).toBe('Bia');
    model.value = 'Caio';
    await wrapper.vm.$nextTick();
    expect((input.element as HTMLInputElement).value).toBe('Caio');
  });

  it('com máscara, o v-model recebe o valor mascarado e emite maskChange com o limpo', async () => {
    const model = ref('');
    const raw = ref('');
    const wrapper = mount(
      {
        components: { Input },
        setup: () => ({ model, raw }),
        template: '<Input v-model="model" mask="cpf" @mask-change="(_m, r) => (raw = r)" />',
      },
      { attachTo: document.body },
    );
    const input = wrapper.get('input');
    expect(input.attributes('data-eds-mask')).toBe('cpf');
    await input.setValue('12345678909');
    await settle();
    expect(model.value).toBe('123.456.789-09');
    expect(raw.value).toBe('12345678909');
    wrapper.unmount();
  });
});

describe('Textarea e Select', () => {
  it('Textarea tem v-model e classes', async () => {
    const wrapper = mount(Textarea, { props: { modelValue: 'a', size: 'lg' } });
    expect(wrapper.classes()).toEqual(['eds-textarea', 'eds-textarea-lg']);
    await wrapper.setValue('b');
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['b']);
  });

  it('Select nativo emite o valor escolhido', async () => {
    const wrapper = mount(Select, {
      props: { modelValue: 'RS' },
      slots: {
        default: () => [h('option', { value: 'RS' }, 'RS'), h('option', { value: 'SC' }, 'SC')],
      },
    });
    expect((wrapper.element as HTMLSelectElement).value).toBe('RS');
    await wrapper.setValue('SC');
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['SC']);
    expect(wrapper.classes()).toEqual(['eds-select']);
  });

  it('Select readonly bloqueia teclas que mudam a escolha', async () => {
    const wrapper = mount(Select, {
      props: { readonly: true },
      slots: { default: () => h('option', 'A') },
    });
    expect(wrapper.attributes('aria-readonly')).toBe('true');
    const event = new KeyboardEvent('keydown', { key: 'ArrowDown', cancelable: true });
    wrapper.element.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });
});

describe('Checkbox, Radio e Switch', () => {
  it('Checkbox com texto fica dentro de label.eds-check e emite booleano', async () => {
    const wrapper = mount(Checkbox, { props: { modelValue: false }, slots: { default: 'Aceito' } });
    expect(wrapper.element.tagName).toBe('LABEL');
    expect(wrapper.classes()).toEqual(['eds-check']);
    const input = wrapper.get('input.eds-checkbox');
    expect(input.attributes('type')).toBe('checkbox');
    await input.setValue(true);
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([true]);
  });

  it('Checkbox sem texto é só o input e leva aria-label e atributos', () => {
    const wrapper = mount(Checkbox, {
      props: { modelValue: false },
      attrs: { 'aria-label': 'Selecionar todos', 'data-eds-select-all': '' },
    });
    expect(wrapper.element.tagName).toBe('INPUT');
    expect(wrapper.attributes('aria-label')).toBe('Selecionar todos');
    expect(wrapper.attributes('data-eds-select-all')).toBeDefined();
  });

  it('Checkbox com array inclui e remove o valor', async () => {
    const wrapper = mount(Checkbox, {
      props: { modelValue: ['a'], value: 'b' },
      slots: { default: 'B' },
    });
    const input = wrapper.get('input');
    await input.setValue(true);
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([['a', 'b']]);
  });

  it('Checkbox propaga indeterminate para a propriedade DOM', async () => {
    const wrapper = mount(Checkbox, {
      props: { modelValue: false, indeterminate: true },
      slots: { default: 'x' },
    });
    const input = wrapper.get('input').element as HTMLInputElement;
    expect(input.indeterminate).toBe(true);
    await wrapper.setProps({ indeterminate: false });
    expect(input.indeterminate).toBe(false);
  });

  it('Radio marca pelo modelo e emite o value', async () => {
    const wrapper = mount(Radio, {
      props: { modelValue: 'a', value: 'b' },
      attrs: { name: 'g' } as Record<string, string>,
      slots: { default: 'Opção B' },
    });
    const input = wrapper.get('input.eds-radio');
    expect((input.element as HTMLInputElement).checked).toBe(false);
    await input.setValue(true);
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['b']);
    expect(input.attributes('name')).toBe('g');
  });

  it('Switch usa role=switch e emite booleano', async () => {
    const wrapper = mount(Switch, { slots: { default: 'Notificações ligadas' } });
    const input = wrapper.get('input.eds-switch');
    expect(input.attributes('role')).toBe('switch');
    await input.setValue(true);
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([true]);
  });
});

describe('Fieldset', () => {
  it('monta legend, ajuda e erro ligados por aria-describedby', () => {
    const wrapper = mount(Fieldset, {
      props: { legend: 'Pagamento', helper: 'Escolha uma', error: 'Obrigatório', required: true },
      slots: { default: () => h(Radio, { value: 'x' }, () => 'X') },
    });
    const fieldset = wrapper.get('fieldset.eds-fieldset');
    expect(wrapper.get('legend.eds-legend').attributes('data-required')).toBeDefined();
    const ids = (fieldset.attributes('aria-describedby') ?? '').split(' ');
    expect(ids).toHaveLength(2);
    for (const id of ids) expect(wrapper.find(`#${id}`).exists()).toBe(true);
  });
});
