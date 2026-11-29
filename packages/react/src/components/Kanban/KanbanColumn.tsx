import { forwardRef, useId, type HTMLAttributes } from 'react';
import { cx } from '../../utils/cx';
import { useKanbanTexts, type KanbanTexts } from './texts';

export interface KanbanColumnProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  /** Título da coluna (nomeia a região e a lista). */
  title: string;
  /** Quantos cartões a coluna tem. */
  count: number;
  /** Limite de cartões em andamento (WIP). Passando dele, a coluna avisa em texto e forma. */
  limit?: number;
  /** Nível do título (`h3` por padrão). */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** Id do título, para ligar a lista (`aria-labelledby`). Padrão: gerado. */
  titleId?: string;
  texts?: Partial<KanbanTexts>;
}

/** Coluna do Kanban: cabeçalho (título, contador, aviso de limite) e a lista de cartões. */
export const KanbanColumn = forwardRef<HTMLElement, KanbanColumnProps>(function KanbanColumn(
  { title, count, limit, headingLevel = 3, titleId, texts, className, children, ...rest },
  ref,
) {
  const t = useKanbanTexts(texts);
  const generated = useId();
  const id = titleId ?? `${generated}-title`;
  const over = limit !== undefined && count > limit;
  const Heading = `h${headingLevel}` as 'h3';
  return (
    <section
      {...rest}
      ref={ref}
      className={cx('eds-kanban-column', className)}
      aria-labelledby={id}
      data-over={over ? '' : undefined}
    >
      <header className="eds-kanban-column-header">
        <Heading className="eds-kanban-column-title" id={id}>
          {title}
        </Heading>
        <span className="eds-kanban-count">{t.count(count, limit)}</span>
        {limit !== undefined ? (
          <p className="eds-kanban-warning" hidden={!over}>
            {over ? t.over(count, limit) : null}
          </p>
        ) : null}
      </header>
      {children}
    </section>
  );
});
KanbanColumn.displayName = 'KanbanColumn';
