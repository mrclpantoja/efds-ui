/**
 * Motor do Carrossel (rolagem com scroll-snap, itens fora da vista `inert`, avanço automático que
 * respeita foco, hover, toque, aba oculta e movimento reduzido). Compartilhado entre o HTML
 * (`components/carousel.ts`, que cria os controles) e o React. Não cria botões: avisa o estado por
 * `onState` e quem chama desenha os controles. Não fala nada: `onChange` traz o motivo.
 */
import {
  clampStart,
  maxStart,
  normalizeAutoplay,
  pageCount,
  pageOfStart,
  perViewFrom,
  stepStart,
  visibleByGeometry,
  visibleIndexes,
  type CarouselReason,
} from './carousel-logic';

export interface CarouselState {
  /** Índice do primeiro item visível. */
  index: number;
  total: number;
  perView: number;
  pages: number;
  /** Página atual (0 a pages - 1). */
  page: number;
  canPrev: boolean;
  canNext: boolean;
  /** O avanço automático está configurado e não foi pausado pela pessoa. */
  playing: boolean;
  /** Está de fato avançando agora (nenhuma pausa transitória). */
  running: boolean;
  /** Há avanço automático configurado (e o movimento não está reduzido). */
  autoplay: boolean;
}

export interface CarouselTexts {
  /** Nome de cada item ("3 de 12"). */
  slideLabel: (current: number, total: number) => string;
  slideRole: string;
  /** `aria-roledescription` do carrossel ("carrossel"). */
  role: string;
  /** Nome da faixa quando o autor não deu um. */
  trackLabel: string;
}

export interface CarouselControllerOptions {
  root: HTMLElement;
  track: HTMLElement;
  texts: CarouselTexts;
  loop?: boolean;
  /** Intervalo em ms (mínimo 5000); `null` = sem avanço automático. */
  autoplay?: number | null;
  /** Atraso (ms) para considerar a rolagem terminada. */
  settleDelay?: number;
  onState?: (state: CarouselState) => void;
  onChange?: (change: {
    index: number;
    total: number;
    reason: CarouselReason;
    state: CarouselState;
  }) => void;
}

export interface CarouselController {
  goTo(index: number, reason?: CarouselReason): void;
  next(reason?: CarouselReason): void;
  prev(reason?: CarouselReason): void;
  play(): void;
  pause(): void;
  state(): CarouselState;
  /** Relê os itens (acrescentados ou removidos) e a medida. */
  refresh(): void;
  setLoop(loop: boolean): void;
  setAutoplay(ms: number | null): void;
  destroy(): void;
}

/** Prazo da rolagem suave (ms): o navegador termina bem antes. */
const MOVING_LIMIT = 1500;

const isRtl = (el: Element) => getComputedStyle(el).direction === 'rtl';

