import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { h, nextTick, ref } from 'vue';
import { settle } from '../test-utils/dom';
import { Alert } from './Alert';
import { Badge } from './Badge';
import { Card, CardBody, CardFooter, CardHeader, CardLink, CardTitle } from './Card';
import { Drawer, Modal } from './Dialogs';
import { Tag } from './Tag';

describe('Alert', () => {
  it('monta o markup do core com severidade oculta e título', () => {
    const wrapper = mount(Alert, {
      props: { tone: 'danger' },
      slots: { title: () => 'Falha', default: () => 'Não foi possível salvar.' },
    });
    expect(wrapper.classes()).toEqual(['eds-alert', 'eds-alert-danger']);
    expect(wrapper.get('.eds-alert-content > .eds-alert-title .eds-visually-hidden').text()).toBe(
      'Erro:',
    );
    expect(wrapper.get('.eds-alert-content').text()).toContain('Não foi possível salvar.');
  });

  it('texts.severity=false remove o prefixo e dismissible emite dismiss', async () => {
    const wrapper = mount(Alert, {
      props: { dismissible: true, texts: { severity: false, close: 'Dispensar' } },
      slots: { default: () => 'Oi' },
    });
    expect(wrapper.find('.eds-visually-hidden').exists()).toBe(false);
    const close = wrapper.get('button.eds-alert-close');
    expect(close.attributes('aria-label')).toBe('Dispensar');
    await close.trigger('click');
    expect(wrapper.emitted('dismiss')).toHaveLength(1);
  });
});

describe('Badge e Tag', () => {
  it('Badge monta tom, tamanho e ponto', () => {
    const wrapper = mount(Badge, {
      props: { tone: 'success', size: 'sm', dot: true },
      slots: { default: 'Pago' },
    });
    expect(wrapper.classes()).toEqual([
      'eds-badge',
      'eds-badge-success',
      'eds-badge-sm',
      'eds-badge-dot',
    ]);
  });

  it('Tag removível nomeia o botão pelo texto e emite remove', async () => {
    const wrapper = mount(Tag, {
      props: { tone: 'info', removable: true },
      slots: { default: () => 'Urgente' },
    });
    expect(wrapper.classes()).toEqual(['eds-tag', 'eds-tag-info']);
    const remove = wrapper.get('button.eds-tag-remove');
    expect(remove.attributes('aria-label')).toBe('Remover Urgente');
    await remove.trigger('click');
    expect(wrapper.emitted('remove')).toHaveLength(1);
  });

  it('Tag neutra e fixa não tem botão', () => {
    const wrapper = mount(Tag, { slots: { default: () => 'Área' } });
    expect(wrapper.classes()).toEqual(['eds-tag']);
    expect(wrapper.find('button').exists()).toBe(false);
  });
});

describe('Card', () => {
  it('compõe as partes do core', () => {
    const wrapper = mount(Card, {
      props: { variant: 'elevated', interactive: true },
      slots: {
        default: () => [
          h(CardHeader, null, () =>
            h(CardTitle, { level: 2 }, () => h(CardLink, { href: '/p' }, () => 'Projeto')),
          ),
          h(CardBody, null, () => 'Corpo'),
          h(CardFooter, null, () => 'Rodapé'),
        ],
      },
    });
    expect(wrapper.element.tagName).toBe('ARTICLE');
    expect(wrapper.classes()).toEqual(['eds-card', 'eds-card-elevated', 'eds-card-interactive']);
    expect(
      wrapper
        .get('header.eds-card-header > h2.eds-card-title > a.eds-card-link')
        .attributes('href'),
    ).toBe('/p');
    expect(wrapper.find('div.eds-card-body').exists()).toBe(true);
    expect(wrapper.find('footer.eds-card-footer').exists()).toBe(true);
  });
});

describe('Modal e Drawer', () => {
  it('monta o markup do contrato e nomeia o diálogo pelo título', () => {
    const wrapper = mount(Modal, {
      props: { title: 'Excluir projeto?', size: 'sm' },
      slots: { default: () => 'Corpo', footer: () => 'Ações' },
    });
    const dialog = wrapper.get('dialog');
    expect(dialog.classes()).toEqual(['eds-modal', 'eds-modal-sm']);
    const title = wrapper.get('header.eds-modal-header > h2.eds-modal-title');
    expect(dialog.attributes('aria-labelledby')).toBe(title.attributes('id'));
    expect(wrapper.get('div.eds-modal-body').text()).toBe('Corpo');
    expect(wrapper.get('footer.eds-modal-footer').text()).toBe('Ações');
    expect(wrapper.get('header button').attributes('aria-label')).toBe('Fechar');
    expect(dialog.attributes('open')).toBeUndefined();
  });

  it('sem footer não renderiza o rodapé; Drawer start usa a classe própria', () => {
    const wrapper = mount(Drawer, { props: { title: 'Filtros', placement: 'start' } });
    expect(wrapper.get('dialog').classes()).toEqual(['eds-drawer', 'eds-drawer-start']);
    expect(wrapper.find('footer').exists()).toBe(false);
    expect(wrapper.find('.eds-drawer-body').exists()).toBe(true);
  });

  it('v-model:open abre e fecha com showModal/close e acompanha o fechamento nativo', async () => {
    const open = ref(true);
    const wrapper = mount(
      {
        components: { Modal },
        setup: () => ({ open }),
        template: '<Modal v-model:open="open" title="T">x</Modal>',
      },
      { attachTo: document.body },
    );
    const dialog = wrapper.get('dialog').element as HTMLDialogElement;
    expect(dialog.open).toBe(true);
    // O botão Fechar usa data-eds-close (behavior): fecha o dialog e o modelo acompanha.
    await wrapper.get('header button').trigger('click');
    await settle();
    expect(dialog.open).toBe(false);
    expect(open.value).toBe(false);
    open.value = true;
    await nextTick();
    expect(dialog.open).toBe(true);
    open.value = false;
    await nextTick();
    expect(dialog.open).toBe(false);
    wrapper.unmount();
  });

  it('o behavior emite eds:modal-open ao abrir e fecha pelo backdrop', async () => {
    const wrapper = mount(Modal, { props: { title: 'T', open: false }, attachTo: document.body });
    const dialog = wrapper.get('dialog').element as HTMLDialogElement;
    let opened = 0;
    dialog.addEventListener('eds:modal-open', () => (opened += 1));
    await wrapper.setProps({ open: true });
    await settle();
    expect(opened).toBe(1);
    // Backdrop: pointerdown + click no próprio <dialog>.
    dialog.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    dialog.click();
    await settle();
    expect(dialog.open).toBe(false);
    expect(wrapper.emitted('close')).toHaveLength(1);
    wrapper.unmount();
  });

  it('closeOnBackdrop=false marca o backdrop como estático', () => {
    const wrapper = mount(Modal, { props: { title: 'T', closeOnBackdrop: false } });
    expect(wrapper.get('dialog').attributes('data-eds-backdrop')).toBe('static');
  });
});
