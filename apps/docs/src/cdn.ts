/**
 * Endereços públicos da versão publicada (npm + jsDelivr), fonte única das páginas de instalação.
 * Ao publicar uma versão nova: trocar VERSION e recalcular os hashes SRI (sha384 do arquivo do CDN).
 */
export const VERSION = '1.6.0';

const base = (pkg: string) => `https://cdn.jsdelivr.net/npm/@efds-ui/${pkg}@${VERSION}/dist`;

export const cdn = {
  coreCss: {
    url: `${base('core')}/index.css`,
    sri: 'sha384-Z8HGcWU5lNT02MQQisQ9O4Zjqalurufy+WyFnHwEoyOgdXJFYuzhQ0XeXyz79ZTW',
  },
  themesCss: {
    url: `${base('themes')}/index.css`,
    sri: 'sha384-xIDZWFbgdxf15J+IO33EUnD4BNI8EoJvwj5UeTvDAdYssgcHvpOj1FvofDocweYp',
  },
  behavior: {
    url: `${base('behavior')}/eds-behavior.js`,
    sri: 'sha384-VIn7A/Gmt+ksAhUJy5V2R1mneH7W795iAqT5Hr32VubUmBHSaHsOSRuJBWFt3O2W',
  },
  behaviorCore: {
    url: `${base('behavior')}/eds-behavior-core.js`,
    sri: 'sha384-6DRV9R8C9NnqM3CkJMzX9WhAOr5eRdaz8061igXHnqcUXTaOF3wBmsJZq6l/Icvi',
  },
  editor: {
    url: `${base('editor')}/eds-editor.js`,
    sri: 'sha384-JK8sUIoWOTNB2C0W+dONZYUFLdJ4uMK6eUeqV+kbW1mCAHmswpQEziY4iRBNfPsV',
  },
  charts: {
    url: `${base('charts')}/eds-charts.js`,
    sri: 'sha384-+Njn91IHjJ3AYRhs33fuXJdR2KABhI8EBouCUmaxIORe+k4AV+i2VGVISoDHxIOr',
  },
  datagrid: {
    url: `${base('datagrid')}/eds-datagrid.js`,
    sri: 'sha384-ekDPRE5l9asEEJG2UJNG6BfbVbnBLfNIfgg8LmlhwtMS689sixKOfgMgXkeRomZ3',
  },
} as const;

type Asset = { url: string; sri: string };

/** `<link rel="stylesheet">` com integridade. */
export const cssTag = (a: Asset, indent = '') =>
  `${indent}<link rel="stylesheet" href="${a.url}"\n${indent}      integrity="${a.sri}" crossorigin="anonymous" />`;

/** `<script defer>` com integridade; `extra` = atributos a mais (ex.: `data-eds-manual`). */
export const scriptTag = (a: Asset, indent = '', extra = '') =>
  `${indent}<script src="${a.url}"\n${indent}        integrity="${a.sri}" crossorigin="anonymous"${extra ? ` ${extra}` : ''} defer></script>`;
