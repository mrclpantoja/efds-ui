/**
 * Anexos da edição Completa: configuração, validação e envio para a URL do próprio sistema.
 * NADA é enviado sem o autor configurar `uploadUrl` (ou `upload`); sem isso o menu nem mostra
 * "Anexar arquivo".
 */
import { safeHref } from './url';
import { formatBytes, serverMessage, UploadError, uploadHeaders } from './upload';

export interface AttachmentUploadContext {
  /** Aborta quando a pessoa cancela ou fecha o diálogo. */
  signal: AbortSignal;
  /** Andamento do envio, de 0 a 100. */
  onProgress: (percent: number) => void;
}

export interface EditorAttachmentOptions {
  /** Endereço do sistema que recebe o arquivo (POST multipart). Sem ele, não há envio. */
  uploadUrl?: string;
  /** Nome do campo do arquivo no formulário enviado (padrão `file`). */
  uploadField?: string;
  /**
   * Cabeçalhos do envio. O token de `<meta name="csrf-token">` já vai sozinho (`X-CSRF-TOKEN`),
   * só para a mesma origem da página; um cabeçalho de mesmo nome aqui vence.
   */
  headers?: Record<string, string>;
  /** `'include'` manda cookies também para outra origem (padrão `same-origin`). */
  credentials?: 'same-origin' | 'include';
  /**
   * Envio próprio (substitui o envio a `uploadUrl`): devolve o endereço do arquivo salvo. Para
   * mostrar um motivo à pessoa, rejeite com `UploadError`.
   */
  upload?: (file: File, context: AttachmentUploadContext) => Promise<{ url: string }>;
  /** Tipos aceitos, como no `accept` do input (padrão `application/pdf`). */
  accept?: string | string[];
  /** Tamanho máximo, em bytes (padrão 10 MB). */
  maxSize?: number;
}

export const DEFAULT_ATTACHMENT_TYPES = 'application/pdf';
export const DEFAULT_ATTACHMENT_SIZE = 10 * 1024 * 1024;

export function canAttach(options?: EditorAttachmentOptions): boolean {
  return !!(options?.upload || options?.uploadUrl);
}

export function acceptList(options?: EditorAttachmentOptions): string[] {
  const raw = options?.accept ?? DEFAULT_ATTACHMENT_TYPES;
  const list = (Array.isArray(raw) ? raw : raw.split(','))
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return list.length ? list : [DEFAULT_ATTACHMENT_TYPES];
}

export type AttachmentProblem = { kind: 'type' } | { kind: 'size'; limit: number };

/** Confere tipo (mime, `tipo/*` ou `.extensao`) e tamanho; `null` = pode enviar. */
export function checkAttachment(
  file: File,
  options?: EditorAttachmentOptions,
): AttachmentProblem | null {
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  const ok = acceptList(options).some((accepted) => {
    if (accepted.startsWith('.')) return name.endsWith(accepted);
    if (accepted.endsWith('/*')) return type.startsWith(accepted.slice(0, -1));
    return type === accepted;
  });
  if (!ok) return { kind: 'type' };
  const limit = options?.maxSize ?? DEFAULT_ATTACHMENT_SIZE;
  return file.size > limit ? { kind: 'size', limit } : null;
}

const EXTENSION = /\.([a-z0-9]{1,5})$/i;

/** Nome do arquivo sem a extensão. */
export function attachmentName(file: File): string {
  return file.name.replace(EXTENSION, '') || file.name;
}

/** `PDF, 240 KB`: o que acompanha o nome no texto do link. */
export function attachmentMeta(file: File): string {
  const extension = EXTENSION.exec(file.name)?.[1] ?? file.type.split('/')[1] ?? '';
  return [extension.toUpperCase(), formatBytes(file.size)].filter(Boolean).join(', ');
}

/** Só http, https ou caminho do próprio sistema. */
function fileUrl(raw: unknown): string {
  const href = typeof raw === 'string' ? safeHref(raw) : null;
  if (href === null || /^\s*(mailto|tel):/i.test(href)) {
    throw new Error('endereço devolvido inválido');
  }
  return href;
}

const aborted = () => new DOMException('Envio cancelado.', 'AbortError');

/** POST multipart com andamento (o `fetch` não informa o progresso do envio). */
function send(
  url: string,
  file: File,
  options: EditorAttachmentOptions,
  { signal, onProgress }: AttachmentUploadContext,
): Promise<{ url: string }> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(aborted());
      return;
    }
    const body = new FormData();
    body.append(options.uploadField ?? 'file', file, file.name);
    const xhr = new XMLHttpRequest();
    const cancel = () => xhr.abort();
    const done = () => signal.removeEventListener('abort', cancel);
    xhr.open('POST', url);
    uploadHeaders(url, options.headers).forEach((value, name) => xhr.setRequestHeader(name, value));
    xhr.withCredentials = options.credentials === 'include';
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)));
      }
    };
    xhr.onload = () => {
      done();
      let data: Record<string, unknown> | null = null;
      try {
        data = JSON.parse(xhr.responseText) as Record<string, unknown> | null;
      } catch {
        data = null;
      }
      const saved = [data?.url, data?.href, data?.location].find((v) => typeof v === 'string');
      if (xhr.status < 200 || xhr.status >= 300 || !saved) {
        const reason = serverMessage(data, xhr.status);
        reject(reason ? new UploadError(reason) : new Error(`HTTP ${xhr.status}`));
        return;
      }
      resolve({ url: saved as string });
    };
    xhr.onerror = () => {
      done();
      reject(new Error('falha de rede'));
    };
    xhr.onabort = () => {
      done();
      reject(aborted());
    };
    signal.addEventListener('abort', cancel);
    xhr.send(body);
  });
}

/** Envia o arquivo e devolve o endereço salvo, já conferido. */
export async function uploadAttachment(
  file: File,
  options: EditorAttachmentOptions,
  context: AttachmentUploadContext,
): Promise<{ url: string }> {
  let result: { url: string };
  if (options.upload) result = await options.upload(file, context);
  else if (options.uploadUrl) result = await send(options.uploadUrl, file, options, context);
  else throw new Error('uploadUrl ausente');
  return { url: fileUrl(result?.url) };
}
