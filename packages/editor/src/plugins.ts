import { baseKeymap, chainCommands, exitCode } from 'prosemirror-commands';
import { dropCursor } from 'prosemirror-dropcursor';
import { gapCursor } from 'prosemirror-gapcursor';
import { history, redo, undo } from 'prosemirror-history';
import {
  InputRule,
  inputRules,
  textblockTypeInputRule,
  undoInputRule,
  wrappingInputRule,
} from 'prosemirror-inputrules';
import { keymap } from 'prosemirror-keymap';
import { Plugin, TextSelection, type Command } from 'prosemirror-state';
import { Decoration, DecorationSet } from 'prosemirror-view';
import { goToNextCell, tableEditing } from 'prosemirror-tables';
import { splitListItem } from 'prosemirror-schema-list';
import type { Schema } from 'prosemirror-model';
import { findPlugin } from './find';
import { findFigure } from './commands-full';
import {
  setBlock,
  toggleBold,
  toggleItalic,
  toggleList,
  toggleQuote,
  toggleStrike,
  toggleSubscript,
  toggleSuperscript,
  toggleUnderline,
} from './commands';
import { quoteEnter, termBackspace, termEnter, termForwardDelete } from './commands-quote';

export interface PluginHooks {
  /** Ctrl/Cmd+K: abre o diálogo de link. */
  onLink: () => void;
  /** Alt+F10: leva o foco à barra. */
  onToolbar: () => void;
  /** Edição Completa: Enter numa imagem selecionada abre as propriedades. */
  onImage?: () => void;
  /** Edição Completa: imagens colocadas por colar ou arrastar. Devolve `true` se tratou. */
  onImageFiles?: (files: File[]) => boolean;
  /** Texto da linha do autor da citação enquanto está vazia. */
  authorPlaceholder?: string;
}

function inputRulesPlugin(schema: Schema): Plugin {
  const { heading, bullet_list, ordered_list, blockquote, code_block } = schema.nodes;
  const rules: InputRule[] = [
    wrappingInputRule(/^\s*([-*])\s$/, bullet_list!),
    // "3. " começa a lista no 3. Até dois dígitos: "2026. " no começo da frase é só texto.
    wrappingInputRule(
      /^(\d{1,2})\.\s$/,
      ordered_list!,
      (match) => ({ start: Number(match[1]) }),
      (match, node) => node.childCount + (node.attrs.start as number) === Number(match[1]),
    ),
    wrappingInputRule(/^>\s$/, blockquote!),
    ruleInputRule(),
    textblockTypeInputRule(/^#{2}\s$/, heading!, { level: 2 }),
    textblockTypeInputRule(/^#{3}\s$/, heading!, { level: 3 }),
    textblockTypeInputRule(/^#{4}\s$/, heading!, { level: 4 }),
  ];
  // Três crases e espaço (ou Enter pelo menu): bloco de código, só na edição Completa.
  if (code_block) rules.push(textblockTypeInputRule(/^```$/, code_block));
  return inputRules({ rules });
}

/** Três hifens num parágrafo vazio viram a linha divisória. */
function ruleInputRule(): InputRule {
  return new InputRule(/^---$/, (state, _match, start, end) => {
    const { horizontal_rule, paragraph } = state.schema.nodes;
    const $start = state.doc.resolve(start);
    const block = $start.parent;
    if (block.type !== paragraph || $start.end() !== end) return null;
    const index = $start.index(-1);
    const rule = horizontal_rule!.create();
    if (!$start.node(-1).canReplaceWith(index, index + 1, rule.type)) return null;
    const at = $start.before();
    const tr = state.tr.replaceWith(at, $start.after(), [rule, paragraph.create()]);
    return tr.setSelection(TextSelection.create(tr.doc, at + rule.nodeSize + 1));
  });
}

const insertBreak: Command = chainCommands(exitCode, (state, dispatch) => {
  if (dispatch) {
    dispatch(
      state.tr.replaceSelectionWith(state.schema.nodes.hard_break!.create()).scrollIntoView(),
    );
  }
  return true;
});

/** Plugins do editor: histórico, atalhos, regras de entrada, tabelas, cursores e colar limpo. */
export function createPlugins(hooks: PluginHooks, schema: Schema): Plugin[] {
  const { list_item } = schema.nodes;
  const full = schema.nodes.figure !== undefined;
  return [
    history(),
    inputRulesPlugin(schema),
    keymap({
      Backspace: chainCommands(undoInputRule, termBackspace),
      Delete: termForwardDelete,
      'Mod-z': undo,
      'Mod-y': redo,
      'Shift-Mod-z': redo,
      'Mod-b': toggleBold,
      'Mod-i': toggleItalic,
      'Mod-u': toggleUnderline,
      'Mod-Shift-x': toggleStrike,
      'Mod-.': toggleSuperscript,
      'Mod-,': toggleSubscript,
      'Mod-k': () => {
        hooks.onLink();
        return true;
      },
      'Mod-Alt-0': setBlock('paragraph'),
      'Mod-Alt-2': setBlock('h2'),
      'Mod-Alt-3': setBlock('h3'),
      'Mod-Alt-4': setBlock('h4'),
      'Mod-Shift-7': toggleList('ordered'),
      'Mod-Shift-8': toggleList('bullet'),
      'Mod-Shift-9': toggleQuote,
      'Alt-F10': () => {
        hooks.onToolbar();
        return true;
      },
      'Shift-Enter': insertBreak,
      Enter: chainCommands(
        (state) => {
          if (!hooks.onImage || !findFigure(state)) return false;
          hooks.onImage();
          return true;
        },
        quoteEnter,
        termEnter,
        splitListItem(list_item!),
      ),
      // Tab navega as células dentro da tabela; fora dela o Tab sai do editor (não é capturado).
      Tab: goToNextCell(1),
      'Shift-Tab': goToNextCell(-1),
    }),
    keymap(baseKeymap),
    dropCursor({ color: 'currentColor', width: 2 }),
    gapCursor(),
    tableEditing(),
    authorPlaceholderPlugin(hooks.authorPlaceholder),
    ...(full ? [findPlugin(), imageFilesPlugin(hooks)] : []),
  ];
}

/** Identifica a linha do autor vazia (só na tela: não entra no HTML salvo). */
function authorPlaceholderPlugin(text = ''): Plugin {
  return new Plugin({
    props: {
      decorations(state) {
        const found: Decoration[] = [];
        state.doc.descendants((node, pos) => {
          if (node.type.name === 'quote_author' && node.content.size === 0) {
            found.push(Decoration.node(pos, pos + node.nodeSize, { 'data-placeholder': text }));
          }
          return !node.isTextblock;
        });
        return DecorationSet.create(state.doc, found);
      },
    },
  });
}

/** Arquivos de imagem colados ou soltos no texto (só atua se o autor configurou o envio). */
function imageFilesPlugin(hooks: PluginHooks): Plugin {
  const images = (files: FileList | null | undefined): File[] =>
    Array.from(files ?? []).filter((file) => file.type.startsWith('image/'));
  return new Plugin({
    props: {
      handlePaste(_view, event) {
        const files = images(event.clipboardData?.files);
        if (files.length === 0 || !hooks.onImageFiles) return false;
        const handled = hooks.onImageFiles(files);
        if (handled) event.preventDefault();
        return handled;
      },
      handleDrop(_view, event) {
        const files = images(event.dataTransfer?.files);
        if (files.length === 0 || !hooks.onImageFiles) return false;
        const handled = hooks.onImageFiles(files);
        if (handled) event.preventDefault();
        return handled;
      },
    },
  });
}
