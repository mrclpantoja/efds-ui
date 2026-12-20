import {
  forwardRef,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
} from 'react';
import { clampIndex, limitInfo, safeUrl } from '@efds-ui/behavior/internal';
import { useControllable } from '../../internal/useControllable';
import { cx } from '../../utils/cx';
import { mergeTexts } from '../../utils/texts';
import { mergeRefs } from '../../internal/refs-d';
import { defaultLightboxTexts, Lightbox, type LightboxTexts } from './Lightbox';

export interface GalleryItem {
  /** Imagem grande, aberta no visualizador (e o destino do link sem JS). */
  src: string;
  /** Miniatura. */
  thumb: string;
  /** Texto alternativo da imagem. */
  alt: string;
  caption?: string;
  /** Tamanho da miniatura, para reservar o espaço antes de carregar (e a proporção do mosaico). */
  width?: number;
  height?: number;
}

/** Textos internos (padrões em pt-BR). */
export interface GalleryTexts extends LightboxTexts {
  /** "+12" sobre a última miniatura quando há `limit`. */
  more: (count: number) => string;
  /** Texto oculto que completa o nome da última miniatura ("Ver todas as 20 imagens"). */
  moreLabel: (total: number) => string;
}

const defaultTexts: GalleryTexts = {
  ...defaultLightboxTexts,
  more: (count) => `+${count}`,
  moreLabel: (total) => `Ver todas as ${total} imagens`,
};

export interface GalleryProps extends Omit<HTMLAttributes<HTMLUListElement>, 'children'> {
  /** Nome da galeria: também nomeia o visualizador. */
  label: string;
  items: readonly GalleryItem[];
  /** Proporção das miniaturas: quadrada (padrão) ou 4x3. Ignorada no mosaico. */
  ratio?: '1x1' | '4x3';
  /** `grid` (padrão) ou `mosaic` (linhas de altura igual, largura pela proporção da imagem). */
  layout?: 'grid' | 'mosaic';
  /** Tamanho mínimo da miniatura. */
  size?: 'sm' | 'md' | 'lg';
  /** Legenda visível sob cada miniatura. */
  captions?: boolean;
  /** Mostra N miniaturas; a última leva "+N" e abre o visualizador nela. */
  limit?: number;
  /** Tira de miniaturas no visualizador. */
  thumbs?: boolean;
  /** Botão "Baixar imagem" no visualizador. */
  downloadable?: boolean;
  /** Índice da imagem aberta no visualizador (controlado); `null` = visualizador fechado. */
  index?: number | null;
  /** Índice aberto ao montar (não controlado). Padrão: `null` (fechado). */
  defaultIndex?: number | null;
  /** A imagem mostrada no visualizador mudou, abriu ou fechou (`null`). */
  onIndexChange?: (index: number | null) => void;
  texts?: Partial<GalleryTexts>;
}

/**
 * Galeria de miniaturas que abre num visualizador (Lightbox). Sem JS cada miniatura é um link
 * para a imagem grande. Teclado: setas, Home, End, PageUp, PageDown, `+` `-` `0` e Esc; zoom de 1×
 * a 4× (botões, duplo clique ou toque, pinça); deslizar no toque; contador e legenda anunciados a
 * cada troca; o foco volta à miniatura da última imagem vista.
 */
export const Gallery = forwardRef<HTMLUListElement, GalleryProps>(function Gallery(
  {
    label,
    items: itemsProp,
    ratio = '1x1',
    layout = 'grid',
    size = 'md',
    captions = false,
    limit,
    thumbs = false,
    downloadable = false,
    index: indexProp,
    defaultIndex = null,
    onIndexChange,
    texts,
    className,
    ...rest
  },
  ref,
) {
  // Endereços vindos de dados só passam se forem seguros; o recusado vira '' (imagem indisponível).
  const items = useMemo(
    () =>
      itemsProp.map((item) => ({
        ...item,
        src: safeUrl(item.src, { allowDataImage: true }) ?? '',
        thumb: safeUrl(item.thumb, { allowDataImage: true }) ?? '',
      })),
    [itemsProp],
  );
  const t = mergeTexts(defaultTexts, texts);
  const [openIndex, setOpenIndex] = useControllable<number | null>(
    indexProp,
    defaultIndex,
    onIndexChange,
  );
  const open = openIndex !== null;
  const { shown, hidden } = limitInfo(items.length, limit ?? null);
  const [theme, setTheme] = useState<string | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);
  const anchors = useRef<(HTMLAnchorElement | null)[]>([]);
  const lastIndex = useRef(0);
  const wasOpen = useRef(false);

  // O visualizador herda o tema vigente da galeria (ele é um <dialog> no topo da página).
  useLayoutEffect(() => {
    if (open) {
      setTheme(listRef.current?.closest('[data-theme]')?.getAttribute('data-theme') ?? null);
    }
  }, [open]);

  useEffect(() => {
    if (open) {
      wasOpen.current = true;
      return;
    }
    if (wasOpen.current) {
      wasOpen.current = false;
      // Uma imagem escondida pelo limite devolve o foco ao "+N".
      const visible = Math.min(lastIndex.current, Math.max(0, shown - 1));
      anchors.current[visible]?.focus();
    }
  }, [open, shown]);

  const show = (index: number) => {
    lastIndex.current = index;
    setOpenIndex(index);
  };

  return (
    <>
      <ul
        {...rest}
        ref={mergeRefs(ref, listRef)}
        className={cx(
          'eds-gallery',
          layout === 'grid' && ratio === '4x3' && 'eds-gallery-4x3',
          layout === 'mosaic' && 'eds-gallery-mosaic',
          captions && 'eds-gallery-captions',
          size !== 'md' && `eds-gallery-${size}`,
          className,
        )}
        aria-label={label}
      >
        {items.map((item, i) => (
          <li key={`${item.src}|${i}`} hidden={i >= shown}>
            <a
              ref={(node) => {
                anchors.current[i] = node;
              }}
              className="eds-gallery-item"
              aria-haspopup="dialog"
              href={item.src || undefined}
              data-eds-caption={item.caption}
              onClick={(event) => {
                if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey) return;
                event.preventDefault();
                show(i);
              }}
            >
              <img
                src={item.thumb || undefined}
                alt={item.alt}
                width={item.width}
                height={item.height}
                loading="lazy"
                decoding="async"
              />
              {hidden > 0 && i === shown - 1 ? (
                <>
                  <span className="eds-gallery-more" data-mode="dark" aria-hidden="true">
                    {t.more(hidden)}
                  </span>
                  <span className="eds-visually-hidden">, {t.moreLabel(items.length)}</span>
                </>
              ) : null}
            </a>
            {captions && item.caption ? (
              <p className="eds-gallery-caption">{item.caption}</p>
            ) : null}
          </li>
        ))}
      </ul>
      {open ? (
        <Lightbox
          items={items}
          index={clampIndex(openIndex, items.length)}
          label={label}
          theme={theme}
          texts={t}
          thumbs={thumbs}
          download={downloadable}
          onIndexChange={show}
          onClose={() => setOpenIndex(null)}
        />
      ) : null}
    </>
  );
});
Gallery.displayName = 'Gallery';
