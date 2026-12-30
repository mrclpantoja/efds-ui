import { focusEl, hidePopover, safeMatches, showPopover } from './dom';
import { boxOf, isRtl, placeAtEdge, placeBalloon, watchViewport } from './position';

/**
 * Partes da Sidebar comuns ao HTML e ao React: saber se ela está compacta (à mão ou pela largura do
 * shell, que só o CSS conhece), abri-la por cima do conteúdo na faixa em que ela é compacta à força,
 * abrir os itens de um grupo num painel ao lado do trilho e mostrar inteiro o rótulo cortado.
 */

/** A sidebar está compacta agora? O CSS diz em `--_sidebar-text` (1 com rótulos, 0 sem). */
export function isSidebarCompact(nav: HTMLElement): boolean {
  const text = getComputedStyle(nav).getPropertyValue('--_sidebar-text').trim();
  return text === '' ? nav.hasAttribute('data-collapsed') : Number(text) === 0;
}

/**
 * A largura do shell decide que a sidebar abre por cima do conteúdo (celular e faixa intermediária)?
 * O CSS diz em `--_sidebar-over`: `1` sim, `0` não.
 */
const overMode = (nav: HTMLElement): string =>
  getComputedStyle(nav).getPropertyValue('--_sidebar-over').trim();

/**
 * Botão de recolher na faixa em que o shell força o trilho: abre ou fecha a sidebar por cima do
 * conteúdo e devolve `true`. Fora dela devolve `false`: quem chama alterna a escolha da pessoa.
 */
export function toggleSidebarOverlay(nav: HTMLElement): boolean {
  if (!nav.hasAttribute('popover') || typeof nav.showPopover !== 'function') return false;
  if (overMode(nav) !== '1') return false;
  if (safeMatches(nav, ':popover-open')) hidePopover(nav);
  else showPopover(nav);
  return true;
}

/** Chama `onChange` já na ligação e a cada mudança de compacta; devolve a função que encerra. */
export function watchSidebarCompact(
  nav: HTMLElement,
  onChange: (compact: boolean) => void,
): () => void {
  let last: boolean | null = null;
  const app = nav.parentElement?.matches('.eds-app') ? nav.parentElement : null;
  const check = () => {
    // A janela cresceu com a sidebar aberta por cima: ela volta ao lugar no shell.
    if (app && safeMatches(nav, ':popover-open') && overMode(nav) === '0') hidePopover(nav);
    const compact = isSidebarCompact(nav);
    if (compact === last) return;
    last = compact;
    onChange(compact);
  };
  check();
  // A compacta muda a largura do trilho; o atributo cobre quem a alterna à mão.
  const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(check) : null;
  resize?.observe(nav);
  if (app) resize?.observe(app);
  nav.addEventListener('toggle', check);
  const attribute = new MutationObserver(check);
  attribute.observe(nav, { attributes: true, attributeFilter: ['data-collapsed', 'class'] });
  return () => {
    resize?.disconnect();
    nav.removeEventListener('toggle', check);
    attribute.disconnect();
  };
}

/**
 * Mostra os itens de um grupo aberto num painel ao lado do trilho e avisa quando ele deve fechar
 * (Esc, clique ou foco fora, item escolhido). Quem chama abre o `<details>` antes e o fecha depois;
 * a função devolvida desfaz o que foi posto no painel.
 */
export function showSidebarFlyout(
  group: HTMLElement,
  onDismiss: (returnFocus: boolean) => void,
): () => void {
  const title = group.querySelector<HTMLElement>(':scope > summary');
  const panel = group.querySelector<HTMLElement>(':scope > .eds-sidebar-group-items');
  if (!title || !panel) return () => undefined;
  const doc = group.ownerDocument;
  const label = title.querySelector('.eds-sidebar-label')?.textContent?.trim() ?? '';

  panel.setAttribute('data-title', label);
  // Top layer: escapa da rolagem do trilho e do recorte do shell.
  panel.setAttribute('popover', 'manual');
  try {
    panel.showPopover();
  } catch {
    // Sem a Popover API o painel fica em position: fixed, sem o atributo que o esconderia.
    panel.removeAttribute('popover');
  }
  const place = () => placeBalloon(title, panel, 'sidebar-fly', 'end', 'start', 12);
  place();
  const stopWatching = watchViewport(place);

  const inside = (event: Event) => event.target instanceof Node && group.contains(event.target);
  const onKey = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    event.preventDefault();
    onDismiss(true);
  };
  const onOutside = (event: Event) => {
    if (!inside(event)) onDismiss(false);
  };
  const onChoose = (event: Event) => {
    if ((event.target as Element).closest('a[href], button')) onDismiss(false);
  };
  doc.addEventListener('keydown', onKey);
  doc.addEventListener('pointerdown', onOutside);
  doc.addEventListener('focusin', onOutside);
  panel.addEventListener('click', onChoose);

  return () => {
    stopWatching();
    doc.removeEventListener('keydown', onKey);
    doc.removeEventListener('pointerdown', onOutside);
    doc.removeEventListener('focusin', onOutside);
    panel.removeEventListener('click', onChoose);
    if (panel.hasAttribute('popover')) hidePopover(panel);
    for (const name of ['popover', 'data-title', 'data-placement']) panel.removeAttribute(name);
    panel.style.removeProperty('--_sidebar-fly-x');
    panel.style.removeProperty('--_sidebar-fly-y');
  };
}

const LABEL_SHOW_DELAY = 300;
const LABEL_HIDE_DELAY = 120;
const LABEL_GAP = 8;

