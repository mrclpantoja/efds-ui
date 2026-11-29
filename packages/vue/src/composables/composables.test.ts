import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { useDialog } from './useDialog';
import { useEdsBehavior } from './useEdsBehavior';
import { useToast } from './useToast';

vi.mock('@efds-ui/behavior', async (importOriginal) => {
  const original = await importOriginal<typeof import('@efds-ui/behavior')>();
  return {
    ...original,
    init: vi.fn(() => vi.fn()),
    toast: Object.assign(
      vi.fn(() => 7),
      { close: vi.fn(), closeAll: vi.fn() },
    ),
    alert: vi.fn(() => Promise.resolve()),
    confirm: vi.fn(() => Promise.resolve(true)),
    prompt: vi.fn(() => Promise.resolve('texto')),
  };
});

const behavior = await import('@efds-ui/behavior');

describe('useEdsBehavior', () => {
  const Host = (options: Parameters<typeof useEdsBehavior>[1], extra?: () => void) =>
    defineComponent({
      setup() {
        const root = ref<HTMLElement | null>(null);
        useEdsBehavior(root, options);
        extra?.();
        return () => h('div', { ref: root, id: 'raiz' });
      },
    });

  it('chama init(root) ao montar e destroy() antes de desmontar', () => {
    const destroy = vi.fn();
    const init = vi.fn((_root: ParentNode) => destroy);
    const wrapper = mount(Host({ init }), { attachTo: document.body });
    expect(init).toHaveBeenCalledOnce();
    expect(init.mock.calls[0]?.[0]).toBe(wrapper.element);
    expect(destroy).not.toHaveBeenCalled();
    wrapper.unmount();
    expect(destroy).toHaveBeenCalledOnce();
  });

  it('o padrão é o init do behavior', () => {
    const wrapper = mount(Host({}));
    expect(behavior.init).toHaveBeenCalledWith(wrapper.element);
    wrapper.unmount();
  });

  it('ponte os eventos eds:* para os ouvintes e para de ouvir ao desmontar', () => {
    const handler = vi.fn();
    const wrapper = mount(
      Host({ init: () => () => undefined, events: { 'tabs-change': handler } }),
    );
    const el = wrapper.element;
    el.dispatchEvent(new CustomEvent('eds:tabs-change', { detail: { id: 'a' } }));
    expect(handler).toHaveBeenCalledOnce();
    expect(handler.mock.calls[0]?.[0]).toEqual({ id: 'a' });
    wrapper.unmount();
    el.dispatchEvent(new CustomEvent('eds:tabs-change', { detail: { id: 'b' } }));
    expect(handler).toHaveBeenCalledOnce();
  });

  it('rebindOn desliga e liga de novo quando a fonte muda', async () => {
    const stops: ReturnType<typeof vi.fn>[] = [];
    const init = vi.fn(() => {
      const stop = vi.fn();
      stops.push(stop);
      return stop;
    });
    const trigger = ref(0);
    const wrapper = mount(Host({ init, rebindOn: trigger }));
    expect(init).toHaveBeenCalledTimes(1);
    trigger.value = 1;
    await nextTick();
    await nextTick();
    expect(stops[0]).toHaveBeenCalledOnce();
    expect(init).toHaveBeenCalledTimes(2);
    wrapper.unmount();
    expect(stops[1]).toHaveBeenCalledOnce();
  });
});

describe('useToast e useDialog', () => {
  it('useToast delega ao toast do behavior', () => {
    const api = useToast();
    expect(api.show({ message: 'Salvo', tone: 'success' })).toBe(7);
    expect(behavior.toast).toHaveBeenCalledWith({ message: 'Salvo', tone: 'success' });
    api.close(7);
    expect(behavior.toast.close).toHaveBeenCalledWith(7);
    api.closeAll();
    expect(behavior.toast.closeAll).toHaveBeenCalled();
  });

  it('useDialog expõe alert, confirm e prompt do behavior', async () => {
    const dialog = useDialog();
    await dialog.alert('Pronto', 'Aviso', 'success');
    expect(behavior.alert).toHaveBeenCalledWith('Pronto', 'Aviso', 'success');
    expect(await dialog.confirm('Excluir?', 'Atenção', 'danger')).toBe(true);
    expect(await dialog.prompt('Nome?', 'x')).toBe('texto');
    expect(behavior.prompt).toHaveBeenCalledWith('Nome?', 'x');
  });
});
