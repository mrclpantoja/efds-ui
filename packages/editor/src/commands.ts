import { liftListItem, wrapInList } from 'prosemirror-schema-list';
import type { MarkType, Node as PMNode, NodeType, Schema } from 'prosemirror-model';
import { type Command, type EditorState, TextSelection } from 'prosemirror-state';
import { isInTable } from 'prosemirror-tables';
import type { Align, FontFamily } from './schema';
import { safeHref } from './url';

// Os comandos valem para qualquer esquema do editor (Básica ou Completa): os tipos saem de
// state.schema, nunca de constantes de módulo (tipos de esquemas diferentes não se misturam).
const nodeType = (state: { schema: Schema }, name: string): NodeType =>
  state.schema.nodes[name] as NodeType;
const markType = (state: { schema: Schema }, name: string): MarkType =>
  state.schema.marks[name] as MarkType;

export type BlockKind = 'paragraph' | 'h2' | 'h3' | 'h4';
/** Estilo do bloco na barra: os tipos de bloco e, na edição Completa, a nota em letra menor. */
export type BlockStyle = BlockKind | 'note';

// ---------------------------------------------------------------------------
// Consultas de estado (a barra usa para refletir a seleção)
// ---------------------------------------------------------------------------

/** Blocos de texto tocados pela seleção. */
function textblocksIn(state: EditorState): { node: PMNode; pos: number }[] {
  const found: { node: PMNode; pos: number }[] = [];
  const { from, to } = state.selection;
  state.doc.nodesBetween(from, to, (node, pos) => {
    if (node.isTextblock) {
      found.push({ node, pos });
      return false;
    }
    return true;
  });
  return found;
}

/** Blocos que têm estilo na barra; termo, autor da citação e legendas têm papel fixo. */
const hasStyle = (node: PMNode): boolean =>
  ['paragraph', 'heading', 'code_block'].includes(node.type.name);

export function blockKindOf(node: PMNode): BlockKind | null {
  if (!hasStyle(node)) return null;
  if (node.type.name === 'heading') return `h${node.attrs.level as 2 | 3 | 4}`;
  return 'paragraph';
}

/** Tipo de bloco da seleção: o comum a todos os blocos tocados, ou `null` se misturado. */
export function currentBlock(state: EditorState): BlockKind | null {
  const kinds = new Set(textblocksIn(state).map(({ node }) => blockKindOf(node)));
  return kinds.size === 1 ? ([...kinds][0] ?? null) : null;
}

/** O estilo do bloco se aplica a algum bloco da seleção. */
export const canSetStyle = (state: EditorState): boolean =>
  textblocksIn(state).some(({ node }) => hasStyle(node));

export function currentAlign(state: EditorState): Align | null {
  const aligns = new Set(textblocksIn(state).map(({ node }) => node.attrs.align as Align));
  return aligns.size === 1 ? ([...aligns][0] ?? null) : null;
}

/** Marcas ativas no cursor (inclusive as guardadas para o próximo caractere). */
function cursorMarks(state: EditorState) {
  return state.storedMarks ?? state.selection.$from.marks();
}

/** A marca vale em todo o texto selecionado (ou no cursor, se vazia). */
export function isMarkActive(state: EditorState, markOrName: MarkType | string): boolean {
  const type = typeof markOrName === 'string' ? markType(state, markOrName) : markOrName;
  const { from, to, empty } = state.selection;
  if (empty) return !!type.isInSet(cursorMarks(state));
  let any = false;
  let all = true;
  state.doc.nodesBetween(from, to, (node) => {
    if (!node.isText) return;
    any = true;
    if (!type.isInSet(node.marks)) all = false;
  });
  return any && all;
}

/** Fonte da seleção: `'sans'`, `'serif'`, `'mono'` ou `null` se misturada. */
export function currentFont(state: EditorState): FontFamily | 'sans' | null {
  const { from, to, empty } = state.selection;
  const pick = (marks: readonly { type: MarkType; attrs: Record<string, unknown> }[]) =>
    (marks.find((m) => m.type.name === 'font')?.attrs.family as FontFamily | undefined) ?? 'sans';
  if (empty) return pick(cursorMarks(state));
  const fonts = new Set<string>();
  state.doc.nodesBetween(from, to, (node) => {
    if (node.isText) fonts.add(pick(node.marks));
  });
  return fonts.size === 1 ? ([...fonts][0] as FontFamily | 'sans') : null;
}

