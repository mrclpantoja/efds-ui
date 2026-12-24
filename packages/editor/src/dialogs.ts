/**
 * Base dos diálogos da edição Completa (Modal do core, `<dialog>` nativo). Cada diálogo é criado
 * ao abrir e removido ao fechar; o foco volta a quem o abriu (`onClose`). Nenhum usa `<form>`:
 * o editor costuma estar dentro de um formulário e formulários não se aninham.
 */

export interface DialogOptions {
  title: string;
  size?: 'sm' | 'md' | 'lg';
  /** Fechou (qualquer motivo): devolve o foco. */
  onClose?: () => void;
  /** Clique no fundo fecha (padrão `true`; use `false` onde perder o trabalho dói). */
  backdropClose?: boolean;
}

export interface DialogShell {
  dialog: HTMLDialogElement;
  body: HTMLElement;
  /** Linha de botões (a direita do rodapé). */
  actions: HTMLElement;
  /** Lado esquerdo do rodapé, para botões secundários. */
  extras: HTMLElement;
  close: () => void;
  /** Abre como modal; o foco vai para `focus` (ou o primeiro campo). */
  open: (focus?: HTMLElement | null) => void;
}

let uid = 0;
export const nextId = (prefix: string) => `${prefix}-${++uid}`;

export function createDialogShell(host: HTMLElement, options: DialogOptions): DialogShell {
  const doc = host.ownerDocument;
  const id = nextId('eds-editor-dialog');
  const dialog = doc.createElement('dialog');
  dialog.className = `eds-modal eds-modal-${options.size ?? 'sm'}`;
  dialog.setAttribute('aria-labelledby', `${id}-title`);
  dialog.innerHTML = `
    <header class="eds-modal-header"><h2 class="eds-modal-title" id="${id}-title"></h2></header>
    <div class="eds-modal-body"></div>
    <footer class="eds-modal-footer">
      <div class="eds-stack eds-stack-row eds-gap-3 eds-stack-wrap" data-part="actions"></div>
    </footer>`;
  dialog.querySelector('.eds-modal-title')!.textContent = options.title;
  const body = dialog.querySelector<HTMLElement>('.eds-modal-body')!;
  const actions = dialog.querySelector<HTMLElement>('[data-part="actions"]')!;
  const extras = doc.createElement('div');
  extras.className = 'eds-stack eds-stack-row eds-gap-3 eds-stack-wrap';
  // Extras primeiro (à esquerda), ações depois.
  actions.before(extras);
  dialog.querySelector('footer')!.classList.add('eds-editor-dialog-footer');

  let closed = false;
  const finish = () => {
    if (closed) return;
    closed = true;
    dialog.remove();
    options.onClose?.();
  };
  const close = () => {
    if (dialog.open && typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
    finish();
  };
  // Esc fecha (nativo); `close` limpa e devolve o foco.
  dialog.addEventListener('close', finish);
  if (options.backdropClose !== false) {
    let downOnBackdrop = false;
    dialog.addEventListener('pointerdown', (event) => {
      downOnBackdrop = event.target === dialog;
    });
    dialog.addEventListener('click', (event) => {
      if (downOnBackdrop && event.target === dialog) close();
      downOnBackdrop = false;
    });
  }
  host.append(dialog);

  return {
    dialog,
    body,
    actions,
    extras,
    close,
    open(focus) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      (focus ?? dialog.querySelector<HTMLElement>('input, textarea, select, button'))?.focus();
    },
  };
}

export type ButtonKind = 'primary' | 'secondary' | 'tertiary';

export function addButton(
  parent: HTMLElement,
  label: string,
  kind: ButtonKind,
  onClick: () => void,
): HTMLButtonElement {
  const b = parent.ownerDocument.createElement('button');
  b.type = 'button';
  b.className = `eds-button eds-button-${kind}`;
  b.textContent = label;
  b.addEventListener('click', onClick);
  parent.append(b);
  return b;
}

export interface FieldParts<T extends HTMLElement> {
  field: HTMLElement;
  control: T;
  error: HTMLParagraphElement;
  show: (message: string) => void;
}

/** Campo do core: rótulo, controle e mensagem de erro (`role="alert"`, ligada por `aria-describedby`). */
export function addField<T extends HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
  parent: HTMLElement,
  label: string,
  control: T,
  hint?: string,
): FieldParts<T> {
  const doc = parent.ownerDocument;
  const id = nextId('eds-editor-field');
  const field = doc.createElement('div');
  field.className = 'eds-field';
  const lab = doc.createElement('label');
  lab.className = 'eds-label';
  lab.htmlFor = id;
  lab.textContent = label;
  control.id = id;
  const error = doc.createElement('p');
  error.className = 'eds-error';
  error.id = `${id}-error`;
  error.setAttribute('role', 'alert');
  error.hidden = true;
  field.append(lab, control);
  if (hint) {
    const help = doc.createElement('p');
    help.className = 'eds-help';
    help.id = `${id}-hint`;
    help.textContent = hint;
    control.setAttribute('aria-describedby', help.id);
    field.append(help);
  }
  field.append(error);
  parent.append(field);
  const base = control.getAttribute('aria-describedby');
  return {
    field,
    control,
    error,
    show(message) {
      error.textContent = message;
      error.hidden = message === '';
      if (message) {
        control.setAttribute('aria-invalid', 'true');
        control.setAttribute('aria-describedby', [base, error.id].filter(Boolean).join(' '));
      } else {
        control.removeAttribute('aria-invalid');
        if (base) control.setAttribute('aria-describedby', base);
        else control.removeAttribute('aria-describedby');
      }
    },
  };
}

export function createInput(doc: Document, type = 'text'): HTMLInputElement {
  const input = doc.createElement('input');
  input.type = type;
  input.className = type === 'file' ? 'eds-file' : 'eds-input';
  input.autocomplete = 'off';
  return input;
}

export function createSelect(
  doc: Document,
  options: readonly (readonly [value: string, text: string])[],
): HTMLSelectElement {
  const select = doc.createElement('select');
  select.className = 'eds-select';
  for (const [value, text] of options) {
    const option = doc.createElement('option');
    option.value = value;
    option.textContent = text;
    select.append(option);
  }
  return select;
}

export function createTextarea(doc: Document, rows = 4): HTMLTextAreaElement {
  const area = doc.createElement('textarea');
  area.className = 'eds-textarea';
  area.rows = rows;
  return area;
}

export function createCheck(
  parent: HTMLElement,
  label: string,
): { label: HTMLLabelElement; input: HTMLInputElement } {
  const doc = parent.ownerDocument;
  const wrap = doc.createElement('label');
  wrap.className = 'eds-check';
  const input = doc.createElement('input');
  input.type = 'checkbox';
  input.className = 'eds-checkbox';
  wrap.append(input, doc.createTextNode(label));
  parent.append(wrap);
  return { label: wrap, input };
}

/** Coluna de campos do diálogo. */
export function createStack(doc: Document): HTMLElement {
  const stack = doc.createElement('div');
  stack.className = 'eds-stack eds-gap-4';
  return stack;
}
