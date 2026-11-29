/**
 * URL segura para virar `src`/`href` quando o endereço vem de dados (listagem do servidor, atributo
 * de HTML gerado, resposta de API). Função pura, sem efeito colateral.
 *
 * Aceita só `http:`, `https:`, `blob:` e URL relativa; com `allowDataImage`, também
 * `data:image/(png|jpeg|gif|webp|avif)`. Recusa `javascript:`, `vbscript:`, `file:`, `data:` de
 * qualquer outro tipo (inclusive `image/svg+xml` e `text/html`) e protocolos desconhecidos.
 *
 * A decisão é tomada sobre a URL **resolvida** (`new URL(url, document.baseURI)`), a mesma leitura
 * do navegador: espaços e caracteres de controle no começo, tabulação e quebra de linha dentro do
 * esquema e maiúsculas (` jAvAsCrIpT:`, `\tjavascript:`, `java\nscript:`) não escapam da checagem.
 *
 * @returns a URL original (sem espaços nas pontas) ou `null` se recusada.
 */
export interface SafeUrlOptions {
  /** Aceita `data:image/png|jpeg|gif|webp|avif` (nunca SVG). Padrão: `false`. */
  allowDataImage?: boolean;
}

const WEB_PROTOCOLS = new Set(['http:', 'https:', 'blob:']);
const DATA_IMAGE = /^data:image\/(?:png|jpeg|gif|webp|avif)[;,]/i;
const FALLBACK_BASE = 'http://localhost/';

function resolve(url: string): URL | null {
  const base = typeof document !== 'undefined' ? document.baseURI : FALLBACK_BASE;
  for (const b of [base, FALLBACK_BASE]) {
    try {
      return new URL(url, b);
    } catch {
      /* base inválida (about:blank) ou URL malformada: tenta a base de reserva */
    }
  }
  return null;
}

export function safeUrl(url: unknown, options: SafeUrlOptions = {}): string | null {
  if (typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (trimmed === '') return null;
  const parsed = resolve(trimmed);
  if (!parsed) return null;
  if (WEB_PROTOCOLS.has(parsed.protocol)) return trimmed;
  if (options.allowDataImage && parsed.protocol === 'data:' && DATA_IMAGE.test(parsed.href))
    return trimmed;
  return null;
}
