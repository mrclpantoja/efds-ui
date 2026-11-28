import { normalizeText } from './data';
import { hidePopover, safeMatches, showPopover } from './dom';

/** Item de menu do Dropdown (botão ou link). */
export const MENU_ITEM = '.eds-dropdown-item';

/** Itens visíveis do menu, na ordem do documento (os `aria-disabled` entram: são focáveis). */
export function menuItems(menu: HTMLElement): HTMLElement[] {
  return Array.from(menu.querySelectorAll<HTMLElement>(MENU_ITEM)).filter(
    (el) => !el.closest('[hidden]'),
  );
}

/**
 * Teclado do Dropdown em modo menu (APG Menu Button), comum ao HTML e ao React. Gatilho: Seta para
 * baixo/cima abre e foca o primeiro/último item. Menu: setas (com volta), Home/End, digitar para
 * achar e Tab, que fecha (o foco volta ao gatilho e o Tab segue dali). Esc e clique fora são nativos
 * do popover. Ao abrir, foca o primeiro item (ou o pedido pela seta) e deixa todos com
 * `tabindex="-1"`. Devolve a função que desfaz as ligações.
 */
export function bindMenuKeys(menu: HTMLElement, triggers: () => HTMLElement[]): () => void {
  let last = false;
  let buffer = '';
  let timer: ReturnType<typeof setTimeout> | undefined;

  const prepare = () => {
    for (const item of menuItems(menu)) item.tabIndex = -1;
  };
  /** Foca o item `index` (com volta); `-1` é o último. */
  const focusAt = (index: number) => {
    const items = menuItems(menu);
    items[(index + items.length) % items.length]?.focus();
  };

  const focusOpen = () => {
    prepare();
    focusAt(last ? -1 : 0);
    last = false;
  };

  const onToggle = (event: Event) => {
    if ((event as ToggleEvent).newState === 'open') focusOpen();
    else last = false;
  };

  const onTriggerKey = (event: KeyboardEvent) => {
    const down = event.key === 'ArrowDown';
    if (!down && event.key !== 'ArrowUp') return;
    event.preventDefault();
    last = !down;
    if (safeMatches(menu, ':popover-open')) focusOpen();
    else showPopover(menu);
  };

  const onMenuKey = (event: KeyboardEvent) => {
    const { key } = event;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const items = menuItems(menu);
    const current = items.indexOf(document.activeElement as HTMLElement);
    if (key.length > 1 && key !== 'Shift') buffer = '';
    if (key === 'Tab')
      hidePopover(menu); // o foco volta ao gatilho e o Tab segue dali
    else if (key === 'Home' || key === 'End') focusAt(key === 'Home' ? 0 : -1);
    else if (key === 'ArrowDown' || key === 'ArrowUp')
      focusAt(current + (key === 'ArrowDown' ? 1 : -1));
    else if (key.length === 1 && (key !== ' ' || buffer)) {
      buffer += normalizeText(key);
      clearTimeout(timer);
      timer = setTimeout(() => (buffer = ''), 500);
      // Uma letra procura a partir do item seguinte; várias, a partir do atual.
      const start = current + (buffer.length === 1 ? 1 : 0);
      const found = items
        .map((_, i) => items[(start + i + items.length) % items.length]!)
        .find((el) => normalizeText((el.textContent ?? '').trim()).startsWith(buffer));
      found?.focus();
    } else return;
    if (key !== 'Tab') event.preventDefault();
  };

  const list = triggers();
  for (const trigger of list) trigger.addEventListener('keydown', onTriggerKey);
  menu.addEventListener('toggle', onToggle);
  menu.addEventListener('keydown', onMenuKey);
  prepare();

  return () => {
    clearTimeout(timer);
    menu.removeEventListener('toggle', onToggle);
    menu.removeEventListener('keydown', onMenuKey);
    for (const trigger of list) trigger.removeEventListener('keydown', onTriggerKey);
  };
}
