import type { ReactNode } from 'react';

export interface KanbanCardProps {
  /** Título do cartão. */
  title: ReactNode;
  /** Texto de apoio. */
  description?: ReactNode;
  /** Linha de metadados: `Tag`, `Avatar`, prazo. */
  meta?: ReactNode;
}

/**
 * Conteúdo de um cartão do Kanban (título, texto e metadados). O pegador e o menu "Mover para…"
 * vêm do `Kanban`; use dentro de `renderCard` para manter o visual do core.
 */
export function KanbanCard({ title, description, meta }: KanbanCardProps) {
  return (
    <>
      <p className="eds-kanban-card-title">{title}</p>
      {description ? <p className="eds-kanban-card-text">{description}</p> : null}
      {meta ? <div className="eds-kanban-card-meta">{meta}</div> : null}
    </>
  );
}
KanbanCard.displayName = 'KanbanCard';