export type ListKind = 'bullet' | 'ordered';

/** Lista mais próxima do cursor. */
function enclosingList(state: EditorState): { kind: ListKind; pos: number; depth: number } | null {
  const { $from } = state.selection;
  for (let depth = $from.depth; depth > 0; depth--) {
    const node = $from.node(depth);
    if (node.type.name === 'bullet_list' || node.type.name === 'ordered_list') {
      return {
        kind: node.type.name === 'bullet_list' ? 'bullet' : 'ordered',
        pos: $from.before(depth),
        depth,
      };
    }
  }
  return null;
}

export function currentList(state: EditorState): ListKind | null {
  return enclosingList(state)?.kind ?? null;
}

export interface LinkInfo {
  href: string;
  /** Abre em nova aba (`target="_blank"`). */
  newTab: boolean;
  /** Link de arquivo anexado (edição Completa). */
  file: boolean;
  text: string;
  from: number;
  to: number;
}

/**
 * Link sob a seleção. Com cursor, o link inteiro em volta (sem contar as bordas); com texto
 * selecionado, o trecho selecionado e o endereço do primeiro link nele.
 */
export function findLink(state: EditorState): LinkInfo | null {
  const link = markType(state, 'link');
  const { from, to, empty, $from } = state.selection;
  if (!empty) {
    let href: string | null = null;
    let newTab = false;
    let file = false;
    state.doc.nodesBetween(from, to, (node) => {
      const mark = node.isText ? link.isInSet(node.marks) : undefined;
      if (mark && href === null) {
        href = mark.attrs.href as string;
        newTab = mark.attrs.target === '_blank';
        file = mark.attrs.file === true;
      }
    });
    if (href === null) return null;
    return { href, newTab, file, text: state.doc.textBetween(from, to), from, to };
  }
  const parent = $from.parent;
  const base = $from.start();
  let offset = 0;
  type Range = { start: number; end: number; href: string; newTab: boolean; file: boolean };
  let range: Range | null = null;
  parent.forEach((child) => {
    const start = base + offset;
    const end = start + child.nodeSize;
    offset += child.nodeSize;
    const mark = child.isText ? link.isInSet(child.marks) : undefined;
    if (!mark) {
      return;
    }
    const href = mark.attrs.href as string;
    if (range && range.end === start && range.href === href) range.end = end;
    else if (!range || range.end < $from.pos) {
      const newTab = mark.attrs.target === '_blank';
      range = { start, end, href, newTab, file: mark.attrs.file === true };
    }
  });
  const found = range as Range | null;
  if (!found || !(found.start < $from.pos && $from.pos < found.end)) return null;
  return {
    href: found.href,
    newTab: found.newTab,
    file: found.file,
    text: state.doc.textBetween(found.start, found.end),
    from: found.start,
    to: found.end,
  };
}

export function inTable(state: EditorState): boolean {
  return isInTable(state);
}

// ---------------------------------------------------------------------------
// Comandos
// ---------------------------------------------------------------------------

/** Troca o tipo dos blocos tocados pela seleção, mantendo o alinhamento. */
export function setBlock(kind: BlockKind): Command {
  return (state, dispatch) => {
    const tr = state.tr;
    let changed = false;
    for (const { node, pos } of textblocksIn(state)) {
      const type = nodeType(state, kind === 'paragraph' ? 'paragraph' : 'heading');
      const level = kind === 'paragraph' ? undefined : Number(kind.slice(1));
      if (!type || !hasStyle(node)) continue;
      const $pos = tr.doc.resolve(tr.mapping.map(pos));
      const parent = $pos.parent;
      if (!parent.canReplaceWith($pos.index(), $pos.index() + 1, type)) continue;
      const attrs = level ? { align: node.attrs.align, level } : { align: node.attrs.align };
      if (node.type === type && (!level || node.attrs.level === level)) continue;
      tr.setNodeMarkup($pos.pos, type, attrs);
      changed = true;
    }
    if (!changed) return false;
    dispatch?.(tr.scrollIntoView());
    return true;
  };
}

