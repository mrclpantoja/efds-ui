import { format, getMessages } from '../core/config';
import { emit, flag } from '../core/dom';
import { bindAll, type Behavior } from '../core/registry';
import { createAnnouncer } from '../core/status';
import { itemLabel } from './sortable';

/**
 * Kanban (experimental): quadro de colunas montado sobre o Sortable. O arrasto, o teclado (Espaço
 * pega e solta, setas movem, PageUp/PageDown trocam de coluna) e as listas são do Sortable
 * (`data-eds-sortable` + `data-eds-group` em cada `.eds-kanban-list`); aqui ficam o contador e o
 * limite de cartões em andamento (WIP) de cada coluna, o pedido cancelável de mudança, o menu
 * "Mover para…" (alternativa para toque) e as falas que citam a coluna.
 *
 * Markup em `packages/core/src/components/kanban.css`. Atributos:
 *  - `data-eds-kanban` na raiz; `data-eds-limit-block` recusa soltar numa coluna cheia.
 *  - `data-eds-limit="N"` na coluna (`.eds-kanban-column`); `data-id` (ou `id`) nomeia a coluna.
 *  - `data-eds-kanban-move-to="<id da coluna>"` num botão dentro do cartão move o cartão.
 * Eventos na raiz: `eds:kanban-beforechange` (cancelável; o ouvinte pode pôr `detail.reason`) e
 * `eds:kanban-change`. Para salvar no servidor, o ouvinte chama `detail.respondWith(promise)`
 * (mesmo contrato de `eds:table-edit-commit`): enquanto pende, o cartão fica `aria-busy` e sem
 * poder ser movido; rejeitar (ou resolver `false`) devolve o cartão à origem e anuncia a recusa
 * (a mensagem do `Error` vale como motivo). `eds:kanban-change` só sai depois do aceite.
 */

const ROOT = '[data-eds-kanban]';
const COLUMN = '.eds-kanban-column';
const LIST = '[data-eds-sortable]';
const ITEM = '.eds-sortable-item';
const HANDLE = '.eds-sortable-handle';
const MOVE_TO = '[data-eds-kanban-move-to]';
/** Espera do servidor a partir da qual se avisa "Salvando…". */
const SLOW_MS = 500;

export interface KanbanChangeDetail {
  /** O cartão (`.eds-sortable-item`). */
  item: HTMLElement;
  /** `data-id` do cartão. */
  id: string;
  /** Colunas de origem e destino (iguais quando só reordenou) e os ids delas. */
  from: HTMLElement;
  to: HTMLElement;
  fromId: string;
  toId: string;
  fromIndex: number;
  toIndex: number;
  /** `drag` (mouse, toque, teclado) ou `menu` ("Mover para…"). */
  source: 'drag' | 'menu';
}

export interface KanbanBeforeChangeDetail extends KanbanChangeDetail {
  /** Motivo da recusa, falado ao usuário; o ouvinte o preenche antes de `preventDefault()`. */
  reason?: string;
  /** Entrega a promise do salvamento; `false` ou rejeição recusam o movimento. */
  respondWith: (promise: Promise<boolean | void>) => void;
}

const itemsOf = (list: Element): HTMLElement[] =>
  Array.from(list.children).filter((c): c is HTMLElement => c.matches(ITEM));

const listOf = (column: Element): HTMLElement | null => column.querySelector<HTMLElement>(LIST);

const columnOf = (el: Element | null): HTMLElement | null =>
  el?.closest<HTMLElement>(COLUMN) ?? null;

const columnId = (column: HTMLElement, fallback = ''): string =>
  column.getAttribute('data-id') ?? (column.id || fallback);

function columnTitle(column: HTMLElement): string {
  const title = column.querySelector('.eds-kanban-column-title');
  if (title?.textContent) return title.textContent.replace(/\s+/g, ' ').trim();
  return listOf(column)?.getAttribute('aria-label') ?? '';
}

