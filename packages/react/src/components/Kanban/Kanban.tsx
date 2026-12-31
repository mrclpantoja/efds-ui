import {
  forwardRef,
  useImperativeHandle,
  useState,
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
   * Para salvar no servidor, devolva uma promise: o cartão se move na hora (`onChange`), fica
   * `aria-busy` e travado até a resposta; se ela rejeitar (a mensagem do `Error` vira o motivo)
   * ou resolver `false`/texto, o `onChange` é chamado de novo com as colunas de antes e a recusa
   * é falada.
   */
  onBeforeChange?: (
    change: KanbanChange,
  ) => boolean | string | void | Promise<boolean | string | void>;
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

/** Espera do servidor a partir da qual se avisa "Salvando…". */
const SLOW_MS = 500;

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
  const latestColumns = useRef(columns);
  useLayoutEffect(() => {
    latestColumns.current = columns;
  });
  /** Cartões esperando o servidor (movimento já mostrado, ainda não confirmado). */
  const [busy, setBusy] = useState<ReadonlySet<string>>(new Set());
  const setBusyOf = (id: string, on: boolean) =>
    setBusy((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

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

  const originals = useMemo(
    () => new Map(columns.flatMap((c) => c.cards).map((card) => [card.id, card])),
    [columns],
  );
  // O cartão esperando o servidor vai ao Sortable ocupado e travado (os dados do app não mudam).
  const lists = useMemo(
    () =>
      Object.fromEntries(
        columns.map((c) => [
          c.id,
          busy.size === 0
            ? c.cards
            : c.cards.map((card) =>
                busy.has(card.id) ? { ...card, busy: true, disabled: true } : card,
              ),
        ]),
      ) as Record<string, T[]>,
    [columns, busy],
  );
  const sortableTexts = useMemo(
    () => ({ movedToList: t.movedToList, dropped: t.dropped, ...t.sortable }),
    [t],
  );

  /** Texto da recusa para a resposta do app, ou `null` se aceitou. */
  const refusalOf = (answer: boolean | string | void): string | null => {
    if (answer === false) return t.refused;
    if (typeof answer === 'string') return answer === '' ? t.refused : answer;
    return null;
  };

  /**
   * Aceita ou recusa o movimento. Devolve `true`/`false` ou, quando `onBeforeChange` devolve uma
   * promise, uma promise com a decisão do servidor (o cartão já está na nova posição, ocupado).
   */
  const commit = (
    next: Record<string, T[]>,
    change: KanbanChange,
    sayOver: (message: string) => void = announce,
  ): boolean | Promise<boolean> => {
    const to = columns.find((c) => c.id === change.to);
    const original = (list: T[] | undefined, fallback: T[]) =>
      list ? list.map((card) => originals.get(card.id) ?? card) : fallback;
    const nextColumns = columns.map((c) => ({ ...c, cards: original(next[c.id], c.cards) }));
    const overAnnounce = () => {
      const total = next[change.to]?.length ?? 0;
      if (
        to?.limit !== undefined &&
        change.from !== change.to &&
        total > to.limit &&
        total - 1 <= to.limit
      ) {
        sayOver(t.overAnnounce(to.title, total, to.limit));
      }
    };
    let answer: ReturnType<NonNullable<typeof onBeforeChange>> = undefined;
    let refusal: string | null = null;
    if (
      blockOverLimit &&
      to?.limit !== undefined &&
      change.from !== change.to &&
      (next[change.to]?.length ?? 0) > to.limit
    ) {
      refusal = t.blocked(to.title, to.limit);
    } else {
      answer = onBeforeChange?.(change);
      if (!(answer instanceof Promise)) refusal = refusalOf(answer);
    }
    if (refusal !== null) {
      announce(refusal);
      return false;
    }
    if (answer instanceof Promise) {
      // Otimista: mostra o movimento, trava o cartão e espera; a recusa devolve só este cartão à
      // origem, sobre as colunas de agora (movimentos de outros cartões nesse meio-tempo ficam).
      const reverse: KanbanChange = {
        id: change.id,
        from: change.to,
        to: change.from,
        fromIndex: change.toIndex,
        toIndex: change.fromIndex,
      };
      onChange?.(nextColumns, change);
      setBusyOf(change.id, true);
      // Resposta lenta: avisa uma vez que está salvando.
      const slow = setTimeout(() => announce(t.saving), SLOW_MS);
      const undo = (reason: string) => {
        clearTimeout(slow);
        setBusyOf(change.id, false);
        refocus.current = change.id;
        const current = latestColumns.current;
        const owner = current.find((c) => c.cards.some((x) => x.id === change.id));
        const origin = current.find((c) => c.id === change.from);
        const moved = owner?.cards.find((x) => x.id === change.id);
        if (owner && origin && moved) {
          const restored = current.map((c) => {
            const cards = c.id === owner.id ? c.cards.filter((x) => x.id !== change.id) : c.cards;
            if (c.id !== origin.id) return { ...c, cards };
            const at = Math.max(0, Math.min(change.fromIndex, cards.length));
            return { ...c, cards: [...cards.slice(0, at), moved, ...cards.slice(at)] };
          });
          onChange?.(restored, reverse);
        }
        announce(reason);
        return false;
      };
      return answer.then(
        (result) => {
          clearTimeout(slow);
          const reason = refusalOf(result);
          if (reason !== null) return undo(reason);
          setBusyOf(change.id, false);
          overAnnounce();
          return true;
        },
        (error: unknown) =>
          undo(error instanceof Error && error.message ? error.message : t.refused),
      );
    }
    onChange?.(nextColumns, change);
    overAnnounce();
    return true;
  };

  /** "Mover para…": ao fim da coluna escolhida. */
  const moveTo = (cardId: string, toId: string) => {
    const from = columns.find((c) => c.cards.some((card) => card.id === cardId));
    const to = columns.find((c) => c.id === toId);
    const card = from?.cards.find((c) => c.id === cardId);
    if (!from || !to || !card || from.id === to.id) return;
    // Esperando o servidor: um segundo "Mover para…" não abre outro movimento.
    if (busy.has(cardId)) return;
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
    // O aviso de excesso sai junto da fala do movimento (a mesma região: um apagaria o outro).
    let over = '';
    const outcome = commit(next, change, (message) => {
      over = message;
    });
    if (outcome === false) return;
    refocus.current = cardId;
    // Depois de o React aplicar o `onChange`: o app pode ter reordenado a coluna.
    const speak = () =>
      setTimeout(() => {
        const column = latestColumns.current.find((c) => c.cards.some((x) => x.id === cardId));
        const found = column?.cards.findIndex((x) => x.id === cardId) ?? -1;
        const size = column && found >= 0 ? column.cards.length : to.cards.length + 1;
        const moved = t.movedToList(column?.title ?? to.title, found >= 0 ? found + 1 : size, size);
        announce(over ? `${over} ${moved}` : moved);
      }, 0);
    if (outcome === true) speak();
    else {
      void outcome.then((ok) => {
        if (ok) speak();
      });
    }
  };

  return (
    <SortableGroup
      {...rest}
      ref={rootRef}
      className={cx('eds-kanban', className)}
      lists={lists}
      texts={sortableTexts}
      onChange={(next, change) => commit(next as Record<string, T[]>, change)}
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
                              <DropdownItem
                                key={c.id}
                                aria-disabled={busy.has(card.id) || undefined}
                                onClick={() => moveTo(card.id, c.id)}
                              >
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