/** Nota: parágrafos inteiros em letra menor (`<p><small>…</small></p>`). */
export function isNote(state: EditorState): boolean {
  const small = state.schema.marks.small;
  const blocks = textblocksIn(state);
  if (!small || blocks.length === 0) return false;
  return blocks.every(({ node }) => {
    if (node.type.name !== 'paragraph') return false;
    if (node.content.size === 0) return blocks.length === 1 && !!small.isInSet(cursorMarks(state));
    return node.content.content.every((child) => !!small.isInSet(child.marks));
  });
}

export function currentStyle(state: EditorState): BlockStyle | null {
  return isNote(state) ? 'note' : currentBlock(state);
}

/** Estilo do bloco pela barra: `note` põe o parágrafo em letra menor; os outros a tiram. */
export function setStyle(style: BlockStyle): Command {
  return (state, dispatch) => {
    const small = state.schema.marks.small;
    const kind = style === 'note' ? 'paragraph' : style;
    if (!small || (style !== 'note' && !isNote(state))) return setBlock(kind)(state, dispatch);
    if (!canSetStyle(state)) return false;
    if (!dispatch) return true;
    let tr = state.tr;
    setBlock(kind)(state, (next) => {
      tr = next;
    });
    const stored = cursorMarks(state);
    for (const { node, pos } of textblocksIn(state)) {
      // Trocar o tipo do bloco não muda posições.
      const from = pos + 1;
      const to = from + node.content.size;
      if (style !== 'note') tr.removeMark(from, to, small);
      else if (tr.doc.nodeAt(pos)?.type.name === 'paragraph') tr.addMark(from, to, small.create());
    }
    if (state.selection.empty) {
      tr.setStoredMarks(
        style === 'note' ? small.create().addToSet(stored) : small.removeFromSet(stored),
      );
    }
    dispatch(tr.scrollIntoView());
    return true;
  };
}

/** Liga/desliga uma marca: se ela vale em tudo, remove; senão aplica em tudo. */
export function toggleMarkAll(name: string): Command {
  return (state, dispatch) => {
    const type = markType(state, name);
    const { from, to, empty } = state.selection;
    const active = isMarkActive(state, type);
    if (!dispatch) return true;
    if (empty) {
      const marks = cursorMarks(state);
      dispatch(
        state.tr.setStoredMarks(active ? type.removeFromSet(marks) : type.create().addToSet(marks)),
      );
      return true;
    }
    const tr = state.tr;
    // Seleção de vários blocos (Ctrl+A tem o `doc` como pai): vale se algum trecho de texto aceita a marca.
    let allowed = false;
    state.doc.nodesBetween(from, to, (node, _pos, parent) => {
      if (node.isInline && parent?.type.allowsMarkType(type)) allowed = true;
    });
    if (!allowed && !active) return false;
    if (active) tr.removeMark(from, to, type);
    else tr.addMark(from, to, type.create());
    dispatch(tr.scrollIntoView());
    return true;
  };
}

export const toggleBold = toggleMarkAll('strong');
export const toggleItalic = toggleMarkAll('em');
export const toggleUnderline = toggleMarkAll('underline');
export const toggleStrike = toggleMarkAll('strike');
/** Sobrescrito e subscrito se excluem: ligar um desliga o outro. */
export const toggleSuperscript = toggleMarkAll('superscript');
export const toggleSubscript = toggleMarkAll('subscript');

/** Aplica a fonte (a "sem serifa" é a ausência de marca). */
export function setFont(family: FontFamily | 'sans'): Command {
  return (state, dispatch) => {
    const font = markType(state, 'font');
    if (!dispatch) return true;
    const { from, to, empty } = state.selection;
    if (empty) {
      const marks = cursorMarks(state);
      const next =
        family === 'sans' ? font.removeFromSet(marks) : font.create({ family }).addToSet(marks);
      dispatch(state.tr.setStoredMarks(next));
      return true;
    }
    const tr = state.tr;
    tr.removeMark(from, to, font);
    if (family !== 'sans') tr.addMark(from, to, font.create({ family }));
    dispatch(tr);
    return true;
  };
}

