import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createCarouselController,
  type CarouselController,
  type CarouselState,
} from './carousel-controller';

const texts = {
  slideLabel: (c: number, t: number) => `${c} de ${t}`,
  slideRole: 'slide',
  role: 'carrossel',
  trackLabel: 'Itens',
};

function build(count = 5, slideHtml?: (i: number) => string) {
  document.body.innerHTML = `<section class="eds-carousel" aria-label="Obras"><ul class="eds-carousel-track">${Array.from(
    { length: count },
    (_, i) => `<li class="eds-carousel-slide">${slideHtml ? slideHtml(i) : `Item ${i + 1}`}</li>`,
  ).join('')}</ul></section>`;
  const root = document.querySelector('section') as HTMLElement;
  const track = root.querySelector('ul') as HTMLElement;
  const slides = Array.from(track.children) as HTMLElement[];
  return { root, track, slides };
}

let controller: CarouselController | null = null;
const states: CarouselState[] = [];

function create(
  count = 5,
  opts: Partial<Parameters<typeof createCarouselController>[0]> = {},
  slideHtml?: (i: number) => string,
) {
  const dom = build(count, slideHtml);
  states.length = 0;
  const onChange = vi.fn();
  controller = createCarouselController({
    root: dom.root,
    track: dom.track,
    texts,
    onState: (s) => states.push(s),
    onChange,
    ...opts,
  });
  return { ...dom, c: controller, onChange };
}

function stubMatchMedia(reduce: boolean) {
  const listeners: ((e: MediaQueryListEvent) => void)[] = [];
  const mql = {
    matches: reduce,
    addEventListener: (_: string, fn: (e: MediaQueryListEvent) => void) => listeners.push(fn),
    removeEventListener: vi.fn(),
  };
  vi.stubGlobal('matchMedia', () => mql);
  window.matchMedia = (() => mql) as unknown as typeof window.matchMedia;
  return {
    change(value: boolean) {
      mql.matches = value;
      for (const fn of listeners) fn({ matches: value } as MediaQueryListEvent);
    },
  };
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  controller?.destroy();
  controller = null;
  vi.useRealTimers();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(window, 'matchMedia');
  Reflect.deleteProperty(document, 'hidden');
  document.body.innerHTML = '';
});

describe('carrossel: semântica e itens fora da vista', () => {
  it('rotula o carrossel, a faixa e cada item, preservando o nome dado pelo autor', () => {
    const { root, track, slides } = create(3);
    slides[1]?.setAttribute('aria-label', 'Segunda obra');
    controller?.refresh();
    expect(root).toHaveAttribute('aria-roledescription', 'carrossel');
    expect(root).toHaveAttribute('data-ready');
    // Faixa e itens continuam lista (`role="group"` em `li` é recusado pelo axe).
    expect(track).not.toHaveAttribute('role');
    expect(track).toHaveAttribute('tabindex', '0');
    expect(slides[0]).not.toHaveAttribute('role');
    expect(slides[0]).toHaveAttribute('aria-roledescription', 'slide');
    expect(slides[0]).toHaveAttribute('aria-label', '1 de 3');
    expect(slides[1]).toHaveAttribute('aria-label', 'Segunda obra');
    expect(slides[2]).toHaveAttribute('aria-label', '3 de 3');
  });

  it('só o item da vista fica acessível: os demais ficam inert', () => {
    const { slides, c } = create(4);
    expect(slides.map((s) => s.hasAttribute('inert'))).toEqual([false, true, true, true]);
    c.goTo(2);
    expect(slides.map((s) => s.hasAttribute('inert'))).toEqual([true, true, false, true]);
  });

  it('o foco nunca se perde: ao esconder o item focado, vai para a faixa', () => {
    const { track, slides, c } = create(3, {}, (i) => `<button id="b${i}">Abrir ${i}</button>`);
    (slides[0]?.querySelector('button') as HTMLElement).focus();
    expect(document.activeElement?.id).toBe('b0');
    c.next('user');
    expect(document.activeElement).toBe(track);
  });

  it('itens acrescentados depois são rotulados', async () => {
    const { track, slides } = create(2);
    const li = document.createElement('li');
    li.className = 'eds-carousel-slide';
    track.append(li);
    await vi.advanceTimersByTimeAsync(0);
    expect(li).toHaveAttribute('aria-label', '3 de 3');
    expect(slides[0]).toHaveAttribute('aria-label', '1 de 3');
  });
});

