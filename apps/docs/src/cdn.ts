/**
 * Endereços públicos da versão publicada (npm + jsDelivr), fonte única das páginas de instalação.
 * Ao publicar uma versão nova: trocar VERSION e recalcular os hashes SRI (sha384 do arquivo do CDN).
 */
export const VERSION = '1.8.0';

const base = (pkg: string) => `https://cdn.jsdelivr.net/npm/@efds-ui/${pkg}@${VERSION}/dist`;

export const cdn = {
  coreCss: {
    url: `${base('core')}/index.css`,
    sri: 'sha384-sCN9claK8fTyms1ACz7EaPxtHPf/d91muo0+OgeC7XmEalNYHyrH3HMu5OSX47hJ',
  },
  themesCss: {
    url: `${base('themes')}/index.css`,
    sri: 'sha384-XZXgLiQWe7L3JkoicHHbJ6W8sSlcMngOSD3csonCDf0GqNg8V5OW+HjWITRhKJ63',
  },
  behavior: {
    url: `${base('behavior')}/eds-behavior.js`,
    sri: 'sha384-QkbY5WChBOurhSm6AgV4vzKNPhHQ2ZbEU4X5NV/6r9amkS+XKKXMCSjEmDOVP6FQ',
  },
  behaviorCore: {
    url: `${base('behavior')}/eds-behavior-core.js`,
    sri: 'sha384-BKKQ+ChHn0YC4CMAHcU8rATOuYct9/3izOY8Nz+ADpjLqYi3emwXU224c8cY9Z39',
  },
  editor: {
    url: `${base('editor')}/eds-editor.js`,
    sri: 'sha384-IfGlG3bNjSqEYET4bXMXP3KPpzd2EouM5uz3nmdkp5ybu82y81e8Fo3WaVgOhxcS',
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
