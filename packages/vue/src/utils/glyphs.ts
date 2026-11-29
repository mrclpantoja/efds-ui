import { h, type VNode } from 'vue';

/** SVG decorativo interno (cor = currentColor, tamanho do core). Não é exportado. */
export function glyph(d: string): VNode {
  return h(
    'svg',
    {
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true',
      focusable: 'false',
    },
    [h('path', { d })],
  );
}

export const closeGlyph = () => glyph('M6 6l12 12M18 6L6 18');
export const chevronLeftGlyph = () => glyph('M15 6l-6 6 6 6');
export const chevronRightGlyph = () => glyph('M9 6l6 6-6 6');
export const menuGlyph = () => glyph('M4 6h16M4 12h16M4 18h16');
