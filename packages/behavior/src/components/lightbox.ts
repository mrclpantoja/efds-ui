import { format, getMessages } from '../core/config';
import { closeIcon, emit, focusEl } from '../core/dom';
import { downloadNeedsNewTab } from '../core/request-headers';
import { safeUrl } from '../core/safe-url';
import { createAnnouncer } from '../core/status';
import { PAN_STEP } from '../core/viewer-logic';
import {
  announcement,
  clampIndex,
  downloadName,
  indexForKey,
  lightboxKeyAction,
  neighborIndexes,
} from '../image/gallery-logic';
import { createZoomController, type ZoomState } from '../image/zoom-controller';
import { ICON_DOWNLOAD, ICON_FIT } from './viewer-shared';
import {
  ICON_IMAGE,
  ICON_NEXT,
  ICON_PREV,
  ICON_ZOOM_IN,
  ICON_ZOOM_OUT,
  svgIcon,
} from './image-shared';

export interface LightboxItem {
  /** Imagem grande. */
  src: string;
  alt: string;
  caption: string;
  /** Miniatura da tira (padrão: a própria imagem). */
  thumb?: string;
}

export interface LightboxOptions {
  items: readonly LightboxItem[];
  index: number;
  /** Nome do diálogo. */
  label: string;
  /** Elemento de onde vêm o tema e os eventos (`eds:gallery-*`). */
  source: Element;
  trigger: HTMLElement | null;
  /** Tira de miniaturas (só com mais de uma imagem). */
  thumbs?: boolean;
  /** Botão "Baixar imagem". */
  download?: boolean;
  /** Para onde o foco volta ao fechar, dada a última imagem vista. */
  focusTarget: (index: number) => HTMLElement | null;
  onClosed?: () => void;
}

const isRtl = (el: Element) => getComputedStyle(el).direction === 'rtl';

function iconButton(label: string, paths: readonly string[], className = ''): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `eds-button eds-button-ghost eds-button-icon ${className}`.trim();
  button.setAttribute('aria-label', label);
  button.append(svgIcon(paths));
  return button;
}

const setDisabled = (el: HTMLElement, disabled: boolean) => {
  if (disabled) el.setAttribute('aria-disabled', 'true');
  else el.removeAttribute('aria-disabled');
};

/**
 * Visualizador de imagens (`<dialog class="eds-modal eds-lightbox">`): contador, legenda, setas,
 * Home/End/PageUp/PageDown, Esc, deslizar no toque (só com a imagem ajustada), zoom de 1× a 4×
 * (botões, `+` `-` `0`, duplo clique ou toque, pinça, Ctrl + roda), tira de miniaturas e Baixar
 * opcionais. Usado pela galeria e pela imagem ampliável. Devolve `stop()`.
 */
