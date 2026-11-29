/**
 * Endereços públicos da versão publicada (npm + jsDelivr), fonte única das páginas de instalação.
 * Ao publicar uma versão nova: trocar VERSION e recalcular os hashes SRI (sha384 do arquivo do CDN).
 */
export const VERSION = '1.5.0';

const base = (pkg: string) => `https://cdn.jsdelivr.net/npm/@efds-ui/${pkg}@${VERSION}/dist`;

export const cdn = {
  coreCss: {
    url: `${base('core')}/index.css`,
    sri: 'sha384-BUeLP9hnJa8f7Zr2Hpm3No4rBwqGhd2yNjArTU53YlVyI3JO0tMfGvzJe+Wi1nDU',
  },
  themesCss: {
    url: `${base('themes')}/index.css`,
    sri: 'sha384-3r0cbPz9MxHGD+1+ffH3ZgaV+p/unjxUQi9qLEtX9qG5HcHRW8nfVp0fYodCDG9R',
  },
  behavior: {
    url: `${base('behavior')}/eds-behavior.js`,
    sri: 'sha384-tefQLmup7Z0JmlpmS5oCvgpdsZZ3bVHbaDH5euIqYGqyHrVtslKjwqFXWgHAplMo',
  },
  behaviorCore: {
    url: `${base('behavior')}/eds-behavior-core.js`,
    sri: 'sha384-VNXkuoZ5+aPoNXODQWuyiLcEM8SS+tYnLZeiqn4SnfBhuwUawd/GWFOV/Eq3/0rt',
  },
  editor: {
    url: `${base('editor')}/eds-editor.js`,
    sri: 'sha384-JK8sUIoWOTNB2C0W+dONZYUFLdJ4uMK6eUeqV+kbW1mCAHmswpQEziY4iRBNfPsV',
  },
  charts: {
    url: `${base('charts')}/eds-charts.js`,
    sri: 'sha384-Mo6Lnf6gvrDighpgPavtd7tjdbU30/nQAQZuS+18CMqirnqspmkuLI+WE4/8bVF0',
  },
  datagrid: {
    url: `${base('datagrid')}/eds-datagrid.js`,
    sri: 'sha384-VqyD0pDXUIH8zDBN9ci7lse3dqio+/01pzeFDbF9cpb0D7g4p8Z3KXzO1XNJWGyz',
  },
} as const;

type Asset = { url: string; sri: string };

/** `<link rel="stylesheet">` com integridade. */
export const cssTag = (a: Asset, indent = '') =>
  `${indent}<link rel="stylesheet" href="${a.url}"\n${indent}      integrity="${a.sri}" crossorigin="anonymous" />`;

/** `<script defer>` com integridade; `extra` = atributos a mais (ex.: `data-eds-manual`). */
export const scriptTag = (a: Asset, indent = '', extra = '') =>
  `${indent}<script src="${a.url}"\n${indent}        integrity="${a.sri}" crossorigin="anonymous"${extra ? ` ${extra}` : ''} defer></script>`;
