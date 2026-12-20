/**
 * Cabeçalhos de requisições próprias do efDS.ui que mudam estado no servidor (envio imediato de
 * arquivo, `data-eds-submit="fetch"`): token CSRF da página e cabeçalhos extras do autor.
 *
 * Regra de segurança: **só para URL de mesma origem**. Para outra origem, nada daqui é enviado
 * (um token CSRF entregue a terceiros deixa de proteger).
 */
export type HeadersInput = Record<string, string> | (() => Record<string, string>);

/** `<meta name="csrf-token">` (Laravel e outros) vira `X-CSRF-TOKEN`. */
const CSRF_META = 'meta[name="csrf-token"]';
const CSRF_HEADER = 'X-CSRF-TOKEN';

/** A URL (relativa ou absoluta) aponta para a mesma origem da página? */
export function isSameOrigin(url: string): boolean {
  try {
    return new URL(url, window.location.href).origin === window.location.origin;
  } catch {
    return false;
  }
}

/**
 * O navegador ignora `download` para outra origem e navega na própria aba. Sem este aviso (`target="_blank"`),
 * baixar uma imagem de um CDN tiraria a pessoa da página. `data:` e `blob:` são baixados normalmente.
 */
export function downloadNeedsNewTab(href: string): boolean {
  try {
    return /^https?:$/.test(new URL(href, window.location.href).protocol) && !isSameOrigin(href);
  } catch {
    return false;
  }
}

/** Lê o JSON de `data-eds-upload-headers`: só pares texto → texto; o resto (ou JSON ruim) é ignorado. */
export function parseHeadersJson(raw: string | null | undefined): Record<string, string> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {};
    const out: Record<string, string> = {};
    for (const [name, value] of Object.entries(parsed)) {
      if (typeof value === 'string' || typeof value === 'number') out[name] = String(value);
    }
    return out;
  } catch {
    return {};
  }
}

/**
 * Junta, na ordem (a última vence): token do `<meta name="csrf-token">`, cabeçalhos globais
 * (`configure`) e cabeçalhos do atributo. Vazio quando `url` é de outra origem.
 */
export function sameOriginHeaders(
  url: string,
  sources: { global?: HeadersInput | undefined; attribute?: string | null | undefined } = {},
): Record<string, string> {
  if (!isSameOrigin(url)) return {};
  const out: Record<string, string> = {};
  const token = document.querySelector<HTMLMetaElement>(CSRF_META)?.content.trim();
  if (token) out[CSRF_HEADER] = token;
  const global = typeof sources.global === 'function' ? sources.global() : sources.global;
  Object.assign(out, global ?? {}, parseHeadersJson(sources.attribute));
  return out;
}
