/**
 * Imagens da edição Completa: configuração, validação do arquivo, redução no navegador e envio
 * para a URL do próprio sistema. NADA é enviado sem o autor configurar `uploadUrl` (ou `upload`);
 * sem isso o editor só aceita o endereço de uma imagem que já existe.
 */
import { baseName, blobToFile, buildSrcset, loadImage, resizeImage } from '@efds-ui/behavior/image';
import { safeImageSrc } from './embed';
import { serverMessage, UploadError, uploadHeaders } from './upload';

export { formatBytes, serverMessage } from './upload';

export interface ImageUploadResult {
  /** Endereço da imagem salva (http, https ou caminho do sistema). */
  src: string;
  /** Variantes responsivas geradas pelo servidor (`url 480w, url 960w`). */
  srcset?: string;
  width?: number;
  height?: number;
}

export interface EditorImageOptions {
  /** Endereço do sistema que recebe o arquivo (POST multipart). Sem ele, não há envio de arquivo. */
  uploadUrl?: string;
  /** Nome do campo do arquivo no formulário enviado (padrão `file`). */
  uploadField?: string;
  /**
   * Cabeçalhos do envio. O token de `<meta name="csrf-token">` já vai sozinho (`X-CSRF-TOKEN`),
   * só para a mesma origem da página; um cabeçalho de mesmo nome aqui vence.
   */
  headers?: Record<string, string>;
  /** Padrão `same-origin`. */
  credentials?: RequestCredentials;
  /**
   * Envio próprio (substitui o `fetch` acima): devolve o endereço da imagem salva. Para mostrar um
   * motivo à pessoa, rejeite com `ImageUploadError`.
   */
  upload?: (file: File, signal?: AbortSignal) => Promise<ImageUploadResult>;
  /** Tamanho máximo do arquivo, em bytes (padrão 5 MB). */
  maxBytes?: number;
  /** Largura máxima: imagens mais largas são reduzidas no navegador antes do envio (padrão 1920). */
  maxWidth?: number;
  /** Tipos aceitos (padrão JPEG, PNG, WebP e GIF; SVG nunca). */
  accept?: string[];
  /** Formato e qualidade do corte e da redução (padrão WebP, 0,85). */
  format?: string;
  quality?: number;
  /**
   * Gera as variantes responsivas a partir do endereço salvo: `variantUrl(src, 480)`. Com isso o
   * `srcset` sai pronto (larguras em `widths`).
   */
  variantUrl?: (src: string, width: number) => string;
  widths?: number[];
  /** Valor do atributo `sizes` quando há `srcset`. */
  sizes?: string;
}

export const DEFAULT_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
export const DEFAULT_MAX_BYTES = 5 * 1024 * 1024;
export const DEFAULT_MAX_WIDTH = 1920;
const LOAD_TIMEOUT_MS = 8000;

export function canUpload(options?: EditorImageOptions): boolean {
  return !!(options?.upload || options?.uploadUrl);
}

export function acceptedTypes(options?: EditorImageOptions): string[] {
  return options?.accept?.length ? options.accept : DEFAULT_IMAGE_TYPES;
}

export type FileProblem = { kind: 'type' } | { kind: 'size'; limit: number };

/** Confere tipo e tamanho; `null` = pode enviar. */
export function checkFile(file: File, options?: EditorImageOptions): FileProblem | null {
  if (!acceptedTypes(options).includes(file.type)) return { kind: 'type' };
  const limit = options?.maxBytes ?? DEFAULT_MAX_BYTES;
  if (file.size > limit) return { kind: 'size', limit };
  return null;
}

/** Reduz a imagem larga demais (no navegador). Em qualquer falha, segue com o arquivo original. */
export async function prepareFile(file: File, options?: EditorImageOptions): Promise<File> {
  // GIF perderia a animação; as demais ficam como estão se já couberem.
  if (file.type === 'image/gif') return file;
  const maxWidth = options?.maxWidth ?? DEFAULT_MAX_WIDTH;
  try {
    // Arquivo que o navegador não decodifica não pode travar o envio: passado o prazo, segue o original.
    const loaded = await Promise.race([
      loadImage(file),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), LOAD_TIMEOUT_MS)),
    ]);
    if (!loaded) return file;
    try {
      if (loaded.width <= maxWidth) return file;
      const type = file.type === 'image/png' || file.type === 'image/jpeg' ? file.type : undefined;
      const blob = await resizeImage(loaded, {
        maxWidth,
        format: type ?? options?.format,
        quality: options?.quality,
      });
      return blobToFile(blob, baseName(file.name));
    } finally {
      loaded.close();
    }
  } catch {
    return file;
  }
}

/** `srcset` calculado pelo `variantUrl` do autor, se houver. */
export function srcsetFor(src: string, options?: EditorImageOptions): string | null {
  const variant = options?.variantUrl;
  if (!variant) return null;
  const widths = options.widths?.length ? options.widths : [480, 960, 1440];
  const { srcset } = buildSrcset({ src: (w) => variant(src, w), widths });
  return srcset || null;
}

/** Recusa com um motivo que a pessoa pode ler. A mensagem aparece no diálogo como texto puro. */
export class ImageUploadError extends UploadError {
  override name = 'ImageUploadError';
}

/** Envia o arquivo e devolve o endereço salvo. Lança `Error` se o servidor recusar ou responder mal. */
export async function uploadImage(
  file: File,
  options: EditorImageOptions,
  signal?: AbortSignal,
): Promise<ImageUploadResult> {
  if (options.upload) return validateResult(await options.upload(file, signal));
  if (!options.uploadUrl) throw new Error('uploadUrl ausente');
  const body = new FormData();
  body.append(options.uploadField ?? 'file', file, file.name);
  const headers = uploadHeaders(options.uploadUrl, options.headers);
  const response = await fetch(options.uploadUrl, {
    method: 'POST',
    body,
    headers,
    credentials: options.credentials ?? 'same-origin',
    signal,
  });
  const data = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  const src = [data?.url, data?.src, data?.location].find(
    (v): v is string => typeof v === 'string',
  );
  if (!response.ok || !data || !src) {
    const reason = serverMessage(data, response.status);
    throw reason ? new ImageUploadError(reason) : new Error(`HTTP ${response.status}`);
  }
  return validateResult({
    src,
    srcset: typeof data.srcset === 'string' ? data.srcset : undefined,
    width: typeof data.width === 'number' ? data.width : undefined,
    height: typeof data.height === 'number' ? data.height : undefined,
  });
}

function validateResult(result: ImageUploadResult): ImageUploadResult {
  const src = safeImageSrc(result.src);
  if (!src) throw new Error('endereço devolvido inválido');
  return { ...result, src };
}