/** Alinhamento dos blocos de texto tocados pela seleção. */
export function setAlign(align: Align): Command {
  return (state, dispatch) => {
    const blocks = textblocksIn(state).filter(({ node }) => node.attrs.align !== undefined);
    if (blocks.length === 0) return false;
    if (dispatch) {
      const tr = state.tr;
      for (const { node, pos } of blocks) {
        if (node.attrs.align !== align) tr.setNodeMarkup(pos, undefined, { ...node.attrs, align });
      }
      dispatch(tr);
    }
    return true;
  };
}

/** Lista com marcadores ou numerada: cria, troca o tipo ou desfaz, conforme o estado. */
export function toggleList(kind: ListKind): Command {
  return (state, dispatch) => {
    const type = nodeType(state, kind === 'bullet' ? 'bullet_list' : 'ordered_list');
    const list_item = nodeType(state, 'list_item');
    const enclosing = enclosingList(state);
    if (!enclosing) return wrapInList(type)(state, dispatch);
    if (enclosing.kind === kind) return liftListItem(list_item)(state, dispatch);
    if (dispatch) dispatch(state.tr.setNodeMarkup(enclosing.pos, type));
    return true;
  };
}

/**
 * Limpar formatação: tira as marcas (exceto link), volta os blocos a parágrafo e o alinhamento
 * à esquerda. Listas, citações e tabelas ficam.
 */
export const clearFormat: Command = (state, dispatch) => {
  if (!dispatch) return true;
  const link = markType(state, 'link');
  const paragraph = nodeType(state, 'paragraph');
  const { from, to, empty } = state.selection;
  const tr = state.tr;
  if (empty) {
    tr.setStoredMarks(cursorMarks(state).filter((mark) => mark.type === link));
  } else {
    state.doc.nodesBetween(from, to, (node, pos) => {
      if (!node.isText) return;
      for (const mark of node.marks) {
        if (mark.type !== link) {
          tr.removeMark(Math.max(from, pos), Math.min(to, pos + node.nodeSize), mark.type);
        }
      }
    });
  }
  for (const { node, pos } of textblocksIn(state)) {
    const mapped = tr.mapping.map(pos);
    const $pos = tr.doc.resolve(mapped);
    if (
      node.type.name === 'heading' &&
      $pos.parent.canReplaceWith($pos.index(), $pos.index() + 1, paragraph)
    ) {
      tr.setNodeMarkup(mapped, paragraph, { align: 'left' });
    } else if (node.attrs.align !== undefined && node.attrs.align !== 'left') {
      tr.setNodeMarkup(mapped, undefined, { ...node.attrs, align: 'left' });
    }
  }
  dispatch(tr);
  return true;
};

// ---------------------------------------------------------------------------
// Link
// ---------------------------------------------------------------------------

/**
 * Aplica o link. Sem texto selecionado e sem link em volta, insere `text` (ou o próprio
 * endereço) já com o link. Devolve `false` se o endereço for recusado.
 */
/** `newTab` ausente mantém o que o link já tinha. */
export function applyLink(href: string, text?: string, newTab?: boolean): Command {
  return (state, dispatch) => {
    const safe = safeHref(href);
    if (safe === null) return false;
    if (!dispatch) return true;
    const link = markType(state, 'link');
    const existing = findLink(state);
    const { from, to, empty } = state.selection;
    const range = existing ? { from: existing.from, to: existing.to } : { from, to };
    const blank = newTab ?? existing?.newTab ?? false;
    // Editar um anexo (endereço ou texto) mantém a marca de arquivo.
    const mark = link.create({
      href: safe,
      target: blank ? '_blank' : null,
      file: existing?.file ?? false,
    });
    const tr = state.tr;
    const label = text?.trim();
    const current = state.doc.textBetween(range.from, range.to);
    if (range.from === range.to && !existing) {
      const inserted = state.schema.text(label || safe, mark.addToSet(cursorMarks(state)));
      tr.replaceWith(range.from, range.to, inserted);
    } else if (label && label !== current) {
      const marks = state.doc.resolve(range.from).marksAcross(state.doc.resolve(range.to)) ?? [];
      const inserted = state.schema.text(
        label,
        mark.addToSet([...marks].filter((m) => m.type !== link)),
      );
      tr.replaceWith(range.from, range.to, inserted);
      tr.setSelection(TextSelection.create(tr.doc, range.from, range.from + label.length));
    } else {
      tr.removeMark(range.from, range.to, link);
      tr.addMark(range.from, range.to, mark);
      if (empty) tr.setSelection(TextSelection.create(tr.doc, state.selection.from));
    }
    dispatch(tr.scrollIntoView());
    return true;
  };
}

