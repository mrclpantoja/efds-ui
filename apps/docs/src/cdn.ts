/**
 * Endereços públicos da versão publicada (npm + jsDelivr), fonte única das páginas de instalação.
 * Ao publicar uma versão nova: trocar VERSION e recalcular os hashes SRI (sha384 do arquivo do CDN).
 */
export const VERSION = '1.7.1';

const base = (pkg: string) => `https://cdn.jsdelivr.net/npm/@efds-ui/${pkg}@${VERSION}/dist`;

export const cdn = {
  coreCss: {
    url: `${base('core')}/index.css`,
    sri: 'sha384-7BswiKP7CHxhDnl1+q/fVrebX1eO/45Yg+qhZ0crDvtwHNnmOcpRsaxN731dBwYR',
  },
  themesCss: {
    url: `${base('themes')}/index.css`,
    sri: 'sha384-xIDZWFbgdxf15J+IO33EUnD4BNI8EoJvwj5UeTvDAdYssgcHvpOj1FvofDocweYp',
  },
  behavior: {
    url: `${base('behavior')}/eds-behavior.js`,
    sri: 'sha384-54R0cAnZ3PaNFB3X1wkm5SD9Y3o3HdjlEO0zv4IBt2JEyDZCkUim8r6x/DpIUfkD',
  },
  behaviorCore: {
    url: `${base('behavior')}/eds-behavior-core.js`,
    sri: 'sha384-Ca6WrpvkiqyPCgyfRW8Msgg8m6nN0L3cArXAf9o2XS4CmyAlCmNmiwu5PUFbYn2A',
  },
  editor: {
    url: `${base('editor')}/eds-editor.js`,
    sri: 'sha384-RXxV993oYURsRm7gLvtg6cGgr+gPtRPEbTxyn+syRm9iax34p/lEt+MBZVq0e7Nw',
  },
  charts: {
    url: `${base('charts')}/eds-charts.js`,
    sri: 'sha384-sfOxJQU2uNfcfUFwBX5Od1J0WHT6qV/onUHNHXs+2ZttB1ETsZRDnPzGbN/lwXE0',
  },
  /** Desenho do mapa do Brasil (gráfico `map`); usar junto com `charts`. */
  chartsMapBr: {
    url: `${base('charts')}/eds-charts-map-br.js`,
    sri: 'sha384-x3W+axS1sfb8M1Z8v3SoE9t2vyZv/aPfTf3ekK4ehDxOAT+mz69rykJ56YSCmoJL',
  },
  datagrid: {
    url: `${base('datagrid')}/eds-datagrid.js`,
    sri: 'sha384-RtYNSl6mXgUHWApegUWllZ9rmH4Zcdp4Gw8plg8ak/YaQ+jbuxOzmhmNxVPVKEWs',
  },
} as const;

type Asset = { url: string; sri: string };

/** `<link rel="stylesheet">` com integridade. */
export const cssTag = (a: Asset, indent = '') =>
  `${indent}<link rel="stylesheet" href="${a.url}"\n${indent}      integrity="${a.sri}" crossorigin="anonymous" />`;

/** `<script defer>` com integridade; `extra` = atributos a mais (ex.: `data-eds-manual`). */
export const scriptTag = (a: Asset, indent = '', extra = '') =>
  `${indent}<script src="${a.url}"\n${indent}        integrity="${a.sri}" crossorigin="anonymous"${extra ? ` ${extra}` : ''} defer></script>`;
