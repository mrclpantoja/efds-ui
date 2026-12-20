import { getMessages } from '../core/config';
import { bindAll, type Behavior } from '../core/registry';
import { openLightbox } from './lightbox';

/**
 * Imagem ampliável (`a.eds-image[data-eds-image-zoom]`): o clique abre a imagem do link (`href`)
 * sozinha no visualizador da galeria, com zoom, sem navegação. Legenda por `data-eds-caption`;
 * o `alt` é o da miniatura. Sem JS o link abre a imagem grande. Clique com Ctrl, Cmd, Shift ou
 * botão do meio segue o link. Eventos (no link): `eds:gallery-open`, `eds:gallery-close`.
 */
export const imageZoomBehavior: Behavior = {
  name: 'image-zoom',
  selector: 'a.eds-image[data-eds-image-zoom]',
  bind(el) {
    const link = el as HTMLAnchorElement;
    const ac = new AbortController();
    let stop: (() => void) | null = null;
    if (!link.hasAttribute('aria-haspopup')) link.setAttribute('aria-haspopup', 'dialog');

    link.addEventListener(
      'click',
      (event) => {
        if (event.defaultPrevented || event.button !== 0) return;
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        const src = link.getAttribute('href') ?? '';
        if (src === '' || stop) return;
        event.preventDefault();
        const alt = link.querySelector('img')?.getAttribute('alt') ?? '';
        stop = openLightbox({
          items: [{ src, alt, caption: link.getAttribute('data-eds-caption') ?? '' }],
          index: 0,
          label: alt || getMessages().galleryTitle,
          source: link,
          trigger: link,
          focusTarget: () => link,
          onClosed: () => {
            stop = null;
          },
        });
      },
      { signal: ac.signal },
    );

    return () => {
      ac.abort();
      link.removeAttribute('aria-haspopup');
      stop?.();
    };
  },
};

export function initImageZoom(root: ParentNode = document): () => void {
  return bindAll(root, [imageZoomBehavior]);
}
