import { format, getMessages } from '../core/config';
import { bindAll, type Behavior } from '../core/registry';
import { safeUrl } from '../core/safe-url';
import { flag } from '../core/dom';
import { limitInfo, parseLimit } from '../image/gallery-logic';
import { openLightbox, type LightboxItem } from './lightbox';

interface Item extends LightboxItem {
  anchor: HTMLAnchorElement;
}

function readItems(root: HTMLElement): Item[] {
  return Array.from(root.querySelectorAll<HTMLAnchorElement>('a.eds-gallery-item')).map(
    (anchor) => {
      const thumb = anchor.querySelector('img');
      return {
        anchor,
        src: anchor.getAttribute('href') ?? '',
        alt: thumb?.getAttribute('alt') ?? '',
        caption: anchor.getAttribute('data-eds-caption') ?? '',
        thumb: safeUrl(thumb?.getAttribute('src'), { allowDataImage: true }) ?? undefined,
      };
    },
  );
}

/** Nome do visualizador: `aria-label` da galeria, ou o texto do `aria-labelledby`, ou o padrão. */
function dialogLabel(root: HTMLElement): string {
  const own = root.getAttribute('aria-label');
  if (own) return own;
  const ids = (root.getAttribute('aria-labelledby') ?? '').split(/\s+/).filter(Boolean);
  const text = ids
    .map((id) => root.ownerDocument.getElementById(id)?.textContent?.trim() ?? '')
    .filter(Boolean)
    .join(' ');
  return text || getMessages().galleryTitle;
}

/** Bloco que o limite esconde: o `<li>` da miniatura (ou o próprio link). */
const wrapperOf = (anchor: HTMLAnchorElement): HTMLElement =>
  anchor.closest<HTMLElement>('li') ?? anchor;

/**
 * Galeria (`[data-eds-gallery]`): sem JS cada miniatura é um link para a imagem grande. Com JS,
 * o clique abre um visualizador (`<dialog class="eds-modal eds-lightbox">`, ver `lightbox.ts`) com
 * contador, legenda (`data-eds-caption`), setas, Home/End/PageUp/PageDown, Esc, zoom e deslizar no
 * toque; as vizinhas são carregadas antes; contador e legenda são anunciados a cada troca; ao
 * fechar, o foco volta à miniatura da última imagem vista. Clique com Ctrl, Cmd, Shift ou botão do
 * meio segue o link normal.
 * Opções: `data-eds-gallery-limit="8"` (mostra N miniaturas; a última leva "+12" e abre nela),
 * `data-eds-gallery-thumbs` (tira de miniaturas) e `data-eds-gallery-download` (botão Baixar).
 * Eventos (na galeria): `eds:gallery-open`, `eds:gallery-change`, `eds:gallery-close`.
 */
export const galleryBehavior: Behavior = {
  name: 'gallery',
  selector: '[data-eds-gallery]',
  bind(root) {
    const ac = new AbortController();
    const { signal } = ac;
    let stop: (() => void) | null = null;
    /** Blocos escondidos pelo limite (para desfazer ao desligar). */
    const hiddenByLimit = new Set<HTMLElement>();
    let moreSpans: HTMLElement[] = [];

    const open = (index: number, items: Item[]) => {
      if (stop) return;
      const limit = parseLimit(root.getAttribute('data-eds-gallery-limit'));
      const { shown } = limitInfo(items.length, limit);
      const trigger = items[Math.min(index, shown - 1)]?.anchor ?? items[index]?.anchor ?? null;
      stop = openLightbox({
        items,
        index,
        label: dialogLabel(root),
        source: root,
        trigger,
        thumbs: flag(root, 'data-eds-gallery-thumbs'),
        download: flag(root, 'data-eds-gallery-download'),
        focusTarget: (i) => {
          const visible = Math.min(i, Math.max(0, shown - 1));
          const wanted = items[i]?.anchor;
          // Uma imagem escondida pelo limite devolve o foco ao "+N".
          return wanted && !hiddenByLimit.has(wrapperOf(wanted))
            ? wanted
            : (items[visible]?.anchor ?? null);
        },
        onClosed: () => {
          stop = null;
        },
      });
    };

    // O link abre um diálogo (só quando o JS está ligado).
    const markPopup = () => {
      for (const a of root.querySelectorAll('a.eds-gallery-item')) {
        if (!a.hasAttribute('aria-haspopup')) a.setAttribute('aria-haspopup', 'dialog');
      }
    };

    /** Esconde as miniaturas além do limite e põe o "+N" na última visível (idempotente). */
    const applyLimit = () => {
      const items = readItems(root);
      const limit = parseLimit(root.getAttribute('data-eds-gallery-limit'));
      const { shown, hidden } = limitInfo(items.length, limit);
      items.forEach((item, i) => {
        const block = wrapperOf(item.anchor);
        const hide = i >= shown;
        if (hide && !block.hidden) {
          block.hidden = true;
          hiddenByLimit.add(block);
        } else if (!hide && hiddenByLimit.has(block)) {
          block.hidden = false;
          hiddenByLimit.delete(block);
        }
      });
      const m = getMessages();
      const keep = hidden > 0 ? items[shown - 1]?.anchor : undefined;
      for (const span of root.querySelectorAll<HTMLElement>('[data-eds-gallery-more]')) {
        if (span.closest('a') !== keep) {
          span.remove();
          moreSpans = moreSpans.filter((s) => s !== span);
        }
      }
      if (!keep) return;
      const text = format(m.galleryMore, { count: hidden });
      const existing = keep.querySelector<HTMLElement>('.eds-gallery-more');
      if (existing) {
        if (existing.textContent !== text) existing.textContent = text;
        return;
      }
      const badge = document.createElement('span');
      badge.className = 'eds-gallery-more';
      badge.setAttribute('data-mode', 'dark');
      badge.setAttribute('aria-hidden', 'true');
      badge.setAttribute('data-eds-gallery-more', '');
      badge.textContent = text;
      const label = document.createElement('span');
      label.className = 'eds-visually-hidden';
      label.setAttribute('data-eds-gallery-more', '');
      label.textContent = `, ${format(m.galleryMoreLabel, { total: items.length })}`;
      keep.append(badge, label);
      moreSpans.push(badge, label);
    };

    const sync = () => {
      markPopup();
      applyLimit();
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { childList: true, subtree: true });

    root.addEventListener(
      'click',
      (event) => {
        if (event.defaultPrevented || event.button !== 0) return;
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        const anchor = (event.target as Element).closest<HTMLAnchorElement>('a.eds-gallery-item');
        if (!anchor || !root.contains(anchor)) return;
        const items = readItems(root);
        const index = items.findIndex((item) => item.anchor === anchor);
        if (index < 0 || items[index]?.src === '') return;
        event.preventDefault();
        open(index, items);
      },
      { signal },
    );

    return () => {
      ac.abort();
      observer.disconnect();
      for (const a of root.querySelectorAll('a.eds-gallery-item'))
        a.removeAttribute('aria-haspopup');
      for (const block of hiddenByLimit) block.hidden = false;
      hiddenByLimit.clear();
      for (const span of moreSpans) span.remove();
      moreSpans = [];
      stop?.();
    };
  },
};

export function initGallery(root: ParentNode = document): () => void {
  return bindAll(root, [galleryBehavior]);
}
