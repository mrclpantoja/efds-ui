/**
 * Corte de imagem da edição Completa: reaproveita o controle do cortador do behavior
 * (`createCropperController`, arrasto, zoom, giro, teclado e botões) e o CSS `.eds-cropper` do
 * core. Entrega um ARQUIVO pronto (recortado e reduzido no navegador); nada sai do aparelho.
 */
import {
  baseName,
  blobToFile,
  cropImage,
  loadImage,
  outputSize,
  type LoadedImage,
} from '@efds-ui/behavior/image';
// O controle do cortador é compartilhado com o React pela entrada interna (sem SemVer).
import { createCropperController, type CropperController } from '@efds-ui/behavior/internal';
import { addButton, createDialogShell, nextId } from './dialogs';
import type { EditorImageOptions } from './images';
import { createIcon, type IconName } from './icons';
import { fmt, type EditorTexts } from './messages';
import { createAnnouncer } from './status';

type Aspect = 'original' | '16:9' | '4:3' | '1:1';

const RATIOS: Record<Exclude<Aspect, 'original'>, number> = {
  '16:9': 16 / 9,
  '4:3': 4 / 3,
  '1:1': 1,
};

/** Abre o cortador para `file`. Resolve com o arquivo cortado, ou `null` se cancelar. */
export async function openCropDialog(
  host: HTMLElement,
  messages: EditorTexts,
  file: File,
  images: EditorImageOptions | undefined,
): Promise<File | null> {
  let loaded: LoadedImage;
  try {
    loaded = await loadImage(file);
  } catch {
    return null;
  }
  const doc = host.ownerDocument;
  const t = messages;
  const maxSide = images?.maxWidth ?? 1920;
  const objectUrl = URL.createObjectURL(file);

  return new Promise<File | null>((resolve) => {
    let result: File | null = null;
    const returnFocus = doc.activeElement instanceof HTMLElement ? doc.activeElement : null;
    const shell = createDialogShell(host, {
      title: t.cropTitle,
      size: 'lg',
      backdropClose: false,
      onClose() {
        controller?.destroy();
        announcer.dispose();
        loaded.close();
        URL.revokeObjectURL(objectUrl);
        returnFocus?.focus();
        resolve(result);
      },
    });

    // Seleção da proporção.
    const aspectId = nextId('eds-editor-crop-aspect');
    const aspectRow = doc.createElement('div');
    aspectRow.className = 'eds-field';
    const aspectLabel = doc.createElement('label');
    aspectLabel.className = 'eds-label';
    aspectLabel.htmlFor = aspectId;
    aspectLabel.textContent = t.cropAspect;
    const aspectSelect = doc.createElement('select');
    aspectSelect.className = 'eds-select';
    aspectSelect.id = aspectId;
    for (const [value, label] of [
      ['original', t.cropAspectOriginal],
      ['16:9', '16:9'],
      ['4:3', '4:3'],
      ['1:1', '1:1'],
    ] as const) {
      const option = doc.createElement('option');
      option.value = value;
      option.textContent = label;
      aspectSelect.append(option);
    }
    aspectRow.append(aspectLabel, aspectSelect);

    // Cortador.
    const root = doc.createElement('div');
    root.className = 'eds-cropper';
    const hintId = nextId('eds-editor-crop-hint');
    const stage = doc.createElement('div');
    stage.className = 'eds-cropper-stage';
    stage.tabIndex = 0;
    stage.setAttribute('role', 'group');
    stage.setAttribute('aria-label', t.cropArea);
    stage.setAttribute('aria-describedby', hintId);
    const img = doc.createElement('img');
    img.className = 'eds-cropper-image';
    img.alt = '';
    img.draggable = false;
    img.src = objectUrl;
    const frame = doc.createElement('div');
    frame.className = 'eds-cropper-frame';
    frame.setAttribute('aria-hidden', 'true');
    stage.append(img, frame);
    const hint = doc.createElement('p');
    hint.className = 'eds-cropper-hint eds-text-small';
    hint.id = hintId;
    hint.textContent = t.cropHint;
    const controls = doc.createElement('div');
    controls.className = 'eds-cropper-controls';
    const control = (action: string, label: string, icon: IconName, small = false) => {
      const b = doc.createElement('button');
      b.type = 'button';
      b.className = `eds-button eds-button-ghost eds-button-icon${small ? ' eds-button-sm' : ''}`;
      b.setAttribute('data-eds-cropper-action', action);
      b.setAttribute('aria-label', label);
      b.append(createIcon(icon));
      return b;
    };
    const range = doc.createElement('input');
    range.type = 'range';
    range.className = 'eds-cropper-zoom';
    range.setAttribute('aria-label', t.cropZoom);
    range.min = '100';
    range.max = '500';
    range.value = '100';
    // WCAG 2.5.7: alternativa de ponteiro único ao arraste.
    const pan = doc.createElement('div');
    pan.className = 'eds-cropper-pan';
    pan.setAttribute('role', 'group');
    pan.setAttribute('aria-label', t.cropPan);
    pan.append(
      control('pan-left', t.cropPanLeft, 'left', true),
      control('pan-up', t.cropPanUp, 'up', true),
      control('pan-down', t.cropPanDown, 'down', true),
      control('pan-right', t.cropPanRight, 'right', true),
    );
    controls.append(
      control('zoom-out', t.cropZoomOut, 'zoomOut'),
      range,
      control('zoom-in', t.cropZoomIn, 'zoomIn'),
      control('rotate', t.cropRotate, 'rotate'),
      control('reset', t.cropReset, 'reset'),
      pan,
    );
    root.append(stage, hint, controls);

    const status = doc.createElement('span');
    status.className = 'eds-visually-hidden';
    status.setAttribute('role', 'status');
    const announcer = createAnnouncer(status);
    const error = doc.createElement('p');
    error.className = 'eds-error';
    error.setAttribute('role', 'alert');
    error.hidden = true;
    shell.body.append(aspectRow, root, status, error);

    let controller: CropperController | null = null;
    const currentAspect = (): number => {
      const value = aspectSelect.value as Aspect;
      return value === 'original' ? loaded.width / loaded.height : RATIOS[value];
    };
    const build = () => {
      controller?.destroy();
      controller = createCropperController({
        root,
        aspect: currentAspect(),
        announce: announcer.say,
        texts: {
          zoom: (percent) => fmt(t.cropZoomStatus, { percent }),
          rotated: (degrees) => fmt(t.cropRotated, { degrees }),
          restored: () => t.cropRestored,
        },
      });
      controller.setImage({ width: loaded.width, height: loaded.height });
    };
    aspectSelect.addEventListener('change', build);

    let working = false;
    const apply = async () => {
      const crop = controller?.getCrop();
      if (!crop || working) return;
      working = true;
      applyButton.setAttribute('aria-busy', 'true');
      try {
        const size = outputSize(currentAspect(), maxSide);
        const blob = await cropImage(loaded, crop, {
          width: size.width,
          height: size.height,
          format: images?.format,
          quality: images?.quality,
        });
        result = blobToFile(blob, baseName(file.name));
        shell.close();
      } catch {
        error.textContent = t.cropFailed;
        error.hidden = false;
        announcer.say(t.cropFailed);
      } finally {
        working = false;
        applyButton.removeAttribute('aria-busy');
      }
    };

    addButton(shell.actions, t.dialogCancel, 'secondary', () => shell.close());
    const applyButton = addButton(shell.actions, t.cropApply, 'primary', () => void apply());
    shell.open(stage);
    build();
  });
}
