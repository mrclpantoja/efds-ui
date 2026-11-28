/**
 * Mídia incorporada (iframe) e endereços de imagem da edição Completa. Nada aqui faz requisição:
 * só decide o que é aceito. A lista de provedores de mídia vem SEMPRE do autor e é vazia por
 * padrão; sem provedor, `<iframe>` nunca entra no conteúdo.
 */

/** Provedor de mídia: onde o iframe pode apontar e, opcionalmente, como montar o endereço de incorporação. */
export interface EmbedProvider {
  id: string;
  /** Nome mostrado ao usuário ("YouTube"). */
  name: string;
  /** Hosts aceitos no `src` do iframe (igualdade exata, sempre https). */
  hosts: string[];
  /**
   * Converte o endereço que o usuário colou (a página do vídeo) no endereço de incorporação.
   * Devolve `null` se não reconhecer. Sem a função, só se aceita um endereço já de um dos `hosts`.
   */
  toEmbed?: (url: URL) => string | null;
}

/** Política do esquema: só os hosts importam para decidir o que um HTML lido pode conter. */
export interface EmbedPolicy {
  hosts: readonly string[];
}

const YOUTUBE_ID = /^[\w-]{11}$/;

/** Provedores conhecidos. Existem, mas nenhum vem ligado: o autor escolhe pelo id. */
export const embedProviders = {
  youtube: {
    id: 'youtube',
    name: 'YouTube',
    // O domínio sem cookies é o que o editor gera; o comum é aceito para HTML já salvo.
    hosts: ['www.youtube-nocookie.com', 'www.youtube.com'],
    toEmbed(url) {
      const host = url.hostname.replace(/^(www|m)\./, '');
      let id: string | null = null;
      if (host === 'youtu.be') id = url.pathname.split('/')[1] ?? null;
      else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
        const parts = url.pathname.split('/').filter(Boolean);
        if (parts[0] === 'watch') id = url.searchParams.get('v');
        else if (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live') {
          id = parts[1] ?? null;
        }
      }
      return id && YOUTUBE_ID.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    },
  },
  vimeo: {
    id: 'vimeo',
    name: 'Vimeo',
    hosts: ['player.vimeo.com'],
    toEmbed(url) {
      const host = url.hostname.replace(/^www\./, '');
      const parts = url.pathname.split('/').filter(Boolean);
      let id: string | null = null;
      if (host === 'vimeo.com') id = parts.find((p) => /^\d+$/.test(p)) ?? null;
      else if (host === 'player.vimeo.com' && parts[0] === 'video') id = parts[1] ?? null;
      return id && /^\d{1,12}$/.test(id) ? `https://player.vimeo.com/video/${id}?dnt=1` : null;
    },
  },
} satisfies Record<string, EmbedProvider>;

export type KnownEmbedProvider = keyof typeof embedProviders;

export interface EmbedOptions {
  /** `'youtube'`, `'vimeo'` ou provedores próprios. Vazio (padrão): nenhuma mídia incorporada. */
  providers?: (KnownEmbedProvider | EmbedProvider)[];
}

/** Lista final de provedores (ids desconhecidos são ignorados). */
export function resolveProviders(options?: EmbedOptions): EmbedProvider[] {
  const out: EmbedProvider[] = [];
  for (const item of options?.providers ?? []) {
    const provider = typeof item === 'string' ? embedProviders[item as KnownEmbedProvider] : item;
    if (provider && !out.some((p) => p.id === provider.id)) out.push(provider);
  }
  return out;
}

export function policyOf(providers: readonly EmbedProvider[]): EmbedPolicy {
  return { hosts: providers.flatMap((p) => p.hosts.map((h) => h.toLowerCase())) };
}

/** `src` de iframe aceito: https e host da lista. Devolve o endereço normalizado ou `null`. */
export function isAllowedEmbed(raw: string | null | undefined, policy: EmbedPolicy): string | null {
  if (!raw || policy.hosts.length === 0) return null;
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== 'https:' || url.username || url.password) return null;
    return policy.hosts.includes(url.hostname.toLowerCase()) ? url.href : null;
  } catch {
    return null;
  }
}

/** Endereço que o usuário colou → endereço de incorporação permitido, ou `null`. */
export function resolveEmbed(
  raw: string,
  providers: readonly EmbedProvider[],
): { src: string; provider: EmbedProvider } | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;
  for (const provider of providers) {
    const converted = provider.toEmbed?.(url) ?? null;
    const candidate = converted ?? url.href;
    const ok = isAllowedEmbed(candidate, { hosts: provider.hosts.map((h) => h.toLowerCase()) });
    if (ok) return { src: ok, provider };
  }
  return null;
}

// ---------------------------------------------------------------------------
// Imagens
// ---------------------------------------------------------------------------

/**
 * Endereço de imagem aceito: http(s) ou caminho relativo. `data:`, `javascript:`, `file:` e
 * `blob:` são recusados (imagem embutida incharia o HTML salvo e `file:` vaza o caminho local).
 */
export function safeImageSrc(raw: string | null | undefined): string | null {
  if (typeof raw !== 'string') return null;
  const src = raw.trim();
  if (src === '') return null;
  // eslint-disable-next-line no-control-regex
  const compact = src.replace(/[\u0000- \u007f-\u009f]/g, '');
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(compact);
  if (scheme) {
    const name = (scheme[1] ?? '').toLowerCase();
    return name === 'http' || name === 'https' ? src : null;
  }
  return src;
}

/** Candidatas de um srcset: o endereço é a sequência sem espaço; o descritor vai até a vírgula. */
function srcsetCandidates(raw: string): { url: string; descriptor: string }[] {
  const out: { url: string; descriptor: string }[] = [];
  let i = 0;
  while (i < raw.length) {
    while (i < raw.length && /[\s,]/.test(raw[i]!)) i++;
    const start = i;
    while (i < raw.length && !/\s/.test(raw[i]!)) i++;
    let url = raw.slice(start, i);
    let descriptor = '';
    if (url.endsWith(',')) url = url.replace(/,+$/, '');
    else {
      const comma = raw.indexOf(',', i);
      const end = comma < 0 ? raw.length : comma;
      descriptor = raw.slice(i, end).trim();
      i = end + 1;
    }
    if (url) out.push({ url, descriptor });
  }
  return out;
}

/** `srcset` só com candidatas de endereço aceito (`url 480w, url 2x`); vazio vira `null`. */
export function normalizeSrcset(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const candidates: string[] = [];
  for (const { url, descriptor } of srcsetCandidates(raw)) {
    if (descriptor !== '' && !/^\d+(\.\d+)?[wx]$/.test(descriptor)) continue;
    const safe = safeImageSrc(url);
    if (safe) candidates.push(descriptor ? `${safe} ${descriptor}` : safe);
  }
  return candidates.length > 0 ? candidates.join(', ') : null;
}
