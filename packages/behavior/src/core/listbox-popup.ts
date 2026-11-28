import { format, getMessages } from './config';
import { hidePopover, showPopover } from './dom';

/** Pausa antes de anunciar a contagem de resultados (setas não anunciam). */
export const LISTBOX_STATUS_MS = 500;
/** "Buscando…" só é anunciado se a resposta demorar. */
export const LISTBOX_LOADING_STATUS_MS = 400;

/** Texto de status de uma lista filtrada ("3 resultados disponíveis."). */
export function resultsStatusText(count: number): string {
  const m = getMessages();
  return count === 0
    ? m.comboboxResultsNone
    : count === 1
      ? m.comboboxResultsOne
      : format(m.comboboxResultsMany, { count });
}

export interface ListboxPopupOptions {
  /** Campo com `role="combobox"`: recebe `aria-expanded` e `aria-activedescendant`. */
  input: HTMLInputElement;
  /** `.eds-combobox-popup` (`popover="manual"`). */
  popup: HTMLElement;
  /** Elemento que dá a posição horizontal e a largura do popup. */
  anchor: HTMLElement;
  /** Elemento que dá a posição vertical (padrão: `anchor`). */
  field?: HTMLElement;
  /** Mantém o popup dentro da janela na horizontal (o popup pode ser mais largo que o campo). */
  clamp?: boolean;
  /**
   * Atributo do destaque: `aria-selected="true"` (combobox simples) ou `data-active` (MultiSelect,
   * em que `aria-selected` já marca as escolhidas).
   */
  highlightAttr: 'aria-selected' | 'data-active';
  /** Fala algo na região de status do componente. */
  announce: (text: string) => void;
  /** Padrão: o campo não é somente leitura. */
  canOpen?: () => boolean;
}

export interface ListboxPopup {
  isOpen: () => boolean;
  open: () => void;
  /** Fecha, limpa o destaque e o status. */
  close: () => void;
  /** Recalcula `--_combobox-x/-y/-width` e `data-placement` (só com o popup aberto). */
  position: () => void;
  highlighted: () => HTMLElement | null;
  /** `aria-activedescendant` + atributo de destaque; `scroll=false` quando o mouse move o destaque. */
  highlight: (option: HTMLElement | null, scroll?: boolean) => void;
  /** Move o destaque sem dar a volta (para no primeiro/último). */
  move: (options: readonly HTMLElement[], delta: 1 | -1) => void;
  /** Anuncia o texto depois de uma pausa na digitação, se o popup ainda estiver aberto. */
  scheduleStatus: (text: () => string) => void;
  /** Para o anúncio pendente. */
  cancelStatus: () => void;
  /** Fecha e solta os ouvintes de janela. */
  dispose: () => void;
}

/**
 * Núcleo de lista/popup do padrão APG "combobox com lista" (autocompletar): abrir e fechar em
 * `popover="manual"`, posição por variáveis CSS (`--_combobox-x/-y/-width`, `data-placement="top"`
 * quando não cabe abaixo), recálculo em scroll/resize (um por quadro), destaque por
 * `aria-activedescendant` e status com pausa. Usado pelo Combobox/MultiSelect e pelo Lookup.
 */
export function createListboxPopup(options: ListboxPopupOptions): ListboxPopup {
  const { input, popup, anchor, highlightAttr, announce } = options;
  const field = options.field ?? anchor;
  const canOpen = options.canOpen ?? (() => !input.readOnly);
  let open = false;
  let current: HTMLElement | null = null;
  let statusTimer: ReturnType<typeof setTimeout> | null = null;
  let frame = 0;

  const cancelStatus = () => {
    if (statusTimer) clearTimeout(statusTimer);
    statusTimer = null;
  };

  const position = () => {
    if (!open) return;
    const box = anchor.getBoundingClientRect();
    const rect = field === anchor ? box : field.getBoundingClientRect();
    const height = popup.getBoundingClientRect().height;
    const below = window.innerHeight - rect.bottom;
    const top = height > below && rect.top > below;
    let x = box.left;
    if (options.clamp) {
      const width = popup.offsetWidth;
      if (width > 0) x = Math.max(0, Math.min(box.left, window.innerWidth - width));
    }
    popup.style.setProperty('--_combobox-x', `${Math.round(x)}px`);
    popup.style.setProperty('--_combobox-width', `${Math.round(box.width)}px`);
    popup.style.setProperty('--_combobox-y', `${Math.round(top ? rect.top : rect.bottom)}px`);
    if (top) popup.setAttribute('data-placement', 'top');
    else popup.removeAttribute('data-placement');
  };

  // scroll/resize disparam em rajada: no máximo uma reposição por quadro.
  const onViewportChange = () => {
    if (typeof requestAnimationFrame !== 'function') return position();
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      position();
    });
  };

  const highlight = (option: HTMLElement | null, scroll = true) => {
    if (current && current !== option) current.removeAttribute(highlightAttr);
    current = option;
    if (option) {
      option.setAttribute(highlightAttr, highlightAttr === 'data-active' ? '' : 'true');
      input.setAttribute('aria-activedescendant', option.id);
      if (scroll && typeof option.scrollIntoView === 'function')
        option.scrollIntoView({ block: 'nearest' });
    } else {
      input.removeAttribute('aria-activedescendant');
    }
  };

  const api: ListboxPopup = {
    isOpen: () => open,
    open() {
      if (open || !canOpen()) return;
      open = true;
      input.setAttribute('aria-expanded', 'true');
      showPopover(popup);
      position();
      window.addEventListener('resize', onViewportChange);
      window.addEventListener('scroll', onViewportChange, true);
    },
    close() {
      cancelStatus();
      if (!open) return;
      open = false;
      highlight(null);
      input.setAttribute('aria-expanded', 'false');
      hidePopover(popup);
      announce('');
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
      if (frame && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
      frame = 0;
    },
    position,
    highlighted: () => current,
    highlight,
    move(list, delta) {
      if (list.length === 0) return;
      const index = current ? list.indexOf(current) : -1;
      const next = index < 0 ? (delta > 0 ? 0 : list.length - 1) : index + delta;
      highlight(list[Math.min(Math.max(next, 0), list.length - 1)] ?? null);
    },
    scheduleStatus(text) {
      cancelStatus();
      statusTimer = setTimeout(() => {
        statusTimer = null;
        if (open) announce(text());
      }, LISTBOX_STATUS_MS);
    },
    cancelStatus,
    dispose() {
      api.close();
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
    },
  };
  return api;
}
