/**
 * Diálogo da imagem: endereço (ou arquivo, quando o autor configurou o envio), texto alternativo
 * obrigatório (ou marca de decorativa), legenda, tamanho, posição e, em "Avançado", `srcset` e
 * `sizes`. O arquivo pode ser cortado antes do envio. Sem `<form>` (o editor costuma estar dentro de um).
 */
import {
  addButton,
  addField,
  createCheck,
  createDialogShell,
  createInput,
  createSelect,
  createStack,
  nextId,
  type FieldParts,
} from './dialogs';
import { safeImageSrc, normalizeSrcset } from './embed';
import type { FigureInfo, FigureLayout, ImageAttrs } from './commands-full';
import {
  acceptedTypes,
  canUpload,
  checkFile,
  formatBytes,
  prepareFile,
  srcsetFor,
  uploadImage,
  type EditorImageOptions,
} from './images';
import { openCropDialog } from './crop-dialog';
import { UploadError } from './upload';
import { fmt, type EditorTexts } from './messages';

export interface ImageDialogContext {
  host: HTMLElement;
  messages: EditorTexts;
  images?: EditorImageOptions;
  /** Fechou: o foco volta ao conteúdo. */
  onClose: () => void;
}

export interface ImageDialogResult {
  attrs: ImageAttrs;
  caption: string | null;
  layout: FigureLayout;
}