export function openLightbox(o: LightboxOptions): () => void {
  const m = getMessages();
  const items = o.items;
  const total = items.length;
  let current = clampIndex(o.index, total);
  const single = total <= 1;

  const dialog = document.createElement('dialog');
  dialog.className = 'eds-modal eds-lightbox';
  dialog.setAttribute('aria-label', o.label);
  // Tema em subárvore exige `data-theme` e `data-mode` juntos: escuro, no tema vigente.
  dialog.setAttribute('data-mode', 'dark');
  const theme = o.source.closest('[data-theme]')?.getAttribute('data-theme');
  if (theme) dialog.setAttribute('data-theme', theme);

  const header = document.createElement('div');
  header.className = 'eds-lightbox-header';
  const counter = document.createElement('p');
  counter.className = 'eds-lightbox-counter';
  // O anúncio é da região de status; o contador visível não precisa ser lido duas vezes.
  counter.setAttribute('aria-hidden', 'true');
  counter.hidden = single;
  const tools = document.createElement('div');
  tools.className = 'eds-lightbox-tools';
  const zoomOut = iconButton(m.galleryZoomOut, ICON_ZOOM_OUT, 'eds-lightbox-zoom-out');
  const zoomIn = iconButton(m.galleryZoomIn, ICON_ZOOM_IN, 'eds-lightbox-zoom-in');
  const fit = iconButton(m.galleryZoomFit, ICON_FIT, 'eds-lightbox-zoom-fit');
  tools.append(zoomOut, zoomIn, fit);
  let downloadLink: HTMLAnchorElement | null = null;
  if (o.download) {
    downloadLink = document.createElement('a');
    downloadLink.className = 'eds-button eds-button-ghost eds-button-icon eds-lightbox-download';
    downloadLink.setAttribute('aria-label', m.galleryDownload);
    downloadLink.append(svgIcon(ICON_DOWNLOAD));
    tools.append(downloadLink);
  }
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'eds-button eds-button-ghost eds-button-icon eds-lightbox-close';
  closeBtn.setAttribute('aria-label', m.galleryClose);
  closeBtn.append(closeIcon());
  header.append(counter, tools, closeBtn);

  const stage = document.createElement('div');
  stage.className = 'eds-lightbox-stage';
  const prev = document.createElement('button');
  prev.type = 'button';
  prev.className = 'eds-lightbox-prev';
  prev.setAttribute('aria-label', m.galleryPrev);
  prev.append(svgIcon(ICON_PREV));
  prev.hidden = single;
  const next = document.createElement('button');
  next.type = 'button';
  next.className = 'eds-lightbox-next';
  next.setAttribute('aria-label', m.galleryNext);
  next.append(svgIcon(ICON_NEXT));
  next.hidden = single;
  const img = document.createElement('img');
  img.className = 'eds-lightbox-image';
  img.alt = '';
  stage.append(img);

  const caption = document.createElement('p');
  caption.className = 'eds-lightbox-caption';

  const status = document.createElement('span');
  status.className = 'eds-visually-hidden';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  const announcer = createAnnouncer(status);

  // Tira de miniaturas: uma parada de Tab (roving tabindex), setas dentro.
  let strip: HTMLUListElement | null = null;
  const thumbButtons: HTMLButtonElement[] = [];
  if (o.thumbs && !single) {
    strip = document.createElement('ul');
    strip.className = 'eds-lightbox-thumbs';
    strip.setAttribute('aria-label', m.galleryThumbs);
    items.forEach((item, i) => {
      const li = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'eds-lightbox-thumb';
      const label = format(m.galleryThumb, { current: i + 1, total });
      button.setAttribute('aria-label', item.alt ? `${label}: ${item.alt}` : label);
      const thumb = document.createElement('img');
      thumb.alt = '';
      thumb.loading = 'lazy';
      const src = safeUrl(item.thumb || item.src, { allowDataImage: true });
      if (src) thumb.src = src;
      button.append(thumb);
      button.addEventListener('click', () => go(i));
      li.append(button);
      strip?.append(li);
      thumbButtons.push(button);
    });
  }

  dialog.append(prev, next, header, stage, caption);
  if (strip) dialog.append(strip);
  dialog.append(status);

  const preload = (i: number) => {
    for (const n of neighborIndexes(i, total)) {
      const src = safeUrl(items[n]?.src, { allowDataImage: true });
      if (src) new Image().src = src;
    }
  };

  const updateTools = (s: ZoomState) => {
    setDisabled(zoomOut, s.atMin);
    setDisabled(zoomIn, s.atMax);
    setDisabled(fit, s.atMin);
  };

  const zoom = createZoomController({
    stage,
    image: () => img,
    enabled: () => !stage.hasAttribute('data-state'),
    onChange: updateTools,
    onSpeak: (percent) => announcer.say(format(m.galleryZoomStatus, { percent })),
    onSwipe: (dir) => go(current + (isRtl(dialog) ? -dir : dir)),
  });
  updateTools(zoom.state());

  const syncThumbs = () => {
    thumbButtons.forEach((button, i) => {
      const active = i === current;
      if (active) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
      button.tabIndex = active ? 0 : -1;
    });
    // jsdom não tem scrollIntoView.
    thumbButtons[current]?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  };

  const show = (i: number, notify: boolean) => {
    const item = items[i];
    if (!item) return;
    current = i;
    zoom.reset();
    stage.setAttribute('data-state', 'loading');
    stage.querySelector('.eds-image-fallback')?.remove();
    img.alt = item.alt;
    const safe = safeUrl(item.src, { allowDataImage: true });
    if (safe) img.src = safe;
    else {
      // URL recusada (ex.: `javascript:`): mostra o aviso de imagem indisponível, sem atribuir.
      img.removeAttribute('src');
      queueMicrotask(() => img.dispatchEvent(new Event('error')));
    }
    const text = format(m.galleryCounter, { current: i + 1, total });
    counter.textContent = text;
    caption.textContent = item.caption;
    caption.hidden = item.caption === '';
    if (downloadLink) {
      const href = safeUrl(item.src, { allowDataImage: true });
      if (href) {
        downloadLink.href = href;
        downloadLink.setAttribute('download', downloadName(item.src));
        downloadLink.removeAttribute('hidden');
        if (downloadNeedsNewTab(href)) {
          downloadLink.target = '_blank';
          downloadLink.rel = 'noopener';
        } else {
          downloadLink.removeAttribute('target');
          downloadLink.removeAttribute('rel');
        }
      } else {
        downloadLink.removeAttribute('href');
        downloadLink.hidden = true;
      }
    }
    // Perde o foco ao desabilitar o botão em uso: manda para o outro lado.
    const focusedBtn = document.activeElement;
    prev.disabled = i === 0;
    next.disabled = i === total - 1;
    if (focusedBtn === prev && prev.disabled) focusEl(next.disabled ? closeBtn : next);
    else if (focusedBtn === next && next.disabled) focusEl(prev.disabled ? closeBtn : prev);
    syncThumbs();
    // Sem legenda, o alt da imagem entra no anúncio (senão só se ouviria "3 de 12").
    announcer.say(announcement(single ? '' : text, item.caption || item.alt));
    preload(i);
    if (notify) emit(o.source, 'gallery-change', { index: i, total, src: item.src });
  };

  function go(i: number) {
    const target = clampIndex(i, total);
    if (target !== current) show(target, true);
  }

  img.addEventListener('load', () => {
    stage.removeAttribute('data-state');
    updateTools(zoom.state());
  });
  img.addEventListener('error', () => {
    stage.setAttribute('data-state', 'error');
    if (stage.querySelector('.eds-image-fallback')) return;
    const fallback = document.createElement('span');
    fallback.className = 'eds-image-fallback';
    const text = document.createElement('span');
    text.textContent = getMessages().imageUnavailable;
    fallback.append(svgIcon(ICON_IMAGE), text);
    stage.append(fallback);
  });

  prev.addEventListener('click', () => go(current - 1));
  next.addEventListener('click', () => go(current + 1));
  closeBtn.addEventListener('click', () => dialog.close());
  // aria-disabled guarda o foco: o clique só vale fora do limite.
  const gated = (button: HTMLElement, run: () => void) =>
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-disabled') !== 'true') run();
    });
  gated(zoomOut, () => zoom.zoomOut());
  gated(zoomIn, () => zoom.zoomIn());
  gated(fit, () => zoom.fit());

  strip?.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const from = thumbButtons.indexOf(event.target as HTMLButtonElement);
    if (from < 0) return;
    const target = indexForKey(event.key, from, total, isRtl(dialog));
    if (target === null) return;
    event.preventDefault();
    thumbButtons[target]?.focus();
  });

  dialog.addEventListener('keydown', (event) => {
    const target = event.target as Element;
    // As setas, Home e End dentro da tira movem o foco dela (tratado acima).
    if (
      strip &&
      strip.contains(target) &&
      ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)
    ) {
      return;
    }
    const action = lightboxKeyAction({
      key: event.key,
      ctrlKey: event.ctrlKey,
      metaKey: event.metaKey,
      altKey: event.altKey,
      index: current,
      total,
      rtl: isRtl(dialog),
      zoomed: zoom.isZoomed(),
      panStep: PAN_STEP,
    });
    if (!action) return;
    if (action.type === 'go' && single) return;
    event.preventDefault();
    switch (action.type) {
      case 'go':
        go(action.index);
        break;
      case 'zoom-in':
        zoom.zoomIn();
        break;
      case 'zoom-out':
        zoom.zoomOut();
        break;
      case 'zoom-fit':
        zoom.fit();
        break;
      case 'pan':
        zoom.panBy(action.dx, action.dy);
        break;
    }
  });

  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    zoom.destroy();
    announcer.dispose();
    dialog.remove();
    const target = o.focusTarget(current) ?? o.trigger;
    if (target?.isConnected) focusEl(target);
    emit(o.source, 'gallery-close', { index: current, total });
    o.onClosed?.();
  };
  dialog.addEventListener('close', finish, { once: true });

  document.body.append(dialog);
  try {
    dialog.showModal();
  } catch {
    dialog.setAttribute('open', '');
  }
  show(current, false);
  focusEl(closeBtn);
  emit(o.source, 'gallery-open', { index: current, total, trigger: o.trigger });

  return () => {
    if (finished) return;
    if (dialog.open) dialog.close();
    else {
      finished = true;
      zoom.destroy();
      announcer.dispose();
      dialog.remove();
      o.onClosed?.();
    }
  };
}
