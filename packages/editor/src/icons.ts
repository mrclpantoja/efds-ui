/** Glifos internos da barra (traço de 24x24, cor herdada). Nenhuma biblioteca de ícones. */
const PATHS = {
  undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3',
  redo: 'M15 14l5-5-5-5M20 9H10a6 6 0 000 12h3',
  bold: 'M7 5h6a3.5 3.5 0 010 7H7zM7 12h7a3.5 3.5 0 010 7H7z',
  italic: 'M19 4h-9M14 20H5M15 4L9 20',
  underline: 'M7 4v7a5 5 0 0010 0V4M5 20h14',
  strike:
    'M5 12h14M16 6.5C15 5 13.5 4.5 12 4.5c-2.5 0-4 1.2-4 3 0 1.5 1 2.5 4 3.5M8 17.5c1 1.5 2.5 2 4 2 2.5 0 4-1.2 4-3',
  superscript: 'M4 8l8 11M12 8L4 19M16 5.5a2 2 0 013.7 1c0 1.7-3.7 2.3-3.7 4.5h4',
  subscript: 'M4 5l8 11M12 5L4 16M16 15.5a2 2 0 013.7 1c0 1.7-3.7 2.3-3.7 4.5h4',
  alignLeft: 'M4 6h16M4 10h10M4 14h16M4 18h10',
  alignCenter: 'M4 6h16M7 10h10M4 14h16M7 18h10',
  alignRight: 'M4 6h16M10 10h10M4 14h16M10 18h10',
  alignJustify: 'M4 6h16M4 10h16M4 14h16M4 18h16',
  bulletList: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
  orderedList: 'M10 6h10M10 12h10M10 18h10M4 5l1-1v4M4 14h2l-2 3h2',
  quote: 'M10 7H5v5h5zM10 12c0 3-1.4 4.6-4 5M19 7h-5v5h5zM19 12c0 3-1.4 4.6-4 5',
  termList: 'M4 5h7M9 10h11M4 15h7M9 20h11',
  link: 'M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1',
  clearFormat: 'M4 7V4h12v3M10 4v10M7 14h6M15 15l5 5M20 15l-5 5',
  table: 'M4 5h16v14H4zM4 10h16M10 5v14',
  plus: 'M12 5v14M5 12h14',
  more: 'M4.5 12h1M11.5 12h1M18.5 12h1',
  image:
    'M5 4h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2zM3 16l5-5 4 4 3-3 6 6M9 9h.01',
  code: 'M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16',
  columns: 'M4 5h16v14H4zM12 5v14',
  chars: 'M6 19h3v-2.2A7 7 0 1115 17v2h3',
  find: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l5 5',
  source: 'M9 8l-4 4 4 4M15 8l4 4-4 4',
  markdown: 'M3 6h18v12H3zM6 15V9l3 3 3-3v6M17 9v6m0 0l-2-2m2 2l2-2',
  fullscreen: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  fullscreenExit: 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5',
  template: 'M5 4h14v16H5zM5 9h14M10 9v11',
  zoomIn: 'M12 5v14M5 12h14',
  zoomOut: 'M5 12h14',
  rotate: 'M21 12a9 9 0 11-2.6-6.4L21 8M21 3v5h-5',
  reset: 'M3 12a9 9 0 102.6-6.4L3 8M3 3v5h5',
  left: 'M15 6l-6 6 6 6',
  right: 'M9 6l6 6-6 6',
  up: 'M6 15l6-6 6 6',
  down: 'M6 9l6 6 6-6',
  codeBlock: 'M4 5h16v14H4zM9 10l-2 2 2 2M15 10l2 2-2 2',
} as const;

export type IconName = keyof typeof PATHS;

export function createIcon(name: IconName): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', PATHS[name]);
  svg.append(path);
  return svg;
}
