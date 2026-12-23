/** Onde um bloco novo entra no documento. Usado pelos comandos das duas edições. */
import { Fragment, type Node as PMNode, type NodeType } from 'prosemirror-model';
import type { EditorState, Transaction } from 'prosemirror-state';

/**
 * Insere blocos no nível mais próximo que os aceita: troca um parágrafo vazio, ou entra depois
 * do bloco atual (dentro de uma coluna, fica na coluna). Devolve a transação e a posição do
 * primeiro bloco.
 */
export function placeBlocks(
  state: EditorState,
  content: Fragment,
): { tr: Transaction; at: number } | null {
  const { $from } = state.selection;
  const tr = state.tr;
  for (let d = $from.depth; d >= 1; d--) {
    const parent = $from.node(d - 1);
    const index = $from.index(d - 1);
    const block = $from.node(d);
    // A linha do autor fecha a citação: o bloco novo entra depois da citação inteira.
    if (block.type.name === 'quote_author') continue;
    if (
      block.isTextblock &&
      block.content.size === 0 &&
      parent.canReplace(index, index + 1, content)
    ) {
      const at = $from.before(d);
      tr.replaceWith(at, $from.after(d), content);
      return { tr, at };
    }
    if (parent.canReplace(index + 1, index + 1, content)) {
      const at = $from.after(d);
      tr.insert(at, content);
      return { tr, at };
    }
  }
  if (state.doc.canReplace(state.doc.childCount, state.doc.childCount, content)) {
    const at = state.doc.content.size;
    tr.insert(at, content);
    return { tr, at };
  }
  return null;
}

export const placeBlock = (state: EditorState, node: PMNode) =>
  placeBlocks(state, Fragment.from(node));

/** Garante um parágrafo depois de um bloco que ficou por último no pai (para continuar digitando). */
export function ensureTrailingParagraph(tr: Transaction, at: number): void {
  const node = tr.doc.nodeAt(at);
  if (!node) return;
  const $at = tr.doc.resolve(at);
  if ($at.parent.lastChild === node && $at.parent.type.name === 'doc') {
    tr.insert(at + node.nodeSize, tr.doc.type.schema.nodes.paragraph!.create());
  }
}

/** Ancestral mais próximo do cursor com este nome (também o nó selecionado). */
export function findAncestor(
  state: EditorState,
  name: string,
): { pos: number; node: PMNode; depth: number } | null {
  const { $from } = state.selection;
  for (let depth = $from.depth; depth >= 1; depth--) {
    const node = $from.node(depth);
    if (node.type.name === name) return { pos: $from.before(depth), node, depth };
  }
  return null;
}

/** Trecho de blocos da seleção no nível mais interno em que `type` pode entrar. */
export function rangeFor(state: EditorState, type: NodeType) {
  const { $from, $to } = state.selection;
  return $from.blockRange($to, (node) => node.type.contentMatch.matchType(type) !== null);
}