export function createCarouselController(options: CarouselControllerOptions): CarouselController {
  const { root, track, texts } = options;
  const settleDelay = options.settleDelay ?? 120;
  const ac = new AbortController();
  const { signal } = ac;

  let loop = options.loop ?? false;
  let autoplay = normalizeAutoplay(options.autoplay);
  let start = 0;
  let total = 0;
  let perView = 1;
  let userPaused = false;
  let focusPaused = false;
  let ignoreFocus = false;
  let hoverPaused = false;
  let touchPaused = false;
  let reduced = false;
  let hidden = false;
  let settleTimer: ReturnType<typeof setTimeout> | null = null;
  /** Rolagem suave em curso: até chegar (ou vencer o prazo), a geometria não diz onde a pessoa está. */
  let moving: { index: number; until: number } | null = null;
  let playTimer: ReturnType<typeof setTimeout> | null = null;
  let destroyed = false;
  let last: CarouselState | null = null;

  /** Rótulos que nós escrevemos (para atualizar sem apagar o nome dado pelo autor). */
  const autoLabels = new WeakMap<Element, string>();
  const addedAttrs: [Element, string][] = [];
  const setIfMissing = (el: Element, name: string, value: string) => {
    if (el.hasAttribute(name)) return;
    el.setAttribute(name, value);
    addedAttrs.push([el, name]);
  };

  const slides = (): HTMLElement[] =>
    Array.from(track.children).filter((el): el is HTMLElement =>
      el.classList.contains('eds-carousel-slide'),
    );

  const hasLayout = () => track.clientWidth > 0;

  const measurePerView = (list: HTMLElement[]): number => {
    const first = list[0];
    if (!first || !hasLayout()) return 1;
    const gap = Number.parseFloat(getComputedStyle(track).columnGap);
    return perViewFrom(track.clientWidth, first.offsetWidth, Number.isFinite(gap) ? gap : 0);
  };

  const reducedQuery =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
  reduced = reducedQuery?.matches ?? false;
  hidden = typeof document !== 'undefined' ? document.hidden === true : false;

  const compute = (): CarouselState => {
    const pages = pageCount(total, perView);
    const max = maxStart(total, perView);
    const multi = pages > 1;
    const canAuto = autoplay !== null && !reduced && multi;
    const playing = canAuto && !userPaused;
    return {
      index: start,
      total,
      perView,
      pages,
      page: pageOfStart(start, total, perView),
      canPrev: multi && (loop || start > 0),
      canNext: multi && (loop || start < max),
      playing,
      running: playing && !focusPaused && !hoverPaused && !touchPaused && !hidden,
      autoplay: canAuto,
    };
  };

  const emitState = () => {
    const next = compute();
    last = next;
    options.onState?.(next);
    return next;
  };

  const labelSlides = () => {
    const list = slides();
    list.forEach((slide, i) => {
      // `li` não aceita `role="group"`: fica como item da lista, com o mesmo nome.
      if (!slide.hasAttribute('role') && slide.tagName !== 'LI') {
        slide.setAttribute('role', 'group');
        addedAttrs.push([slide, 'role']);
      }
      setIfMissing(slide, 'aria-roledescription', texts.slideRole);
      const mine = autoLabels.get(slide);
      const current = slide.getAttribute('aria-label');
      if (current === null || current === mine) {
        const label = texts.slideLabel(i + 1, list.length);
        slide.setAttribute('aria-label', label);
        autoLabels.set(slide, label);
      }
    });
  };

  /** Itens visíveis: pela geometria, quando a faixa foi medida; senão pela vista lógica. */
  const visibleSet = (list: HTMLElement[]): Set<number> => {
    if (hasLayout()) {
      const t = track.getBoundingClientRect();
      const boxes = list.map((slide) => {
        const r = slide.getBoundingClientRect();
        return { start: r.left, end: r.right };
      });
      const horizontal = isRtl(track)
        ? boxes.map((b) => ({ start: -b.end, end: -b.start }))
        : boxes;
      const view = isRtl(track) ? { s: -t.right, e: -t.left } : { s: t.left, e: t.right };
      const found = visibleByGeometry(horizontal, view.s, view.e);
      if (found.length > 0) return new Set(found);
    }
    return new Set(visibleIndexes(start, perView, total));
  };

  const applyInert = () => {
    const list = slides();
    const visible = visibleSet(list);
    list.forEach((slide, i) => {
      const hide = !visible.has(i);
      if (hide === slide.hasAttribute('inert')) return;
      if (hide && slide.contains(document.activeElement)) track.focus({ preventScroll: true });
      slide.toggleAttribute('inert', hide);
    });
  };

  const scrollToSlide = (index: number, smooth: boolean) => {
    const slide = slides()[index];
    if (!slide || !hasLayout()) return;
    // Alinha pela borda do início: a esquerda ou, em RTL, a direita (com vários itens por vista faz diferença).
    const edge = isRtl(track) ? 'right' : 'left';
    const delta = slide.getBoundingClientRect()[edge] - track.getBoundingClientRect()[edge];
    moving = null;
    if (Math.abs(delta) < 1) return;
    if (typeof track.scrollBy === 'function') {
      if (smooth && !reduced) moving = { index, until: Date.now() + MOVING_LIMIT };
      track.scrollBy({ left: delta, behavior: smooth && !reduced ? 'smooth' : 'auto' });
    } else track.scrollLeft += delta;
  };

  /** A rolagem suave ainda não chegou ao item (nem à ponta da faixa, quando ele não alinha)? */
  const stillMoving = (): boolean => {
    if (!moving) return false;
    const slide = slides()[moving.index];
    if (slide && Date.now() < moving.until) {
      const rtl = isRtl(track);
      const edge = rtl ? 'right' : 'left';
      const delta = slide.getBoundingClientRect()[edge] - track.getBoundingClientRect()[edge];
      const forward = rtl ? delta < 0 : delta > 0;
      const at = Math.abs(track.scrollLeft);
      const ended = forward ? at >= track.scrollWidth - track.clientWidth - 1 : at <= 1;
      if (Math.abs(delta) > 1 && !ended) return true;
    }
    moving = null;
    return false;
  };

  const scheduleAutoplay = () => {
    if (playTimer) clearTimeout(playTimer);
    playTimer = null;
    if (destroyed) return;
    const state = compute();
    if (!state.running || autoplay === null) return;
    playTimer = setTimeout(() => {
      playTimer = null;
      const s = compute();
      if (!s.running) return;
      const target = stepStart(start, 1, total, perView, true);
      if (target !== null) goTo(target, 'autoplay');
      scheduleAutoplay();
    }, autoplay);
  };

  const refreshState = (reschedule = true) => {
    emitState();
    if (reschedule) scheduleAutoplay();
  };

  function goTo(index: number, reason: CarouselReason = 'api', smooth = true) {
    if (destroyed || total === 0) return;
    const target = clampStart(index, total, perView);
    const changed = target !== start;
    start = target;
    scrollToSlide(target, smooth);
    applyInert();
    const state = emitState();
    if (changed) options.onChange?.({ index: start, total, reason, state });
    scheduleAutoplay();
  }

  const settle = () => {
    settleTimer = null;
    if (destroyed || !hasLayout()) return;
    if (stillMoving()) {
      queueSettle();
      return;
    }
    const list = slides();
    const visible = [...visibleSet(list)].sort((a, b) => a - b);
    const first = visible[0];
    if (first === undefined) return;
    const target = clampStart(first, total, perView);
    applyInert();
    if (target !== start) {
      start = target;
      const state = emitState();
      options.onChange?.({ index: start, total, reason: 'user', state });
      scheduleAutoplay();
    }
  };

  function queueSettle() {
    if (settleTimer) clearTimeout(settleTimer);
    settleTimer = setTimeout(settle, settleDelay);
  }

  const refresh = () => {
    if (destroyed) return;
    const list = slides();
    total = list.length;
    perView = measurePerView(list);
    start = clampStart(start, total, perView);
    labelSlides();
    applyInert();
    refreshState();
  };

  // --- Atributos da faixa ---
  root.setAttribute('data-ready', '');
  setIfMissing(root, 'aria-roledescription', texts.role);
  // Faixa em `ul`/`ol` continua lista (com `role="group"` os itens ficariam órfãos).
  if (!/^(UL|OL)$/.test(track.tagName)) setIfMissing(track, 'role', 'group');
  setIfMissing(track, 'aria-label', texts.trackLabel);
  setIfMissing(track, 'tabindex', '0');

  // --- Ouvintes ---
  track.addEventListener('scroll', queueSettle, { signal, passive: true });
  track.addEventListener('scrollend', () => settle(), { signal });
  // A pessoa assumiu a rolagem: o destino anterior não vale mais.
  for (const type of ['pointerdown', 'wheel', 'touchstart'] as const) {
    track.addEventListener(type, () => (moving = null), { signal, passive: true });
  }

  track.addEventListener(
    'keydown',
    (event) => {
      if (event.target !== track || event.ctrlKey || event.metaKey || event.altKey) return;
      const rtl = isRtl(track);
      const forward = rtl ? 'ArrowLeft' : 'ArrowRight';
      const back = rtl ? 'ArrowRight' : 'ArrowLeft';
      if (event.key === forward) next('user');
      else if (event.key === back) prev('user');
      else if (event.key === 'Home') goTo(0, 'user');
      else if (event.key === 'End') goTo(maxStart(total, perView), 'user');
      else return;
      event.preventDefault();
    },
    { signal },
  );

  // Pausas transitórias do avanço automático.
  root.addEventListener(
    'focusin',
    () => {
      if (ignoreFocus || focusPaused) return;
      focusPaused = true;
      refreshState();
    },
    { signal },
  );
  root.addEventListener(
    'focusout',
    (event) => {
      const to = event.relatedTarget as Node | null;
      if (to && root.contains(to)) return;
      focusPaused = false;
      ignoreFocus = false;
      refreshState();
    },
    { signal },
  );
  root.addEventListener(
    'pointerenter',
    (event) => {
      if ((event as PointerEvent).pointerType === 'touch') return;
      hoverPaused = true;
      refreshState();
    },
    { signal },
  );
  root.addEventListener(
    'pointerleave',
    (event) => {
      if ((event as PointerEvent).pointerType === 'touch') return;
      hoverPaused = false;
      refreshState();
    },
    { signal },
  );
  root.addEventListener(
    'pointerdown',
    (event) => {
      if (event.pointerType !== 'touch') return;
      touchPaused = true;
      refreshState();
    },
    { signal },
  );
  const touchEnd = (event: PointerEvent) => {
    if (event.pointerType !== 'touch' || !touchPaused) return;
    touchPaused = false;
    refreshState();
  };
  root.addEventListener('pointerup', touchEnd, { signal });
  root.addEventListener('pointercancel', touchEnd, { signal });
  document.addEventListener(
    'visibilitychange',
    () => {
      hidden = document.hidden === true;
      refreshState();
    },
    { signal },
  );
  if (reducedQuery && typeof reducedQuery.addEventListener === 'function') {
    reducedQuery.addEventListener(
      'change',
      () => {
        reduced = reducedQuery.matches;
        refreshState();
      },
      { signal },
    );
  }

  const mutation = new MutationObserver(() => refresh());
  mutation.observe(track, { childList: true });
  let laidOut = hasLayout();
  const resize =
    typeof ResizeObserver === 'function'
      ? new ResizeObserver(() => {
          const before = perView;
          // Saiu de uma aba ou sanfona fechada: o item escolhido enquanto estava oculto ainda não foi rolado.
          const shown = hasLayout() && !laidOut;
          laidOut = hasLayout();
          refresh();
          if (shown || before !== perView) {
            scrollToSlide(start, false);
            applyInert();
          }
        })
      : null;
  resize?.observe(track);

  function next(reason: CarouselReason = 'api') {
    const target = stepStart(start, 1, total, perView, loop);
    if (target !== null) goTo(target, reason);
  }
  function prev(reason: CarouselReason = 'api') {
    const target = stepStart(start, -1, total, perView, loop);
    if (target !== null) goTo(target, reason);
  }

  refresh();

  return {
    goTo: (index, reason = 'api') => goTo(index, reason),
    next,
    prev,
    play() {
      userPaused = false;
      // Quem aperta "Retomar" com o foco nele quer ver avançar: o foco só volta a pausar ao sair e voltar.
      if (focusPaused) {
        focusPaused = false;
        ignoreFocus = true;
      }
      refreshState();
    },
    pause() {
      userPaused = true;
      refreshState();
    },
    state: () => last ?? compute(),
    refresh,
    setLoop(value) {
      loop = value;
      refreshState(false);
    },
    setAutoplay(ms) {
      autoplay = normalizeAutoplay(ms);
      refreshState();
    },
    destroy() {
      destroyed = true;
      ac.abort();
      mutation.disconnect();
      resize?.disconnect();
      if (settleTimer) clearTimeout(settleTimer);
      if (playTimer) clearTimeout(playTimer);
      for (const slide of slides()) slide.removeAttribute('inert');
      for (const [el, name] of addedAttrs) el.removeAttribute(name);
      for (const slide of slides()) {
        if (autoLabels.get(slide) === slide.getAttribute('aria-label'))
          slide.removeAttribute('aria-label');
      }
      root.removeAttribute('data-ready');
    },
  };
}
