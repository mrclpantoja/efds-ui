import { format, getMessages } from '../core/config';
import { emit, flag } from '../core/dom';
import { bindAll, type Behavior } from '../core/registry';
import { createAnnouncer } from '../core/status';
import {
  effectiveIndicators,
  parseAutoplay,
  parseIndicators,
  startOfPage,
  visibleSummary,
  type CarouselReason,
} from '../image/carousel-logic';
import {
  createCarouselController,
  type CarouselController,
  type CarouselState,
} from '../image/carousel-controller';
import { ICON_NEXT, ICON_PAUSE, ICON_PLAY, ICON_PREV, svgIcon } from './image-shared';

const controllers = new WeakMap<Element, CarouselController>();

/** API do Carrossel: `EDS.carousel(el)` (`goTo`, `next`, `prev`, `play`, `pause`, `index`). */
export interface CarouselHandle {
  goTo(index: number): void;
  next(): void;
  prev(): void;
  play(): void;
  pause(): void;
  /** Índice do primeiro item visível. */
  index(): number;
}

export function carouselHandle(el: Element | null | undefined): CarouselHandle | null {
  const root = el?.closest('[data-eds-carousel]');
  const controller = root && controllers.get(root);
  if (!controller) return null;
  return {
    goTo: (index) => controller.goTo(index, 'api'),
    next: () => controller.next('api'),
    prev: () => controller.prev('api'),
    play: () => controller.play(),
    pause: () => controller.pause(),
    index: () => controller.state().index,
  };
}

function controlButton(className: string, label: string, paths: readonly string[]) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `eds-button eds-button-ghost eds-button-icon ${className}`;
  button.setAttribute('aria-label', label);
  button.append(svgIcon(paths));
  return button;
}

/**
 * Carrossel (`[data-eds-carousel]`): a lista rola com scroll-snap (sem JS também). O JS marca os
 * itens (`aria-roledescription="slide"`, "3 de 12"; `role="group"` só quando o item não é `li`), deixa `inert` o que está fora
 * da vista, cria os controles (Pausar, anterior, indicadores, próximo) antes da faixa no DOM e fala
 * a troca quando não é o avanço automático. Opções: `data-eds-carousel-loop`,
 * `data-eds-carousel-autoplay="6000"` (ms, mínimo 5000, desligado por padrão) e
 * `data-eds-carousel-indicators="dots|count|none"`. Evento: `eds:carousel-change`.
 */
