/**
 * O que o envio de imagem e o de anexo têm em comum: os cabeçalhos (CSRF só para a mesma origem),
 * o motivo da recusa que o servidor manda e o formato do tamanho.
 */
import { sameOriginHeaders } from '@efds-ui/behavior/internal';

/** Recusa com um motivo que a pessoa pode ler. A mensagem aparece no diálogo como texto puro. */
export class UploadError extends Error {
  override name = 'UploadError';
}

/** Um a um: `X-CSRF-TOKEN` e `X-CSRF-Token` são o mesmo cabeçalho, e juntos sairiam repetidos. */
export function uploadHeaders(url: string, extra?: Record<string, string>): Headers {
  const headers = new Headers({ Accept: 'application/json' });
  for (const [name, value] of [
    ...Object.entries(sameOriginHeaders(url)),
    ...Object.entries(extra ?? {}),
  ]) {
    headers.set(name, value);
  }
  return headers;
}

const decimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${decimal.format(bytes / (1024 * 1024))} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

const MAX_MESSAGE = 200;

/** O texto de erro como frase curta, em uma linha; `null` se não houver. */
function messageOf(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const text = value.replace(/\s+/g, ' ').trim();
  if (!text) return null;
  return text.length > MAX_MESSAGE ? `${text.slice(0, MAX_MESSAGE - 1)}…` : text;
}

/**
 * Motivo da recusa no corpo JSON: `{ "error": "…" }` em qualquer resposta. Nas de erro do pedido
 * (4xx) valem também a primeira mensagem de `errors` (Laravel), `detail` (ProblemDetails) e
 * `message`; nas 5xx não, porque nesses campos costuma vir detalhe técnico do servidor.
 */
export function serverMessage(data: unknown, status: number): string | null {
  if (typeof data !== 'object' || data === null) return null;
  const { error, errors, detail, message } = data as Record<string, unknown>;
  const direct =
    messageOf(error) ?? messageOf((error as { message?: unknown } | null | undefined)?.message);
  if (direct !== null || status < 400 || status >= 500) return direct;
  const first =
    typeof errors === 'object' && errors !== null ? Object.values(errors).flat()[0] : undefined;
  return messageOf(first) ?? messageOf(detail) ?? messageOf(message);
}
