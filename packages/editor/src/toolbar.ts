import { bindMenuKeys } from '@efds-ui/behavior/internal';
import { redo, redoDepth, undo, undoDepth } from 'prosemirror-history';
import type { Command, EditorState } from 'prosemirror-state';
import type { EditorView } from 'prosemirror-view';
import {
  addColumnAfter,
  addColumnBefore,
  addRowAfter,
  addRowBefore,
  clearFormat,
  currentAlign,
  currentFont,
  currentList,
  canSetStyle,
  currentStyle,
  deleteColumn,
  deleteRow,
  deleteTable,
  editQuoteAuthor,
  findLink,
  findListStart,
  inQuote,
  insertRule,
  insertTable,
  inTable,
  inTermList,
  isMarkActive,
  setAlign,
  setFont,
  setStyle,
  toggleBold,
  toggleItalic,
  toggleList,
  toggleQuote,
  toggleStrike,
  toggleSubscript,
  toggleSuperscript,
  toggleTermList,
  toggleUnderline,
  type BlockStyle,
} from './commands';
import {
  findColumns,
  findEmbed,
  findFigure,
  insertColumns,
  mergeCells,
  removeColumns,
  setCellAlign,
  splitCell,
  toggleCodeBlock,
  toggleHeaderRow,
} from './commands-full';
import { createIcon, type IconName } from './icons';
import { fmt, type EditorTexts } from './messages';
import type { Align } from './schema';

/** Ações da edição Completa que a barra aciona (o editor as implementa). */
export interface FullToolbar {
  hasEmbeds: boolean;
  templates: EditorTemplate[];
  openImage: () => void;
  openEmbed: () => void;
  openChars: () => void;
  openFind: () => void;
  openSource: () => void;
  openMarkdown: () => void;
  openTableCaption: () => void;
  insertTemplate: (template: EditorTemplate) => void;
  toggleFullscreen: () => void;
  isFullscreen: () => boolean;
}

export interface EditorTemplate {
  title: string;
  /** HTML do trecho; passa pelo esquema do editor ao ser inserido. */
  html: string;
}

export interface ToolbarContext {
  view: EditorView;
  messages: EditorTexts;
  /** `id` do conteúdo (aria-controls da barra). */
  contentId: string;
  announce: (text: string) => void;
  openLinkDialog: () => void;
  openListStart: () => void;
  /** Presente só na edição Completa. */
  full?: FullToolbar;
}

export interface Toolbar {
  el: HTMLElement;
  /** Reflete a seleção/estado do editor na barra. */
  update: (state: EditorState) => void;
  /** Desabilita (ou reabilita) todos os controles. */
  setDisabled: (disabled: boolean) => void;
  /** Foco no controle ativo (parada de Tab). */
  focusActive: () => void;
  destroy: () => void;
}

interface Control {
  el: HTMLButtonElement | HTMLSelectElement;
  /** `false` deixa o controle sem efeito (aria-disabled, ainda focável). */
  available?: (state: EditorState) => boolean;
  /** Estado `aria-pressed` (botões de alternar). */
  pressed?: (state: EditorState) => boolean;
  /** Valor do select. */
  value?: (state: EditorState) => string;
}

let uid = 0;

const SHORTCUT = {
  undo: 'Control+Z',
  redo: 'Control+Y',
  bold: 'Control+B',
  italic: 'Control+I',
  underline: 'Control+U',
  strike: 'Control+Shift+X',
  link: 'Control+K',
  orderedList: 'Control+Shift+7',
  bulletList: 'Control+Shift+8',
  quote: 'Control+Shift+9',
  superscript: 'Control+.',
  subscript: 'Control+,',
} as const;

