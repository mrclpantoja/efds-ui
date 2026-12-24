import { hidePopover } from './dom';
import { placeBalloon, watchViewport } from './position';

/**
 * Partes da Sidebar comuns ao HTML e ao React: saber se ela está compacta (à mão ou pela largura do
 * shell, que só o CSS conhece) e abrir os itens de um grupo num painel ao lado do trilho.
 */

/** A sidebar está compacta agora? O CSS diz em `--_sidebar-text` (1 com rótulos, 0 sem). */
export function isSidebarCompact(nav: HTMLElement): boolean {
  const text = getComputedStyle(nav).getPropertyValue('--_sidebar-text').trim();
  return text === '' ? nav.hasAttribute('data-collapsed') : Number(text) === 0;
}

/** Chama `onChange` já na ligação e a cada mudança de compacta; devolve a função que encerra. */
export function watchSidebarCompact(
  nav: HTMLElement,
  onChange: (compact: boolean) => void,
): () => void {
  let last: boolean | null = null;
  const check = () => {
    const compact = isSidebarCompact(nav);
    if (compact === last) return;
    last = compact;
    onChange(compact);
  };
  check();
  // A compacta muda a largura do trilho; o atributo cobre quem a alterna à mão.
  const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(check) : null;
  resize?.observe(nav);
  const attribute = new MutationObserver(check);
  attribute.observe(nav, { attributes: true, attributeFilter: ['data-collapsed', 'class'] });
  return () => {
    resize?.disconnect();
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