export const carouselBehavior: Behavior = {
  name: 'carousel',
  selector: '[data-eds-carousel]',
  bind(root) {
    const track = root.querySelector<HTMLElement>(':scope > .eds-carousel-track');
    if (!track) return;
    const m = getMessages();
    const mode = parseIndicators(root.getAttribute('data-eds-carousel-indicators'));
    const loop = flag(root, 'data-eds-carousel-loop');

    const controls = document.createElement('div');
    controls.className = 'eds-carousel-controls';
    const pauseBtn = controlButton('eds-carousel-playpause', m.carouselPause, ICON_PAUSE);
    const prev = controlButton('eds-carousel-prev', m.carouselPrev, ICON_PREV);
    const next = controlButton('eds-carousel-next', m.carouselNext, ICON_NEXT);
    const status = document.createElement('span');
    status.className = 'eds-visually-hidden';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    const announcer = createAnnouncer(status);
    controls.append(pauseBtn, prev, next, status);
    root.insertBefore(controls, track);

    let dotsKey = '';
    let dots: HTMLButtonElement[] = [];
    let indicatorNode: HTMLElement | null = null;
    let countEl: HTMLElement | null = null;

    const setDisabled = (el: HTMLElement, disabled: boolean) => {
      if (disabled) el.setAttribute('aria-disabled', 'true');
      else el.removeAttribute('aria-disabled');
    };

    const renderIndicators = (s: CarouselState) => {
      const kind = effectiveIndicators(mode, s.pages);
      const key = `${kind}:${s.pages}`;
      if (key !== dotsKey) {
        dotsKey = key;
        indicatorNode?.remove();
        indicatorNode = null;
        dots = [];
        countEl = null;
        if (kind === 'dots') {
          const list = document.createElement('ol');
          list.className = 'eds-carousel-dots';
          for (let p = 0; p < s.pages; p += 1) {
            const li = document.createElement('li');
            const dot = document.createElement('button');
            dot.type = 'button';
            dot.className = 'eds-carousel-dot';
            dot.setAttribute(
              'aria-label',
              format(m.carouselGoTo, { current: p + 1, total: s.pages }),
            );
            dot.addEventListener('click', () => {
              handle.goTo(startOfPage(p, s.total, s.perView), 'user');
              dot.focus();
            });
            li.append(dot);
            list.append(li);
            dots.push(dot);
          }
          indicatorNode = list;
        } else if (kind === 'count') {
          countEl = document.createElement('span');
          countEl.className = 'eds-carousel-count';
          countEl.setAttribute('aria-hidden', 'true');
          indicatorNode = countEl;
        }
      }
      if (indicatorNode && !indicatorNode.isConnected) controls.insertBefore(indicatorNode, next);
      dots.forEach((dot, p) => {
        if (p === s.page) dot.setAttribute('aria-current', 'true');
        else dot.removeAttribute('aria-current');
      });
      if (countEl) {
        countEl.textContent = format(m.carouselCount, { current: s.page + 1, total: s.pages });
      }
    };

    const render = (s: CarouselState) => {
      // Uma página só: não há o que navegar.
      controls.hidden = s.pages <= 1 && !s.autoplay;
      setDisabled(prev, !s.canPrev);
      setDisabled(next, !s.canNext);
      pauseBtn.hidden = !s.autoplay;
      const label = s.playing ? m.carouselPause : m.carouselPlay;
      if (pauseBtn.getAttribute('aria-label') !== label) {
        pauseBtn.setAttribute('aria-label', label);
        pauseBtn.replaceChildren(svgIcon(s.playing ? ICON_PAUSE : ICON_PLAY));
      }
      renderIndicators(s);
    };

    const speak = (s: CarouselState, reason: CarouselReason) => {
      // Enquanto avança sozinho nada é falado; parado, a troca é falada.
      if (reason === 'autoplay') return;
      const { from, to } = visibleSummary(s.index, s.perView, s.total);
      announcer.say(
        from === to
          ? format(m.carouselStatus, { current: from, total: s.total })
          : format(m.carouselStatusRange, { from, to, total: s.total }),
      );
    };

    const controller = createCarouselController({
      root,
      track,
      loop,
      autoplay: parseAutoplay(root.getAttribute('data-eds-carousel-autoplay')),
      texts: {
        slideLabel: (current, total) => format(m.carouselSlideLabel, { current, total }),
        slideRole: m.carouselSlideRole,
        role: m.carouselRole,
        trackLabel: m.carouselSlides,
      },
      onState: render,
      onChange: ({ index, total, reason, state }) => {
        speak(state, reason);
        emit(root, 'carousel-change', { index, total, reason });
      },
    });
    // O objeto usado pelos pontos (definido depois para evitar ciclo na criação).
    const handle = {
      goTo: (index: number, reason: CarouselReason) => controller.goTo(index, reason),
    };
    controllers.set(root, controller);

    prev.addEventListener('click', () => {
      if (prev.getAttribute('aria-disabled') !== 'true') controller.prev('user');
    });
    next.addEventListener('click', () => {
      if (next.getAttribute('aria-disabled') !== 'true') controller.next('user');
    });
    pauseBtn.addEventListener('click', () => {
      if (controller.state().playing) controller.pause();
      else controller.play();
    });

    return () => {
      controller.destroy();
      controllers.delete(root);
      announcer.dispose();
      controls.remove();
    };
  },
};

export function initCarousel(root: ParentNode = document): () => void {
  return bindAll(root, [carouselBehavior]);
}
