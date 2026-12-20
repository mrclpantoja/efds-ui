/**
 * Regras puras da galeria (índice da imagem, teclas, deslizar), iguais no HTML e no React.
 * Sem volta ao início: nas pontas o botão fica desabilitado.
 */

/** Índice dentro de `0..total-1` (ou 0 sem itens). */
export function clampIndex(index: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(total - 1, Math.max(0, Math.trunc(index)));
}

/**
 * Novo índice para a tecla (setas, Home, End), ou `null` se a tecla não navega.
 * `rtl`: em leitura da direita para a esquerda as setas trocam de sentido.
 */
export function indexForKey(key: string, index: number, total: number, rtl = false): number | null {
  const forward = rtl ? 'ArrowLeft' : 'ArrowRight';
  const back = rtl ? 'ArrowRight' : 'ArrowLeft';
  if (key === forward) return clampIndex(index + 1, total);
  if (key === back) return clampIndex(index - 1, total);
  if (key === 'Home') return 0;
  if (key === 'End') return clampIndex(total - 1, total);
  return null;
}

/**
 * Deslizar no toque: `1` (próxima), `-1` (anterior) ou `0` (não foi um deslize). O gesto precisa
 * ser sobretudo horizontal e passar de `threshold` px, para não confundir com rolar a página.
 */
export function swipeDirection(dx: number, dy: number, threshold = 50): -1 | 0 | 1 {
  if (Math.abs(dx) < threshold || Math.abs(dx) < Math.abs(dy) * 1.5) return 0;
  return dx < 0 ? 1 : -1;
}

/** Índices vizinhos (anterior e próximo) que valem a pena carregar antes. */
export function neighborIndexes(index: number, total: number): number[] {
  const result: number[] = [];
  if (index > 0) result.push(index - 1);
  if (index < total - 1) result.push(index + 1);
  return result;
}

/** Texto lido a cada troca: "3 de 12" e, se houver, a legenda. */
export function announcement(counter: string, caption: string): string {
  const text = caption.trim();
  if (text === '') return counter;
  // Imagem única: não há contador.
  return counter === '' ? text : `${counter}. ${text}`;
}

/** Ação de teclado do visualizador da galeria. */
export type LightboxAction =
  | { type: 'go'; index: number }
  | { type: 'zoom-in' }
  | { type: 'zoom-out' }
  | { type: 'zoom-fit' }
  | { type: 'pan'; dx: number; dy: number };

export interface LightboxKeyContext {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  index: number;
  total: number;
  rtl: boolean;
  /** A imagem está ampliada: as setas deslocam em vez de trocar de imagem. */
  zoomed: boolean;
  /** Passo do deslocamento por seta, em px. */
  panStep: number;
}

/**
 * Tecla do visualizador: `+` `-` `0` (zoom), setas (trocam de imagem; deslocam se ampliada),
 * PageUp/PageDown (trocam sempre), Home e End. `null` se a tecla não é usada.
 */
export function lightboxKeyAction(c: LightboxKeyContext): LightboxAction | null {
  if (c.ctrlKey || c.metaKey || c.altKey) return null;
  switch (c.key) {
    case '+':
    case '=':
      return { type: 'zoom-in' };
    case '-':
    case '_':
      return { type: 'zoom-out' };
    case '0':
      return { type: 'zoom-fit' };
    case 'PageDown':
      return { type: 'go', index: clampIndex(c.index + 1, c.total) };
    case 'PageUp':
      return { type: 'go', index: clampIndex(c.index - 1, c.total) };
    default:
      break;
  }
  if (c.zoomed) {
    // Mesmo sentido do Visualizador de arquivos: a imagem anda para o lado da seta.
    if (c.key === 'ArrowLeft') return { type: 'pan', dx: -c.panStep, dy: 0 };
    if (c.key === 'ArrowRight') return { type: 'pan', dx: c.panStep, dy: 0 };
    if (c.key === 'ArrowUp') return { type: 'pan', dx: 0, dy: -c.panStep };
    if (c.key === 'ArrowDown') return { type: 'pan', dx: 0, dy: c.panStep };
  }
  const target = indexForKey(c.key, c.index, c.total, c.rtl);
  return target === null ? null : { type: 'go', index: target };
}

/** Quantas miniaturas ficam visíveis com `limit` e quantas sobram ("+N"); `null` = sem limite. */
export function limitInfo(total: number, limit: number | null): { shown: number; hidden: number } {
  if (limit === null || !Number.isFinite(limit) || limit < 1 || limit >= total) {
    return { shown: total, hidden: 0 };
  }
  const shown = Math.trunc(limit);
  return { shown, hidden: total - shown };
}

/** Lê `data-eds-gallery-limit`: inteiro maior que zero, senão `null`. */
export function parseLimit(value: string | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

/** Nome sugerido ao baixar: o último trecho do caminho, sem consulta nem âncora (ou "imagem"). */
export function downloadName(src: string): string {
  const path = src.split('#')[0]?.split('?')[0] ?? '';
  const last = path.slice(path.lastIndexOf('/') + 1);
  try {
    return decodeURIComponent(last) || 'imagem';
  } catch {
    return last || 'imagem';
  }
}
