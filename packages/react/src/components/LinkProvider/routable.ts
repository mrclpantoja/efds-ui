export interface RoutableLink {
  href?: string;
  target?: string;
  download?: unknown;
  rel?: string;
}

/** O roteador pode cuidar deste link? (mesma origem, mesma aba, sem download nem `rel="external"`) */
export function isRoutable({ href, target, download, rel }: RoutableLink): boolean {
  if (!href || href.startsWith('#')) return false;
  if (target && target !== '_self') return false;
  if (download !== undefined && download !== false) return false;
  if (rel?.split(/\s+/).includes('external')) return false;
  // Caminho relativo; `//host` e `/\\host` apontam para outra origem.
  if (!/^[a-z][a-z\d+.-]*:/i.test(href) && !/^[\\/]{2}/.test(href)) return true;
  if (typeof location === 'undefined') return false;
  try {
    return new URL(href, location.href).origin === location.origin;
  } catch {
    return false;
  }
}