/** Abre o diálogo. `initial` presente = edição de uma imagem existente. */
export function openImageDialog(
  ctx: ImageDialogContext,
  initial: FigureInfo | null,
  onApply: (result: ImageDialogResult) => void,
  /** Arquivo já escolhido (colado ou solto no texto). */
  preFile?: File,
): void {
  const { host, messages: t, images } = ctx;
  const doc = host.ownerDocument;
  const shell = createDialogShell(host, {
    title: t.imageDialogTitle,
    size: 'md',
    onClose: ctx.onClose,
  });
  const stack = createStack(doc);
  shell.body.append(stack);

  let file: File | null = null;
  let fileField: FieldParts<HTMLInputElement> | null = null;
  let cropButton: HTMLButtonElement | null = null;

  if (canUpload(images)) {
    const input = createInput(doc, 'file');
    input.accept = acceptedTypes(images).join(',');
    fileField = addField(stack, t.imageFile, input);
    cropButton = addButton(fileField.field, t.imageCrop, 'tertiary', () => void crop());
    cropButton.disabled = true;
    input.addEventListener('change', () => {
      file = input.files?.[0] ?? null;
      fileField?.show('');
      cropButton!.disabled = file === null;
      urlField.control.disabled = file !== null;
      if (file) {
        const problem = checkFile(file, images);
        if (problem) {
          fileField?.show(
            problem.kind === 'type'
              ? t.imageNotAllowed
              : fmt(t.imageTooBig, { size: formatBytes(problem.limit) }),
          );
          input.value = '';
          file = null;
          cropButton!.disabled = true;
          urlField.control.disabled = false;
        }
      }
    });
  }

  const urlInput = createInput(doc, 'text');
  urlInput.inputMode = 'url';
  urlInput.autocapitalize = 'off';
  urlInput.spellcheck = false;
  const urlField = addField(stack, t.imageUrl, urlInput);
  urlInput.value = initial?.attrs.src ?? '';
  if (preFile && fileField && cropButton) {
    const problem = checkFile(preFile, images);
    if (problem) {
      fileField.show(
        problem.kind === 'type'
          ? t.imageNotAllowed
          : fmt(t.imageTooBig, { size: formatBytes(problem.limit) }),
      );
    } else {
      file = preFile;
      cropButton.disabled = false;
      urlInput.disabled = true;
      const label = fileField.field.querySelector('label');
      if (label) label.textContent = `${t.imageFile}: ${preFile.name}`;
    }
  }

  const altInput = createInput(doc);
  const altField = addField(stack, t.imageAlt, altInput);
  altInput.value = initial?.attrs.alt ?? '';
  const decorative = createCheck(stack, t.imageDecorative);
  decorative.input.checked = initial !== null && initial.attrs.alt === '';
  const syncDecorative = () => {
    altInput.disabled = decorative.input.checked;
    if (decorative.input.checked) {
      altInput.value = '';
      altField.show('');
    }
  };
  decorative.input.addEventListener('change', syncDecorative);
  syncDecorative();

  const captionInput = createInput(doc);
  addField(stack, t.imageCaption, captionInput);
  captionInput.value = initial?.caption ?? '';

  const sizeField = addField(
    stack,
    t.imageSize,
    createSelect(doc, [
      ['full', t.imageSizeFull],
      ['md', t.imageSizeMd],
      ['sm', t.imageSizeSm],
    ]),
    t.imageSizeHint,
  );
  sizeField.control.value = initial?.layout.size ?? 'full';
  const positionField = addField(
    stack,
    t.imagePosition,
    createSelect(doc, [
      ['center', t.imagePositionCenter],
      ['left', t.imagePositionLeft],
      ['right', t.imagePositionRight],
    ]),
  );
  positionField.control.value = initial?.layout.position ?? 'center';
  // Na largura total não há posição a escolher.
  const syncPosition = () => {
    positionField.field.hidden = sizeField.control.value === 'full';
  };
  sizeField.control.addEventListener('change', syncPosition);
  syncPosition();

  const details = doc.createElement('details');
  const summary = doc.createElement('summary');
  summary.textContent = t.imageAdvanced;
  const advanced = createStack(doc);
  details.append(summary, advanced);
  const srcsetInput = createInput(doc);
  addField(advanced, t.imageSrcset, srcsetInput);
  srcsetInput.value = initial?.attrs.srcset ?? '';
  const sizesInput = createInput(doc);
  addField(advanced, t.imageSizes, sizesInput);
  sizesInput.value = initial?.attrs.sizes ?? '';
  stack.append(details);

  const status = doc.createElement('p');
  status.className = 'eds-text-small';
  status.id = nextId('eds-editor-image-status');
  status.setAttribute('role', 'status');
  const failure = doc.createElement('p');
  failure.className = 'eds-error';
  failure.setAttribute('role', 'alert');
  failure.hidden = true;
  stack.append(status, failure);

  async function crop(): Promise<void> {
    if (!file) return;
    const cropped = await openCropDialog(host, t, file, images);
    if (cropped) {
      file = cropped;
      const label = fileField?.field.querySelector('label');
      if (label) label.textContent = `${t.imageFile}: ${cropped.name}`;
    }
  }

  let busy = false;
  const apply = async () => {
    if (busy) return;
    failure.hidden = true;
    for (const f of [urlField, altField]) f.show('');
    const decorativeImage = decorative.input.checked;
    const alt = decorativeImage ? '' : altInput.value.trim();
    if (!decorativeImage && alt === '') {
      altField.show(t.imageAltRequired);
      altInput.focus();
      return;
    }
    let src: string | null = null;
    let uploaded: { srcset?: string; width?: number; height?: number } = {};
    if (file) {
      busy = true;
      shell.dialog.setAttribute('aria-busy', 'true');
      applyButton.setAttribute('aria-busy', 'true');
      status.textContent = t.imageUploading;
      try {
        const ready = await prepareFile(file, images);
        const result = await uploadImage(ready, images!);
        src = result.src;
        uploaded = result;
      } catch (reason) {
        failure.textContent = reason instanceof UploadError ? reason.message : t.imageUploadFailed;
        failure.hidden = false;
        return;
      } finally {
        busy = false;
        status.textContent = '';
        shell.dialog.removeAttribute('aria-busy');
        applyButton.removeAttribute('aria-busy');
      }
    } else {
      const raw = urlInput.value.trim();
      if (raw === '') {
        urlField.show(t.imageSourceRequired);
        urlInput.focus();
        return;
      }
      src = safeImageSrc(raw);
      if (src === null) {
        urlField.show(t.imageSourceInvalid);
        urlInput.focus();
        return;
      }
    }
    const manual = normalizeSrcset(srcsetInput.value);
    const srcset = manual ?? normalizeSrcset(uploaded.srcset) ?? srcsetFor(src, images);
    const sizes = sizesInput.value.trim() || (srcset ? (images?.sizes ?? null) : null);
    shell.close();
    onApply({
      attrs: {
        src,
        alt,
        srcset,
        sizes: srcset ? sizes : null,
        width: uploaded.width ?? initial?.attrs.width ?? null,
        height: uploaded.height ?? initial?.attrs.height ?? null,
      },
      caption: captionInput.value.trim() || null,
      layout:
        sizeField.control.value === 'full'
          ? { size: 'full', position: 'center' }
          : ({
              size: sizeField.control.value,
              position: positionField.control.value,
            } as FigureLayout),
    });
  };

  const onEnter = (event: KeyboardEvent) => {
    if (
      event.key === 'Enter' &&
      event.target instanceof HTMLInputElement &&
      event.target.type === 'text'
    ) {
      event.preventDefault();
      void apply();
    }
  };
  shell.dialog.addEventListener('keydown', onEnter);
  addButton(shell.actions, t.dialogCancel, 'secondary', () => shell.close());
  const applyButton = addButton(shell.actions, t.imageApply, 'primary', () => void apply());
  shell.open(fileField ? fileField.control : urlInput);
}
