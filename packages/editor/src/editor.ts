import type { Node as PMNode } from 'prosemirror-model';
import { EditorState, NodeSelection } from 'prosemirror-state';
import { EditorView, type NodeView } from 'prosemirror-view';
import {
  applyLink,
  findLink,
  findListStart,
  insertFileLink,
  insertTable,
  inTable,
  removeLink,
  setListStart,
} from './commands';
import {
  findEmbed,
  findFigure,
  insertEmbed,
  insertImage,
  insertTemplateContent,
  insertText,
  replaceDoc,
  setTableCaption,
  currentTableCaption,
  updateEmbed,
  updateImage,
} from './commands-full';
import { openAttachmentDialog } from './attachment-dialog';
import { canAttach, type EditorAttachmentOptions } from './attachments';
import { createCounter, type Counter, type CounterOptions } from './counter';
import { openCharsDialog } from './chars-dialog';
import { createDraft, type Draft } from './draft';
import { createFindPanel, type FindPanel } from './find-panel';
import { docToHtml, htmlToDoc, isDocEmpty } from './html';
import { openEmbedDialog } from './embed-dialog';
import { policyOf, resolveProviders, type EmbedOptions } from './embed';
import { canUpload, type EditorImageOptions } from './images';
import { openImageDialog } from './image-dialog';
import { createLinkDialog, type LinkDialog } from './link-dialog';
import { docToMarkdown, markdownToHtml } from './markdown';
import { fmt, getMessages, type EditorTexts } from './messages';
import { prepareClipboardHtml } from './paste';
import { createPlugins } from './plugins';
import { createTopLayer } from './top-layer';
import { schemaFor, type EditorPreset } from './schema';
import { createAnnouncer } from './status';
import { openTableDialog } from './table-dialog';
import { tableNodeView } from './table-view';
import { openTextDialog } from './text-dialog';
import {
  createToolbar,
  type EditorControl,
  type EditorTemplate,
  type FullToolbar,
  type Toolbar,
} from './toolbar';

export type { EditorPreset } from './schema';

/** Opções que mudam durante a vida do editor (`update`). */
export interface EditorDynamicOptions {
  disabled?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
  required?: boolean;
  placeholder?: string;
  rows?: number;
  /** `id`(s) dos textos de ajuda/erro (`aria-describedby` do conteúdo). */
  describedBy?: string;
}

