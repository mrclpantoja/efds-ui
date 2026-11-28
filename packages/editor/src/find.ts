/**
 * Busca e troca. O estado (consulta, ocorrências, a atual) vive num plugin; as ocorrências ganham
 * decoração (`.eds-editor-match`, a atual com `-current`). Nada aqui cria interface: o painel
 * fica em `find-panel.ts`.
 */
import type { Node as PMNode } from 'prosemirror-model';
import { Plugin, PluginKey, TextSelection, type EditorState } from 'prosemirror-state';
import { Decoration, DecorationSet, type EditorView } from 'prosemirror-view';

export interface Match {
  from: number;
  to: number;
}

export interface FindState {
  query: string;
  caseSensitive: boolean;
  matches: Match[];
  /** Índice da ocorrência atual (`-1` = nenhuma escolhida). */
  current: number;
  decorations: DecorationSet;
}

export const findKey = new PluginKey<FindState>('eds-find');

interface FindMeta {
  query?: string;
  caseSensitive?: boolean;
  current?: number;
}

/** Ocorrências de `query` no texto dos blocos de texto do documento. */
export function findMatches(doc: PMNode, query: string, caseSensitive: boolean): Match[] {
  if (query === '') return [];
  const needle = caseSensitive ? query : query.toLowerCase();
  const out: Match[] = [];
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true;
    // Texto do bloco com o mapa "índice do texto → posição no documento".
    let text = '';
    const map: number[] = [];
    node.forEach((child, offset) => {
      const start = pos + 1 + offset;
      if (child.isText) {
        const value = child.text ?? '';
        for (let i = 0; i < value.length; i++) map.push(start + i);
        text += value;
      } else {
        // Imagem em linha, quebra de linha: um caractere que nenhuma busca casa.
        map.push(start);
        text += '\n';
      }
    });
    const haystack = caseSensitive ? text : text.toLowerCase();
    // A caixa baixa de alguns caracteres muda o tamanho: sem isso o mapa não vale.
    if (haystack.length !== text.length) return false;
    let from = haystack.indexOf(needle);
    while (from >= 0) {
      const last = map[from + needle.length - 1];
      const first = map[from];
      if (first !== undefined && last !== undefined) out.push({ from: first, to: last + 1 });
      from = haystack.indexOf(needle, from + needle.length);
    }
    return false;
  });
  return out;
}

function decorate(doc: PMNode, matches: Match[], current: number): DecorationSet {
  if (matches.length === 0) return DecorationSet.empty;
  return DecorationSet.create(
    doc,
    matches.map((m, i) =>
      Decoration.inline(m.from, m.to, {
        class: i === current ? 'eds-editor-match eds-editor-match-current' : 'eds-editor-match',
      }),
    ),
  );
}

export function findPlugin(): Plugin<FindState> {
  return new Plugin<FindState>({
    key: findKey,
    state: {
      init: () => ({
        query: '',
        caseSensitive: false,
        matches: [],
        current: -1,
        decorations: DecorationSet.empty,
      }),
      apply(tr, old, _prev, next) {
        const meta = tr.getMeta(findKey) as FindMeta | undefined;
        if (!meta && !tr.docChanged) return old;
        const query = meta?.query ?? old.query;
        const caseSensitive = meta?.caseSensitive ?? old.caseSensitive;
        const matches = findMatches(next.doc, query, caseSensitive);
        let current = meta?.current ?? old.current;
        if (matches.length === 0) current = -1;
        else if (current >= matches.length) current = matches.length - 1;
        // Mudou a consulta sem pedir uma ocorrência: nenhuma escolhida ainda.
        if (
          meta &&
          meta.current === undefined &&
          (meta.query !== undefined || meta.caseSensitive !== undefined)
        ) {
          current = -1;
        }
        return {
          query,
          caseSensitive,
          matches,
          current,
          decorations: decorate(next.doc, matches, current),
        };
      },
    },
    props: {
      decorations: (state) => findKey.getState(state)?.decorations ?? DecorationSet.empty,
    },
  });
}

export function getFind(state: EditorState): FindState | undefined {
  return findKey.getState(state);
}

/** Muda a consulta (e/ou a caixa) e devolve quantas ocorrências há. */
export function setQuery(
  view: EditorView,
  query: string,
  caseSensitive = getFind(view.state)?.caseSensitive ?? false,
): number {
  view.dispatch(view.state.tr.setMeta(findKey, { query, caseSensitive } satisfies FindMeta));
  return getFind(view.state)?.matches.length ?? 0;
}

/** Vai à ocorrência seguinte/anterior (circular), seleciona-a e rola até ela. */
export function stepMatch(view: EditorView, direction: 1 | -1): number {
  const find = getFind(view.state);
  if (!find || find.matches.length === 0) return -1;
  const total = find.matches.length;
  let index: number;
  if (find.current < 0) {
    // Primeira busca: a partir do cursor.
    const head = view.state.selection.from;
    if (direction === 1) {
      const found = find.matches.findIndex((m) => m.from >= head);
      index = found < 0 ? 0 : found;
    } else {
      let found = -1;
      find.matches.forEach((m, i) => {
        if (m.to <= head) found = i;
      });
      index = found < 0 ? total - 1 : found;
    }
  } else {
    index = (find.current + direction + total) % total;
  }
  const match = find.matches[index]!;
  const tr = view.state.tr.setMeta(findKey, { current: index } satisfies FindMeta);
  tr.setSelection(TextSelection.create(tr.doc, match.from, match.to)).scrollIntoView();
  view.dispatch(tr);
  return index;
}

/** Troca a ocorrência atual (a seleção) e passa à próxima. Devolve se trocou. */
export function replaceCurrent(view: EditorView, replacement: string): boolean {
  const find = getFind(view.state);
  if (!find || find.current < 0) return false;
  const match = find.matches[find.current];
  if (!match) return false;
  const tr = view.state.tr.insertText(replacement, match.from, match.to);
  // Depois da troca, a próxima ocorrência passa a ser a de mesmo índice (a atual saiu da lista).
  tr.setMeta(findKey, { current: find.current } satisfies FindMeta);
  view.dispatch(tr);
  const after = getFind(view.state);
  if (after && after.matches.length > 0) {
    const index = Math.min(find.current, after.matches.length - 1);
    const next = after.matches[index]!;
    const sel = view.state.tr.setMeta(findKey, { current: index } satisfies FindMeta);
    sel.setSelection(TextSelection.create(sel.doc, next.from, next.to)).scrollIntoView();
    view.dispatch(sel);
  }
  return true;
}

/** Troca todas as ocorrências de uma vez (um passo do histórico). Devolve quantas. */
export function replaceAll(view: EditorView, replacement: string): number {
  const find = getFind(view.state);
  if (!find || find.matches.length === 0) return 0;
  const tr = view.state.tr;
  // De trás para frente, para as posições anteriores continuarem valendo.
  for (const match of [...find.matches].reverse()) tr.insertText(replacement, match.from, match.to);
  view.dispatch(tr);
  return find.matches.length;
}

export function clearFind(view: EditorView): void {
  if ((getFind(view.state)?.query ?? '') === '') return;
  view.dispatch(view.state.tr.setMeta(findKey, { query: '' } satisfies FindMeta));
}
