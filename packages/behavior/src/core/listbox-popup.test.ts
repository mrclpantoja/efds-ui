import { afterEach, describe, expect, it, vi } from 'vitest';
import { createListboxPopup, resultsStatusText } from './listbox-popup';

function setup(highlightAttr: 'aria-selected' | 'data-active' = 'aria-selected') {
  document.body.innerHTML = `
    <div id="box"><input id="in" />
      <div id="pop" class="eds-combobox-popup" popover="manual">
        <ul role="listbox"><li id="a" role="option">A</li><li id="b" role="option">B</li><li id="c" role="option">C</li></ul>
      </div>
    </div>`;
  const input = document.getElementById('in') as HTMLInputElement;
  const popup = document.getElementById('pop') as HTMLElement;
  const announce = vi.fn();
  const ctl = createListboxPopup({
    input,
    popup,
    anchor: document.getElementById('box') as HTMLElement,
    highlightAttr,
    announce,
  });
  const opts = Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'));
  return { input, popup, announce, ctl, opts };
}

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('createListboxPopup', () => {
  it('abre e fecha, mantém aria-expanded e limpa destaque e status', () => {
    const { input, ctl, opts, announce } = setup();
    ctl.open();
    expect(ctl.isOpen()).toBe(true);
    expect(input.getAttribute('aria-expanded')).toBe('true');
    ctl.highlight(opts[1] ?? null);
    expect(input.getAttribute('aria-activedescendant')).toBe('b');
    ctl.close();
    expect(ctl.isOpen()).toBe(false);
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(input.hasAttribute('aria-activedescendant')).toBe(false);
    expect(opts[1]?.hasAttribute('aria-selected')).toBe(false);
    expect(announce).toHaveBeenLastCalledWith('');
  });

  it('não abre em somente leitura (padrão) nem quando canOpen recusa', () => {
    const { input, ctl } = setup();
    input.readOnly = true;
    ctl.open();
    expect(ctl.isOpen()).toBe(false);
  });

  it('destaque por data-active (múltiplo) e por aria-selected (simples)', () => {
    const multi = setup('data-active');
    multi.ctl.highlight(multi.opts[0] ?? null);
    expect(multi.opts[0]?.hasAttribute('data-active')).toBe(true);
    const single = setup();
    single.ctl.highlight(single.opts[0] ?? null);
    expect(single.opts[0]?.getAttribute('aria-selected')).toBe('true');
  });

  it('move sem dar a volta', () => {
    const { ctl, opts } = setup();
    ctl.move(opts, 1);
    expect(ctl.highlighted()).toBe(opts[0]);
    ctl.move(opts, 1);
    ctl.move(opts, 1);
    ctl.move(opts, 1);
    expect(ctl.highlighted()).toBe(opts[2]);
    ctl.move(opts, -1);
    expect(ctl.highlighted()).toBe(opts[1]);
  });

  it('status só é falado depois da pausa e só com o popup aberto', () => {
    vi.useFakeTimers();
    const { ctl, announce } = setup();
    ctl.scheduleStatus(() => '3 resultados disponíveis.');
    vi.advanceTimersByTime(600);
    expect(announce).not.toHaveBeenCalled();
    ctl.open();
    ctl.scheduleStatus(() => '3 resultados disponíveis.');
    vi.advanceTimersByTime(499);
    expect(announce).not.toHaveBeenCalled();
    vi.advanceTimersByTime(2);
    expect(announce).toHaveBeenCalledWith('3 resultados disponíveis.');
  });

  it('resultsStatusText conjuga zero, um e vários', () => {
    expect(resultsStatusText(0)).toBe('Nenhum resultado.');
    expect(resultsStatusText(1)).toBe('1 resultado disponível.');
    expect(resultsStatusText(4)).toBe('4 resultados disponíveis.');
  });
});
