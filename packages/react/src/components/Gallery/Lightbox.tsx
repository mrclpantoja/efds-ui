import { useCallback, useEffect, useRef, useState } from 'react';
import {
  PAN_STEP,
  announcement,
  clampIndex,
  createZoomController,
  downloadNeedsNewTab,
  downloadName,
  indexForKey,
  lightboxKeyAction,
  neighborIndexes,
  type ZoomController,
  type ZoomState,
} from '@efds-ui/behavior/internal';
import { useAnnouncer } from '../../internal/announcer';
import { ChevronLeftGlyph, ChevronRightGlyph, CloseGlyph } from '../../internal/glyphs';
import { useContainEscape } from '../../internal/useContainEscape';
import {
  DownloadGlyph,
  FitGlyph,
  ImageGlyph,
  ZoomInGlyph,
  ZoomOutGlyph,
} from '../../internal/glyphs-image';

/** Uma imagem do visualizador (os endereços já passaram por `safeUrl`). */
export interface LightboxItem {
  src: string;
  alt: string;
  caption?: string;
  /** Miniatura da tira (padrão: a própria imagem). */
  thumb?: string;
}

/** Textos internos do visualizador (padrões em pt-BR). */
export interface LightboxTexts {
  close: string;
  prev: string;
  next: string;
  /** "3 de 12". */
  counter: (current: number, total: number) => string;
  /** Fallback quando a imagem grande não carrega. */
  unavailable: string;
  /** Nome da tira de miniaturas. */
  thumbs: string;
  /** Nome de cada miniatura ("Imagem 3 de 12"). */
  thumb: (current: number, total: number) => string;
  download: string;
  zoomIn: string;
  zoomOut: string;
  zoomFit: string;
  /** "Zoom de 200%". */
  zoomStatus: (percent: number) => string;
}

export const defaultLightboxTexts: LightboxTexts = {
  close: 'Fechar',
  prev: 'Imagem anterior',
  next: 'Próxima imagem',
  counter: (current, total) => `${current} de ${total}`,
  unavailable: 'Imagem indisponível',
  thumbs: 'Miniaturas',
  thumb: (current, total) => `Imagem ${current} de ${total}`,
  download: 'Baixar imagem',
  zoomIn: 'Ampliar',
  zoomOut: 'Reduzir',
  zoomFit: 'Ajustar à tela',
  zoomStatus: (percent) => `Zoom de ${percent}%`,
};

export interface LightboxProps {
  items: readonly LightboxItem[];
  index: number;
  label: string;
  theme: string | null;
  texts: LightboxTexts;
  /** Tira de miniaturas (só com mais de uma imagem). */
  thumbs?: boolean;
  /** Botão "Baixar imagem". */
  download?: boolean;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}

/**
 * Visualizador de imagens (`<dialog class="eds-modal eds-lightbox">`): o mesmo comportamento do
 * HTML (`components/lightbox.ts`), com a lógica de zoom e teclado compartilhada pelo subcaminho
 * `@efds-ui/behavior/internal`. Uso interno de `Gallery` e `Image zoomable`.
 */
