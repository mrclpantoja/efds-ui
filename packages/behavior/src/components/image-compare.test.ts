import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { initImageCompare } from './image-compare';

const html = `
<div class="eds-image-compare" data-eds-image-compare data-eds-before="Antes" data-eds-after="Depois">
  <img src="antes.png" alt="Fachada antes" />
  <img src="depois.png" alt="Fachada depois" />
  <input type="range" class="eds-image-compare-range" min="0" max="100" value="50" />
</div>`;

const root = () => document.querySelector('.eds-image-compare') as HTMLElement;
const range = () => document.querySelector('input') as HTMLInputElement;
const move = (value: string) => {
  range().value = value;
  range().dispatchEvent(new Event('input', { bubbles: true }));
};

let destroy: () => void;
beforeEach(() => {
  document.body.innerHTML = html;
  destroy = initImageCompare(document);
});
afterEach(() => {
  destroy();
  document.body.innerHTML = '';
});

describe('comparação antes e depois', () => {
  it('liga o controle: data-ready, --_compare e aria-valuetext', () => {
    expect(root()).toHaveAttribute('data-ready');
    expect(root().style.getPropertyValue('--_compare')).toBe('50');
    expect(range()).toHaveAttribute('aria-valuetext', 'Antes 50%, depois 50%');
    expect(range()).toHaveAttribute('aria-label', 'Comparar antes e depois');
  });

  it('acompanha o controle e avisa a mudança', () => {
    const onChange = vi.fn();
    root().addEventListener('eds:compare-change', onChange);
    move('60');
    expect(root().style.getPropertyValue('--_compare')).toBe('60');
    expect(range()).toHaveAttribute('aria-valuetext', 'Antes 60%, depois 40%');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect((onChange.mock.calls[0]?.[0] as CustomEvent).detail).toEqual({ value: 60 });
    move('0');
    expect(range()).toHaveAttribute('aria-valuetext', 'Antes 0%, depois 100%');
    move('100');
    expect(root().style.getPropertyValue('--_compare')).toBe('100');
  });

  it('preserva o nome dado pelo autor', () => {
    destroy();
    range().setAttribute('aria-label', 'Antes e depois da reforma');
    destroy = initImageCompare(document);
    expect(range()).toHaveAttribute('aria-label', 'Antes e depois da reforma');
  });

  it('destroy volta ao estado sem JS e para de ouvir', () => {
    destroy();
    expect(root()).not.toHaveAttribute('data-ready');
    expect(root().style.getPropertyValue('--_compare')).toBe('');
    expect(range()).not.toHaveAttribute('aria-valuetext');
    expect(range()).not.toHaveAttribute('aria-label');
    move('80');
    expect(root().style.getPropertyValue('--_compare')).toBe('');
    destroy = initImageCompare(document);
  });

  it('sem o controle não faz nada', () => {
    destroy();
    document.body.innerHTML = '<div class="eds-image-compare" data-eds-image-compare></div>';
    destroy = initImageCompare(document);
    expect(root()).not.toHaveAttribute('data-ready');
  });
});