/**
 * Insere o link de um arquivo anexado (texto comum, editável). Com seleção, entra depois dela;
 * onde não cabe link (bloco de código, imagem selecionada), vira um parágrafo logo abaixo.
 */
export function insertFileLink(href: string, text: string): Command {
  return (state, dispatch) => {
    const safe = safeHref(href);
    if (safe === null) return false;
    if (!dispatch) return true;
    const link = markType(state, 'link');
    const mark = link.create({ href: safe, file: true });
    const { $to } = state.selection;
    const node = state.schema.text(text, [mark]);
    const inline = $to.parent.inlineContent && $to.parent.type.allowsMarkType(link);
    const tr = state.tr;
    let end: number;
    if (inline) {
      tr.insert($to.pos, node);
      end = $to.pos + text.length;
    } else {
      const at = $to.depth > 0 ? $to.after($to.depth) : $to.pos;
      tr.insert(at, nodeType(state, 'paragraph').create(null, node));
      end = at + 1 + text.length;
    }
    dispatch(tr.setSelection(TextSelection.create(tr.doc, end)).scrollIntoView());
    return true;
  };
}

export const removeLink: Command = (state, dispatch) => {
  const link = markType(state, 'link');
  const existing = findLink(state);
  if (!existing) return false;
  if (dispatch) dispatch(state.tr.removeMark(existing.from, existing.to, link));
  return true;
};

// ---------------------------------------------------------------------------
// Tabela
// ---------------------------------------------------------------------------

/** Insere uma tabela (linha de cabeçalho + corpo) depois do bloco atual, com o cursor na 1ª célula. */
export function insertTable(rows = 3, cols = 3): Command {
  return (state, dispatch) => {
    if (isInTable(state)) return false;
    const { table, table_row, table_cell, table_header } = state.schema.nodes;
    if (!table || !table_row || !table_cell || !table_header) return false;
    if (!dispatch) return true;
    const makeRow = (header: boolean) =>
      table_row.create(
        null,
        Array.from({ length: cols }, () => (header ? table_header : table_cell).createAndFill()!),
      );
    const grid = table.create(
      null,
      Array.from({ length: rows }, (_, i) => makeRow(i === 0)),
    );
    const tr = state.tr;
    const { $from } = state.selection;
    const top = $from.depth >= 1 ? $from.node(1) : null;
    let at: number;
    if (top && top.isTextblock && top.content.size === 0) {
      at = $from.before(1);
      tr.replaceWith(at, $from.after(1), grid);
    } else if ($from.depth >= 1) {
      at = $from.after(1);
      tr.insert(at, grid);
    } else {
      at = $from.pos;
      tr.insert(at, grid);
    }
    if (tr.doc.lastChild === tr.doc.nodeAt(at)) {
      tr.insert(at + grid.nodeSize, nodeType(state, 'paragraph').create());
    }
    tr.setSelection(TextSelection.near(tr.doc.resolve(at + 3)));
    dispatch(tr.scrollIntoView());
    return true;
  };
}

/** Lista de comandos de tabela da biblioteca, em um só lugar (importados sob demanda pela barra). */
export {
  addColumnAfter,
  addColumnBefore,
  addRowAfter,
  addRowBefore,
  deleteColumn,
  deleteRow,
  deleteTable,
  goToNextCell,
} from 'prosemirror-tables';

export {
  editQuoteAuthor,
  findListStart,
  inQuote,
  insertRule,
  inTermList,
  setListStart,
  toggleQuote,
  toggleTermList,
  type ListStartInfo,
} from './commands-quote';
