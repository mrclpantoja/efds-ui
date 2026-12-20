import { forwardRef, useLayoutEffect, useRef, type HTMLAttributes } from 'react';
import { clampPercent } from '@efds-ui/behavior/internal';
import { useControllable } from '../../internal/useControllable';
import { cx } from '../../utils/cx';
import { mergeRefs } from '../../internal/refs-d';
import { mergeTexts } from '../../utils/texts';

/** Textos internos do ImageCompare (padrões em pt-BR). */
export interface ImageCompareTexts {
  /** Rótulo no canto do lado "antes". */
  before: string;
  /** Rótulo no canto do lado "depois". */
  after: string;
  /** Texto lido pelo controle; recebe a parcela do "antes" ("Antes 60%, depois 40%"). */
  valueText: (percent: number) => string;
}

const defaultTexts: ImageCompareTexts = {
  before: 'Antes',
  after: 'Depois',
  valueText: (percent) => `Antes ${percent}%, depois ${100 - percent}%`,
};

export interface ImageCompareProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Imagem "antes" (do lado do início até o controle). */
  before: string;
  /** Imagem "depois" (do controle até o lado do fim). */
  after: string;
  /** Texto alternativo de cada imagem (obrigatório: descreva o que muda). */
  beforeAlt: string;
  afterAlt: string;
  /** Nome do controle deslizante (obrigatório). */
  label: string;
  /** Posição do controle, de 0 a 100: a parcela do "antes" (controlado). */
  value?: number;
  /** Valor inicial (não controlado). Padrão: 50. */
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  /** Largura e altura das imagens, para reservar o espaço. */
  width?: number;
  height?: number;
  texts?: Partial<ImageCompareTexts>;
}

/**
 * Comparação antes e depois: duas imagens empilhadas e um `<input type="range">` nativo por cima
 * (arrastar, clicar e setas). O "antes" fica do lado do início e o "depois", do lado do fim.
 */
export const ImageCompare = forwardRef<HTMLDivElement, ImageCompareProps>(function ImageCompare(
  {
    before,
    after,
    beforeAlt,
    afterAlt,
    label,
    value: valueProp,
    defaultValue = 50,
    onValueChange,
    width,
    height,
    texts,
    className,
    ...rest
  },
  ref,
) {
  const t = mergeTexts(defaultTexts, texts);
  const [value, setValue] = useControllable<number>(
    valueProp,
    clampPercent(defaultValue),
    onValueChange,
  );
  const percent = clampPercent(value);
  const rootRef = useRef<HTMLDivElement | null>(null);
  // A posição do controle é dado (a variável --_compare do core), não aparência.
  useLayoutEffect(() => {
    rootRef.current?.style.setProperty('--_compare', String(percent));
  }, [percent]);
  return (
    <div
      {...rest}
      ref={mergeRefs(ref, rootRef)}
      className={cx('eds-image-compare', className)}
      data-ready=""
      data-eds-before={t.before}
      data-eds-after={t.after}
    >
      <img src={before} alt={beforeAlt} width={width} height={height} decoding="async" />
      <img src={after} alt={afterAlt} width={width} height={height} decoding="async" />
      <input
        type="range"
        className="eds-image-compare-range"
        min={0}
        max={100}
        step={1}
        value={percent}
        aria-label={label}
        aria-valuetext={t.valueText(percent)}
        onChange={(event) => setValue(clampPercent(Number(event.target.value)))}
      />
    </div>
  );
});
ImageCompare.displayName = 'ImageCompare';