function limitOf(column: HTMLElement): number | null {
  const raw = column.getAttribute('data-eds-limit');
  if (raw === null) return null;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export const kanbanBehavior: Behavior = {
  name: 'kanban',
  selector: ROOT,
  bind(root) {
    const doc = root.ownerDocument;
    const created: HTMLElement[] = [];
    const status = doc.createElement('span');
    status.className = 'eds-visually-hidden';
    status.setAttribute('role', 'status');
    root.after(status);
    created.push(status);
    const announcer = createAnnouncer(status);

    const columns = () => Array.from(root.querySelectorAll<HTMLElement>(COLUMN));
    const findColumn = (id: string) => columns().find((c) => columnId(c) === id) ?? null;

    /** Contador, aviso e opções "Mover para…" de uma coluna. */
    const render = (column: HTMLElement) => {
      const list = listOf(column);
      const count = list ? itemsOf(list).length : 0;
      const limit = limitOf(column);
      const header = column.querySelector<HTMLElement>('.eds-kanban-column-header');
      const isOver = limit !== null && count > limit;

      if (header) {
        let counter = header.querySelector<HTMLElement>('.eds-kanban-count');
        if (!counter) {
          counter = doc.createElement('span');
          counter.className = 'eds-kanban-count';
          counter.setAttribute('data-eds-created', '');
          header.append(counter);
        }
        const text = format(limit === null ? '{count}' : getMessages().kanbanCountLimit, {
          count,
          limit: limit ?? 0,
        });
        if (counter.textContent !== text) counter.textContent = text;

        let warning = header.querySelector<HTMLElement>('.eds-kanban-warning');
        if (!warning && limit !== null) {
          warning = doc.createElement('p');
          warning.className = 'eds-kanban-warning';
          warning.hidden = true;
          warning.setAttribute('data-eds-created', '');
          header.append(warning);
        }
        if (warning) {
          const warn = isOver ? format(getMessages().kanbanOver, { count, limit: limit ?? 0 }) : '';
          if (warning.textContent !== warn) warning.textContent = warn;
          if (warning.hidden === isOver) warning.hidden = !isOver;
        }
      }
      if (isOver) column.setAttribute('data-over', '');
      else column.removeAttribute('data-over');

      // A opção que leva à própria coluna não faz sentido.
      const id = columnId(column);
      for (const button of column.querySelectorAll<HTMLElement>(MOVE_TO)) {
        button.hidden = button.getAttribute('data-eds-kanban-move-to') === id;
      }
    };

    const renderAll = () => {
      for (const column of columns()) render(column);
    };
    renderAll();

    // Cartões trocados por fora (servidor, outro script): o contador acompanha.
    const observer = new MutationObserver((records) => {
      const relevant = records.some(
        (r) => r.type === 'attributes' || (r.target instanceof Element && r.target.matches(LIST)),
      );
      if (relevant) renderAll();
    });
    observer.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-eds-limit'],
    });

    const revert = (item: HTMLElement, list: HTMLElement, index: number, refocus = false) => {
      const focused = refocus || item.contains(doc.activeElement);
      const others = itemsOf(list).filter((i) => i !== item);
      const ref = others[index];
      if (ref) list.insertBefore(item, ref);
      else if (others.length > 0) others[others.length - 1]?.after(item);
      else list.prepend(item);
      if (focused) (item.querySelector<HTMLElement>(HANDLE) ?? item).focus();
    };

    /**
     * Fecha o movimento (já feito no DOM): pergunta pelo `beforechange`, desfaz se recusado ou
     * avisa a mudança. `onKept` roda quando o movimento fica (já, ou depois de o servidor aceitar);
     * nada é dito antes da decisão (o leitor não ouve "movido" e depois "recusado").
     */
    const settle = (
      item: HTMLElement,
      fromList: HTMLElement,
      fromIndex: number,
      toList: HTMLElement,
      source: KanbanChangeDetail['source'],
      onKept: () => void,
      /** O foco estava no cartão antes de mexer no DOM (o navegador o perde ao reposicionar). */
      hadFocus = false,
    ): void => {
      const from = columnOf(fromList);
      const to = columnOf(toList);
      if (!from || !to) {
        onKept();
        return;
      }
      let pending: Promise<boolean | void> | null = null;
      const toIndex = itemsOf(toList).indexOf(item);
      const detail: KanbanBeforeChangeDetail = {
        item,
        id: item.getAttribute('data-id') ?? '',
        from,
        to,
        fromId: columnId(from),
        toId: columnId(to),
        fromIndex,
        toIndex,
        source,
        respondWith: (promise) => {
          pending = promise;
        },
      };
      const limit = limitOf(to);
      const blocked =
        from !== to &&
        limit !== null &&
        flag(root, 'data-eds-limit-block') &&
        itemsOf(toList).length > limit;
      let allowed = !blocked;
      if (blocked) {
        detail.reason = format(getMessages().kanbanBlocked, {
          list: columnTitle(to),
          limit: limit ?? 0,
        });
      } else {
        allowed = emit(root, 'kanban-beforechange', detail, true);
      }
      if (!allowed) {
        revert(item, fromList, fromIndex, hadFocus);
        announcer.say(detail.reason || getMessages().kanbanRefused);
        renderAll();
        return;
      }
      renderAll();

      const announceOver = () => {
        // Entrou agora em excesso: avisa (cor e texto na tela não bastam a quem não a vê).
        if (from !== to && limit !== null) {
          const total = itemsOf(toList).length;
          if (total > limit && total - 1 <= limit) {
            announcer.say(
              format(getMessages().kanbanOverAnnounce, {
                list: columnTitle(to),
                count: total,
                limit,
              }),
            );
          }
        }
      };
      /**
       * A fala sai depois do `kanban-change`: o app pode reordenar a coluna no ouvinte, e a posição
       * anunciada é a que ficou na tela. Para não citar posição, `configure` com textos sem `{pos}`.
       */
      const finish = () => {
        emit(root, 'kanban-change', detail);
        onKept();
        announceOver();
      };

      const promise = pending as Promise<boolean | void> | null;
      if (!promise) {
        finish();
        return;
      }
      // Salvando: o cartão fica ocupado e não pode ser movido de novo até a resposta.
      const wasDisabled = item.hasAttribute('data-eds-disabled');
      item.setAttribute('aria-busy', 'true');
      if (!wasDisabled) item.setAttribute('data-eds-disabled', '');
      const menuButtons = Array.from(item.querySelectorAll<HTMLElement>(MOVE_TO));
      for (const b of menuButtons) b.setAttribute('aria-disabled', 'true');
      // Resposta lenta: avisa uma vez que está salvando.
      const slow = setTimeout(() => announcer.say(getMessages().kanbanSaving), SLOW_MS);
      const release = () => {
        clearTimeout(slow);
        item.removeAttribute('aria-busy');
        if (!wasDisabled) item.removeAttribute('data-eds-disabled');
        for (const b of menuButtons) b.removeAttribute('aria-disabled');
      };
      const refuse = (reason: string) => {
        release();
        if (!item.isConnected) return;
        revert(item, fromList, fromIndex, hadFocus);
        announcer.say(reason);
        renderAll();
      };
      promise.then(
        (result) => {
          if (result === false) {
            refuse(detail.reason || getMessages().kanbanRefused);
            return;
          }
          release();
          if (hadFocus) (item.querySelector<HTMLElement>(HANDLE) ?? item).focus();
          finish();
        },
        (error: unknown) => {
          const message = error instanceof Error ? error.message : '';
          refuse(message || detail.reason || getMessages().kanbanRefused);
        },
      );
    };

    /** Onde o cartão está agora (o app pode tê-lo reordenado ou redesenhado). */
    const placeOf = (item: HTMLElement) => {
      const id = item.getAttribute('data-id');
      const card =
        item.isConnected || id === null
          ? item
          : (Array.from(root.querySelectorAll<HTMLElement>(ITEM)).find(
              (i) => i.getAttribute('data-id') === id,
            ) ?? item);
      const siblings = card.parentElement ? itemsOf(card.parentElement) : [];
      return {
        card,
        pos: siblings.indexOf(card) + 1,
        total: siblings.length,
        column: columnOf(card),
      };
    };

    // Movimento por arrasto ou teclado: o Sortable já moveu o cartão e adia a fala para cá.
    const onSortableChange = (event: Event) => {
      const d = (
        event as CustomEvent<{
          id: string;
          from: HTMLElement;
          to: HTMLElement;
          fromIndex: number;
          announcement?: string;
          defer?: () => void;
        }>
      ).detail;
      if (!d?.to || !d.from || !root.contains(d.to) || !root.contains(d.from)) return;
      const item = itemsOf(d.to).find((i) => i.getAttribute('data-id') === d.id);
      if (!item) return;
      d.defer?.();
      settle(item, d.from, d.fromIndex, d.to, 'drag', () => {
        if (!d.announcement) return;
        const { card, pos, total, column } = placeOf(item);
        announcer.say(
          format(getMessages().kanbanDropped, {
            label: itemLabel(card),
            pos,
            total,
            list: column ? columnTitle(column) : '',
          }),
        );
      });
    };

    // "Mover para…": alternativa por toque (e por teclado) sem arrastar.
    const onClick = (event: MouseEvent) => {
      const button = (event.target as Element).closest<HTMLElement>(MOVE_TO);
      if (!button || !root.contains(button)) return;
      const item = button.closest<HTMLElement>(ITEM);
      const fromList = item?.parentElement;
      if (!item || !fromList || !fromList.matches(LIST)) return;
      const target = findColumn(button.getAttribute('data-eds-kanban-move-to') ?? '');
      const toList = target ? listOf(target) : null;
      if (!target || !toList || toList === fromList) return;
      event.preventDefault();
      // Esperando o servidor: um segundo "Mover para…" não abre outro movimento.
      if (item.hasAttribute('aria-busy')) return;
      const hadFocus = item.contains(doc.activeElement);
      const fromIndex = itemsOf(fromList).indexOf(item);
      const placed = itemsOf(toList);
      const last = placed[placed.length - 1];
      if (last) last.after(item);
      else toList.prepend(item);
      // Reposicionar o cartão tira o foco dele: devolve já, aceito ou não.
      if (hadFocus) (item.querySelector<HTMLElement>(HANDLE) ?? item).focus();
      settle(
        item,
        fromList,
        fromIndex,
        toList,
        'menu',
        () => {
          const { card, pos, total, column } = placeOf(item);
          (card.querySelector<HTMLElement>(HANDLE) ?? card).focus();
          announcer.say(
            format(getMessages().kanbanMovedList, {
              list: columnTitle(column ?? target),
              pos,
              total,
            }),
          );
        },
        hadFocus,
      );
    };

    root.addEventListener('eds:sortable-change', onSortableChange);
    root.addEventListener('click', onClick);

    return () => {
      observer.disconnect();
      root.removeEventListener('eds:sortable-change', onSortableChange);
      root.removeEventListener('click', onClick);
      announcer.dispose();
      for (const el of created) el.remove();
      for (const el of root.querySelectorAll('[data-eds-created]')) el.remove();
      for (const column of columns()) column.removeAttribute('data-over');
    };
  },
};

export function initKanban(root: ParentNode = document): () => void {
  return bindAll(root, [kanbanBehavior]);
}
