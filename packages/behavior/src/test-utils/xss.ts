/**
 * Vetores de injeção usados pelas suítes de segurança. Só para testes. Cada componente que mostra
 * texto vindo de dados recebe todos eles, e a página não pode ganhar elemento nem atributo ativo.
 */
export const XSS_TEXTS: readonly string[] = [
  '<script>window.__xss=1</script>',
  '<img src=x onerror="window.__xss=1">',
  '<svg/onload=window.__xss=1>',
  '<svg><script>window.__xss=1</script></svg>',
  '"><img src=x onerror=window.__xss=1>',
  "' onmouseover='window.__xss=1",
  '" autofocus onfocus="window.__xss=1" x="',
  '</script><script>window.__xss=1</script>',
  '<iframe srcdoc="<script>parent.__xss=1</script>"></iframe>',
  '<a href="javascript:window.__xss=1">clique</a>',
  '<details open ontoggle=window.__xss=1>',
  '<math><mtext></p><img src=x onerror=window.__xss=1></mtext></math>',
  '<noscript><p title="</noscript><img src=x onerror=window.__xss=1>">',
  '<template><img src=x onerror=window.__xss=1></template>',
];

export const XSS_URLS: readonly string[] = [
  'javascript:window.__xss=1',
  ' JaVaScRiPt:window.__xss=1',
  'java\nscript:window.__xss=1',
  '\tjavascript:window.__xss=1',
  '\u0001javascript:window.__xss=1',
  'vbscript:msgbox(1)',
  'data:text/html,<script>window.__xss=1</script>',
  'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" onload="window.__xss=1"/>',
  'file:///etc/passwd',
];

const URL_ATTRIBUTES = [
  'href',
  'src',
  'action',
  'formaction',
  'poster',
  'data',
  'xlink:href',
] as const;

/** Marca que só os vetores usam: o que carrega ela num lugar ativo veio da injeção. */
const MARK = '__xss';

/** O que há de ativo e perigoso na árvore. Lista vazia = nada foi injetado. */
export function findInjections(root: ParentNode): string[] {
  const found: string[] = [];
  for (const el of root.querySelectorAll('*')) {
    const tag = el.localName;
    if (tag === 'script' && el.getAttribute('type') !== 'application/json') found.push('<script>');
    if (tag === 'iframe' && el.hasAttribute('srcdoc')) found.push('<iframe srcdoc>');
    for (const { name, value } of el.attributes) {
      // Atributo `on*`: o handler roda mesmo sem a marca (os testes não usam nenhum de propósito).
      if (/^on[a-z]+$/i.test(name)) found.push(`<${tag} ${name}="${value}">`);
      if (name === 'style' && value.includes(MARK)) found.push(`<${tag} style>`);
    }
    for (const name of URL_ATTRIBUTES) {
      const value = el.getAttribute(name);
      if (value === null) continue;
      // Mesma leitura do navegador: controles e espaços à esquerda e quebras no meio não contam.
      // eslint-disable-next-line no-control-regex
      const normal = value.replace(/[\u0000-\u0020]/g, '').toLowerCase();
      if (/^(?:javascript|vbscript|file):|^data:(?!image\/(?:png|jpeg|gif|webp|avif))/.test(normal))
        found.push(`<${tag} ${name}="${value}">`);
    }
    if (el instanceof HTMLTemplateElement) found.push(...findInjections(el.content));
  }
  return found;
}