export interface EditorCoreOptions extends EditorDynamicOptions {
  /** `'basic'` (padrão) ou `'full'` (imagens, mídia, tabela avançada, código, busca, Markdown…). */
  preset?: EditorPreset;
  /** HTML inicial (é limpo pelo esquema). */
  value?: string;
  /** `id` do conteúdo editável. */
  id?: string;
  /** `id` do elemento que nomeia o conteúdo (o `<label>`). */
  labelledBy?: string;
  /** Nome acessível quando não há rótulo. */
  ariaLabel?: string;
  /** Textos (parcial; o resto vem de `configure`/pt-BR). */
  messages?: Partial<EditorTexts>;
  /** Pausa antes de avisar mudança e gravar no campo, em ms (padrão 150). */
  debounce?: number;
  /** Mudança do HTML (com debounce). */
  onChange?: (html: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  /** Edição Completa: envio e tratamento de imagens. Nada é enviado sem `uploadUrl` ou `upload`. */
  images?: EditorImageOptions;
  /**
   * Edição Completa: anexar arquivo (PDF por padrão). Sem `uploadUrl` ou `upload`, o menu não
   * mostra "Anexar arquivo" e nada é enviado.
   */
  attachments?: EditorAttachmentOptions;
  /** Edição Completa: provedores de mídia permitidos. Vazio por padrão (nenhum iframe). */
  embeds?: EmbedOptions;
  /** Edição Completa: trechos de HTML que o usuário insere pelo menu "Modelos". */
  templates?: EditorTemplate[];
  /** Edição Completa: contador de palavras (padrão ligado). `{ live: true }` anuncia a contagem. */
  counter?: boolean | CounterOptions;
  /**
   * Controles que não aparecem na barra (ex.: `['font', 'source']`). Só esconde o botão: o formato
   * continua valendo no texto já escrito, ao colar e nos atalhos (exceto a busca, que devolve o
   * Ctrl+F ao navegador).
   */
  hide?: readonly EditorControl[];
  /**
   * Chave da cópia do texto não salvo, guardada no navegador (`localStorage`) e oferecida ao
   * reabrir. Desligado sem a chave. Use uma por registro e por pessoa (ex.: `u7-materia-12`).
   */
  draft?: string;
}

export interface EditorHandle {
  /** O `.eds-editor` criado. */
  element: HTMLElement;
  /** O elemento editável (`.eds-editor-content`). */
  content: HTMLElement;
  view: EditorView;
  getHTML: () => string;
  /** Troca o conteúdo (limpo pelo esquema) e zera o histórico. Não dispara `onChange`. */
  setHTML: (html: string) => void;
  /** O conteúdo em Markdown (CommonMark + tabelas). */
  getMarkdown: () => string;
  /** Troca o conteúdo por um Markdown (passa pelo esquema). Não dispara `onChange`. */
  setMarkdown: (markdown: string) => void;
  focus: () => void;
  update: (options: EditorDynamicOptions) => void;
  /** Grava na hora o que estiver pendente do debounce. */
  flush: () => void;
  /** O texto atual está salvo no sistema: apaga a cópia de `draft` (sem ela, não faz nada). */
  clearDraft: () => void;
  destroy: () => void;
}

let uid = 0;

/** Espaço reservado da mídia no editor: o iframe só carrega no conteúdo salvo (nada de rede ao editar). */
function embedNodeView(messages: EditorTexts) {
  return (node: PMNode, view: EditorView): NodeView => {
    const doc = view.dom.ownerDocument;
    const dom = doc.createElement('div');
    dom.contentEditable = 'false';
    const label = doc.createElement('span');
    label.className = 'eds-editor-embed-label';
    const paint = (n: PMNode) => {
      dom.className = `eds-prose-embed eds-prose-embed-${n.attrs.ratio as string} eds-editor-embed`;
      let host = '';
      try {
        host = new URL(n.attrs.src as string).hostname;
      } catch {
        host = '';
      }
      label.textContent = `${fmt(messages.embedPlaceholder, { title: n.attrs.title as string })}${host ? ` (${host})` : ''}`;
    };
    paint(node);
    dom.append(label);
    return {
      dom,
      update(next) {
        if (next.type !== node.type) return false;
        paint(next);
        return true;
      },
      ignoreMutation: () => true,
    };
  };
}

/** Quebra de linha entre blocos, só para o código-fonte ficar legível. */
const prettyHtml = (html: string) =>
  html.replace(
    /(<\/(?:p|h[2-4]|ul|ol|li|dl|dt|dd|blockquote|table|thead|tbody|tr|figure|pre|div)>|<hr>)(?=<)/g,
    '$1\n',
  );

function download(doc: Document, filename: string, type: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = doc.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  // O clique já iniciou a leitura; soltar o endereço logo depois é seguro.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/** Monta o editor dentro de `host` (acrescenta `.eds-editor` ao fim dele). */
export function mountEditor(
  host: HTMLElement,
  options: EditorCoreOptions = {},
  place?: { after: HTMLElement; saved?: string },
): EditorHandle {
  const doc = host.ownerDocument;
  const messages = getMessages(options.messages);
  const preset: EditorPreset = options.preset ?? 'basic';
  const isFull = preset === 'full';
  const providers = isFull ? resolveProviders(options.embeds) : [];
  const schema = schemaFor(preset, policyOf(providers));
  const contentId = options.id ?? `eds-editor-content-${++uid}`;
  const state = {
    disabled: options.disabled ?? false,
    readOnly: options.readOnly ?? false,
    invalid: options.invalid ?? false,
    required: options.required ?? false,
    placeholder: options.placeholder ?? '',
    rows: options.rows,
    describedBy: options.describedBy ?? '',
  };

  const root = doc.createElement('div');
  root.className = 'eds-editor';
  root.setAttribute('data-preset', preset);
  const content = doc.createElement('div');
  content.className = 'eds-editor-content eds-prose';
  content.id = contentId;
  const status = doc.createElement('div');
  status.className = 'eds-visually-hidden';
  status.setAttribute('role', 'status');
  const announcer = createAnnouncer(status);

  let toolbar: Toolbar | null = null;
  let linkDialog: LinkDialog | null = null;
  let findPanel: FindPanel | null = null;
  let counter: Counter | null = null;
  let draft: Draft | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let dirty = false;
  let destroyed = false;
  let fullscreen = false;
  const debounceMs = options.debounce ?? 150;

  const editable = () => !state.disabled && !state.readOnly;

  const syncShell = () => {
    const flags: [string, boolean][] = [
      ['data-disabled', state.disabled],
      ['data-readonly', state.readOnly && !state.disabled],
      ['data-invalid', state.invalid],
    ];
    for (const [name, on] of flags) {
      if (on) root.setAttribute(name, '');
      else root.removeAttribute(name);
    }
    if (state.rows && state.rows > 0) root.style.setProperty('--_editor-rows', String(state.rows));
    else root.style.removeProperty('--_editor-rows');
    toolbar?.setDisabled(state.disabled || state.readOnly);
    findPanel?.setEditable(editable());
    if (!editable()) findPanel?.close();
  };

  const emit = () => {
    timer = null;
    if (!dirty) return;
    dirty = false;
    const html = docToHtml(view.state.doc);
    draft?.changed(html);
    options.onChange?.(html);
  };
  const flush = () => {
    if (timer) clearTimeout(timer);
    emit();
  };
  const scheduleChange = () => {
    dirty = true;
    if (timer) clearTimeout(timer);
    timer = setTimeout(emit, debounceMs);
  };

  const openLink = () => {
    if (!editable() || !linkDialog) return;
    const found = findLink(view.state);
    const { from, to } = view.state.selection;
    linkDialog.open({
      href: found?.href ?? '',
      text: found?.text ?? '',
      newTab: found?.newTab ?? false,
      hasLink: found !== null,
      hasSelection: from !== to,
    });
  };

  const attributes = (current: EditorState): Record<string, string> => {
    const attrs: Record<string, string> = {
      id: contentId,
      role: 'textbox',
      'aria-multiline': 'true',
    };
    if (options.labelledBy) attrs['aria-labelledby'] = options.labelledBy;
    else attrs['aria-label'] = options.ariaLabel ?? messages.contentLabel;
    if (state.describedBy) attrs['aria-describedby'] = state.describedBy;
    if (state.invalid) attrs['aria-invalid'] = 'true';
    if (state.required) attrs['aria-required'] = 'true';
    if (state.readOnly) attrs['aria-readonly'] = 'true';
    if (state.disabled) attrs['aria-disabled'] = 'true';
    // O ::before do placeholder é só visual: `aria-placeholder` o expõe à tecnologia assistiva.
    if (state.placeholder) {
      attrs['data-placeholder'] = state.placeholder;
      attrs['aria-placeholder'] = state.placeholder;
    }
    // Somente leitura sem a barra: o conteúdo é a única parada de Tab e precisa de foco para
    // ser lido linha a linha e rolado pelo teclado (2.1.1). Desabilitado não entra na ordem.
    if (state.readOnly && !state.disabled) attrs.tabindex = '0';
    if (isDocEmpty(current.doc)) attrs['data-empty'] = '';
    return attrs;
  };

  // ---- Edição Completa: ações das barras e diálogos --------------------------------------
  const refocus = () => view.focus();
  const say = announcer.say;

  const openImage = (preFile?: File) => {
    if (!editable()) return;
    const found = findFigure(view.state);
    openImageDialog(
      { host: root, messages, images: options.images, onClose: refocus },
      found,
      ({ attrs, caption, layout }) => {
        if (found) updateImage(found.pos, attrs, caption, layout)(view.state, view.dispatch);
        else insertImage(attrs, caption, layout)(view.state, view.dispatch);
        say(found ? messages.imageUpdated : messages.imageInserted);
      },
      preFile,
    );
  };

  const attachable = isFull && canAttach(options.attachments);
  const openAttachment = () => {
    if (!editable() || !attachable) return;
    openAttachmentDialog(
      { host: root, messages, attachments: options.attachments!, onClose: refocus },
      (href, text) => {
        // O envio demora: o editor pode ter sido desabilitado ou destruído no meio.
        if (destroyed || !editable()) return;
        insertFileLink(href, text)(view.state, view.dispatch);
        say(messages.attachmentInserted);
      },
    );
  };

  const openEmbed = () => {
    if (!editable() || providers.length === 0) return;
    const found = findEmbed(view.state);
    openEmbedDialog(
      { host: root, messages, providers, onClose: refocus },
      found?.attrs ?? null,
      (attrs) => {
        if (found) updateEmbed(found.pos, attrs)(view.state, view.dispatch);
        else insertEmbed(attrs)(view.state, view.dispatch);
        say(found ? messages.embedUpdated : messages.embedInserted);
      },
    );
  };

  const openChars = () => {
    if (!editable()) return;
    openCharsDialog({ host: root, messages, onClose: refocus }, (char, name) => {
      insertText(char)(view.state, view.dispatch);
      say(fmt(messages.charInserted, { name }));
    });
  };

  const openSource = () => {
    if (!editable()) return;
    openTextDialog({
      host: root,
      title: messages.sourceTitle,
      label: messages.sourceLabel,
      note: messages.sourceNote,
      value: prettyHtml(docToHtml(view.state.doc)),
      mono: true,
      cancelLabel: messages.dialogCancel,
      onClose: refocus,
      buttons: [
        {
          label: messages.sourceApply,
          kind: 'primary',
          run(value) {
            replaceDoc(htmlToDoc(value, schema))(view.state, view.dispatch);
            say(messages.sourceApplied);
            return true;
          },
        },
      ],
    });
  };

  const openMarkdown = () => {
    if (!editable()) return;
    openTextDialog({
      host: root,
      title: messages.markdownTitle,
      label: messages.markdownLabel,
      note: messages.markdownNote,
      value: docToMarkdown(view.state.doc),
      mono: true,
      cancelLabel: messages.dialogCancel,
      onClose: refocus,
      extraBody(body, set) {
        const input = doc.createElement('input');
        input.type = 'file';
        input.accept = '.md,.markdown,text/markdown,text/plain';
        input.className = 'eds-file';
        input.setAttribute('aria-label', messages.markdownOpen);
        input.addEventListener('change', () => {
          const file = input.files?.[0];
          if (file) void file.text().then(set);
        });
        body.append(input);
      },
      buttons: [
        {
          label: messages.markdownUse,
          kind: 'primary',
          run(value) {
            replaceDoc(htmlToDoc(markdownToHtml(value), schema))(view.state, view.dispatch);
            say(messages.markdownApplied);
            return true;
          },
        },
        {
          label: messages.markdownDownload,
          kind: 'tertiary',
          extra: true,
          run(value) {
            download(doc, 'conteudo.md', 'text/markdown;charset=utf-8', value);
          },
        },
      ],
    });
  };

  const openListStart = () => {
    const found = editable() ? findListStart(view.state) : null;
    if (!found) return;
    openTextDialog({
      host: root,
      title: messages.listStartTitle,
      label: messages.listStartLabel,
      note: found.next === null ? undefined : fmt(messages.listStartHint, { n: found.next }),
      value: String(found.start),
      singleLine: true,
      inputMode: 'numeric',
      cancelLabel: messages.dialogCancel,
      onClose: refocus,
      buttons: [
        {
          label: messages.listStartApply,
          kind: 'primary',
          run(value, dialog) {
            if (!/^\d{1,4}$/.test(value.trim())) {
              dialog.showError(messages.listStartInvalid);
              return false;
            }
            const start = Number(value);
            setListStart(start)(view.state, view.dispatch);
            say(fmt(messages.listStartUpdated, { n: start }));
            return true;
          },
        },
      ],
    });
  };

  const openTable = () => {
    if (!editable() || inTable(view.state)) return;
    openTableDialog({ host: root, messages, onClose: refocus }, (rows, cols) => {
      insertTable(rows, cols)(view.state, view.dispatch);
      say(messages.tableInserted);
    });
  };

  const openTableCaption = () => {
    if (!editable()) return;
    openTextDialog({
      host: root,
      title: messages.tableCaptionTitle,
      label: messages.tableCaptionLabel,
      value: currentTableCaption(view.state) ?? '',
      singleLine: true,
      cancelLabel: messages.dialogCancel,
      onClose: refocus,
      buttons: [
        {
          label: messages.tableCaptionApply,
          kind: 'primary',
          run(value) {
            setTableCaption(value)(view.state, view.dispatch);
            say(messages.captionUpdated);
            return true;
          },
        },
      ],
    });
  };

  const insertTemplate = (template: EditorTemplate): boolean =>
    insertTemplateContent(htmlToDoc(template.html, schema).content)(view.state, view.dispatch);

  /**
   * Tela cheia sem a API Fullscreen: o resto da página fica `inert` (foco e leitor de tela não
   * escapam por trás do editor, WCAG 2.4.3/2.4.11). Guarda quem já era `inert` para não desfazer.
   */
  let inerted: HTMLElement[] = [];
  const releaseBackground = () => {
    for (const el of inerted) el.removeAttribute('inert');
    inerted = [];
  };
  const isolateBackground = () => {
    releaseBackground();
    for (let node: HTMLElement = root; node.parentElement; node = node.parentElement) {
      for (const sibling of Array.from(node.parentElement.children)) {
        if (sibling === node || !(sibling instanceof HTMLElement) || sibling.hasAttribute('inert'))
          continue;
        // Os toasts continuam anunciados e clicáveis por cima da tela cheia.
        if (sibling.classList.contains('eds-toast-region')) continue;
        sibling.setAttribute('inert', '');
        inerted.push(sibling);
      }
    }
  };

  const topLayer = createTopLayer(root);
  const setFullscreen = (on: boolean) => {
    if (fullscreen === on) return;
    fullscreen = on;
    if (on) isolateBackground();
    else releaseBackground();
    if (on) {
      root.setAttribute('data-fullscreen', '');
      doc.documentElement.setAttribute('data-eds-editor-fullscreen', '');
      topLayer.raise();
    } else {
      topLayer.lower();
      root.removeAttribute('data-fullscreen');
      doc.documentElement.removeAttribute('data-eds-editor-fullscreen');
    }
    toolbar?.update(view.state);
    say(on ? messages.fullscreenOn : messages.fullscreenOff);
    if (!on) toolbar?.focusFullscreen();
  };

  const fullActions: FullToolbar | undefined = isFull
    ? {
        hasEmbeds: providers.length > 0,
        templates: options.templates ?? [],
        openImage: () => openImage(),
        hasAttachments: attachable,
        openAttachment,
        openEmbed,
        openChars,
        openFind: () => findPanel?.open('find'),
        openSource,
        openMarkdown,
        openTableCaption,
        insertTemplate,
        toggleFullscreen: () => setFullscreen(!fullscreen),
        isFullscreen: () => fullscreen,
      }
    : undefined;

  const plugins = createPlugins(
    {
      onLink: openLink,
      onToolbar: () => {
        if (!state.disabled && !state.readOnly) toolbar?.focusActive();
      },
      onImage: () => openImage(),
      onImageFiles(files) {
        if (!editable() || !canUpload(options.images)) return false;
        openImage(files[0]);
        return true;
      },
      authorPlaceholder: messages.quoteAuthor,
    },
    schema,
  );

  const initial = htmlToDoc(options.value ?? '', schema);
  const view: EditorView = new EditorView(
    { mount: content },
    {
      state: EditorState.create({ schema, doc: initial, plugins }),
      editable,
      attributes,
      transformPastedHTML: (html) => prepareClipboardHtml(html, { office: isFull }),
      nodeViews: isFull
        ? { table: tableNodeView, embed: embedNodeView(messages) }
        : { table: tableNodeView },
      handleDoubleClickOn(_view, _pos, node, nodePos) {
        if (!editable() || !isFull) return false;
        if (node.type.name === 'image') {
          const figure = findFigureAt(nodePos);
          if (figure !== null) {
            view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, figure)));
            openImage();
            return true;
          }
        } else if (node.type.name === 'embed') {
          view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, nodePos)));
          openEmbed();
          return true;
        }
        return false;
      },
      dispatchTransaction(tr) {
        const next = view.state.apply(tr);
        view.updateState(next);
        toolbar?.update(next);
        if (tr.docChanged) {
          scheduleChange();
          counter?.update(next.doc);
        }
        findPanel?.refresh();
      },
      handleDOMEvents: {
        focus: () => {
          options.onFocus?.();
          return false;
        },
        blur: () => {
          flush();
          options.onBlur?.();
          return false;
        },
      },
    },
  );

  /** Posição do `figure` que contém a imagem em `imagePos`. */
  function findFigureAt(imagePos: number): number | null {
    const $pos = view.state.doc.resolve(imagePos);
    for (let d = $pos.depth; d >= 0; d--) {
      if ($pos.node(d).type.name === 'figure') return $pos.before(d);
    }
    return null;
  }

  toolbar = createToolbar({
    view,
    messages,
    contentId,
    announce: announcer.say,
    openLinkDialog: openLink,
    openListStart,
    openTable,
    full: fullActions,
    hide: options.hide,
  });
  linkDialog = createLinkDialog(root, messages, {
    onApply(href, text, newTab) {
      applyLink(href, text, newTab)(view.state, view.dispatch);
      announcer.say(messages.linkApplied);
      view.focus();
    },
    onRemove() {
      removeLink(view.state, view.dispatch);
      announcer.say(messages.linkRemoved);
      view.focus();
    },
    onClose: () => view.focus(),
  });

  root.prepend(toolbar.el);
  if (isFull) {
    findPanel = createFindPanel(view, messages, () => view.focus());
    toolbar.el.after(findPanel.el);
    const counterOptions: CounterOptions | false =
      options.counter === false
        ? false
        : typeof options.counter === 'object'
          ? options.counter
          : {};
    if (counterOptions) {
      counter = createCounter(doc, messages, counterOptions);
      counter.update(view.state.doc);
    }
  }
  root.append(content);
  if (counter) root.append(counter.el);
  root.append(status);

  // Ctrl+F / Ctrl+H dentro do editor abrem a busca (fora dele, o navegador segue com a dele);
  // Esc sai da tela cheia.
  const onRootKeydown = (event: KeyboardEvent) => {
    if (!isFull || !(event.target instanceof Element)) return;
    const inDialog = event.target.closest('dialog') !== null;
    const mod = event.ctrlKey || event.metaKey;
    if (mod && !event.altKey && !event.shiftKey && !inDialog && editable()) {
      const key = event.key.toLowerCase();
      if ((key === 'f' || key === 'h') && !options.hide?.includes('find')) {
        event.preventDefault();
        findPanel?.open(key === 'f' ? 'find' : 'replace');
        return;
      }
    }
    // Esc no texto ou na barra sai da tela cheia (captura: o ProseMirror usaria o Esc para
    // selecionar o bloco pai). Dentro de um menu aberto, o Esc é só dele.
    const where = event.target.closest('.eds-editor-content, .eds-editor-toolbar');
    if (
      event.key === 'Escape' &&
      fullscreen &&
      where &&
      !event.target.closest('.eds-dropdown, dialog')
    ) {
      event.preventDefault();
      event.stopPropagation();
      setFullscreen(false);
    }
  };
  root.addEventListener('keydown', onRootKeydown, true);

  if (place) place.after.after(root);
  else host.append(root);
  syncShell();
  toolbar.update(view.state);
  toolbar.measure();
  let savedHtml =
    place?.saved === undefined ? undefined : docToHtml(htmlToDoc(place.saved, schema));
  // Só na edição: quem abre desabilitado (carregando os dados) ganha a cópia quando for liberado.
  const syncDraft = () => {
    if (draft) return draft.setEditable(editable());
    if (!options.draft || !editable()) return;
    draft = createDraft({
      key: options.draft,
      root,
      before: content,
      messages,
      html: docToHtml(view.state.doc),
      saved: savedHtml,
      restore(html) {
        replaceDoc(htmlToDoc(html, schema))(view.state, view.dispatch);
        flush();
      },
      sync() {
        if (dirty) draft?.changed(docToHtml(view.state.doc));
      },
      say: announcer.say,
      focus: refocus,
    });
  };
  syncDraft();

  const replaceState = (next: PMNode) => {
    const fresh = EditorState.create({ schema, doc: next, plugins });
    dirty = false;
    if (timer) clearTimeout(timer);
    view.updateState(fresh);
    toolbar?.update(fresh);
    counter?.update(fresh.doc);
    savedHtml = undefined;
    draft?.reset(docToHtml(fresh.doc));
  };

  return {
    element: root,
    content,
    view,
    getHTML: () => docToHtml(view.state.doc),
    setHTML: (html) => replaceState(htmlToDoc(html, schema)),
    getMarkdown: () => docToMarkdown(view.state.doc),
    setMarkdown: (markdown) => replaceState(htmlToDoc(markdownToHtml(markdown), schema)),
    focus: () => view.focus(),
    update(next) {
      Object.assign(
        state,
        Object.fromEntries(Object.entries(next).filter(([, v]) => v !== undefined)),
      );
      syncShell();
      view.setProps({ editable, attributes });
      syncDraft();
    },
    flush,
    clearDraft() {
      flush();
      draft?.clear(docToHtml(view.state.doc));
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      if (timer) clearTimeout(timer);
      releaseBackground();
      topLayer.lower();
      if (fullscreen) doc.documentElement.removeAttribute('data-eds-editor-fullscreen');
      root.removeEventListener('keydown', onRootKeydown, true);
      draft?.destroy();
      announcer.dispose();
      toolbar?.destroy();
      linkDialog?.destroy();
      findPanel?.destroy();
      counter?.destroy();
      view.destroy();
      root.remove();
    },
  };
}