export function createToolbar(ctx: ToolbarContext): Toolbar {
  const { view, messages: t } = ctx;
  const doc = view.dom.ownerDocument;
  const prefix = `eds-editor-${++uid}`;
  const controls: Control[] = [];
  let disabled = false;
  let pointerOnSelect = false;

  const el = doc.createElement('div');
  el.className = 'eds-editor-toolbar';
  el.setAttribute('role', 'toolbar');
  el.setAttribute('aria-label', t.toolbarLabel);
  el.setAttribute('aria-controls', ctx.contentId);

  const run = (command: Command): boolean => {
    const ok = command(view.state, view.dispatch);
    return ok;
  };

  const group = (label: string): HTMLElement => {
    const g = doc.createElement('div');
    g.className = 'eds-editor-group';
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', label);
    el.append(g);
    return g;
  };

  const separator = () => {
    const s = doc.createElement('span');
    s.className = 'eds-editor-separator';
    s.setAttribute('aria-hidden', 'true');
    el.append(s);
  };

  interface ButtonSpec {
    icon: IconName;
    label: string;
    shortcut?: string;
    command: Command;
    available?: (state: EditorState) => boolean;
    pressed?: (state: EditorState) => boolean;
    announce?: (state: EditorState) => string;
  }

  const button = (parent: HTMLElement, spec: ButtonSpec): HTMLButtonElement => {
    const b = doc.createElement('button');
    b.type = 'button';
    b.className = 'eds-editor-button';
    b.setAttribute('aria-label', spec.label);
    b.title = spec.label;
    if (spec.shortcut) b.setAttribute('aria-keyshortcuts', spec.shortcut);
    if (spec.pressed) b.setAttribute('aria-pressed', 'false');
    b.append(createIcon(spec.icon));
    b.addEventListener('click', () => {
      if (disabled || b.getAttribute('aria-disabled') === 'true') return;
      run(spec.command);
    });
    parent.append(b);
    controls.push({ el: b, available: spec.available, pressed: spec.pressed });
    return b;
  };

  const select = (
    label: string,
    options: [value: string, text: string][],
    value: (state: EditorState) => string,
    apply: (value: string) => void,
    available?: (state: EditorState) => boolean,
  ): HTMLSelectElement => {
    const s = doc.createElement('select');
    s.className = 'eds-editor-select';
    s.setAttribute('aria-label', label);
    for (const [v, text] of options) {
      const o = doc.createElement('option');
      o.value = v;
      o.textContent = text;
      s.append(o);
    }
    s.addEventListener('pointerdown', () => {
      pointerOnSelect = true;
    });
    s.addEventListener('change', () => {
      apply(s.value);
      // O comando pode não valer aqui: o select volta a mostrar o estado real.
      s.value = value(view.state);
      // Com o mouse, o foco volta ao texto; com o teclado, fica no select (Esc volta ao conteúdo).
      if (pointerOnSelect) view.focus();
      pointerOnSelect = false;
    });
    el.append(s);
    controls.push({ el: s, value, available });
    return s;
  };

  // --- Desfazer / Refazer
  const history = group(t.groupHistory);
  button(history, {
    icon: 'undo',
    label: t.undo,
    shortcut: SHORTCUT.undo,
    command: undo,
    available: (s) => undoDepth(s) > 0,
  });
  button(history, {
    icon: 'redo',
    label: t.redo,
    shortcut: SHORTCUT.redo,
    command: redo,
    available: (s) => redoDepth(s) > 0,
  });
  separator();

  // --- Bloco e fonte
  select(
    t.blockStyle,
    [
      ['paragraph', t.paragraph],
      ['h2', t.heading2],
      ['h3', t.heading3],
      ['h4', t.heading4],
      ...(ctx.full ? ([['note', t.note]] as [string, string][]) : []),
    ],
    (s) => currentStyle(s) ?? '',
    (v) => run(setStyle(v as BlockStyle)),
    canSetStyle,
  );
  select(
    t.font,
    [
      ['sans', t.fontSans],
      ['serif', t.fontSerif],
      ['mono', t.fontMono],
    ],
    (s) => currentFont(s) ?? '',
    (v) => run(setFont(v as 'sans' | 'serif' | 'mono')),
  );
  separator();

  // --- Estilo do texto
  const text = group(t.groupText);
  button(text, {
    icon: 'bold',
    label: t.bold,
    shortcut: SHORTCUT.bold,
    command: toggleBold,
    pressed: (s) => isMarkActive(s, 'strong'),
  });
  button(text, {
    icon: 'italic',
    label: t.italic,
    shortcut: SHORTCUT.italic,
    command: toggleItalic,
    pressed: (s) => isMarkActive(s, 'em'),
  });
  button(text, {
    icon: 'underline',
    label: t.underline,
    shortcut: SHORTCUT.underline,
    command: toggleUnderline,
    pressed: (s) => isMarkActive(s, 'underline'),
  });
  button(text, {
    icon: 'strike',
    label: t.strike,
    shortcut: SHORTCUT.strike,
    command: toggleStrike,
    pressed: (s) => isMarkActive(s, 'strike'),
  });
  button(text, {
    icon: 'superscript',
    label: t.superscript,
    shortcut: SHORTCUT.superscript,
    command: toggleSuperscript,
    pressed: (s) => isMarkActive(s, 'superscript'),
  });
  button(text, {
    icon: 'subscript',
    label: t.subscript,
    shortcut: SHORTCUT.subscript,
    command: toggleSubscript,
    pressed: (s) => isMarkActive(s, 'subscript'),
  });
  separator();

  // --- Alinhamento
  const align = group(t.groupAlign);
  const alignments: [Align, IconName, string][] = [
    ['left', 'alignLeft', t.alignLeft],
    ['center', 'alignCenter', t.alignCenter],
    ['right', 'alignRight', t.alignRight],
    ['justify', 'alignJustify', t.alignJustify],
  ];
  for (const [value, icon, label] of alignments) {
    button(align, {
      icon,
      label,
      command: setAlign(value),
      available: (s) => setAlign(value)(s),
      pressed: (s) => currentAlign(s) === value,
    });
  }
  separator();

  // --- Listas
  const lists = group(t.groupLists);
  button(lists, {
    icon: 'bulletList',
    label: t.bulletList,
    shortcut: SHORTCUT.bulletList,
    command: toggleList('bullet'),
    available: (s) => toggleList('bullet')(s),
    pressed: (s) => currentList(s) === 'bullet',
  });
  button(lists, {
    icon: 'orderedList',
    label: t.orderedList,
    shortcut: SHORTCUT.orderedList,
    command: toggleList('ordered'),
    available: (s) => toggleList('ordered')(s),
    pressed: (s) => currentList(s) === 'ordered',
  });
  if (ctx.full) {
    button(lists, {
      icon: 'termList',
      label: t.termList,
      command: toggleTermList,
      available: (s) => toggleTermList(s),
      pressed: inTermList,
    });
  }
  button(lists, {
    icon: 'quote',
    label: t.quote,
    shortcut: SHORTCUT.quote,
    command: toggleQuote,
    available: (s) => toggleQuote(s),
    pressed: inQuote,
  });
  separator();

  // --- Menus (disclosure: popover + popovertarget, como o Dropdown do core)
  interface MenuItemSpec {
    label: string | ((state: EditorState) => string);
    /** Devolve `false` se não fez nada (sem anúncio). */
    run: () => boolean | void;
    done?: string;
    available?: (state: EditorState) => boolean;
    danger?: boolean;
    /** O item abre um diálogo, que cuida do foco; senão o foco volta ao texto. */
    dialog?: boolean;
  }

  interface MenuApi {
    trigger: HTMLButtonElement;
    item: (spec: MenuItemSpec) => void;
    separator: () => void;
    sync: (state: EditorState) => void;
    isOpen: () => boolean;
    close: (refocus: boolean) => void;
    destroy: () => void;
  }

  const supportsPopover = typeof HTMLElement.prototype.showPopover === 'function';
  const menus: MenuApi[] = [];

  const createMenu = (
    parent: HTMLElement,
    name: string,
    label: string,
    icon: IconName,
  ): MenuApi => {
    const menuId = `${prefix}-${name}-menu`;
    const triggerId = `${prefix}-${name}`;
    const trigger = doc.createElement('button');
    trigger.type = 'button';
    trigger.id = triggerId;
    trigger.className = 'eds-editor-button';
    trigger.setAttribute('aria-haspopup', 'menu');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls', menuId);
    trigger.append(createIcon(icon));
    const triggerLabel = doc.createElement('span');
    triggerLabel.textContent = label;
    trigger.append(triggerLabel);
    parent.append(trigger);
    controls.push({ el: trigger });

    const menu = doc.createElement('div');
    menu.id = menuId;
    menu.className = 'eds-dropdown';
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-labelledby', triggerId);
    if (supportsPopover) {
      menu.setAttribute('popover', 'auto');
      trigger.setAttribute('popovertarget', menuId);
    } else {
      menu.hidden = true;
    }
    parent.append(menu);

    const items: { el: HTMLButtonElement; spec: MenuItemSpec }[] = [];
    const labelOf = (spec: MenuItemSpec, state: EditorState) =>
      typeof spec.label === 'function' ? spec.label(state) : spec.label;

    const isOpen = () => (supportsPopover ? menu.matches(':popover-open') : !menu.hidden);
    const enabledItems = () =>
      items.map((i) => i.el).filter((b) => b.getAttribute('aria-disabled') !== 'true');
    const focusFirstItem = () => enabledItems()[0]?.focus();
    function close(refocus: boolean): void {
      if (supportsPopover) {
        if (menu.matches(':popover-open')) menu.hidePopover();
      } else {
        menu.hidden = true;
        trigger.setAttribute('aria-expanded', 'false');
      }
      if (refocus) trigger.focus();
    }
    function sync(state: EditorState): void {
      for (const { el, spec } of items) {
        const text = labelOf(spec, state);
        if (el.textContent !== text) el.textContent = text;
        if (!spec.available || spec.available(state)) el.removeAttribute('aria-disabled');
        else el.setAttribute('aria-disabled', 'true');
      }
    }
    function open(): void {
      sync(view.state);
      if (supportsPopover) {
        if (!menu.matches(':popover-open')) menu.showPopover();
      } else {
        menu.hidden = false;
        trigger.setAttribute('aria-expanded', 'true');
        focusFirstItem();
      }
    }
    // APG Menu Button: com popover, setas/Home/End/digitação e o foco ao abrir vêm do behavior.
    const unbindKeys = supportsPopover ? bindMenuKeys(menu, () => []) : () => undefined;
    let wantLast = false;
    const onToggle = (event: Event) => {
      const opened = (event as ToggleEvent).newState === 'open';
      trigger.setAttribute('aria-expanded', String(opened));
      if (opened) {
        sync(view.state);
        if (!supportsPopover) focusFirstItem();
        else if (wantLast) enabledItems().at(-1)?.focus();
      }
      wantLast = false;
    };
    menu.addEventListener('toggle', onToggle);
    if (!supportsPopover) {
      trigger.addEventListener('click', () => (isOpen() ? close(false) : open()));
    }
    trigger.addEventListener('keydown', (event) => {
      if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && !disabled) {
        event.preventDefault();
        const down = event.key === 'ArrowDown';
        wantLast = !down;
        if (isOpen()) (down ? enabledItems()[0] : enabledItems().at(-1))?.focus();
        // Pelo `popovertarget` (clique) o menu ganha a âncora implícita; `showPopover()` sem o
        // gatilho o deixaria solto no canto da janela.
        else if (supportsPopover) trigger.click();
        else open();
      }
    });
    // Tab (ou clique) para fora do menu o fecha.
    menu.addEventListener('focusout', (event) => {
      const next = event.relatedTarget as Node | null;
      if (next && !menu.contains(next) && next !== trigger) close(false);
    });
    menu.addEventListener('keydown', (event) => {
      const enabled = enabledItems();
      const index = enabled.indexOf(doc.activeElement as HTMLButtonElement);
      if (supportsPopover && event.key !== 'Escape') return;
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        enabled[(index + 1) % enabled.length]?.focus();
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        enabled[(index - 1 + enabled.length) % enabled.length]?.focus();
      } else if (event.key === 'Home') {
        event.preventDefault();
        enabled[0]?.focus();
      } else if (event.key === 'End') {
        event.preventDefault();
        enabled[enabled.length - 1]?.focus();
      } else if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        close(true);
      }
    });

    const api: MenuApi = {
      trigger,
      item(spec) {
        const el = doc.createElement('button');
        el.type = 'button';
        el.setAttribute('role', 'menuitem');
        el.tabIndex = -1;
        el.className = spec.danger
          ? 'eds-dropdown-item eds-dropdown-item-danger'
          : 'eds-dropdown-item';
        el.textContent = labelOf(spec, view.state);
        el.addEventListener('click', () => {
          if (el.getAttribute('aria-disabled') === 'true') return;
          close(false);
          const ok = spec.run();
          if (spec.done && ok !== false) ctx.announce(spec.done);
          if (!spec.dialog) view.focus();
        });
        menu.append(el);
        items.push({ el, spec });
      },
      separator() {
        const hr = doc.createElement('hr');
        hr.className = 'eds-dropdown-separator';
        menu.append(hr);
      },
      sync,
      isOpen,
      close,
      destroy: () => {
        unbindKeys();
        menu.removeEventListener('toggle', onToggle);
      },
    };
    menus.push(api);
    return api;
  };

  /** Item que roda um comando do editor. */
  const command = (
    label: MenuItemSpec['label'],
    cmd: Command,
    done: string,
    available?: (s: EditorState) => boolean,
    danger = false,
  ): MenuItemSpec => ({ label, run: () => run(cmd), done, available, danger });

  const closeMenus = () => {
    for (const m of menus) m.close(false);
  };

  // --- Inserir: link, menu Inserir, tabela, [modelos], limpar formatação
  const insert = group(t.groupInsert);
  button(insert, {
    icon: 'link',
    label: t.link,
    shortcut: SHORTCUT.link,
    command: () => {
      ctx.openLinkDialog();
      return true;
    },
    pressed: (s) => findLink(s) !== null,
  });

  const full = ctx.full;
  const more = createMenu(insert, 'insert', t.insertMenu, 'plus');
  if (full) {
    more.item({
      label: (s) => (findFigure(s) ? t.imageEdit : t.image),
      run: () => full.openImage(),
      dialog: true,
    });
    if (full.hasEmbeds) {
      more.item({
        label: (s) => (findEmbed(s) ? t.embedEdit : t.embed),
        run: () => full.openEmbed(),
        dialog: true,
      });
    }
    more.separator();
  }
  more.item(command(t.rule, insertRule, t.ruleInserted, (s) => insertRule(s)));
  more.item(command(t.quoteAuthor, editQuoteAuthor, t.quoteAuthorHint, inQuote));
  more.item({
    label: t.listStart,
    run: () => ctx.openListStart(),
    available: (s) => findListStart(s) !== null,
    dialog: true,
  });
  if (full) {
    more.separator();
    more.item(command(t.codeBlock, toggleCodeBlock, '', (s) => !inTable(s)));
    more.item(
      command(
        t.columns2,
        insertColumns(2),
        t.columnsInserted,
        (s) => !inTable(s) && !findColumns(s),
      ),
    );
    more.item(
      command(
        t.columns3,
        insertColumns(3),
        t.columnsInserted,
        (s) => !inTable(s) && !findColumns(s),
      ),
    );
    more.item(
      command(t.columnsRemove, removeColumns, t.columnsRemoved, (s) => findColumns(s) !== null),
    );
    more.separator();
    more.item({ label: t.specialChars, run: () => full.openChars(), dialog: true });
  }

  // Menu da tabela.
  const tableMenu = createMenu(insert, 'table', t.table, 'table');
  const outside = (s: EditorState) => !inTable(s);
  const inside = (s: EditorState) => inTable(s);
  tableMenu.item(command(t.tableInsert, insertTable(3, 3), t.tableInserted, outside));
  tableMenu.separator();
  tableMenu.item(command(t.tableRowBefore, addRowBefore, t.rowInserted, inside));
  tableMenu.item(command(t.tableRowAfter, addRowAfter, t.rowInserted, inside));
  tableMenu.item(command(t.tableColBefore, addColumnBefore, t.colInserted, inside));
  tableMenu.item(command(t.tableColAfter, addColumnAfter, t.colInserted, inside));
  tableMenu.separator();
  tableMenu.item(command(t.tableDeleteRow, deleteRow, t.rowDeleted, inside));
  tableMenu.item(command(t.tableDeleteCol, deleteColumn, t.colDeleted, inside));
  if (full) {
    tableMenu.separator();
    tableMenu.item(command(t.tableMerge, mergeCells, t.cellsMerged, (s) => mergeCells(s)));
    tableMenu.item(command(t.tableSplit, splitCell, t.cellSplit, (s) => splitCell(s)));
    tableMenu.item(command(t.tableHeaderRow, toggleHeaderRow, t.headerToggled, inside));
    tableMenu.separator();
    tableMenu.item(command(t.tableAlignLeft, setCellAlign('left'), '', inside));
    tableMenu.item(command(t.tableAlignCenter, setCellAlign('center'), '', inside));
    tableMenu.item(command(t.tableAlignRight, setCellAlign('right'), '', inside));
    tableMenu.item({
      label: t.tableCaption,
      run: () => full.openTableCaption(),
      available: inside,
      dialog: true,
    });
    tableMenu.separator();
  }
  tableMenu.item(command(t.tableDelete, deleteTable, t.tableDeleted, inside, true));

  if (full && full.templates.length > 0) {
    const templates = createMenu(insert, 'templates', t.templates, 'template');
    for (const template of full.templates) {
      templates.item({
        label: template.title,
        run: () => full.insertTemplate(template),
        done: fmt(t.templateInserted, { title: template.title }),
      });
    }
  }

  button(insert, { icon: 'clearFormat', label: t.clearFormat, command: clearFormat });
  // O anúncio de "formatação removida" é feito aqui, onde o botão é conhecido.
  controls[controls.length - 1]?.el.addEventListener('click', () => ctx.announce(t.formatCleared));

  // --- Ferramentas (edição Completa): busca, código-fonte, Markdown, tela cheia
  let fullscreenButton: HTMLButtonElement | null = null;
  if (full) {
    separator();
    const tools = group(t.groupTools);
    button(tools, {
      icon: 'find',
      label: t.find,
      shortcut: 'Control+F',
      command: () => {
        full.openFind();
        return true;
      },
    });
    button(tools, {
      icon: 'source',
      label: t.source,
      command: () => {
        full.openSource();
        return true;
      },
    });
    button(tools, {
      icon: 'markdown',
      label: t.markdown,
      command: () => {
        full.openMarkdown();
        return true;
      },
    });
    fullscreenButton = button(tools, {
      icon: 'fullscreen',
      label: t.fullscreen,
      command: () => {
        full.toggleFullscreen();
        return true;
      },
      pressed: () => full.isFullscreen(),
    });
    fullscreenButton.setAttribute('data-part', 'fullscreen');
  }

  // --- Tabindex móvel (APG Toolbar): uma parada de Tab
  let active = 0;
  const focusable = () => controls.filter((c) => !c.el.disabled);
  const syncTabindex = () => {
    const list = focusable();
    const current = list[active] ?? list[0];
    for (const c of controls) c.el.tabIndex = c === current ? 0 : -1;
  };
  const moveTo = (index: number) => {
    const list = focusable();
    if (list.length === 0) return;
    active = (index + list.length) % list.length;
    syncTabindex();
    list[active]?.el.focus();
  };
  el.addEventListener('focusin', (event) => {
    const index = focusable().findIndex((c) => c.el === event.target);
    if (index >= 0 && index !== active) {
      active = index;
      syncTabindex();
    }
  });
  el.addEventListener('keydown', (event) => {
    if (event.target instanceof Element && event.target.closest('.eds-dropdown')) return;
    const index = focusable().findIndex((c) => c.el === event.target);
    if (index < 0) return;
    switch (event.key) {
      case 'ArrowRight':
        event.preventDefault();
        moveTo(index + 1);
        break;
      case 'ArrowLeft':
        event.preventDefault();
        moveTo(index - 1);
        break;
      case 'Home':
        event.preventDefault();
        moveTo(0);
        break;
      case 'End':
        event.preventDefault();
        moveTo(focusable().length - 1);
        break;
      case 'Escape':
        event.preventDefault();
        view.focus();
        break;
      default:
    }
  });
  // O botão não rouba o foco do texto no clique do mouse (a seleção continua visível).
  el.addEventListener('mousedown', (event) => {
    const target = event.target as Element;
    if (target.closest('select') || target.closest('.eds-dropdown')) return;
    if (target.closest('button')) event.preventDefault();
  });

  const update = (state: EditorState): void => {
    for (const c of controls) {
      if (c.el instanceof HTMLSelectElement) {
        if (c.value) c.el.value = c.value(state);
      }
      if (c.available) {
        if (c.available(state)) c.el.removeAttribute('aria-disabled');
        else c.el.setAttribute('aria-disabled', 'true');
      }
      if (c.pressed) c.el.setAttribute('aria-pressed', String(c.pressed(state)));
    }
    for (const m of menus) if (m.isOpen()) m.sync(state);
    if (fullscreenButton && full) {
      // Rótulo fixo + aria-pressed (APG Toggle Button); só o ícone muda.
      fullscreenButton.replaceChildren(
        createIcon(full.isFullscreen() ? 'fullscreenExit' : 'fullscreen'),
      );
    }
  };

  const setDisabled = (value: boolean): void => {
    disabled = value;
    for (const c of controls) c.el.disabled = value;
    if (value) closeMenus();
    syncTabindex();
  };

  syncTabindex();
  update(view.state);

  return {
    el,
    update,
    setDisabled,
    focusActive() {
      const list = focusable();
      (list[active] ?? list[0])?.el.focus();
    },
    destroy() {
      for (const m of menus) m.destroy();
    },
  };
}
