/**
 * Preparo do HTML colado, antes de o esquema ler. O esquema já descarta tudo que não conhece
 * (estilos, classes, `script`…); aqui só se recupera estrutura que o Word e similares
 * escondem: itens de lista são `<p style="mso-list:…">` e não `<li>`.
 */
import { unwrapInlineBlocks } from './html';
import { BULLET_CHARS } from './paste-chars';

function levelOf(style: string): number {
  const match = /mso-list:[^;]*level(\d+)/i.exec(style);
  return match ? Number(match[1]) : 1;
}

/**
 * Lista do Word: a marca ("1." ou "·") fica num `<span style="mso-list:Ignore">`. Devolve o
 * número da marca (1 quando é letra ou romano) ou `null` se a lista é de marcadores.
 */
function orderedMarker(paragraph: Element): number | null {
  const marker = Array.from(paragraph.querySelectorAll('span')).find((span) =>
    /mso-list:\s*ignore/i.test(span.getAttribute('style') ?? ''),
  );
  const text = (marker?.textContent ?? '').trim();
  if (marker) marker.remove();
  if (BULLET_CHARS.test(text) || !/^(\d+|[a-z]|[ivxlcdm]+)[.)]$/i.test(text)) return null;
  return /^\d/.test(text) ? parseInt(text, 10) : 1;
}

function convertWordLists(root: HTMLElement): void {
  const doc = root.ownerDocument;
  const items = Array.from(root.querySelectorAll('p')).filter((p) =>
    /mso-list:/i.test(p.getAttribute('style') ?? ''),
  );
  let expectedNext: Element | null = null;
  let stack: { level: number; list: Element }[] = [];
  for (const p of items) {
    // Itens consecutivos formam uma lista; qualquer outro nó entre eles recomeça.
    if (p !== expectedNext) stack = [];
    const level = levelOf(p.getAttribute('style') ?? '');
    const marker = orderedMarker(p);
    while (stack.length > 0 && (stack[stack.length - 1]?.level ?? 0) > level) stack.pop();
    let top = stack[stack.length - 1];
    if (!top || top.level < level) {
      const list = doc.createElement(marker === null ? 'ul' : 'ol');
      // Lista interrompida por um parágrafo ou tabela: continua do número que o Word mostrava.
      if (marker !== null && marker !== 1) list.setAttribute('start', String(marker));
      if (top) {
        const parentItem =
          top.list.lastElementChild ?? top.list.appendChild(doc.createElement('li'));
        parentItem.appendChild(list);
      } else {
        p.before(list);
      }
      top = { level, list };
      stack.push(top);
    }
    const li = doc.createElement('li');
    li.append(...Array.from(p.childNodes));
    top.list.append(li);
    expectedNext = p.nextElementSibling;
    p.remove();
  }
}

/** Estilos "Citação" e "Citação Intensa" do Word: parágrafos seguidos formam uma citação. */
function convertWordQuotes(root: HTMLElement): void {
  for (const p of Array.from(root.querySelectorAll('p.MsoQuote, p.MsoIntenseQuote'))) {
    const previous = p.previousElementSibling;
    if (previous?.hasAttribute('data-word-quote')) {
      previous.append(p);
      continue;
    }
    const quote = root.ownerDocument.createElement('blockquote');
    quote.setAttribute('data-word-quote', '');
    p.before(quote);
    quote.append(p);
  }
}

const OFFICE = /urn:schemas-microsoft-com:office|mso-|class="?Mso|<o:p>|<w:/i;

const isBlank = (el: Element): boolean =>
  (el.textContent ?? '').replace(/[\s\u00a0\u200b]+/g, '') === '' &&
  el.querySelector('img, br, iframe, table, hr') === null;

/**
 * Limpeza extra do que vem do Word (e do Excel/Outlook): remove elementos de namespace do Office
 * (`o:p`, `v:*`, `w:*`), quebras de página, parágrafos vazios usados como espaçamento e
 * espaços não separáveis em sequência (`mso-spacerun`). Classes `Mso*`, `style=` e `mso-*` já são
 * descartados pelo esquema.
 */
function cleanOffice(body: HTMLElement): void {
  for (const el of Array.from(body.querySelectorAll('*'))) {
    if (el.tagName.includes(':') || el.localName === 'xml') el.remove();
  }
  for (const br of Array.from(body.querySelectorAll('br'))) {
    if (br.hasAttribute('clear') || /page-break/i.test(br.getAttribute('style') ?? '')) br.remove();
  }
  const walker = body.ownerDocument.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  while (walker.nextNode()) texts.push(walker.currentNode as Text);
  for (const node of texts) {
    if (node.parentElement?.closest('pre')) continue;
    node.data = node.data.replace(/\u00a0{2,}/g, ' ').replace(/\u00a0/g, ' ');
  }
  for (const p of Array.from(body.querySelectorAll('p, h1, h2, h3, h4, h5, h6'))) {
    if (p.closest('td, th, li')) continue;
    if (isBlank(p)) p.remove();
  }
}

export interface PasteOptions {
  /** Edição Completa: limpa também o lixo do Office. */
  office?: boolean;
}

/** HTML colado → HTML pronto para o esquema ler. */
export function prepareClipboardHtml(html: string, options: PasteOptions = {}): string {
  const parsed = new window.DOMParser().parseFromString(html, 'text/html');
  const body = parsed.body;
  // Comentários condicionais do Office e as tags `o:p` não têm conteúdo útil.
  const walker = parsed.createTreeWalker(body, NodeFilter.SHOW_COMMENT);
  const comments: Node[] = [];
  while (walker.nextNode()) comments.push(walker.currentNode);
  for (const comment of comments) comment.parentNode?.removeChild(comment);
  for (const el of Array.from(body.querySelectorAll('o\\:p, meta, link, style, script')))
    el.remove();
  if (options.office && OFFICE.test(html)) cleanOffice(body);
  convertWordLists(body);
  convertWordQuotes(body);
  unwrapInlineBlocks(body);
  return body.innerHTML;
}