describe('carrossel: navegação', () => {
  it('goTo, next e prev mudam o índice e avisam o motivo', () => {
    const { c, onChange } = create(4);
    c.next('user');
    expect(c.state().index).toBe(1);
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ index: 1, total: 4, reason: 'user' }),
    );
    c.goTo(3);
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ index: 3, reason: 'api' }));
    c.prev('user');
    expect(c.state().index).toBe(2);
    c.goTo(2);
    expect(onChange).toHaveBeenCalledTimes(3);
  });

  it('nas pontas sem loop não passa e os botões ficam indisponíveis', () => {
    const { c } = create(3);
    expect(c.state()).toMatchObject({ canPrev: false, canNext: true });
    c.prev('user');
    expect(c.state().index).toBe(0);
    c.goTo(2);
    expect(c.state()).toMatchObject({ canPrev: true, canNext: false });
    c.next('user');
    expect(c.state().index).toBe(2);
  });

  it('com loop volta da última à primeira e vice-versa', () => {
    const { c } = create(3, { loop: true });
    expect(c.state()).toMatchObject({ canPrev: true, canNext: true });
    c.prev('user');
    expect(c.state().index).toBe(2);
    c.next('user');
    expect(c.state().index).toBe(0);
  });

  it('índice fora do intervalo é limitado', () => {
    const { c } = create(3);
    c.goTo(99);
    expect(c.state().index).toBe(2);
    c.goTo(-4);
    expect(c.state().index).toBe(0);
  });

  it('setas, Home e End na faixa focada', () => {
    const { track, c } = create(4);
    const press = (key: string) =>
      track.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    press('ArrowRight');
    expect(c.state().index).toBe(1);
    press('End');
    expect(c.state().index).toBe(3);
    press('ArrowLeft');
    expect(c.state().index).toBe(2);
    press('Home');
    expect(c.state().index).toBe(0);
    // Tecla vinda de dentro de um item (campo, botão) não é interceptada.
    const inner = track.children[0] as HTMLElement;
    const event = new KeyboardEvent('keydown', {
      key: 'ArrowRight',
      bubbles: true,
      cancelable: true,
    });
    inner.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(c.state().index).toBe(0);
  });
});

