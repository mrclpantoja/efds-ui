/**
 * Endereços públicos da versão publicada (npm + jsDelivr), fonte única das páginas de instalação.
 * Ao publicar uma versão nova: trocar VERSION e recalcular os hashes SRI (sha384 do arquivo do CDN).
 */
export const VERSION = '1.1.0';

const base = (pkg: string) => `https://cdn.jsdelivr.net/npm/@efds-ui/${pkg}@${VERSION}/dist`;

export const cdn = {
  coreCss: {
    url: `${base('core')}/index.css`,
    sri: 'sha384-4UAeDsdEKIhVbBornCz3x5geUugzeOCr05TOfqK/8tlcWYX/TEnfxw1OXYvyJK60',
  },
  themesCss: {
    url: `${base('themes')}/index.css`,
    sri: 'sha384-cX9DiImFYtbC1qbw36zZmvk6rCgENQ0zAPYNMIkdVN7DPmBezG9Fg2IKnQgA/TNQ',
  },
  behavior: {
    url: `${base('behavior')}/eds-behavior.js`,
    sri: 'sha384-7djyhUTLrcyiLlCfHfFKgHiZ2XR0F7FiLPmL81at2sns/mSaGCL0FDuQ2BXuR6cO',
  },
  behaviorCore: {
    url: `${base('behavior')}/eds-behavior-core.js`,
    sri: 'sha384-QLSEmFW1jqAqxTu8rJ+t386kw6Xo/x3386DeZ1UN5KJiAMAM2t54X15iB01xePAa',
  },
  editor: {
    url: `${base('editor')}/eds-editor.js`,
    sri: 'sha384-96lHkle0R6axzRVtgh9TAa7QJ9kclLfnrD8hyk165JAFAbziD5CP2rapBvmixlFz',
  },
} as const;

type Asset = { url: string; sri: string };

/** `<link rel="stylesheet">` com integridade. */
export const cssTag = (a: Asset, indent = '') =>
  `${indent}<link rel="stylesheet" href="${a.url}"\n${indent}      integrity="${a.sri}" crossorigin="anonymous" />`;

/** `<script defer>` com integridade; `extra` = atributos a mais (ex.: `data-eds-manual`). */
export const scriptTag = (a: Asset, indent = '', extra = '') =>
  `${indent}<script src="${a.url}"\n${indent}        integrity="${a.sri}" crossorigin="anonymous"${extra ? ` ${extra}` : ''} defer></script>`;
