/** Citação, lista de termos, linha divisória e início da numeração. */
import { Fragment, type Node as PMNode } from 'prosemirror-model';
import {
  type Command,
  type EditorState,
  Selection,
  TextSelection,
  type Transaction,
} from 'prosemirror-state';
import { isInTable } from 'prosemirror-tables';
import { findWrapping, liftTarget } from 'prosemirror-transform';
import { findAncestor, placeBlock, rangeFor } from './blocks';

// ---------------------------------------------------------------------------
// Citação (blockquote, com autor opcional em cite)
// ---------------------------------------------------------------------------

export function inQuote(state: EditorState): boolean {
  return findAncestor(state, 'blockquote') !== null;
}

/** Envolve os blocos da seleção numa citação; dentro de uma, desfaz (o autor vira parágrafo). */
export const toggleQuote: Command = (state, dispatch) => {
  const { blockquote, paragraph } = state.schema.nodes;
  const found = findAncestor(state, 'blockquote');
  if (!found) {
    if (isInTable(state)) return false;
    const range = rangeFor(state, blockquote!);
    const wrapping = range && findWrapping(range, blockquote!);
    if (!range || !wrapping) return false;
    dispatch?.(state.tr.wrap(range, wrapping).scrollIntoView());
    return true;
  }
  const tr = state.tr;
  found.node.forEach((child, offset) => {
    if (child.type.name === 'quote_author') {
      tr.setNodeMarkup(found.pos + 1 + offset, paragraph);
    }
  });
  const range = tr.doc
    .resolve(found.pos + 1)
    .blockRange(
      tr.doc.resolve(found.pos + found.node.nodeSize - 1),
      (node) => node.type === blockquote,
    );
  const target = range && liftTarget(range);
  if (!range || target === null || target === undefined) return false;
  dispatch?.(tr.lift(range, target).scrollIntoView());
  return true;
};

/** Leva o cursor ao autor da citação, criando a linha se ela não existe. */
export const editQuoteAuthor: Command = (state, dispatch) => {
  const found = findAncestor(state, 'blockquote');
  if (!found) return false;
  if (!dispatch) return true;
  const tr = state.tr;
  let at = -1;
  found.node.forEach((child, offset) => {
    if (child.type.name === 'quote_author') at = found.pos + 1 + offset;
  });
  if (at < 0) {
    at = found.pos + found.node.nodeSize - 1;
    tr.insert(at, state.schema.nodes.quote_author!.create());
  }
  const end = at + tr.doc.nodeAt(at)!.nodeSize - 1;
  dispatch(tr.setSelection(TextSelection.create(tr.doc, end)).scrollIntoView());
  return true;
};

/**
 * Enter na citação: na linha do autor, ou num parágrafo vazio logo antes dela, sai para um
 * parágrafo depois da citação. O resto é o comportamento comum (parágrafo vazio no fim sai).
 */
export const quoteEnter: Command = (state, dispatch) => {
  const { $from, $to, empty } = state.selection;
  if ($from.depth < 2 || $from.node(-1).type.name !== 'blockquote') return false;
  const quote = $from.node(-1);
  const index = $from.index(-1);
  const isAuthor = $from.parent.type.name === 'quote_author';
  // No autor, o texto selecionado sai antes (o Enter comum dividiria a linha em dois autores).
  if (!empty && !(isAuthor && $from.sameParent($to))) return false;
  const blank = $from.parent.content.size === $to.pos - $from.pos;
  const beforeAuthor =
    blank &&
    index > 0 &&
    index === quote.childCount - 2 &&
    quote.child(index + 1).type.name === 'quote_author';
  if (!isAuthor && !beforeAuthor) return false;
  if (dispatch) {
    const tr = state.tr;
    if (blank && quote.childCount > 1) tr.delete($from.before(), $from.after());
    else if (!empty) tr.deleteSelection();
    const after = tr.mapping.map($from.after(-1));
    tr.insert(after, state.schema.nodes.paragraph!.create());
    dispatch(tr.setSelection(TextSelection.create(tr.doc, after + 1)).scrollIntoView());
  }
  return true;
};