describe('carrossel: avanço automático', () => {
  it('desligado por padrão: nada avança sozinho', () => {
    const { c } = create(3);
    vi.advanceTimersByTime(60_000);
    expect(c.state().index).toBe(0);
    expect(c.state().autoplay).toBe(false);
  });

  it('avança no intervalo (mínimo 5000), dá a volta e avisa o motivo', () => {
    const { c, onChange } = create(3, { autoplay: 1000 });
    vi.advanceTimersByTime(4999);
    expect(c.state().index).toBe(0);
    vi.advanceTimersByTime(2);
    expect(c.state().index).toBe(1);
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ reason: 'autoplay' }));
    vi.advanceTimersByTime(10_000);
    expect(c.state().index).toBe(0);
  });

  it('para com o foco e volta ao sair', () => {
    const { root, c } = create(3, { autoplay: 5000 }, (i) => `<button>${i}</button>`);
    const button = root.querySelector('button') as HTMLElement;
    button.focus();
    expect(c.state().running).toBe(false);
    vi.advanceTimersByTime(30_000);
    expect(c.state().index).toBe(0);
    button.blur();
    root.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
    expect(c.state().running).toBe(true);
    vi.advanceTimersByTime(5001);
    expect(c.state().index).toBe(1);
  });

  it('para com o mouse em cima e volta ao sair', () => {
    const { root, c } = create(3, { autoplay: 5000 });
    root.dispatchEvent(new Event('pointerenter'));
    vi.advanceTimersByTime(20_000);
    expect(c.state().index).toBe(0);
    root.dispatchEvent(new Event('pointerleave'));
    vi.advanceTimersByTime(5001);
    expect(c.state().index).toBe(1);
  });

  it('para durante o toque', () => {
    const { root, c } = create(3, { autoplay: 5000 });
    const down = new MouseEvent('pointerdown', { bubbles: true });
    Object.assign(down, { pointerType: 'touch' });
    root.dispatchEvent(down);
    vi.advanceTimersByTime(20_000);
    expect(c.state().index).toBe(0);
    const up = new MouseEvent('pointerup', { bubbles: true });
    Object.assign(up, { pointerType: 'touch' });
    root.dispatchEvent(up);
    vi.advanceTimersByTime(5001);
    expect(c.state().index).toBe(1);
  });

  it('para com a aba oculta e retoma ao voltar', () => {
    const { c } = create(3, { autoplay: 5000 });
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
    vi.advanceTimersByTime(20_000);
    expect(c.state().index).toBe(0);
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange'));
    vi.advanceTimersByTime(5001);
    expect(c.state().index).toBe(1);
  });

  it('nunca avança com movimento reduzido, nem liga o botão de pausa', () => {
    stubMatchMedia(true);
    const { c } = create(3, { autoplay: 5000 });
    vi.advanceTimersByTime(60_000);
    expect(c.state().index).toBe(0);
    expect(c.state()).toMatchObject({ autoplay: false, playing: false, running: false });
  });

  it('se o movimento passa a ser reduzido durante o uso, para', () => {
    const media = stubMatchMedia(false);
    const { c } = create(3, { autoplay: 5000 });
    expect(c.state().running).toBe(true);
    media.change(true);
    vi.advanceTimersByTime(30_000);
    expect(c.state().index).toBe(0);
  });

  it('pause() e play() controlam o avanço; play() com o foco no botão avança', () => {
    const { root, c } = create(3, { autoplay: 5000 }, (i) => `<button>${i}</button>`);
    c.pause();
    expect(c.state()).toMatchObject({ playing: false, running: false });
    vi.advanceTimersByTime(30_000);
    expect(c.state().index).toBe(0);
    (root.querySelector('button') as HTMLElement).focus();
    c.play();
    expect(c.state()).toMatchObject({ playing: true, running: true });
    vi.advanceTimersByTime(5001);
    expect(c.state().index).toBe(1);
  });

  it('com uma página só não há o que avançar', () => {
    const { c } = create(1, { autoplay: 5000 });
    vi.advanceTimersByTime(30_000);
    expect(c.state()).toMatchObject({ index: 0, autoplay: false });
  });
});

