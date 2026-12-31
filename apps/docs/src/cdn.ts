/**
 * Endereços públicos da versão publicada (npm + jsDelivr), fonte única das páginas de instalação.
 * Ao publicar uma versão nova: trocar VERSION e recalcular os hashes SRI (sha384 do arquivo do CDN).
 */
export const VERSION = '1.9.1';

const base = (pkg: string) => `https://cdn.jsdelivr.net/npm/@efds-ui/${pkg}@${VERSION}/dist`;

export const cdn = {
  coreCss: {
    url: `${base('core')}/index.css`,
    sri: 'sha384-ocwLrHhmDDOFs0FpRUszuJgF7G1XT01u6KxnADmzJkdhlQFfM4O5O/+eM4dbpZxs',
  },
  themesCss: {
    url: `${base('themes')}/index.css`,
    sri: 'sha384-XZXgLiQWe7L3JkoicHHbJ6W8sSlcMngOSD3csonCDf0GqNg8V5OW+HjWITRhKJ63',
  },
  behavior: {
    url: `${base('behavior')}/eds-behavior.js`,
    sri: 'sha384-VnYlaN5qrkFR2McRkz0qjxGIfghNR6e9pPTC17vegaKPohqpXyDlVY9yYMxsyGvQ',
  },
  behaviorCore: {
    url: `${base('behavior')}/eds-behavior-core.js`,
    sri: 'sha384-wYBTjzYQPPz0VHDqeux0yl4opZQnn0Y62z4EJg3Y9xf6n+3dMyZXQwyLGsMHufnk',
  },
  editor: {
    url: `${base('editor')}/eds-editor.js`,
    sri: 'sha384-GmMB6+QvggnHOXMaa7VSOnwkwVDKSwJ0Slkcza4c2ANK4irX7AeHS6VhSGnD32rp',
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
    sri: 'sha384-8qGZwYdhD8E1jFbmntJEAaLbacn0Cvl6oxRrNwq6ds7sI00mJkonMhKg1gyi1KFw',
  },
} as const;

type Asset = { url: string; sri: string };

/** `<link rel="stylesheet">` com integridade. */
export const cssTag = (a: Asset, indent = '') =>
  `${indent}<link rel="stylesheet" href="${a.url}"\n${indent}      integrity="${a.sri}" crossorigin="anonymous" />`;

/** `<script defer>` com integridade; `extra` = atributos a mais (ex.: `data-eds-manual`). */
export const scriptTag = (a: Asset, indent = '', extra = '') =>
  `${indent}<script src="${a.url}"\n${indent}        integrity="${a.sri}" crossorigin="anonymous"${extra ? ` ${extra}` : ''} defer></script>`;