// ---------------------------------------------------------------------------
// Linha divisória
// ---------------------------------------------------------------------------

export const insertRule: Command = (state, dispatch) => {
  if (isInTable(state)) return false;
  const placed = placeBlock(state, state.schema.nodes.horizontal_rule!.create());
  if (!placed) return false;
  if (dispatch) {
    const { tr, at } = placed;
    // O cursor precisa de um bloco de texto logo depois: sem ele, a linha ficaria selecionada (e a
    // próxima tecla a apagaria) ou o texto cairia no autor da citação.
    const next = tr.doc.resolve(at + 1).nodeAfter;
    if (!next || next.isAtom || next.type.name === 'quote_author') {
      tr.insert(at + 1, state.schema.nodes.paragraph!.create());
    }
    dispatch(tr.setSelection(Selection.near(tr.doc.resolve(at + 1))).scrollIntoView());
  }
  return true;
};

// ---------------------------------------------------------------------------
// Início da lista numerada
// ---------------------------------------------------------------------------

export interface ListStartInfo {
  pos: number;
  start: number;
  /** Número que continua a lista numerada anterior, no mesmo nível; `null` se não há. */
  next: number | null;
}

/** Lista numerada mais próxima do cursor (se a mais próxima é de marcadores, nenhuma). */
export function findListStart(state: EditorState): ListStartInfo | null {
  const { $from } = state.selection;
  for (let depth = $from.depth; depth >= 1; depth--) {
    const node = $from.node(depth);
    if (node.type.name === 'bullet_list') return null;
    if (node.type.name !== 'ordered_list') continue;
    const parent = $from.node(depth - 1);
    let next: number | null = null;
    for (let i = $from.index(depth - 1) - 1; i >= 0 && next === null; i--) {
      const before = parent.child(i);
      if (before.type === node.type) next = (before.attrs.start as number) + before.childCount;
    }
    return { pos: $from.before(depth), start: node.attrs.start as number, next };
  }
  return null;
}

export function setListStart(start: number): Command {
  return (state, dispatch) => {
    const found = findListStart(state);
    if (!found || !Number.isInteger(start)) return false;
    dispatch?.(state.tr.setNodeMarkup(found.pos, undefined, { start }));
    return true;
  };
}

// ---------------------------------------------------------------------------
// Lista de termos (dl, edição Completa)
// ---------------------------------------------------------------------------

export function inTermList(state: EditorState): boolean {
  return findAncestor(state, 'term_list') !== null;
}

const isPlain = (node: PMNode) => node.type.name === 'paragraph' || node.type.name === 'heading';

/**
 * Cria a lista: o primeiro parágrafo da seleção vira o termo e os outros, descrições. Dentro de
 * uma lista de termos, desfaz: termos e descrições voltam a parágrafos.
 */
export const toggleTermList: Command = (state, dispatch) => {
  const { term_list, term, description, paragraph } = state.schema.nodes;
  if (!term_list || !term || !description || !paragraph) return false;
  const cursor = state.selection.from;
  const found = findAncestor(state, 'term_list');
  if (found) {
    if (!dispatch) return true;
    let content = Fragment.empty;
    let target = found.pos + 1;
    found.node.forEach((item, offset) => {
      const itemPos = found.pos + 1 + offset;
      const isTerm = item.type === term;
      if (cursor > itemPos && cursor < itemPos + item.nodeSize) {
        target = found.pos + content.size + (cursor - itemPos) - (isTerm ? 0 : 1);
      }
      content = content.append(
        isTerm ? Fragment.from(paragraph.create(null, item.content)) : item.content,
      );
    });
    const tr = state.tr.replaceWith(found.pos, found.pos + found.node.nodeSize, content);
    dispatch(tr.setSelection(Selection.near(tr.doc.resolve(target))).scrollIntoView());
    return true;
  }
  if (isInTable(state)) return false;
  const range = rangeFor(state, term_list);
  if (!range) return false;
  const items: PMNode[] = [];
  for (let i = range.startIndex; i < range.endIndex; i++) {
    const child = range.parent.child(i);
    if (!isPlain(child)) return false;
    items.push(
      items.length === 0 ? term.create(null, child.content) : description.create(null, child),
    );
  }
  if (items.length === 1) items.push(description.createAndFill()!);
  if (dispatch) {
    const tr = state.tr.replaceWith(range.start, range.end, term_list.create(null, items));
    // O cursor fica no mesmo ponto do texto: a lista acrescenta uma posição antes dele.
    const inFirst = cursor <= range.start + range.parent.child(range.startIndex).nodeSize;
    const at = inFirst ? cursor + 1 : range.start + 2;
    dispatch(tr.setSelection(Selection.near(tr.doc.resolve(at))).scrollIntoView());
  }
  return true;
};

