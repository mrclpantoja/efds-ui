import { useMemo } from 'react';
import { useLocaleTexts } from '../Locale/Locale';
import type { SortableTexts } from '../Sortable/core';

export interface KanbanTexts {
  /** Contador da coluna: `3` ou, com limite, `3 de 5`. */
  count: (count: number, limit?: number) => string;
  /** Aviso visível de limite excedido. */
  over: (count: number, limit: number) => string;
  /** Anúncio ao entrar em excesso. */
  overAnnounce: (list: string, count: number, limit: number) => string;
  /** Recusa por `blockOverLimit`. */
  blocked: (list: string, limit: number) => string;
  /** Recusa por `onBeforeChange` sem motivo. */
  refused: string;
  /** Salvamento demorado (`onBeforeChange` com promise). */
  saving: string;
  /** Texto visível do botão "Mover para…" do cartão. */
  moveTo: string;
  /** Complemento oculto do nome do botão, com o cartão: "(Revisar contrato)". */
  moveToCard: (card: string) => string;
  /** Fala ao mover para outra coluna ("Movido para Em andamento, posição 2 de 5."). */
  movedToList: (list: string, position: number, size: number) => string;
  /** Fala ao soltar. */
  dropped: (card: string, position: number, size: number, list: string) => string;
  /** Coluna vazia. */
  empty: string;
  /** Textos do Sortable por baixo (ajuda, pegar, cancelar, sem coluna vizinha...). */
  sortable: Partial<SortableTexts>;
}

export const defaultKanbanTexts: KanbanTexts = {
  count: (count, limit) => (limit === undefined ? `${count}` : `${count} de ${limit}`),
  over: (count, limit) => `Limite excedido: ${count} de ${limit}.`,
  overAnnounce: (list, count, limit) => `${list}: limite excedido, ${count} de ${limit} cartões.`,
  blocked: (list, limit) => `Movimento recusado: ${list} atingiu o limite de ${limit}.`,
  refused: 'Movimento recusado.',
  saving: 'Salvando…',
  moveTo: 'Mover para…',
  moveToCard: (card) => `(${card})`,
  movedToList: (list, position, size) => `Movido para ${list}, posição ${position} de ${size}.`,
  dropped: (card, position, size, list) =>
    `${card} solto em ${list}, posição ${position} de ${size}.`,
  empty: 'Nenhum cartão',
  sortable: {},
};

/** Textos padrão, os do `LocaleProvider` e os da prop `texts` (a última vence). */
export function useKanbanTexts(texts?: Partial<KanbanTexts>): KanbanTexts {
  const fromLocale = useLocaleTexts().kanban;
  return useMemo(() => ({ ...defaultKanbanTexts, ...fromLocale, ...texts }), [fromLocale, texts]);
}
