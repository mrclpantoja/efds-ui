/**
 * Diálogos de texto da edição Completa: código-fonte (HTML), Markdown e legenda da tabela. Um só
 * molde: título, uma área de texto rotulada, nota opcional e botões. O texto digitado só volta
 * ao conteúdo pelo esquema do editor (nada é injetado como veio).
 */
import { addButton, addField, createDialogShell, createStack, createTextarea } from './dialogs';

export interface TextDialogApi {
  setValue: (text: string) => void;
  /** Mostra o erro ligado ao campo e devolve o foco a ele. */
  showError: (message: string) => void;
}

export interface TextDialogButton {
  label: string;
  kind?: 'primary' | 'secondary' | 'tertiary';
  /** Recebe o texto atual. Devolver `true` fecha o diálogo. */
  run: (value: string, dialog: TextDialogApi) => boolean | void;
  /** Vai para o lado esquerdo do rodapé. */
  extra?: boolean;
}

export interface TextDialogOptions {
  host: HTMLElement;
  title: string;
  label: string;
  value: string;
  note?: string;
  rows?: number;
  /** Fonte monoespaçada (código). */
  mono?: boolean;
  /** Área de uma linha (legenda). */
  singleLine?: boolean;
  /** Teclado do celular (ex.: `numeric`). */
  inputMode?: string;
  buttons: TextDialogButton[];
  cancelLabel: string;
  /** Campos extras no corpo (ex.: escolher arquivo). */
  extraBody?: (body: HTMLElement, set: (text: string) => void) => void;
  onClose: () => void;
}

export function openTextDialog(o: TextDialogOptions): void {
  const doc = o.host.ownerDocument;
  const shell = createDialogShell(o.host, {
    title: o.title,
    size: o.singleLine ? 'sm' : 'lg',
    onClose: o.onClose,
    backdropClose: o.singleLine === true,
  });
  const stack = createStack(doc);
  shell.body.append(stack);
  let control: HTMLTextAreaElement | HTMLInputElement;
  if (o.singleLine) {
    control = doc.createElement('input');
    control.type = 'text';
    control.className = 'eds-input';
    control.autocomplete = 'off';
  } else {
    control = createTextarea(doc, o.rows ?? 14);
    control.spellcheck = false;
    control.setAttribute('wrap', 'off');
    if (o.mono) control.classList.add('eds-editor-source');
  }
  control.value = o.value;
  if (o.inputMode) control.setAttribute('inputmode', o.inputMode);
  const field = addField(stack, o.label, control, o.note);
  const set = (text: string) => {
    control.value = text;
  };
  o.extraBody?.(stack, set);
  const api: TextDialogApi = {
    setValue: set,
    showError(message) {
      field.show(message);
      control.focus();
    },
  };

  for (const button of o.buttons) {
    const parent = button.extra ? shell.extras : shell.actions;
    addButton(parent, button.label, button.kind ?? 'secondary', () => {
      if (button.run(control.value, api)) shell.close();
    });
  }
  // A ordem "Cancelar, ação principal" fica na direita; Cancelar vai antes das ações.
  const cancel = addButton(shell.actions, o.cancelLabel, 'secondary', () => shell.close());
  shell.actions.prepend(cancel);
  if (o.singleLine) {
    control.addEventListener('keydown', (event: Event) => {
      if (!(event instanceof KeyboardEvent)) return;
      if (event.key !== 'Enter') return;
      event.preventDefault();
      const primary = o.buttons.find((b) => b.kind === 'primary');
      if (primary?.run(control.value, api)) shell.close();
    });
  }
  shell.open(control);
}
