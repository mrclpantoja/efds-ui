import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type LiHTMLAttributes,
  type ReactNode,
} from 'react';
import {
  createCarouselController,
  effectiveIndicators,
  normalizeAutoplay,
  startOfPage,
  visibleSummary,
  type CarouselController,
  type CarouselIndicators,
  type CarouselReason,
  type CarouselState,
} from '@efds-ui/behavior/internal';
import { useAnnouncer } from '../../internal/announcer';
import { ChevronLeftGlyph, ChevronRightGlyph } from '../../internal/glyphs';
import { PauseGlyph, PlayGlyph } from '../../internal/glyphs-image';
import { mergeRefs } from '../../internal/refs-d';
import { cx } from '../../utils/cx';
import { mergeTexts } from '../../utils/texts';

/** Textos internos do Carousel (padrões em pt-BR). */
export interface CarouselTexts {
  prev: string;
  next: string;
  pause: string;
  play: string;
  /** Nome do ponto da página ("Ir para 3 de 12"). */
  goTo: (current: number, total: number) => string;
  /** Contagem dos indicadores em modo `count` ("3 de 12"). */
  count: (current: number, total: number) => string;
  /** Nome de cada item ("3 de 12"). */
  slideLabel: (current: number, total: number) => string;
  /** `aria-roledescription` de cada item. */
  slideRole: string;
  /** `aria-roledescription` do carrossel. */
  role: string;
  /** Nome da faixa de itens. */
  slides: string;
  /** Fala da troca: um item ("Slide 3 de 12") ou vários ("Slides 4 a 6 de 12"). */
  status: (from: number, to: number, total: number) => string;
}

const defaultTexts: CarouselTexts = {
  prev: 'Item anterior',
  next: 'Próximo item',
  pause: 'Pausar avanço automático',
  play: 'Retomar avanço automático',
  goTo: (current, total) => `Ir para ${current} de ${total}`,
  count: (current, total) => `${current} de ${total}`,
  slideLabel: (current, total) => `${current} de ${total}`,
  slideRole: 'slide',
  role: 'carrossel',
  slides: 'Itens',
  status: (from, to, total) =>
    from === to ? `Slide ${from} de ${total}` : `Slides ${from} a ${to} de ${total}`,
};

export interface CarouselProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  /** Nome do carrossel (obrigatório: nomeia a região). */
  label: string;
  /** Os itens: `CarouselSlide`. */
  children: ReactNode;
  /** Itens por vista no contêiner largo (1 no estreito). */
  perView?: 1 | 2 | 3 | 4;
  /** Mostra a ponta do próximo item. */
  peek?: boolean;
  /** Da última volta à primeira. */
  loop?: boolean;
  /** Avanço automático em ms (mínimo 5000). Desligado por padrão; nunca avança com movimento reduzido. */
  autoplay?: number;
  /** `dots` (padrão, até 8 páginas), `count` ("3 de 12") ou `none`. */
  indicators?: CarouselIndicators;
  /** Índice do primeiro item visível (controlado). */
  index?: number;
  /** Índice inicial (não controlado). */
  defaultIndex?: number;
  /** O item visível mudou (rolagem, controles ou avanço automático). */
  onIndexChange?: (index: number) => void;
  texts?: Partial<CarouselTexts>;
}

/** Um item do `Carousel` (`<li class="eds-carousel-slide">`): aceita qualquer conteúdo. */
export const CarouselSlide = forwardRef<HTMLLIElement, LiHTMLAttributes<HTMLLIElement>>(
  function CarouselSlide({ className, ...rest }, ref) {
    return <li {...rest} ref={ref} className={cx('eds-carousel-slide', className)} />;
  },
);
CarouselSlide.displayName = 'CarouselSlide';

/**
 * Carrossel: lista com `scroll-snap` (rola com o dedo, a roda e o teclado) mais controles,
 * indicadores e fala. Itens fora da vista ficam `inert`; o avanço automático é opcional e para com
 * foco, hover, toque, aba oculta e movimento reduzido. O motor é o mesmo do HTML.
 */
