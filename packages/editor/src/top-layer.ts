/**
 * Tela cheia na top layer (Popover API), acima de qualquer cabeçalho fixo ou ancestral com
 * `transform`, sem mover o editor no DOM. `popover="manual"` não fecha com Esc nem mexe no foco.
 * As regiões de toast sobem junto, depois do editor, para continuarem à vista. Sem a API, vale o
 * z-index do CSS (`--eds-z-fullscreen`).
 */
export interface TopLayer {
  raise: () => void;
  lower: () => void;
}

export function createTopLayer(root: HTMLElement): TopLayer {
  const doc = root.ownerDocument;
  const supported = typeof HTMLElement.prototype.showPopover === 'function';
  const raised = new Set<HTMLElement>();
  let observer: MutationObserver | null = null;

  const show = (el: HTMLElement) => {
    // O autor já usa a região como popover: não é nossa.
    if (!raised.has(el) && el.hasAttribute('popover')) return;
    el.setAttribute('popover', 'manual');
    raised.add(el);
    // Uma região movida (para dentro de um diálogo) sai da top layer e precisa voltar.
    if (el.isConnected && !el.matches(':popover-open')) el.showPopover();
  };
  const raiseToasts = () => {
    for (const region of doc.querySelectorAll<HTMLElement>('.eds-toast-region')) show(region);
  };

  return {
    raise() {
      if (!supported) return;
      show(root);
      raiseToasts();
      observer = new MutationObserver(raiseToasts);
      observer.observe(doc.body, { childList: true, subtree: true });
    },
    lower() {
      observer?.disconnect();
      observer = null;
      for (const el of raised) {
        if (el.isConnected && el.matches(':popover-open')) el.hidePopover();
        el.removeAttribute('popover');
      }
      raised.clear();
    },
  };
}
