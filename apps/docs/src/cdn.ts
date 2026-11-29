/**
 * Endereços públicos da versão publicada (npm + jsDelivr), fonte única das páginas de instalação.
 * Ao publicar uma versão nova: trocar VERSION e recalcular os hashes SRI (sha384 do arquivo do CDN).
 */
export const VERSION = '1.4.0';

const base = (pkg: string) => `https://cdn.jsdelivr.net/npm/@efds-ui/${pkg}@${VERSION}/dist`;

export const cdn = {
  coreCss: {
    url: `${base('core')}/index.css`,
    sri: 'sha384-QZpvnm/66EzxMZzUw0clyrRiPQTpiE1BbAm6i8J9GRbmXJv81utJ0DqUSeF9Qtk0',
  },
  themesCss: {
    url: `${base('themes')}/index.css`,
    sri: 'sha384-sc6RqlLp1P2nwN0+y2+Cqw/7a0X9Dp5D4n5f2pSHAHbVLRzN82e2sPnYdn+JzGHi',
  },
  behavior: {
    url: `${base('behavior')}/eds-behavior.js`,
    sri: 'sha384-nq7rHO/sF9jnL+VWQitckuWpA4LAo0BivjwB3Mn8tJktho0DzOeKWblivyD5TEdo',
  },
  behaviorCore: {
    url: `${base('behavior')}/eds-behavior-core.js`,
    sri: 'sha384-3jm+wIBhNrgIiv4eZCZXpRPORZDOWx/RjsnMdIRVC4O7NJEiB+XUTE8dCUY1BxGs',
  },
  editor: {
    url: `${base('editor')}/eds-editor.js`,
    sri: 'sha384-vvVFJUYADDG558xYwpFs+8Y9ljVRpwt2bso8OeJYkRpoLS3PhtwjYRy9j7Edrt+o',
  },
  charts: {
    url: `${base('charts')}/eds-charts.js`,
    sri: 'sha384-JudIgB9d0DEwG6/oG9kelRmBByEvYSnbkH9vMkoWYOif1bDrO7U2McIHqTxa0rf6',
  },
  datagrid: {
    url: `${base('datagrid')}/eds-datagrid.js`,
    sri: 'sha384-8EuvXWzp6wv7qpvn7xr93i+y+mzSB+TBHC0BGdEg86nXV79RxX9SkK1nOvE/tZG5',
  },
} as const;

type Asset = { url: string; sri: string };

/** `<link rel="stylesheet">` com integridade. */
export const cssTag = (a: Asset, indent = '') =>
  `${indent}<link rel="stylesheet" href="${a.url}"\n${indent}      integrity="${a.sri}" crossorigin="anonymous" />`;

/** `<script defer>` com integridade; `extra` = atributos a mais (ex.: `data-eds-manual`). */
export const scriptTag = (a: Asset, indent = '', extra = '') =>
  `${indent}<script src="${a.url}"\n${indent}        integrity="${a.sri}" crossorigin="anonymous"${extra ? ` ${extra}` : ''} defer></script>`;