export function Lightbox({
  items,
  index,
  label,
  theme,
  texts,
  thumbs = false,
  download = false,
  onIndexChange,
  onClose,
}: LightboxProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const stripRef = useRef<HTMLUListElement>(null);
  const zoomRef = useRef<ZoomController | null>(null);
  const downOnDialog = useRef(false);
  // Resultado do carregamento da imagem atual (por `src`: trocar de imagem volta a "carregando").
  const [loadResult, setLoadResult] = useState<{ src: string; ok: boolean } | null>(null);
  const [zoomState, setZoomState] = useState<Pick<ZoomState, 'atMin' | 'atMax'>>({
    atMin: true,
    atMax: false,
  });
  const { text: status, announce } = useAnnouncer();
  const total = items.length;
  const single = total <= 1;
  const item = items[index];
  const imageState =
    item && item.src === ''
      ? 'error'
      : loadResult && loadResult.src === item?.src
        ? loadResult.ok
          ? null
          : 'error'
        : 'loading';

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    try {
      dialog.showModal();
    } catch {
      dialog.setAttribute('open', '');
    }
    // As teclas valem com o foco no diálogo: começa no Fechar.
    dialog.querySelector<HTMLElement>('.eds-lightbox-close')?.focus();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  const go = useCallback(
    (target: number) => {
      const next = clampIndex(target, total);
      if (next === index) return;
      // O botão que ficaria desabilitado entrega o foco ao outro lado.
      const dialog = dialogRef.current;
      const active = document.activeElement;
      const prev = dialog?.querySelector<HTMLElement>('.eds-lightbox-prev');
      const nextBtn = dialog?.querySelector<HTMLElement>('.eds-lightbox-next');
      if (active === prev && next === 0) nextBtn?.focus();
      else if (active === nextBtn && next === total - 1) prev?.focus();
      onIndexChange(next);
    },
    [index, total, onIndexChange],
  );

  const rtl = () =>
    dialogRef.current ? getComputedStyle(dialogRef.current).direction === 'rtl' : false;

  // Valores mais recentes para os ouvintes nativos.
  const latest = useRef({ index, total, go, rtl, texts, announce, single });
  useEffect(() => {
    latest.current = { index, total, go, rtl, texts, announce, single };
  });

  // Zoom, pinça, duplo toque e deslizar: o motor é o mesmo do HTML.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const controller = createZoomController({
      stage,
      image: () => imgRef.current,
      enabled: () => !stage.hasAttribute('data-state'),
      onChange: (s) => setZoomState({ atMin: s.atMin, atMax: s.atMax }),
      onSpeak: (percent) => latest.current.announce(latest.current.texts.zoomStatus(percent)),
      onSwipe: (dir) => {
        const { index: i, go: goTo, rtl: isRtl } = latest.current;
        goTo(i + (isRtl() ? -dir : dir));
      },
    });
    zoomRef.current = controller;
    return () => {
      controller.destroy();
      zoomRef.current = null;
    };
  }, []);

  // Troca de imagem: zoom de volta a 1×, anúncio, miniatura atual e pré-carga das vizinhas.
  useEffect(() => {
    zoomRef.current?.reset();
    const current = items[index];
    // Sem legenda, o alt entra no anúncio (senão só se ouviria "3 de 12").
    if (current) {
      announce(
        announcement(single ? '' : texts.counter(index + 1, total), current.caption || current.alt),
      );
    }
    for (const n of neighborIndexes(index, total)) {
      const src = items[n]?.src;
      if (src) new window.Image().src = src;
    }
    const thumbButtons = stripRef.current?.querySelectorAll<HTMLElement>('.eds-lightbox-thumb');
    thumbButtons?.[index]?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    // Depende da imagem mostrada, não da lista: o pai pode passar um array novo a cada render, e isso
    // não pode desfazer o zoom nem repetir o anúncio. `texts` e `announce` também não mudam a imagem.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, item?.src, total]);

  // Teclado e fundo do diálogo: ouvintes nativos, sempre com os valores mais recentes.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      const { index: i, total: n, go: goTo, rtl: isRtl, single: only } = latest.current;
      const strip = stripRef.current;
      if (
        strip &&
        strip.contains(event.target as Node) &&
        ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)
      ) {
        return;
      }
      const action = lightboxKeyAction({
        key: event.key,
        ctrlKey: event.ctrlKey,
        metaKey: event.metaKey,
        altKey: event.altKey,
        index: i,
        total: n,
        rtl: isRtl(),
        zoomed: zoomRef.current?.isZoomed() ?? false,
        panStep: PAN_STEP,
      });
      if (!action || (action.type === 'go' && only)) return;
      event.preventDefault();
      if (action.type === 'go') goTo(action.index);
      else if (action.type === 'zoom-in') zoomRef.current?.zoomIn();
      else if (action.type === 'zoom-out') zoomRef.current?.zoomOut();
      else if (action.type === 'zoom-fit') zoomRef.current?.fit();
      else zoomRef.current?.panBy(action.dx, action.dy);
    };
    const onDown = (event: Event) => {
      downOnDialog.current = event.target === dialog;
    };
    const onClick = (event: Event) => {
      const hit = downOnDialog.current && event.target === dialog;
      downOnDialog.current = false;
      if (hit) dialog.close();
    };
    dialog.addEventListener('keydown', onKeyDown);
    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('click', onClick);
    return () => {
      dialog.removeEventListener('keydown', onKeyDown);
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('click', onClick);
    };
  }, []);

  // Setas, Home e End dentro da tira movem só o foco (ouvinte nativo: a lista não é interativa).
  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const buttons = Array.from(strip.querySelectorAll<HTMLButtonElement>('.eds-lightbox-thumb'));
      const from = buttons.indexOf(event.target as HTMLButtonElement);
      if (from < 0) return;
      const target = indexForKey(event.key, from, buttons.length, latest.current.rtl());
      if (target === null) return;
      event.preventDefault();
      buttons[target]?.focus();
    };
    strip.addEventListener('keydown', onKeyDown);
    return () => strip.removeEventListener('keydown', onKeyDown);
  }, [thumbs, single]);
  const handleKeyDown = useContainEscape(dialogRef);

  return (
    <dialog
      ref={dialogRef}
      className="eds-modal eds-lightbox"
      aria-label={label}
      data-mode="dark"
      data-theme={theme ?? undefined}
      onKeyDown={handleKeyDown}
      onClose={() => {
        // StrictMode monta, desmonta e monta de novo: o `close` da desmontagem chega atrasado, com o
        // diálogo já reaberto, e não pode fechar o visualizador.
        if (!dialogRef.current?.open) onClose();
      }}
    >
      <button
        type="button"
        className="eds-lightbox-prev"
        aria-label={texts.prev}
        disabled={index === 0}
        hidden={single}
        onClick={() => go(index - 1)}
      >
        <ChevronLeftGlyph />
      </button>
      <button
        type="button"
        className="eds-lightbox-next"
        aria-label={texts.next}
        disabled={index === total - 1}
        hidden={single}
        onClick={() => go(index + 1)}
      >
        <ChevronRightGlyph />
      </button>
      <div className="eds-lightbox-header">
        <p className="eds-lightbox-counter" aria-hidden="true" hidden={single}>
          {texts.counter(index + 1, total)}
        </p>
        <div className="eds-lightbox-tools">
          <button
            type="button"
            className="eds-button eds-button-ghost eds-button-icon eds-lightbox-zoom-out"
            aria-label={texts.zoomOut}
            aria-disabled={zoomState.atMin || undefined}
            onClick={() => {
              if (!zoomState.atMin) zoomRef.current?.zoomOut();
            }}
          >
            <ZoomOutGlyph />
          </button>
          <button
            type="button"
            className="eds-button eds-button-ghost eds-button-icon eds-lightbox-zoom-in"
            aria-label={texts.zoomIn}
            aria-disabled={zoomState.atMax || undefined}
            onClick={() => {
              if (!zoomState.atMax) zoomRef.current?.zoomIn();
            }}
          >
            <ZoomInGlyph />
          </button>
          <button
            type="button"
            className="eds-button eds-button-ghost eds-button-icon eds-lightbox-zoom-fit"
            aria-label={texts.zoomFit}
            aria-disabled={zoomState.atMin || undefined}
            onClick={() => {
              if (!zoomState.atMin) zoomRef.current?.fit();
            }}
          >
            <FitGlyph />
          </button>
          {download ? (
            <a
              className="eds-button eds-button-ghost eds-button-icon eds-lightbox-download"
              aria-label={texts.download}
              href={item?.src || undefined}
              // Outra origem: o navegador ignora `download` e trocaria a página pela imagem.
              {...(item?.src && downloadNeedsNewTab(item.src)
                ? { target: '_blank', rel: 'noopener' }
                : {})}
              download={item?.src ? downloadName(item.src) : undefined}
              hidden={!item?.src}
            >
              <DownloadGlyph />
            </a>
          ) : null}
        </div>
        <button
          type="button"
          className="eds-button eds-button-ghost eds-button-icon eds-lightbox-close"
          aria-label={texts.close}
          onClick={() => dialogRef.current?.close()}
        >
          <CloseGlyph />
        </button>
      </div>
      <div ref={stageRef} className="eds-lightbox-stage" data-state={imageState ?? undefined}>
        {item ? (
          <img
            ref={imgRef}
            className="eds-lightbox-image"
            src={item.src || undefined}
            alt={item.alt}
            onLoad={() => setLoadResult({ src: item.src, ok: true })}
            onError={() => setLoadResult({ src: item.src, ok: false })}
          />
        ) : null}
        {imageState === 'error' ? (
          <span className="eds-image-fallback">
            <ImageGlyph />
            <span>{texts.unavailable}</span>
          </span>
        ) : null}
      </div>
      <p className="eds-lightbox-caption" hidden={!item?.caption}>
        {item?.caption}
      </p>
      {thumbs && !single ? (
        <ul ref={stripRef} className="eds-lightbox-thumbs" aria-label={texts.thumbs}>
          {items.map((entry, i) => {
            const name = texts.thumb(i + 1, total);
            return (
              <li key={`${entry.src}|${i}`}>
                <button
                  type="button"
                  className="eds-lightbox-thumb"
                  aria-label={entry.alt ? `${name}: ${entry.alt}` : name}
                  aria-current={i === index ? 'true' : undefined}
                  tabIndex={i === index ? 0 : -1}
                  onClick={() => go(i)}
                >
                  <img src={entry.thumb || entry.src || undefined} alt="" loading="lazy" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
      <span className="eds-visually-hidden" role="status" aria-live="polite">
        {status}
      </span>
    </dialog>
  );
}