/**
 * Rótulo cortado com reticências: mostra o texto inteiro num balão, com o ponteiro ou com o foco do
 * teclado (WCAG 1.4.13: Esc dispensa, o ponteiro pode ir até o balão). O balão é só visual: o nome do
 * item já é o texto completo.
 */
export function watchSidebarLabels(nav: HTMLElement): () => void {
  const doc = nav.ownerDocument;
  let item: HTMLElement | null = null;
  let tip: HTMLElement | null = null;
  let dismissed = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopViewport: (() => void) | null = null;

  const hide = () => {
    clearTimeout(timer);
    stopViewport?.();
    stopViewport = null;
    tip?.remove();
    tip = null;
  };

  const show = () => {
    const label = item?.querySelector<HTMLElement>('.eds-sidebar-label');
    if (tip || !item?.isConnected || !label || label.scrollWidth <= label.clientWidth) return;
    // No trilho o próprio rótulo já é o balão (CSS).
    if (getComputedStyle(label).getPropertyValue('--_sidebar-text').trim() === '0') return;
    const anchor = item;
    const balloon = doc.createElement('span');
    balloon.className = 'eds-tooltip';
    balloon.setAttribute('aria-hidden', 'true');
    balloon.setAttribute('popover', 'manual');
    balloon.textContent = label.textContent.trim().replace(/\s+/g, ' ');
    nav.append(balloon);
    tip = balloon;
    showPopover(balloon);
    const place = () => {
      const box = boxOf(anchor);
      const room = isRtl(anchor) ? box.left : window.innerWidth - box.left - box.width;
      const fits = balloon.getBoundingClientRect().width + LABEL_GAP <= room;
      placeAtEdge(anchor, balloon, 'tooltip', fits ? 'end' : 'bottom', LABEL_GAP);
    };
    place();
    stopViewport = watchViewport(place);
  };

  const itemOf = (target: EventTarget | null) =>
    target instanceof Element ? target.closest<HTMLElement>('.eds-sidebar-item') : null;
  const inTip = (target: EventTarget | null) => target instanceof Node && !!tip?.contains(target);

  const enter = (next: HTMLElement, delay: number) => {
    clearTimeout(timer);
    if (next !== item) {
      hide();
      dismissed = false;
      item = next;
    }
    if (!dismissed) timer = setTimeout(show, delay);
  };
  const leave = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      // O foco do teclado segura o balão mesmo sem o ponteiro.
      if (item && doc.activeElement === item && safeMatches(item, ':focus-visible')) return;
      hide();
      item = null;
    }, LABEL_HIDE_DELAY);
  };

  const onOver = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return;
    if (inTip(event.target)) clearTimeout(timer);
    else {
      const next = itemOf(event.target);
      if (next) enter(next, LABEL_SHOW_DELAY);
    }
  };
  const onOut = (event: PointerEvent) => {
    const to = event.relatedTarget;
    if (item && !inTip(to) && itemOf(to) !== item) leave();
  };
  const onFocusIn = (event: FocusEvent) => {
    const next = itemOf(event.target);
    if (next && safeMatches(next, ':focus-visible')) enter(next, 0);
  };
  const onDismiss = (event: Event) => {
    if (event.type === 'keydown') {
      if (!tip || (event as KeyboardEvent).key !== 'Escape') return;
      // Fecha só o balão: sem isto o Esc também fecharia a sidebar aberta por cima.
      event.preventDefault();
    }
    hide();
    dismissed = true;
  };

  nav.addEventListener('pointerover', onOver);
  nav.addEventListener('pointerout', onOut);
  nav.addEventListener('focusin', onFocusIn);
  nav.addEventListener('focusout', leave);
  nav.addEventListener('pointerdown', onDismiss);
  // Enter e Espaço também: o balão não fica por cima da lista ou do painel que se abriu.
  nav.addEventListener('click', onDismiss);
  doc.addEventListener('keydown', onDismiss, true);
  return () => {
    hide();
    nav.removeEventListener('pointerover', onOver);
    nav.removeEventListener('pointerout', onOut);
    nav.removeEventListener('focusin', onFocusIn);
    nav.removeEventListener('focusout', leave);
    nav.removeEventListener('pointerdown', onDismiss);
    nav.removeEventListener('click', onDismiss);
    doc.removeEventListener('keydown', onDismiss, true);
  };
}

/** Quanto esperar a página nova chegar depois de escolher um item do menu. */
const NAVIGATION_WAIT = 10_000;
let stopWaiting: (() => void) | null = null;

/**
 * Foca o `<main>` depois de navegar pelo menu aberto por cima do conteúdo. O roteador pode trocar a
 * página (e o próprio `<main>`) logo em seguida, e o foco cairia no `<body>`: por alguns segundos, ou
 * até a pessoa agir, o foco volta ao `<main>` que estiver na tela.
 */
export function focusMainAfterNavigation(findMain: () => HTMLElement | null): void {
  stopWaiting?.();
  const focus = () => {
    const main = findMain();
    if (main && !main.hasAttribute('tabindex')) main.tabIndex = -1;
    focusEl(main);
  };
  focus();
  const observer = new MutationObserver(() => {
    const active = document.activeElement;
    if (!active || active === document.body) focus();
  });
  // <html>, não <body>: há roteadores que trocam o <body> inteiro.
  observer.observe(document.documentElement, { childList: true, subtree: true });
  const stop = () => {
    observer.disconnect();
    clearTimeout(timer);
    window.removeEventListener('keydown', stop, true);
    window.removeEventListener('pointerdown', stop, true);
    stopWaiting = null;
  };
  const timer = setTimeout(stop, NAVIGATION_WAIT);
  window.addEventListener('keydown', stop, true);
  window.addEventListener('pointerdown', stop, true);
  stopWaiting = stop;
}
