import {
  forwardRef,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';
import { useAnnouncer } from '../../internal/announcer';
import { cx } from '../../utils/cx';
import { Button } from '../Button';
import { Dropdown, DropdownItem } from '../Dropdown';
import { Sortable, SortableGroup, type SortableChange, type SortableItemData } from '../Sortable';
import { KanbanCard } from './KanbanCard';
import { KanbanColumn } from './KanbanColumn';
import { useKanbanTexts, type KanbanTexts } from './texts';

export type { KanbanTexts };

/** Cartão. `label` (ou o `id`) é o nome falado nas instruções e nos anúncios. */
export interface KanbanCardData extends SortableItemData {
  description?: ReactNode;
  /** Metadados: `Tag`, `Avatar`, prazo. */
  meta?: ReactNode;
}

export interface KanbanColumnData<T extends KanbanCardData = KanbanCardData> {
  id: string;
  title: string;
  cards: T[];
  /** Limite de cartões em andamento (WIP). */
  limit?: number;
}

/** O que mudou: `from`/`to` são os ids das colunas (iguais quando só reordenou). */
export type KanbanChange = SortableChange;

export interface KanbanProps<T extends KanbanCardData = KanbanCardData> extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'onChange' | 'children'
> {
  /** Colunas e cartões (controlado). */
  columns: KanbanColumnData<T>[];
  /** Nova situação das colunas depois de um movimento aceito. */
  onChange?: (columns: KanbanColumnData<T>[], change: KanbanChange) => void;
  /**
   * Pergunta antes de aceitar o movimento. Devolva `false` (ou um texto com o motivo, que é
   * falado e mostrado) para recusar: o cartão volta ao lugar e `onChange` não é chamado.
   */
  onBeforeChange?: (change: KanbanChange) => boolean | string | void;
  /** Recusa soltar numa coluna que já está no limite (`limit`). Padrão: `false` (só avisa). */
  blockOverLimit?: boolean;
  /** Conteúdo do cartão (o pegador e o menu "Mover para…" vêm do Kanban). Padrão: `KanbanCard`. */
  renderCard?: (card: T, column: KanbanColumnData<T>) => ReactNode;
  /** Menu "Mover para…" em cada cartão, a alternativa ao arrasto no toque. Padrão: `true`. */
  moveMenu?: boolean;
  /** Nível dos títulos das colunas. Padrão: 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  texts?: Partial<KanbanTexts>;
}

function KanbanInner<T extends KanbanCardData>(
  {
    columns,
    onChange,
    onBeforeChange,
    blockOverLimit = false,
    renderCard,
    moveMenu = true,
    headingLevel,
    texts,
    className,
    ...rest
  }: KanbanProps<T>,
  ref: Ref<HTMLDivElement>,
) {
  const t = useKanbanTexts(texts);
  const { text: status, announce } = useAnnouncer();
  const rootRef = useRef<HTMLDivElement | null>(null);
  useImperativeHandle(ref, () => rootRef.current as HTMLDivElement);
  const refocus = useRef<string | null>(null);

  // Depois de mover por menu o cartão remonta na outra coluna: o foco volta ao pegador dele.
  useLayoutEffect(() => {
    const id = refocus.current;
    if (!id) return;
    refocus.current = null;
    const card = Array.from(
      rootRef.current?.querySelectorAll<HTMLElement>('.eds-sortable-item') ?? [],
    ).find((el) => el.dataset.id === id);
    (card?.querySelector<HTMLElement>('.eds-sortable-handle') ?? card)?.focus();
  });

  const lists = useMemo(
    () => Object.fromEntries(columns.map((c) => [c.id, c.cards])) as Record<string, T[]>,
    [columns],
  );
  const sortableTexts = useMemo(
    () => ({ movedToList: t.movedToList, dropped: t.dropped, ...t.sortable }),
    [t],
  );

  /** Aceita ou recusa o movimento; devolve se ficou. */
  const commit = (next: Record<string, T[]>, change: KanbanChange): boolean => {
    const to = columns.find((c) => c.id === change.to);
    let refusal: string | null = null;
    if (
      blockOverLimit &&
      to?.limit !== undefined &&
      change.from !== change.to &&
      (next[change.to]?.length ?? 0) > to.limit
    ) {
      refusal = t.blocked(to.title, to.limit);
    } else {
      const answer = onBeforeChange?.(change);
      if (answer === false) refusal = t.refused;
      else if (typeof answer === 'string') refusal = answer === '' ? t.refused : answer;
    }
    if (refusal !== null) {
      announce(refusal);
      return false;
    }
    onChange?.(
      columns.map((c) => ({ ...c, cards: next[c.id] ?? c.cards })),
      change,
    );
    const total = next[change.to]?.length ?? 0;
    if (
      to?.limit !== undefined &&
      change.from !== change.to &&
      total > to.limit &&
      total - 1 <= to.limit
    ) {
      announce(t.overAnnounce(to.title, total, to.limit));
    }
    return true;
  };

  /** "Mover para…": ao fim da coluna escolhida. */
  const moveTo = (cardId: string, toId: string) => {
    const from = columns.find((c) => c.cards.some((card) => card.id === cardId));
    const to = columns.find((c) => c.id === toId);
    const card = from?.cards.find((c) => c.id === cardId);
    if (!from || !to || !card || from.id === to.id) return;
    const next = { ...lists };
    next[from.id] = from.cards.filter((c) => c.id !== cardId);
    next[to.id] = [...to.cards, card];
    const change: KanbanChange = {
      id: cardId,
      from: from.id,
      to: to.id,
      fromIndex: from.cards.indexOf(card),
      toIndex: to.cards.length,
    };
    if (!commit(next, change)) return;
    refocus.current = cardId;
    announce(t.movedToList(to.title, to.cards.length + 1, to.cards.length + 1));
  };

  return (
    <SortableGroup
      {...rest}
      ref={rootRef}
      className={cx('eds-kanban', className)}
      lists={lists}
      texts={sortableTexts}
      onChange={(next, change) => {
        commit(next as Record<string, T[]>, change);
      }}
    >
      {columns.map((column) => (
        <KanbanColumn
          key={column.id}
          title={column.title}
          count={column.cards.length}
          limit={column.limit}
          headingLevel={headingLevel}
          texts={texts}
        >
          <Sortable<T>
            id={column.id}
            label={column.title}
            className="eds-kanban-list"
            itemClassName="eds-kanban-card"
            data-eds-empty={t.empty}
            renderItem={(card, { handle }) => {
              const name = card.label ?? card.id;
              return (
                <>
                  {handle}
                  <div className="eds-kanban-card-body">
                    {renderCard ? (
                      renderCard(card, column)
                    ) : (
                      <KanbanCard title={name} description={card.description} meta={card.meta} />
                    )}
                    {moveMenu && columns.length > 1 ? (
                      <div className="eds-kanban-card-actions">
                        <Dropdown
                          trigger={
                            <Button variant="ghost" size="sm">
                              {t.moveTo}{' '}
                              <span className="eds-visually-hidden">{t.moveToCard(name)}</span>
                            </Button>
                          }
                        >
                          {columns
                            .filter((c) => c.id !== column.id)
                            .map((c) => (
                              <DropdownItem key={c.id} onClick={() => moveTo(card.id, c.id)}>
                                {c.title}
                              </DropdownItem>
                            ))}
                        </Dropdown>
                      </div>
                    ) : null}
                  </div>
                </>
              );
            }}
          />
        </KanbanColumn>
      ))}
      <span className="eds-visually-hidden" role="status">
        {status}
      </span>
    </SortableGroup>
  );
}

/**
 * Quadro Kanban (experimental): colunas de cartões sobre o `SortableGroup`. Arrasta-se pelo
 * pegador ou pelo teclado (Espaço pega e solta, setas movem, PageUp/PageDown trocam de coluna) e,
 * no toque, pelo menu "Mover para…". Controlado: `columns` + `onChange`; `onBeforeChange` pode
 * recusar o movimento e `limit` (por coluna) avisa quando passa do combinado.
 */
export const Kanban = forwardRef(KanbanInner) as unknown as (<T extends KanbanCardData>(
  props: KanbanProps<T> & { ref?: Ref<HTMLDivElement> },
) => ReactElement | null) & { displayName?: string };
Kanban.displayName = 'Kanban';
