import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Carousel, CarouselSlide } from '.';

const slides = (n: number) =>
  Array.from({ length: n }, (_, i) => (
    <CarouselSlide key={i}>
      <a href={`#o${i}`}>Obra {i + 1}</a>
    </CarouselSlide>
  ));

afterEach(() => {
  vi.useRealTimers();
  Reflect.deleteProperty(window, 'matchMedia');
});

describe('Carousel', () => {
  it('renderiza a região, a faixa e os itens com as classes do core', () => {
    render(
      <Carousel label="Obras em andamento" perView={3} peek>
        {slides(4)}
      </Carousel>,
    );
    const region = screen.getByRole('region', { name: 'Obras em andamento' });
    expect(region).toHaveClass('eds-carousel', 'eds-carousel-3', 'eds-carousel-peek');
    expect(region).toHaveAttribute('aria-roledescription', 'carrossel');
    expect(region.children[0]).toHaveClass('eds-carousel-controls');
    const items = screen
      .getAllByRole('listitem')
      .filter((el) => /de 4$/.test(el.getAttribute('aria-label') ?? ''));
    expect(items).toHaveLength(4);
    expect(items[0]).toHaveClass('eds-carousel-slide');
    expect(items[0]).toHaveAttribute('aria-roledescription', 'slide');
    expect(items[0]).toHaveAttribute('aria-label', '1 de 4');
  });

  it('repassa ref e className', () => {
    const ref = createRef<HTMLElement>();
    render(
      <Carousel label="Obras" ref={ref} className="extra">
        {slides(2)}
      </Carousel>,
    );
    expect(ref.current).toHaveClass('extra');
    expect(ref.current?.tagName).toBe('SECTION');
  });

  it('itens fora da vista ficam inert e a navegação troca o item acessível', async () => {
    const user = userEvent.setup();
    render(<Carousel label="Obras">{slides(3)}</Carousel>);
    const items = () => Array.from(document.querySelectorAll('.eds-carousel-slide'));
    expect(items().map((i) => i.hasAttribute('inert'))).toEqual([false, true, true]);
    await user.click(screen.getByRole('button', { name: 'Próximo item' }));
    expect(items().map((i) => i.hasAttribute('inert'))).toEqual([true, false, true]);
  });

  it('pontos: aria-current, nome e navegação; fala o item ao trocar', async () => {
    const user = userEvent.setup();
    const onIndexChange = vi.fn();
    render(
      <Carousel label="Obras" onIndexChange={onIndexChange}>
        {slides(4)}
      </Carousel>,
    );
    const dots = screen.getAllByRole('button', { name: /^Ir para/ });
    expect(dots).toHaveLength(4);
    expect(dots[0]).toHaveAttribute('aria-current', 'true');
    await user.click(dots[2] as HTMLElement);
    expect(onIndexChange).toHaveBeenCalledWith(2);
    expect(screen.getByRole('button', { name: 'Ir para 3 de 4' })).toHaveAttribute(
      'aria-current',
      'true',
    );
    expect(screen.getByRole('status')).toHaveTextContent('Slide 3 de 4');
  });

  it('nas pontas o botão fica aria-disabled e guarda o foco; com loop dá a volta', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Carousel label="Obras">{slides(3)}</Carousel>);
    const prev = screen.getByRole('button', { name: 'Item anterior' });
    expect(prev).toHaveAttribute('aria-disabled', 'true');
    prev.focus();
    await user.click(prev);
    expect(prev).toHaveFocus();
    rerender(
      <Carousel label="Obras" loop>
        {slides(3)}
      </Carousel>,
    );
    expect(prev).not.toHaveAttribute('aria-disabled');
    await user.click(prev);
    expect(screen.getByRole('button', { name: 'Ir para 3 de 3' })).toHaveAttribute(
      'aria-current',
      'true',
    );
  });

  it('acima de 8 páginas mostra a contagem em vez de pontos; none some com os indicadores', () => {
    const { rerender } = render(<Carousel label="Obras">{slides(12)}</Carousel>);
    expect(document.querySelector('.eds-carousel-dots')).toBeNull();
    expect(document.querySelector('.eds-carousel-count')).toHaveTextContent('1 de 12');
    rerender(
      <Carousel label="Obras" indicators="none">
        {slides(3)}
      </Carousel>,
    );
    expect(document.querySelector('.eds-carousel-dot')).toBeNull();
    expect(document.querySelector('.eds-carousel-count')).toBeNull();
  });

  it('índice controlado leva o carrossel ao item e textos são trocáveis', () => {
    const { rerender } = render(
      <Carousel label="Obras" index={0} texts={{ next: 'Next', prev: 'Prev' }}>
        {slides(4)}
      </Carousel>,
    );
    expect(screen.getByRole('button', { name: 'Next' })).toBeInTheDocument();
    rerender(
      <Carousel label="Obras" index={2} texts={{ next: 'Next', prev: 'Prev' }}>
        {slides(4)}
      </Carousel>,
    );
    expect(screen.getByRole('button', { name: 'Ir para 3 de 4' })).toHaveAttribute(
      'aria-current',
      'true',
    );
  });

  it('avanço automático: botão Pausar, para ao pausar e não fala o avanço', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const onIndexChange = vi.fn();
    render(
      <Carousel label="Obras" autoplay={5000} onIndexChange={onIndexChange}>
        {slides(3)}
      </Carousel>,
    );
    const toggle = screen.getByRole('button', { name: 'Pausar avanço automático' });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5100);
    });
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
    expect(screen.getByRole('status').textContent).toBe('');
    await act(async () => {
      toggle.click();
    });
    expect(screen.getByRole('button', { name: 'Retomar avanço automático' })).toBeInTheDocument();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });
    expect(onIndexChange).toHaveBeenCalledTimes(1);
  });

  it('para o avanço com movimento reduzido: sem botão Pausar', () => {
    window.matchMedia = (() => ({
      matches: true,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })) as unknown as typeof window.matchMedia;
    render(
      <Carousel label="Obras" autoplay={5000}>
        {slides(3)}
      </Carousel>,
    );
    expect(document.querySelector('.eds-carousel-playpause')).toHaveAttribute('hidden');
  });

  it('desmontar solta o motor e os temporizadores', () => {
    vi.useFakeTimers();
    const { unmount } = render(
      <Carousel label="Obras" autoplay={5000}>
        {slides(3)}
      </Carousel>,
    );
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
