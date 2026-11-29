/**
 * Endereços públicos da versão publicada (npm + jsDelivr), fonte única das páginas de instalação.
 * Ao publicar uma versão nova: trocar VERSION e recalcular os hashes SRI (sha384 do arquivo do CDN).
 */
export const VERSION = '1.3.0';

const base = (pkg: string) => `https://cdn.jsdelivr.net/npm/@efds-ui/${pkg}@${VERSION}/dist`;

export const cdn = {
  coreCss: {
    url: `${base('core')}/index.css`,
    sri: 'sha384-3ei8KRdVFgU3kXRz1Rj4YMDS8V9w3rg24RJnmKnkRY8o5nlseluS/A2K82yd1keI',
  },
  themesCss: {
    url: `${base('themes')}/index.css`,
    sri: 'sha384-cX9DiImFYtbC1qbw36zZmvk6rCgENQ0zAPYNMIkdVN7DPmBezG9Fg2IKnQgA/TNQ',
  },
  behavior: {
    url: `${base('behavior')}/eds-behavior.js`,
    sri: 'sha384-rfydFfPudhCGu96ivufnXL+HpNlXFKF/mEgojSYXYUwzqMBamhwDFGKmOxm2GOVR',
  },
  behaviorCore: {
    url: `${base('behavior')}/eds-behavior-core.js`,
    sri: 'sha384-uMGnlUUG/9qQ4Ow2QtY6phqA84+C414cEtgfSU/Hou7Px/6IH1lZ6xtfzUtZcjqY',
  },
  editor: {
    url: `${base('editor')}/eds-editor.js`,
    sri: 'sha384-vvVFJUYADDG558xYwpFs+8Y9ljVRpwt2bso8OeJYkRpoLS3PhtwjYRy9j7Edrt+o',
  },
} as const;

type Asset = { url: string; sri: string };

/** `<link rel="stylesheet">` com integridade. */
export const cssTag = (a: Asset, indent = '') =>
  `${indent}<link rel="stylesheet" href="${a.url}"\n${indent}      integrity="${a.sri}" crossorigin="anonymous" />`;

/** `<script defer>` com integridade; `extra` = atributos a mais (ex.: `data-eds-manual`). */
export const scriptTag = (a: Asset, indent = '', extra = '') =>
  `${indent}<script src="${a.url}"\n${indent}        integrity="${a.sri}" crossorigin="anonymous"${extra ? ` ${extra}` : ''} defer></script>`;
