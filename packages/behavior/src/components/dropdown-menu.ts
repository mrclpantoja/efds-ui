import { emit, ensureId } from '../core/dom';
import { MENU_ITEM, bindMenuKeys, menuItems } from '../core/menu';
import { bindAll, type Behavior } from '../core/registry';

/**
 * Modo menu opcional do Dropdown (`data-eds-menu` no `.eds-dropdown`, padrão APG Menu Button).
 * Acrescenta ao disclosure (`dropdownBehavior`, que segue cuidando de `aria-expanded`, foco que
 * sai e posição): `role="menu"` no menu, `aria-haspopup="menu"` no gatilho, `menuitem` nos itens
 * sem `role`, foco nos itens por setas, Home/End e digitação (`core/menu.ts`) e
 * `eds:dropdown-select` a cada escolha. `menuitemcheckbox` alterna `aria-checked` e
 * `menuitemradio` troca a escolha no grupo; ambos mantêm o menu aberto. Só no IIFE completo.
 */
export const dropdownMenuBehavior: Behavior = {
  name: 'dropdown-menu',
  selector: '.eds-dropdown[popover][data-eds-menu]:not([data-eds-menu="false"])',
  bind(menu) {
    const triggers = () =>
      Array.from(
        menu.ownerDocument.querySelectorAll<HTMLElement>(
          `[popovertarget="${ensureId(menu, 'dropdown')}"]`,
        ),
      ).filter((el) => !menu.contains(el));

    menu.setAttribute('role', 'menu');
    for (const trigger of triggers()) {
      if (!trigger.hasAttribute('aria-haspopup')) trigger.setAttribute('aria-haspopup', 'menu');
    }
    for (const item of menuItems(menu)) {
      if (!item.hasAttribute('role')) item.setAttribute('role', 'menuitem');
      const role = item.getAttribute('role');
      if (role === 'menuitemcheckbox' || role === 'menuitemradio') {
        if (!item.hasAttribute('aria-checked')) item.setAttribute('aria-checked', 'false');
        // Marcar não fecha o menu (APG): sem o fechamento nativo do popovertarget.
        item.removeAttribute('popovertarget');
        item.removeAttribute('popovertargetaction');
      }
    }

    const onClick = (event: Event) => {
      const chosen = (event.target as Element).closest<HTMLElement>(MENU_ITEM);
      if (!chosen || !menu.contains(chosen) || chosen.getAttribute('aria-disabled') === 'true')
        return;
      const role = chosen.getAttribute('role');
      if (role === 'menuitemcheckbox') {
        chosen.setAttribute('aria-checked', String(chosen.getAttribute('aria-checked') !== 'true'));
      } else if (role === 'menuitemradio') {
        const scope = chosen.closest<HTMLElement>('[role="group"]') ?? menu;
        for (const radio of scope.querySelectorAll('[role="menuitemradio"]')) {
          radio.setAttribute('aria-checked', String(radio === chosen));
        }
      }
      emit(menu, 'dropdown-select', {
        item: chosen,
        checked: chosen.hasAttribute('aria-checked')
          ? chosen.getAttribute('aria-checked') === 'true'
          : undefined,
      });
    };
    menu.addEventListener('click', onClick);
    const unbindKeys = bindMenuKeys(menu, triggers);
    return () => {
      menu.removeEventListener('click', onClick);
      unbindKeys();
    };
  },
};

export function initDropdownMenu(root: ParentNode = document): () => void {
  return bindAll(root, [dropdownMenuBehavior]);
}
