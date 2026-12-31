import { emit, ensureId, focusEl, hidePopover, safeMatches } from '../core/dom';
import { followScrollTop } from '../core/position';
import { bindAll, type Behavior } from '../core/registry';
import {
  focusMainAfterNavigation,
  isSidebarCompact,
  showSidebarFlyout,
  toggleSidebarOverlay,
  watchSidebarCompact,
  watchSidebarLabels,
} from '../core/sidebar';

/**
 * Sidebar do app shell (`.eds-app > .eds-sidebar[popover]`), aberta por cima do conteúdo: off-canvas
 * no mobile ou, entre 768 e 1023px, pelo botão de recolher. Enquanto aberta, header, main e skip link ficam `inert`; sincroniza `aria-expanded` do gatilho, cuida do
 * foco ao abrir/fechar e fecha ao navegar por um link.
 */
export const sidebarBehavior: Behavior = {
  name: 'sidebar',
  selector: '.eds-app > .eds-sidebar[popover]',
  bind(nav) {
    const app = nav.parentElement;
    if (!app) return;
    const id = ensureId(nav, 'sidebar');
    const doc = nav.ownerDocument;
    // Gatilhos de fora: o botão de fechar (.eds-sidebar-close) fica dentro da própria sidebar.
    const triggers = () =>
      Array.from(doc.querySelectorAll<HTMLElement>(`[popovertarget="${id}"]`)).filter(
        (el) => !nav.contains(el),
      );
    const siblings = () =>
      Array.from(
        app.querySelectorAll<HTMLElement>(
          ':scope > .eds-app-header, :scope > .eds-app-main, :scope > .eds-skip-link',
        ),
      );

    const goToMain = () =>
      focusMainAfterNavigation(() =>
        app.isConnected
          ? app.querySelector<HTMLElement>(':scope > .eds-app-main')
          : doc.querySelector<HTMLElement>('.eds-app > .eds-app-main'),
      );

    let navigated = false;
    const madeInert = new Set<HTMLElement>();

    const onToggle = (event: Event) => {
      const state = (event as Partial<ToggleEvent>).newState;
      const open = state ? state === 'open' : safeMatches(nav, ':popover-open');
      for (const trigger of triggers()) trigger.setAttribute('aria-expanded', String(open));

      if (open) {
        for (const el of siblings()) {
          if (!el.hasAttribute('inert')) {
            el.setAttribute('inert', '');
            madeInert.add(el);
          }
        }
        // Aberta pelo botão de recolher, que está dentro dela: o foco já está no lugar.
        if (nav.contains(doc.activeElement)) return;
        focusEl(
          nav.querySelector<HTMLElement>('[aria-current="page"]') ??
            nav.querySelector<HTMLElement>('.eds-sidebar-item[aria-current="true"]') ??
            nav.querySelector<HTMLElement>('a[href], button'),
        );
        return;
      }

      for (const el of madeInert) el.removeAttribute('inert');
      madeInert.clear();
      if (navigated) {
        navigated = false;
        goToMain();
      } else if (doc.activeElement === doc.body || nav.contains(doc.activeElement)) {
        // O gatilho estava inerte: o retorno de foco nativo do popover falha.
        focusEl(triggers()[0]);
      }
    };

    const onClick = (event: Event) => {
      const link = (event.target as Element).closest('a[href]');
      if (!link || !nav.contains(link) || !safeMatches(nav, ':popover-open')) return;
      navigated = true;
      hidePopover(nav);
      // Já aqui: o roteador pode trocar o shell inteiro antes de o `toggle` chegar.
      goToMain();
    };

    nav.addEventListener('toggle', onToggle);
    nav.addEventListener('click', onClick);
    return () => {
      nav.removeEventListener('toggle', onToggle);
      nav.removeEventListener('click', onClick);
      for (const el of madeInert) el.removeAttribute('inert');
      madeInert.clear();
    };
  },
};

/**
 * Botão de colapsar: alterna `data-collapsed` na sidebar. Na faixa em que o shell força o trilho (768 a
 * 1023px), abre e fecha a sidebar por cima do conteúdo, sem mudar a escolha da pessoa.
 * `aria-expanded` diz sempre se os rótulos estão à vista.
 */