/** Item (termo ou descrição) em que está o cursor, só se o texto é filho direto dele. */
function termItem(state: EditorState): { depth: number; isTerm: boolean } | null {
  const { $from } = state.selection;
  if ($from.parent.type.name === 'term') return { depth: $from.depth, isTerm: true };
  if ($from.depth > 1 && $from.node(-1).type.name === 'description' && isPlain($from.parent)) {
    return { depth: $from.depth - 1, isTerm: false };
  }
  return null;
}

/**
 * Enter na lista de termos: do termo vai para a descrição; da descrição, para outra descrição;
 * numa descrição vazia, vira um termo novo; num termo vazio, sai da lista. No começo de um termo,
 * abre um termo vazio antes dele.
 */
export const termEnter: Command = (state, dispatch) => {
  const item = termItem(state);
  if (!item || !state.selection.empty) return false;
  const { term, description, paragraph } = state.schema.nodes;
  const { $from } = state.selection;
  const { depth, isTerm } = item;
  const list = $from.node(depth - 1);
  const index = $from.index(depth - 1);
  const node = $from.node(depth);
  const start = $from.before(depth);
  const end = $from.after(depth);
  const next = index + 1 < list.childCount ? list.child(index + 1) : null;
  const tr = state.tr;

  if (isTerm && node.content.size === 0) {
    if (next && index === 0 && next.type === term) {
      // Termo vazio no topo: sai por cima da lista.
      const listStart = $from.before(depth - 1);
      tr.delete(start, end).insert(listStart, paragraph!.create());
      tr.setSelection(TextSelection.create(tr.doc, listStart + 1));
    } else if (next) {
      tr.setSelection(Selection.near(tr.doc.resolve(end + 1)));
    } else {
      const blank = paragraph!.create();
      const listStart = $from.before(depth - 1);
      if (list.childCount === 1) tr.replaceWith(listStart, $from.after(depth - 1), blank);
      else {
        tr.delete(start, end);
        tr.insert(tr.mapping.map($from.after(depth - 1)), blank);
      }
      const at = list.childCount === 1 ? listStart + 1 : start + 2;
      tr.setSelection(TextSelection.create(tr.doc, at));
    }
  } else if (isTerm && $from.parentOffset === 0) {
    tr.insert(start, term!.create());
  } else if (isTerm) {
    const atEnd = $from.parentOffset === node.content.size;
    if (atEnd && next && next.type === description && next.textContent === '') {
      tr.setSelection(Selection.near(tr.doc.resolve(end + 1)));
    } else {
      const rest = node.content.cut($from.parentOffset);
      if (!atEnd) tr.delete($from.pos, $from.end());
      const at = tr.mapping.map(end);
      tr.insert(at, description!.create(null, paragraph!.create(null, rest)));
      tr.setSelection(TextSelection.create(tr.doc, at + 2));
    }
  } else if (node.childCount === 1 && $from.parent.content.size === 0) {
    tr.replaceWith(start, end, term!.create());
    tr.setSelection(TextSelection.create(tr.doc, start + 1));
  } else {
    const atEnd = $from.parentOffset === $from.parent.content.size;
    const types = [{ type: description! }, atEnd ? { type: paragraph! } : null];
    tr.split($from.pos, 2, types);
  }
  dispatch?.(tr.scrollIntoView());
  return true;
};