export const Carousel = forwardRef<HTMLElement, CarouselProps>(function Carousel(
  {
    label,
    children,
    perView = 1,
    peek = false,
    loop = false,
    autoplay,
    indicators = 'dots',
    index,
    defaultIndex,
    onIndexChange,
    texts,
    className,
    ...rest
  },
  ref,
) {
  const t = mergeTexts(defaultTexts, texts);
  const rootRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLUListElement | null>(null);
  const controllerRef = useRef<CarouselController | null>(null);
  const [state, setState] = useState<CarouselState | null>(null);
  const { text: status, announce } = useAnnouncer();

  // Valores mais recentes para o motor, que é criado uma única vez.
  const latest = useRef({ t, onIndexChange, announce, index, defaultIndex, loop, autoplay });
  useEffect(() => {
    latest.current = { t, onIndexChange, announce, index, defaultIndex, loop, autoplay };
  });

  useEffect(() => {
    const root = rootRef.current;
    const track = trackRef.current;
    if (!root || !track) return;
    const current = latest.current;
    const controller = createCarouselController({
      root,
      track,
      loop: current.loop,
      autoplay: normalizeAutoplay(current.autoplay),
      texts: {
        slideLabel: (c, total) => latest.current.t.slideLabel(c, total),
        slideRole: current.t.slideRole,
        role: current.t.role,
        trackLabel: current.t.slides,
      },
      onState: setState,
      onChange: ({ index: i, total, reason, state: s }) => {
        const { from, to } = visibleSummary(s.index, s.perView, total);
        // Enquanto avança sozinho nada é falado.
        if (reason !== 'autoplay')
          latest.current.announce(latest.current.t.status(from, to, total));
        latest.current.onIndexChange?.(i);
      },
    });
    controllerRef.current = controller;
    const start = current.index ?? current.defaultIndex;
    if (start !== undefined && start > 0) controller.goTo(start, 'api');
    return () => {
      controller.destroy();
      controllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    controllerRef.current?.setLoop(loop);
  }, [loop]);
  useEffect(() => {
    controllerRef.current?.setAutoplay(normalizeAutoplay(autoplay));
  }, [autoplay]);
  useEffect(() => {
    const controller = controllerRef.current;
    if (controller && index !== undefined && controller.state().index !== index) {
      controller.goTo(index, 'api');
    }
  }, [index]);

  const goTo = useCallback((i: number, reason: CarouselReason) => {
    controllerRef.current?.goTo(i, reason);
  }, []);

  const kind = state ? effectiveIndicators(indicators, state.pages) : 'none';
  const disabled = (flag: boolean) => (flag ? true : undefined);

  return (
    <section
      {...rest}
      ref={mergeRefs(ref, rootRef)}
      className={cx(
        'eds-carousel',
        perView > 1 && `eds-carousel-${perView}`,
        peek && 'eds-carousel-peek',
        className,
      )}
      aria-label={label}
    >
      <div
        className="eds-carousel-controls"
        hidden={!state || (state.pages <= 1 && !state.autoplay)}
      >
        <button
          type="button"
          className="eds-button eds-button-ghost eds-button-icon eds-carousel-playpause"
          aria-label={state?.playing ? t.pause : t.play}
          hidden={!state?.autoplay}
          onClick={() => {
            const controller = controllerRef.current;
            if (!controller) return;
            if (controller.state().playing) controller.pause();
            else controller.play();
          }}
        >
          {state?.playing ? <PauseGlyph /> : <PlayGlyph />}
        </button>
        <button
          type="button"
          className="eds-button eds-button-ghost eds-button-icon eds-carousel-prev"
          aria-label={t.prev}
          aria-disabled={disabled(!state?.canPrev)}
          onClick={() => {
            if (state?.canPrev) controllerRef.current?.prev('user');
          }}
        >
          <ChevronLeftGlyph />
        </button>
        {state && kind === 'dots' ? (
          <ol className="eds-carousel-dots">
            {Array.from({ length: state.pages }, (_, p) => (
              <li key={p}>
                <button
                  type="button"
                  className="eds-carousel-dot"
                  aria-label={t.goTo(p + 1, state.pages)}
                  aria-current={p === state.page ? 'true' : undefined}
                  onClick={() => goTo(startOfPage(p, state.total, state.perView), 'user')}
                />
              </li>
            ))}
          </ol>
        ) : null}
        {state && kind === 'count' ? (
          <span className="eds-carousel-count" aria-hidden="true">
            {t.count(state.page + 1, state.pages)}
          </span>
        ) : null}
        <button
          type="button"
          className="eds-button eds-button-ghost eds-button-icon eds-carousel-next"
          aria-label={t.next}
          aria-disabled={disabled(!state?.canNext)}
          onClick={() => {
            if (state?.canNext) controllerRef.current?.next('user');
          }}
        >
          <ChevronRightGlyph />
        </button>
        <span className="eds-visually-hidden" role="status" aria-live="polite">
          {status}
        </span>
      </div>
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <ul ref={trackRef} className="eds-carousel-track" tabIndex={0}>
        {children}
      </ul>
    </section>
  );
});
Carousel.displayName = 'Carousel';
