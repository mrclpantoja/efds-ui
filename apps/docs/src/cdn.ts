/**
 * Endereços públicos da versão publicada (npm + jsDelivr), fonte única das páginas de instalação.
 * Ao publicar uma versão nova: trocar VERSION e recalcular os hashes SRI (sha384 do arquivo do CDN).
 */
export const VERSION = '1.4.1';

const base = (pkg: string) => `https://cdn.jsdelivr.net/npm/@efds-ui/${pkg}@${VERSION}/dist`;

export const cdn = {
  coreCss: {
    url: `${base('core')}/index.css`,
    sri: 'sha384-2Il+Xp6MDnqPh3QXArTpyZTjNFdBZ1EA+fZyx6BU7fbdZTkw5DlRA662booUvp+u',
  },
  themesCss: {
    url: `${base('themes')}/index.css`,
    sri: 'sha384-sc6RqlLp1P2nwN0+y2+Cqw/7a0X9Dp5D4n5f2pSHAHbVLRzN82e2sPnYdn+JzGHi',
  },
  behavior: {
    url: `${base('behavior')}/eds-behavior.js`,
    sri: 'sha384-CmuHFGDH5YAfSRqscv1umpGu2ibne6Va8HgRyjCVxEHAmEBMh1ZBlc3mHaVMyYVM',
  },
  behaviorCore: {
    url: `${base('behavior')}/eds-behavior-core.js`,
    sri: 'sha384-QAWfI56lC3l8NlWjcwtSmVKfsN42RpbSWpwF1CGLOhbfYqGr57LgA3QTtxodiRR2',
  },
  editor: {
    url: `${base('editor')}/eds-editor.js`,
    sri: 'sha384-vvVFJUYADDG558xYwpFs+8Y9ljVRpwt2bso8OeJYkRpoLS3PhtwjYRy9j7Edrt+o',
  },
  charts: {
    url: `${base('charts')}/eds-charts.js`,
    sri: 'sha384-R+BHhuaVVsoyHE1hhHVxLuX9EDsSE8vuZ+wNS3pInX7O1D5iPCwVfSMGQXx9ikft',
  },
  datagrid: {
    url: `${base('datagrid')}/eds-datagrid.js`,
    sri: 'sha384-dLE84fFb79JbIqQCO6FsX8gpHVCmbS3HkcnOG3mi6O+jUWQNlqDf6SHEUQdt96+q',
  },
} as const;

type Asset = { url: string; sri: string };

/** `<link rel="stylesheet">` com integridade. */
export const cssTag = (a: Asset, indent = '') =>
  `${indent}<link rel="stylesheet" href="${a.url}"\n${indent}      integrity="${a.sri}" crossorigin="anonymous" />`;

/** `<script defer>` com integridade; `extra` = atributos a mais (ex.: `data-eds-manual`). */
export const scriptTag = (a: Asset, indent = '', extra = '') =>
  `${indent}<script src="${a.url}"\n${indent}        integrity="${a.sri}" crossorigin="anonymous"${extra ? ` ${extra}` : ''} defer></script>`;