/** Item sem nada: termo sem texto, ou descrição com um só parágrafo vazio. */
const isBlankItem = (item: PMNode): boolean =>
  item.type.name === 'term'
    ? item.content.size === 0
    : item.childCount === 1 && isPlain(item.firstChild!) && item.firstChild!.content.size === 0;

/** O item vazio pode sair sem deixar a lista começar por uma descrição. */
function removable(list: PMNode, index: number): boolean {
  if (!isBlankItem(list.child(index))) return false;
  const next = index + 1 < list.childCount ? list.child(index + 1) : null;
  return index > 0 || list.child(0).type.name !== 'term' || next?.type.name !== 'description';
}

/** Leva o cursor ao texto anterior (`-1`) ou seguinte (`1`) a `pos`, se houver. */
function moveTo(tr: Transaction, pos: number, dir: -1 | 1): void {
  const target = Selection.findFrom(tr.doc.resolve(pos), dir);
  if (target) tr.setSelection(target);
}

/**
 * Backspace no começo de um item (`-1`) ou Delete no fim (`1`). Nunca cola um termo numa
 * descrição: remove o item vazio, junta itens do mesmo tipo ou só leva o cursor ao vizinho.
 */
function termDelete(dir: -1 | 1): Command {
  return (state, dispatch) => {
    const item = termItem(state);
    const { $from, empty } = state.selection;
    if (!item || !empty) return false;
    const { depth, isTerm } = item;
    const node = $from.node(depth);
    const atEdge =
      dir < 0
        ? $from.parentOffset === 0 && (isTerm || $from.index(depth) === 0)
        : $from.parentOffset === $from.parent.content.size &&
          (isTerm || $from.index(depth) === node.childCount - 1);
    if (!atEdge) return false;
    if (!dispatch) return true;

    const list = $from.node(depth - 1);
    const index = $from.index(depth - 1);
    const listStart = $from.before(depth - 1);
    const listEnd = $from.after(depth - 1);
    const start = $from.before(depth);
    const end = $from.after(depth);
    const edge = dir < 0 ? start : end;
    const other = index + dir;
    const neighbor = other >= 0 && other < list.childCount ? list.child(other) : null;
    const tr = state.tr;

    if (list.children.every(isBlankItem)) {
      tr.replaceWith(listStart, listEnd, state.schema.nodes.paragraph!.create());
      tr.setSelection(TextSelection.create(tr.doc, listStart + 1));
    } else if (removable(list, index)) {
      tr.delete(start, end);
      const near = index === 0 ? 1 : index === list.childCount - 1 ? -1 : dir;
      tr.setSelection(Selection.near(tr.doc.resolve(start), near));
    } else if (!neighbor) {
      // Borda da lista: some só o parágrafo vazio ao lado; senão, o cursor sai da lista.
      const $edge = tr.doc.resolve(dir < 0 ? listStart : listEnd);
      const beside = dir < 0 ? $edge.nodeBefore : $edge.nodeAfter;
      if (beside?.isTextblock && beside.content.size === 0) {
        tr.delete(...sorted($edge.pos, $edge.pos + dir * beside.nodeSize));
      } else {
        moveTo(tr, $edge.pos, dir);
      }
    } else if (removable(list, other)) {
      tr.delete(...sorted(edge, edge + dir * neighbor.nodeSize));
    } else if (neighbor.type === node.type) {
      const [before, after] = dir < 0 ? [neighbor, node] : [node, neighbor];
      const deep = !isTerm && isPlain(before.lastChild!) && isPlain(after.firstChild!);
      tr.join(edge, deep ? 2 : 1);
    } else {
      moveTo(tr, edge, dir);
    }
    dispatch(tr.scrollIntoView());
    return true;
  };
}

const sorted = (a: number, b: number): [number, number] => (a < b ? [a, b] : [b, a]);

export const termBackspace = termDelete(-1);
export const termForwardDelete = termDelete(1);
