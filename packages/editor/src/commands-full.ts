/** Comandos da edição Completa: imagem, mídia, código, colunas, tabela avançada e inserções. */
import { setBlockType } from 'prosemirror-commands';
import { Fragment, type Node as PMNode, Slice } from 'prosemirror-model';
import {
  type Command,
  type EditorState,
  NodeSelection,
  Selection,
  TextSelection,
  type Transaction,
} from 'prosemirror-state';
import { findTable, setCellAttr } from 'prosemirror-tables';
import type { Align, EmbedRatio } from './schema';

export { mergeCells, splitCell, toggleHeaderRow } from 'prosemirror-tables';

// ---------------------------------------------------------------------------
// Onde inserir um bloco
// ---------------------------------------------------------------------------

/**
 * Insere blocos no nível mais próximo que os aceita: troca um parágrafo vazio, ou entra depois
 * do bloco atual (dentro de uma coluna, fica na coluna). Devolve a transação e a posição do
 * primeiro bloco.
 */
function placeBlocks(
  state: EditorState,
  content: Fragment,
): { tr: Transaction; at: number } | null {
  const { $from } = state.selection;
  const tr = state.tr;
  for (let d = $from.depth; d >= 1; d--) {
    const parent = $from.node(d - 1);
    const index = $from.index(d - 1);
    const block = $from.node(d);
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

const placeBlock = (state: EditorState, node: PMNode) => placeBlocks(state, Fragment.from(node));

/** Garante um parágrafo depois de um bloco que ficou por último no pai (para continuar digitando). */
function ensureTrailingParagraph(tr: Transaction, at: number): void {
  const node = tr.doc.nodeAt(at);
  if (!node) return;
  const $at = tr.doc.resolve(at);
  if ($at.parent.lastChild === node && $at.parent.type.name === 'doc') {
    tr.insert(at + node.nodeSize, tr.doc.type.schema.nodes.paragraph!.create());
  }
}

// ---------------------------------------------------------------------------
// Imagem (figure > image + figcaption?)
// ---------------------------------------------------------------------------

export interface ImageAttrs {
  src: string;
  /** `''` = decorativa (sem descrição); `null` = ainda sem texto alternativo (inválido). */
  alt: string | null;
  srcset?: string | null;
  sizes?: string | null;
  width?: number | null;
  height?: number | null;
}

function buildFigure(state: EditorState, attrs: ImageAttrs, caption: string | null): PMNode {
  const { figure, image, figcaption } = state.schema.nodes;
  const children: PMNode[] = [image!.create(attrs)];
  const text = caption?.trim();
  if (text) children.push(figcaption!.create(null, state.schema.text(text)));
  return figure!.create(null, children);
}

export interface FigureInfo {
  /** Posição do `figure`. */
  pos: number;
  node: PMNode;
  attrs: ImageAttrs;
  caption: string;
}

/** `figure` sob a seleção (imagem selecionada ou cursor na legenda). */
export function findFigure(state: EditorState): FigureInfo | null {
  const { selection } = state;
  const { $from } = selection;
  let pos = -1;
  let node: PMNode | null = null;
  if (selection instanceof NodeSelection && selection.node.type.name === 'figure') {
    pos = selection.from;
    node = selection.node;
  } else {
    for (let d = $from.depth; d >= 1; d--) {
      if ($from.node(d).type.name === 'figure') {
        pos = $from.before(d);
        node = $from.node(d);
        break;
      }
    }
  }
  if (!node || pos < 0) return null;
  const img = node.firstChild;
  if (!img) return null;
  return {
    pos,
    node,
    attrs: img.attrs as ImageAttrs,
    caption: node.childCount > 1 ? (node.child(1).textContent ?? '') : '',
  };
}

export function insertImage(attrs: ImageAttrs, caption: string | null = null): Command {
  return (state, dispatch) => {
    const figure = buildFigure(state, attrs, caption);
    const placed = placeBlock(state, figure);
    if (!placed) return false;
    if (dispatch) {
      const { tr, at } = placed;
      ensureTrailingParagraph(tr, at);
      tr.setSelection(NodeSelection.create(tr.doc, at));
      dispatch(tr.scrollIntoView());
    }
    return true;
  };
}

/** Atualiza a imagem do `figure` em `pos`; `caption: null` remove a legenda. */
export function updateImage(pos: number, attrs: ImageAttrs, caption: string | null): Command {
  return (state, dispatch) => {
    const old = state.doc.nodeAt(pos);
    if (!old || old.type.name !== 'figure') return false;
    if (dispatch) {
      const next = buildFigure(state, attrs, caption);
      const tr = state.tr.replaceWith(pos, pos + old.nodeSize, next);
      tr.setSelection(NodeSelection.create(tr.doc, pos));
      dispatch(tr.scrollIntoView());
    }
    return true;
  };
}

// ---------------------------------------------------------------------------
// Mídia (iframe)
// ---------------------------------------------------------------------------

export interface EmbedAttrs {
  src: string;
  title: string;
  ratio: EmbedRatio;
}

export function findEmbed(state: EditorState): { pos: number; attrs: EmbedAttrs } | null {
  const { selection } = state;
  if (selection instanceof NodeSelection && selection.node.type.name === 'embed') {
    return { pos: selection.from, attrs: selection.node.attrs as EmbedAttrs };
  }
  return null;
}

export function insertEmbed(attrs: EmbedAttrs): Command {
  return (state, dispatch) => {
    const node = state.schema.nodes.embed!.create(attrs);
    const placed = placeBlock(state, node);
    if (!placed) return false;
    if (dispatch) {
      const { tr, at } = placed;
      ensureTrailingParagraph(tr, at);
      tr.setSelection(NodeSelection.create(tr.doc, at));
      dispatch(tr.scrollIntoView());
    }
    return true;
  };
}

export function updateEmbed(pos: number, attrs: EmbedAttrs): Command {
  return (state, dispatch) => {
    const old = state.doc.nodeAt(pos);
    if (!old || old.type.name !== 'embed') return false;
    if (dispatch) {
      const tr = state.tr.setNodeMarkup(pos, undefined, attrs);
      tr.setSelection(NodeSelection.create(tr.doc, pos));
      dispatch(tr);
    }
    return true;
  };
}

// ---------------------------------------------------------------------------
// Bloco de código
// ---------------------------------------------------------------------------

export function inCodeBlock(state: EditorState): boolean {
  return state.selection.$from.parent.type.name === 'code_block';
}

export const toggleCodeBlock: Command = (state, dispatch) => {
  const { code_block, paragraph } = state.schema.nodes;
  if (!code_block || !paragraph) return false;
  return setBlockType(inCodeBlock(state) ? paragraph : code_block)(state, dispatch);
};

// ---------------------------------------------------------------------------
// Colunas
// ---------------------------------------------------------------------------

export function findColumns(state: EditorState): { pos: number; node: PMNode } | null {
  const { $from } = state.selection;
  for (let d = $from.depth; d >= 1; d--) {
    if ($from.node(d).type.name === 'columns') return { pos: $from.before(d), node: $from.node(d) };
  }
  return null;
}

export function insertColumns(count: 2 | 3): Command {
  return (state, dispatch) => {
    const { columns, column } = state.schema.nodes;
    if (!columns || !column || findColumns(state)) return false;
    const node = columns.create(
      null,
      Array.from({ length: count }, () => column.createAndFill()!),
    );
    const placed = placeBlock(state, node);
    if (!placed) return false;
    if (dispatch) {
      const { tr, at } = placed;
      ensureTrailingParagraph(tr, at);
      tr.setSelection(TextSelection.near(tr.doc.resolve(at + 3)));
      dispatch(tr.scrollIntoView());
    }
    return true;
  };
}

/** Desfaz as colunas: o conteúdo de todas segue, uma coluna depois da outra. */
export const removeColumns: Command = (state, dispatch) => {
  const found = findColumns(state);
  if (!found) return false;
  if (dispatch) {
    let content = Fragment.empty;
    found.node.forEach((col) => {
      content = content.append(col.content);
    });
    const tr = state.tr.replaceWith(found.pos, found.pos + found.node.nodeSize, content);
    tr.setSelection(Selection.near(tr.doc.resolve(found.pos)));
    dispatch(tr.scrollIntoView());
  }
  return true;
};

// ---------------------------------------------------------------------------
// Tabela avançada
// ---------------------------------------------------------------------------

export function setCellAlign(align: Align): Command {
  return setCellAttr('align', align);
}

export function currentCellAlign(state: EditorState): Align | null {
  const { $from } = state.selection;
  for (let d = $from.depth; d >= 1; d--) {
    const node = $from.node(d);
    const role = node.type.spec.tableRole as string | undefined;
    if (role === 'cell' || role === 'header_cell') return node.attrs.align as Align;
  }
  return null;
}

export function currentTableCaption(state: EditorState): string | null {
  const found = findTable(state.selection.$from);
  return found ? ((found.node.attrs.caption as string | null) ?? '') : null;
}

/** Define a legenda (`<caption>`) da tabela sob o cursor; vazio remove. */
export function setTableCaption(text: string): Command {
  return (state, dispatch) => {
    const found = findTable(state.selection.$from);
    if (!found) return false;
    if (dispatch) {
      const caption = text.trim() === '' ? null : text.trim();
      dispatch(state.tr.setNodeMarkup(found.pos, undefined, { ...found.node.attrs, caption }));
    }
    return true;
  };
}

// ---------------------------------------------------------------------------
// Inserções e substituições
// ---------------------------------------------------------------------------

export function insertText(text: string): Command {
  return (state, dispatch) => {
    if (dispatch) dispatch(state.tr.insertText(text).scrollIntoView());
    return true;
  };
}

/** Insere um trecho (modelo, Markdown) na seleção. */
export function insertSlice(slice: Slice): Command {
  return (state, dispatch) => {
    if (dispatch) dispatch(state.tr.replaceSelection(slice).scrollIntoView());
    return true;
  };
}

/** Troca todo o conteúdo do documento (entra no histórico: Ctrl+Z desfaz). */
export function replaceDoc(next: PMNode): Command {
  return (state, dispatch) => {
    if (dispatch) {
      const tr = state.tr.replaceWith(0, state.doc.content.size, next.content);
      tr.setSelection(Selection.atStart(tr.doc));
      dispatch(tr.scrollIntoView());
    }
    return true;
  };
}

/**
 * Modelo (trecho já lido pelo esquema): um só parágrafo entra no texto, no cursor; qualquer outra
 * coisa entra como bloco, depois do bloco atual.
 */
export function insertTemplateContent(content: Fragment): Command {
  return (state, dispatch) => {
    const only = content.childCount === 1 ? content.firstChild : null;
    if (only && only.type.name === 'paragraph') {
      if (dispatch) {
        dispatch(state.tr.replaceSelection(new Slice(only.content, 0, 0)).scrollIntoView());
      }
      return true;
    }
    const placed = placeBlocks(state, content);
    if (!placed) return false;
    if (dispatch) {
      const { tr } = placed;
      // Um bloco que não é de texto no fim do documento deixa um parágrafo para continuar.
      if (tr.doc.lastChild && !tr.doc.lastChild.isTextblock) {
        tr.insert(tr.doc.content.size, tr.doc.type.schema.nodes.paragraph!.create());
      }
      dispatch(tr.scrollIntoView());
    }
    return true;
  };
}
