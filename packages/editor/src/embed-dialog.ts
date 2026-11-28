/** Diálogo da mídia incorporada: só endereços dos provedores que o autor liberou. */
import type { EmbedAttrs } from './commands-full';
import { addButton, addField, createDialogShell, createInput, createStack } from './dialogs';
import { resolveEmbed, type EmbedProvider } from './embed';
import { fmt, type EditorTexts } from './messages';
import { EMBED_RATIOS, type EmbedRatio } from './schema';

export interface EmbedDialogContext {
  host: HTMLElement;
  messages: EditorTexts;
  providers: readonly EmbedProvider[];
  onClose: () => void;
}

const RATIO_LABEL: Record<EmbedRatio, string> = { '16x9': '16:9', '4x3': '4:3', '1x1': '1:1' };

export function openEmbedDialog(
  ctx: EmbedDialogContext,
  initial: EmbedAttrs | null,
  onApply: (attrs: EmbedAttrs) => void,
): void {
  const { host, messages: t, providers } = ctx;
  const doc = host.ownerDocument;
  const names = providers.map((p) => p.name).join(', ');
  const shell = createDialogShell(host, {
    title: t.embedDialogTitle,
    size: 'md',
    onClose: ctx.onClose,
  });
  const stack = createStack(doc);
  shell.body.append(stack);

  const urlInput = createInput(doc);
  urlInput.inputMode = 'url';
  urlInput.autocapitalize = 'off';
  urlInput.spellcheck = false;
  urlInput.value = initial?.src ?? '';
  const urlField = addField(stack, t.embedUrl, urlInput, fmt(t.embedProviders, { names }));
  const titleInput = createInput(doc);
  titleInput.value = initial?.title ?? '';
  const titleField = addField(stack, t.embedTitle, titleInput);
  const ratioSelect = doc.createElement('select');
  ratioSelect.className = 'eds-select';
  for (const ratio of EMBED_RATIOS) {
    const option = doc.createElement('option');
    option.value = ratio;
    option.textContent = RATIO_LABEL[ratio];
    ratioSelect.append(option);
  }
  ratioSelect.value = initial?.ratio ?? '16x9';
  addField(stack, t.embedRatio, ratioSelect);

  const apply = () => {
    urlField.show('');
    titleField.show('');
    const raw = urlInput.value.trim();
    if (raw === '') {
      urlField.show(t.embedUrlRequired);
      urlInput.focus();
      return;
    }
    const resolved = resolveEmbed(raw, providers);
    if (!resolved) {
      urlField.show(fmt(t.embedNotAllowed, { names }));
      urlInput.focus();
      return;
    }
    const title = titleInput.value.trim();
    if (title === '') {
      titleField.show(t.embedTitleRequired);
      titleInput.focus();
      return;
    }
    shell.close();
    onApply({ src: resolved.src, title, ratio: ratioSelect.value as EmbedRatio });
  };
  shell.dialog.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && event.target instanceof HTMLInputElement) {
      event.preventDefault();
      apply();
    }
  });
  addButton(shell.actions, t.dialogCancel, 'secondary', () => shell.close());
  addButton(shell.actions, t.embedApply, 'primary', apply);
  shell.open(urlInput);
}
