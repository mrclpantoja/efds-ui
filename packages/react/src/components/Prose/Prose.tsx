import {
  forwardRef,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  type HTMLAttributes,
} from 'react';
import { bindProse } from '@efds-ui/behavior/internal';
import { cx } from '../../utils/cx';

export interface ProseTexts {
  /** Nome da região de uma tabela larga sem legenda (padrão: o do behavior, "Tabela"). */
  table: string;
}

type ProseBase = Omit<HTMLAttributes<HTMLDivElement>, 'dangerouslySetInnerHTML' | 'children'> & {
  texts?: Partial<ProseTexts>;
};

export type ProseProps = ProseBase &
  (
    | {
        /**
         * HTML salvo. **Precisa vir sanitizado do servidor**: é inserido como está, e script em
         * atributo (`onerror`) roda no navegador de quem lê.
         */
        html: string;
        children?: undefined;
      }
    | { html?: undefined; children?: HTMLAttributes<HTMLDivElement>['children'] }
  );

/**
 * Conteúdo rico (`.eds-prose`). Com `html`, cada tabela ganha a própria rolagem (o React não
 * gerencia esses nós). Com `children`, nada é movido de lugar: ponha a tabela larga dentro de
 * `<div className="eds-prose-table">` para ela rolar sozinha e virar região focável.
 */
export const Prose = forwardRef<HTMLDivElement, ProseProps>(function Prose(
  { html, children, texts, className, ...rest },
  ref,
) {
  const own = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => own.current!, []);
  const fromHtml = html !== undefined;
  const tableLabel = texts?.table;
  // Objeto estável: sem isto o React reescreveria o conteúdo (e a rolagem) a cada renderização.
  const inner = useMemo(() => ({ __html: html ?? '' }), [html]);

  useLayoutEffect(
    () => bindProse(own.current!, { wrap: fromHtml, tableLabel }),
    [fromHtml, tableLabel],
  );

  const props = { ...rest, className: cx('eds-prose', className) };
  // `key` diferente: ao trocar de modo, o elemento é refeito e o React não herda nós alheios.
  return fromHtml ? (
    <div key="html" {...props} ref={own} dangerouslySetInnerHTML={inner} />
  ) : (
    <div key="children" {...props} ref={own}>
      {children}
    </div>
  );
});
Prose.displayName = 'Prose';