describe('carrossel: vários itens por vista e destruição', () => {
  it('perView medido agrupa as páginas e mantém visíveis os itens da vista', () => {
    const dom = build(7);
    Object.defineProperty(dom.track, 'clientWidth', { value: 640, configurable: true });
    for (const s of dom.slides) Object.defineProperty(s, 'offsetWidth', { value: 200 });
    // Itens de 200 px lado a lado na faixa de 640 px: três por vista (geometria simulada).
    dom.track.getBoundingClientRect = () => new DOMRect(0, 0, 640, 100);
    dom.slides.forEach((s, i) => {
      s.getBoundingClientRect = () => new DOMRect(i * 220, 0, 200, 100);
    });
    controller = createCarouselController({ root: dom.root, track: dom.track, texts });
    expect(controller.state()).toMatchObject({ perView: 3, total: 7, pages: 3, page: 0 });
    expect(dom.slides.map((s) => s.hasAttribute('inert'))).toEqual([
      false,
      false,
      false,
      true,
      true,
      true,
      true,
    ]);
    controller.next('user');
    expect(controller.state()).toMatchObject({ index: 3, page: 1 });
    controller.next('user');
    expect(controller.state()).toMatchObject({ index: 4, page: 2, canNext: false });
  });

  it('destroy remove o que foi acrescentado e para os temporizadores', () => {
    const { root, track, slides, c, onChange } = create(3, { autoplay: 5000 });
    c.destroy();
    expect(root).not.toHaveAttribute('data-ready');
    expect(root).not.toHaveAttribute('aria-roledescription');
    expect(track).not.toHaveAttribute('tabindex');
    expect(track).not.toHaveAttribute('role');
    expect(slides.some((s) => s.hasAttribute('inert') || s.hasAttribute('aria-label'))).toBe(false);
    vi.advanceTimersByTime(60_000);
    root.dispatchEvent(new Event('pointerenter'));
    track.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(onChange).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('carrossel: travada no meio da rolagem suave', () => {
  it('não volta ao item anterior nem avisa antes de a faixa chegar', () => {
    const dom = build(5);
    let left = 0;
    Object.defineProperty(dom.track, 'clientWidth', { value: 600 });
    Object.defineProperty(dom.track, 'scrollWidth', { value: 3000 });
    Object.defineProperty(dom.track, 'scrollLeft', { get: () => left });
    dom.track.getBoundingClientRect = () => new DOMRect(0, 0, 600, 100);
    dom.track.scrollBy = vi.fn();
    dom.slides.forEach((s, i) => {
      Object.defineProperty(s, 'offsetWidth', { value: 600 });
      s.getBoundingClientRect = () => new DOMRect(i * 600 - left, 0, 600, 100);
    });
    const onChange = vi.fn();
    controller = createCarouselController({ root: dom.root, track: dom.track, texts, onChange });
    controller.next('user');
    expect(onChange).toHaveBeenCalledTimes(1);
    // Um quadro de rolagem e a página trava por mais tempo que a espera.
    left = 3;
    dom.track.dispatchEvent(new Event('scroll'));
    vi.advanceTimersByTime(400);
    expect(controller.state().index).toBe(1);
    left = 600;
    dom.track.dispatchEvent(new Event('scroll'));
    vi.advanceTimersByTime(400);
    expect(controller.state().index).toBe(1);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(dom.slides.map((s) => s.hasAttribute('inert'))).toEqual([true, false, true, true, true]);
    // Depois disso, a pessoa rola por conta própria.
    left = 1200;
    dom.track.dispatchEvent(new Event('scroll'));
    vi.advanceTimersByTime(400);
    expect(controller.state().index).toBe(2);
  });
});

describe('carrossel: aberto depois de oculto', () => {
  it('ao ganhar largura, rola até o item escolhido enquanto estava oculto', () => {
    let notify: () => void = () => undefined;
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(cb: () => void) {
          notify = cb;
        }
        observe() {}
        disconnect() {}
      },
    );
    const { track, slides, c } = create(4);
    const scrollBy = vi.fn();
    track.scrollBy = scrollBy as unknown as typeof track.scrollBy;
    c.goTo(2);
    expect(scrollBy).not.toHaveBeenCalled();
    // A aba abriu: um item por vista, como antes.
    Object.defineProperty(track, 'clientWidth', { value: 300, configurable: true });
    slides.forEach((slide, i) => {
      Object.defineProperty(slide, 'offsetWidth', { value: 300, configurable: true });
      slide.getBoundingClientRect = () =>
        ({ left: i * 300, right: (i + 1) * 300, width: 300 }) as DOMRect;
    });
    track.getBoundingClientRect = () => ({ left: 0, right: 300, width: 300 }) as DOMRect;
    notify();
    expect(scrollBy).toHaveBeenCalledWith({ left: 600, behavior: 'auto' });
    expect(c.state().index).toBe(2);
    scrollBy.mockClear();
    notify();
    expect(scrollBy).not.toHaveBeenCalled();
  });
});