export const sidebarCollapseBehavior: Behavior = {
  name: 'sidebar-collapse',
  selector: '[data-eds-sidebar-collapse]',
  bind(button) {
    const sidebar = button.closest<HTMLElement>('.eds-sidebar');
    if (!sidebar) return;
    if (!button.hasAttribute('aria-controls')) {
      button.setAttribute('aria-controls', ensureId(sidebar, 'sidebar'));
    }
    const sync = () => {
      button.setAttribute('aria-expanded', String(!isSidebarCompact(sidebar)));
    };
    const stopWatching = watchSidebarCompact(sidebar, sync);
    const onClick = () => {
      if (toggleSidebarOverlay(sidebar)) return;
      const collapsed = !sidebar.hasAttribute('data-collapsed');
      if (collapsed) sidebar.setAttribute('data-collapsed', '');
      else sidebar.removeAttribute('data-collapsed');
      sync();
      emit(sidebar, 'sidebar-toggle', { collapsed });
    };
    button.addEventListener('click', onClick);
    return () => {
      stopWatching();
      button.removeEventListener('click', onClick);
    };
  },
};

/** Tooltip da compacta sem anchor-scope: o trilho (qualquer .eds-sidebar) publica o scrollTop. */
export const sidebarScrollBehavior: Behavior = {
  name: 'sidebar-scroll',
  selector: '.eds-sidebar, .eds-sidebar-body',
  bind: (scroller) => followScrollTop(scroller),
};

/**
 * Compacta e grupos: escreve `data-compact` na sidebar enquanto ela está só com ícones (à mão ou
 * pela largura do shell) e emite `eds:sidebar-compact-change`. Na compacta, os grupos abertos se
 * recolhem e cada um abre num painel ao lado do trilho; ao voltar a ter rótulos, reabrem. Com os
 * rótulos à vista, o que estiver cortado aparece inteiro num balão.
 */
export const sidebarCompactBehavior: Behavior = {
  name: 'sidebar-compact',
  selector: '.eds-sidebar',
  bind(nav) {
    let compact = false;
    let started = false;
    let flyout: { group: HTMLDetailsElement; stop: () => void } | null = null;
    const reopen = new Set<HTMLDetailsElement>();

    const closeFlyout = (returnFocus = false) => {
      if (!flyout) return;
      const { group, stop } = flyout;
      flyout = null;
      if (returnFocus) focusEl(group.querySelector<HTMLElement>(':scope > summary'));
      stop();
      group.open = false;
      group.removeAttribute('data-flyout');
    };

    const onClick = (event: Event) => {
      if (!compact) return;
      const summary = (event.target as Element).closest('summary');
      const group = summary?.parentElement;
      if (!(group instanceof HTMLDetailsElement) || !group.matches('.eds-sidebar-group')) return;
      event.preventDefault();
      const same = flyout?.group === group;
      closeFlyout();
      if (same) return;
      group.setAttribute('data-flyout', '');
      group.open = true;
      flyout = { group, stop: showSidebarFlyout(group, closeFlyout) };
    };

    const stopWatching = watchSidebarCompact(nav, (value) => {
      compact = value;
      nav.toggleAttribute('data-compact', compact);
      if (compact) {
        for (const group of nav.querySelectorAll<HTMLDetailsElement>('.eds-sidebar-group[open]')) {
          reopen.add(group);
          group.open = false;
        }
      } else {
        closeFlyout();
        for (const group of reopen) group.open = true;
        reopen.clear();
      }
      if (started) emit(nav, 'sidebar-compact-change', { compact });
      started = true;
    });
    nav.addEventListener('click', onClick);
    const stopLabels = watchSidebarLabels(nav);

    return () => {
      stopWatching();
      stopLabels();
      nav.removeEventListener('click', onClick);
      closeFlyout();
      for (const group of reopen) group.open = true;
      reopen.clear();
      nav.removeAttribute('data-compact');
    };
  },
};

export function initSidebar(root: ParentNode = document): () => void {
  return bindAll(root, [
    sidebarBehavior,
    sidebarCollapseBehavior,
    sidebarScrollBehavior,
    sidebarCompactBehavior,
  ]);
}
