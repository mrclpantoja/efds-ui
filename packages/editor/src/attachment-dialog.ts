/**
 * Diálogo "Anexar arquivo": arquivo, texto do link (padrão: nome sem extensão), andamento do envio,
 * cancelar e erro. Sem `<form>` (o editor costuma estar dentro de um).
 */
import {
  acceptList,
  attachmentMeta,
  attachmentName,
  checkAttachment,
  uploadAttachment,
  type EditorAttachmentOptions,
} from './attachments';
import {
  addButton,
  addField,
  createDialogShell,
  createInput,
  createStack,
  nextId,
} from './dialogs';
import { fmt, type EditorTexts } from './messages';
import { formatBytes, UploadError } from './upload';

export interface AttachmentDialogContext {
  host: HTMLElement;
  messages: EditorTexts;
  attachments: EditorAttachmentOptions;
  /** Fechou: o foco volta ao conteúdo. */
  onClose: () => void;
}

export function openAttachmentDialog(
  ctx: AttachmentDialogContext,
  onInsert: (href: string, text: string) => void,
): void {
  const { host, messages: t, attachments } = ctx;
  const doc = host.ownerDocument;
  const controller = new AbortController();
  const shell = createDialogShell(host, {
    title: t.attachmentDialogTitle,
    // Clique no fundo não derruba um envio em andamento.
    backdropClose: false,
    onClose: () => {
      controller.abort();
      ctx.onClose();
    },
  });
  const stack = createStack(doc);
  shell.body.append(stack);

  const input = createInput(doc, 'file');
  input.accept = acceptList(attachments).join(',');
  const fileField = addField(stack, t.attachmentFile, input);
  const textInput = createInput(doc);
  addField(stack, t.attachmentText, textInput, t.attachmentTextHint);

  const progressId = nextId('eds-editor-progress');
  const progressField = doc.createElement('div');
  progressField.className = 'eds-progress-field';
  progressField.hidden = true;
  const header = doc.createElement('div');
  header.className = 'eds-progress-header';
  const label = doc.createElement('label');
  label.className = 'eds-progress-label';
  label.htmlFor = progressId;
  label.textContent = t.attachmentUploading;
  const value = doc.createElement('span');
  value.className = 'eds-progress-value';
  header.append(label, value);
  const progress = doc.createElement('progress');
  progress.className = 'eds-progress';
  progress.id = progressId;
  progress.max = 100;
  progressField.append(header, progress);

  // O andamento não é anunciado a cada passo: só o começo do envio.
  const status = doc.createElement('p');
  status.className = 'eds-visually-hidden';
  status.setAttribute('role', 'status');
  const failure = doc.createElement('p');
  failure.className = 'eds-error';
  failure.setAttribute('role', 'alert');
  failure.hidden = true;
  stack.append(progressField, status, failure);

  let file: File | null = null;
  let suggested = '';
  input.addEventListener('change', () => {
    file = input.files?.[0] ?? null;
    fileField.show('');
    failure.hidden = true;
    if (!file) return;
    const problem = checkAttachment(file, attachments);
    if (problem) {
      fileField.show(
        problem.kind === 'type'
          ? t.attachmentNotAllowed
          : fmt(t.attachmentTooBig, { size: formatBytes(problem.limit) }),
      );
      input.value = '';
      file = null;
      return;
    }
    // Não apaga o texto que a pessoa escreveu.
    if (textInput.value === suggested) textInput.value = attachmentName(file);
    suggested = attachmentName(file);
  });

  let busy = false;
  const setBusy = (on: boolean) => {
    busy = on;
    input.disabled = on;
    textInput.readOnly = on;
    progressField.hidden = !on;
    if (on) {
      insertButton.setAttribute('aria-busy', 'true');
      insertButton.setAttribute('aria-disabled', 'true');
      progress.removeAttribute('value');
      value.textContent = '';
    } else {
      insertButton.removeAttribute('aria-busy');
      insertButton.removeAttribute('aria-disabled');
    }
    status.textContent = on ? t.attachmentUploading : '';
  };

  const apply = async () => {
    if (busy) return;
    failure.hidden = true;
    if (!file) {
      fileField.show(t.attachmentRequired);
      input.focus();
      return;
    }
    const chosen = file;
    setBusy(true);
    let url: string;
    try {
      ({ url } = await uploadAttachment(chosen, attachments, {
        signal: controller.signal,
        onProgress(percent) {
          progress.value = percent;
          value.textContent = `${percent}%`;
        },
      }));
    } catch (reason) {
      if (controller.signal.aborted) return;
      setBusy(false);
      failure.textContent =
        reason instanceof UploadError ? reason.message : t.attachmentUploadFailed;
      failure.hidden = false;
      return;
    }
    // Cancelado depois de o envio próprio (que pode ignorar o sinal) terminar: não insere.
    if (controller.signal.aborted) return;
    const name = textInput.value.trim() || attachmentName(chosen);
    shell.close();
    onInsert(url, `${name} (${attachmentMeta(chosen)})`);
  };

  shell.dialog.addEventListener('keydown', (event) => {
    if (
      event.key === 'Enter' &&
      event.target instanceof HTMLInputElement &&
      event.target.type === 'text'
    ) {
      event.preventDefault();
      void apply();
    }
  });
  addButton(shell.actions, t.dialogCancel, 'secondary', () => shell.close());
  const insertButton = addButton(shell.actions, t.attachmentApply, 'primary', () => void apply());
  shell.open(input);
}
