import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flush } from '../test-utils/dom-polyfills';
import { carouselHandle, initCarousel } from './carousel';

function mount(attrs = '', count = 4) {
  document.body.innerHTML = `<section class="eds-carousel" data-eds-carousel ${attrs} aria-label="Obras em andamento"><ul class="eds-carousel-track">${Array.from(
    { length: count },
    (_, i) => `<li class="eds-carousel-slide"><a href="#x${i}">Obra ${i + 1}</a></li>`,
  ).join('')}</ul></section>`;
  return document.querySelector('section') as HTMLElement;
}
const q = (s: string) => document.querySelector(s) as HTMLElement;
const all = (s: string) => Array.from(document.querySelectorAll<HTMLElement>(s));

let destroy: () => void;
afterEach(() => {
  destroy?.();
  document.body.innerHTML = '';
  vi.useRealTimers();
});

describe('carrossel (HTML)', () => {
  beforeEach(() => {
    mount();
    destroy = initCarousel(document);
  });

  it('cria os controles antes da faixa no DOM e abaixo dela na tela', () => {
    const section = q('section');
    expect(section.children[0]).toHaveClass('eds-carousel-controls');
    expect(section.children[1]).toHaveClass('eds-carousel-track');
    expect(q('.eds-carousel-controls').firstElementChild).toHaveClass('eds-carousel-playpause');
    expect(q('.eds-carousel-playpause').hidden).toBe(true);
    expect(section).toHaveAttribute('aria-roledescription', 'carrossel');
    expect(all('.eds-carousel-slide')[0]).toHaveAttribute('aria-label', '1 de 4');
  });

  it('pontos são botões com aria-current e nome "Ir para 3 de 4"', () => {
    const dots = all('.eds-carousel-dot');
    expect(dots).toHaveLength(4);
    expect(dots[0]).toHaveAttribute('aria-current', 'true');
    expect(dots[2]).toHaveAttribute('aria-label', 'Ir para 3 de 4');
  });

  it('próximo, anterior e pontos navegam; nas pontas o botão fica aria-disabled e guarda o foco', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    q('section').addEventListener('eds:carousel-change', onChange);
    expect(q('.eds-carousel-prev')).toHaveAttribute('aria-disabled', 'true');
    await user.click(q('.eds-carousel-next'));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect((onChange.mock.calls[0]?.[0] as CustomEvent).detail).toEqual({
      index: 1,
      total: 4,
      reason: 'user',
    });
    expect(all('.eds-carousel-dot')[1]).toHaveAttribute('aria-current', 'true');
    await user.click(all('.eds-carousel-dot')[3] as HTMLElement);
    expect(q('.eds-carousel-next')).toHaveAttribute('aria-disabled', 'true');
    q('.eds-carousel-next').focus();
    await user.click(q('.eds-carousel-next'));
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(q('.eds-carousel-next')).toHaveFocus();
    expect(q('.eds-carousel-prev')).not.toHaveAttribute('aria-disabled');
  });

  it('fala "Slide 3 de 4" quando a troca é da pessoa', async () => {
    const user = userEvent.setup();
    await user.click(all('.eds-carousel-dot')[2] as HTMLElement);
    expect(q('.eds-carousel-controls [role="status"]')).toHaveTextContent('Slide 3 de 4');
  });

  it('só o item da vista é acessível (os outros ficam inert)', async () => {
    const slides = all('.eds-carousel-slide');
    expect(slides.map((s) => s.hasAttribute('inert'))).toEqual([false, true, true, true]);
    await userEvent.setup().click(q('.eds-carousel-next'));
    expect(slides.map((s) => s.hasAttribute('inert'))).toEqual([true, false, true, true]);
  });

  it('a API EDS.carousel(el) controla o carrossel', () => {
    const handle = carouselHandle(q('.eds-carousel-track'));
    expect(handle).not.toBeNull();
    handle?.goTo(2);
    expect(handle?.index()).toBe(2);
    handle?.next();
    expect(handle?.index()).toBe(3);
    handle?.prev();
    handle?.prev();
    expect(handle?.index()).toBe(1);
    expect(carouselHandle(document.body)).toBeNull();
  });

  it('destroy remove os controles e solta a API', () => {
    destroy();
    expect(document.querySelector('.eds-carousel-controls')).toBeNull();
    expect(q('section')).not.toHaveAttribute('data-ready');
    expect(carouselHandle(q('section'))).toBeNull();
    destroy = initCarousel(document);
  });
});

describe('carrossel (HTML): opções', () => {
  it('loop: os botões das pontas ficam ativos e dão a volta', async () => {
    mount('data-eds-carousel-loop', 3);
    destroy = initCarousel(document);
    expect(q('.eds-carousel-prev')).not.toHaveAttribute('aria-disabled');
    await userEvent.setup().click(q('.eds-carousel-prev'));
    expect(carouselHandle(q('section'))?.index()).toBe(2);
  });

  it('acima de 8 páginas os pontos viram contagem "3 de 12"', () => {
    mount('', 12);
    destroy = initCarousel(document);
    expect(document.querySelector('.eds-carousel-dots')).toBeNull();
    expect(q('.eds-carousel-count')).toHaveTextContent('1 de 12');
    carouselHandle(q('section'))?.goTo(2);
    expect(q('.eds-carousel-count')).toHaveTextContent('3 de 12');
  });

  it('indicators="none" não cria pontos; "count" força a contagem', () => {
    mount('data-eds-carousel-indicators="none"');
    destroy = initCarousel(document);
    expect(document.querySelector('.eds-carousel-dot')).toBeNull();
    expect(document.querySelector('.eds-carousel-count')).toBeNull();
    destroy();
    mount('data-eds-carousel-indicators="count"', 3);
    destroy = initCarousel(document);
    expect(q('.eds-carousel-count')).toHaveTextContent('1 de 3');
  });

  it('com avanço automático mostra Pausar, que alterna com Retomar; sem falar o avanço', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    mount('data-eds-carousel-autoplay="5000"');
    destroy = initCarousel(document);
    const toggle = q('.eds-carousel-playpause');
    expect(toggle.hidden).toBe(false);
    expect(toggle).toHaveAttribute('aria-label', 'Pausar avanço automático');
    await vi.advanceTimersByTimeAsync(5100);
    expect(carouselHandle(q('section'))?.index()).toBe(1);
    // O avanço automático não é falado.
    expect(q('.eds-carousel-controls [role="status"]').textContent).toBe('');
    toggle.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(toggle).toHaveAttribute('aria-label', 'Retomar avanço automático');
    await vi.advanceTimersByTimeAsync(20_000);
    expect(carouselHandle(q('section'))?.index()).toBe(1);
    toggle.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(toggle).toHaveAttribute('aria-label', 'Pausar avanço automático');
  });

  it('uma página só: os controles somem', async () => {
    mount('', 1);
    destroy = initCarousel(document);
    await flush();
    expect(q('.eds-carousel-controls').hidden).toBe(true);
  });
});
