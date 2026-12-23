import {
  DOMParser as PMDOMParser,
  DOMSerializer,
  type Node as PMNode,
  type Schema,
} from 'prosemirror-model';
import { policyOf, resolveProviders, type EmbedOptions } from './embed';
import { basicSchema, schemaFor, type EditorPreset } from './schema';

const serializers = new WeakMap<Schema, DOMSerializer>();
const parsers = new WeakMap<Schema, PMDOMParser>();

function serializerOf(schema: Schema): DOMSerializer {
  let s = serializers.get(schema);
  if (!s) serializers.set(schema, (s = DOMSerializer.fromSchema(schema)));
  return s;
}

function parserOf(schema: Schema): PMDOMParser {
  let p = parsers.get(schema);
  if (!p) parsers.set(schema, (p = PMDOMParser.fromSchema(schema)));
  return p;
}

/** Documento inerte: não executa script nem carrega imagem, em nenhum navegador. */
function inertDocument(): Document {
  return document.implementation.createHTMLDocument('');
}

function parseBody(html: string): HTMLElement {
  return new window.DOMParser().parseFromString(html, 'text/html').body;
}

/** O HTML (já limpo) como documento do esquema. */
export function htmlToDoc(html: string, schema: Schema = basicSchema): PMNode {
  const body = parseBody(html);
  if (schema.nodes.figure) unwrapLoneImages(body);
  unwrapInlineBlocks(body);
  return parserOf(schema).parse(body);
}

/** `<p><img></p>` é uma imagem sozinha: sem isso o parágrafo vazio sobraria antes da figura. */
function unwrapLoneImages(body: HTMLElement): void {
  for (const p of Array.from(body.querySelectorAll('p'))) {
    const only = p.children.length === 1 ? p.firstElementChild : null;
    if (only instanceof HTMLImageElement && (p.textContent ?? '').trim() === '') {
      p.replaceWith(only);
    }
  }
}

/** Termo e autor da citação só têm texto: o `<p>` (ou título) dentro deles sai, o texto fica. */
export function unwrapInlineBlocks(body: HTMLElement): void {
  const inner = 'p, div, h1, h2, h3, h4, h5, h6';
  for (const box of Array.from(body.querySelectorAll('dt, cite'))) {
    for (const el of Array.from(box.querySelectorAll(inner))) unwrap(el);
  }
}

/** O HTML (já limpo) como fatia do esquema, para inserir no cursor (modelos, Markdown). */
export function htmlToSlice(html: string, schema: Schema) {
  const body = parseBody(html);
  if (schema.nodes.figure) unwrapLoneImages(body);
  unwrapInlineBlocks(body);
  return parserOf(schema).parseSlice(body);
}

function isPlainParagraph(el: Element | null): el is HTMLParagraphElement {
  return el instanceof HTMLParagraphElement && !el.hasAttribute('class');
}

function unwrap(p: Element): void {
  p.replaceWith(...Array.from(p.childNodes));
}

const isBlank = (el: Element): boolean =>
  (el.textContent ?? '').trim() === '' && !el.querySelector('img, iframe, hr, table');

/**
 * Deixa o HTML mais enxuto sem mudar o significado: `<li><p>x</p></li>` vira `<li>x</li>`
 * (também com sublista depois; vale para `dd`), `<td><p>x</p></td>` vira `<td>x</td>`, a linha
 * de autor vazia da citação sai, como a citação, o termo e a descrição sem conteúdo, e a primeira linha só de `<th>` vai para `<thead>` e ganha
 * `scope="col"`. A leitura de volta (`htmlToDoc`) reconstrói os parágrafos.
 */
function tidy(root: HTMLElement): void {
  for (const li of Array.from(root.querySelectorAll('li, dd'))) {
    const first = li.firstElementChild;
    const rest = Array.from(li.children).slice(1);
    if (isPlainParagraph(first) && rest.every((el) => /^(UL|OL)$/.test(el.tagName))) unwrap(first);
  }
  for (const cite of Array.from(root.querySelectorAll('blockquote > cite'))) {
    if (cite.childNodes.length === 0) cite.remove();
  }
  for (const dd of Array.from(root.querySelectorAll('dd'))) if (isBlank(dd)) dd.remove();
  // O termo vazio que ainda tem descrição fica: sem ele a descrição passaria ao termo anterior.
  for (const dt of Array.from(root.querySelectorAll('dt'))) {
    if (isBlank(dt) && dt.nextElementSibling?.tagName !== 'DD') dt.remove();
  }
  for (const box of Array.from(root.querySelectorAll('dl, blockquote'))) {
    if (isBlank(box)) box.remove();
  }
  for (const cell of Array.from(root.querySelectorAll('td, th'))) {
    const only = cell.children.length === 1 ? cell.firstElementChild : null;
    if (isPlainParagraph(only)) unwrap(only);
  }
  for (const tbody of Array.from(root.querySelectorAll('table > tbody'))) {
    const first = tbody.firstElementChild;
    if (!(first instanceof HTMLTableRowElement) || first.cells.length === 0) continue;
    const header = Array.from(first.cells).every((cell) => cell.tagName === 'TH');
    if (!header) continue;
    for (const cell of Array.from(first.cells)) cell.setAttribute('scope', 'col');
    if (tbody.children.length > 1) {
      const thead = tbody.ownerDocument.createElement('thead');
      thead.append(first);
      tbody.before(thead);
    }
  }
}

/** Um documento vazio (um parágrafo sem texto) sai como texto vazio. */
export function isDocEmpty(doc: PMNode): boolean {
  if (doc.childCount !== 1) return false;
  const first = doc.firstChild;
  return !!first && first.type.name === 'paragraph' && first.content.size === 0;
}

/** Serializa o documento em HTML (sem `style=`). */
export function docToHtml(doc: PMNode): string {
  if (isDocEmpty(doc)) return '';
  const holder = inertDocument().createElement('div');
  holder.append(
    serializerOf(doc.type.schema).serializeFragment(doc.content, {
      document: holder.ownerDocument,
    }),
  );
  tidy(holder);
  return holder.innerHTML;
}

export interface SanitizeOptions {
  /** Edição cujo esquema vale (padrão basic). */
  preset?: EditorPreset;
  /** Provedores de mídia permitidos (só na edição Completa; sem eles, iframe é removido). */
  embeds?: EmbedOptions;
}

/**
 * Limpa um HTML qualquer segundo o esquema: lê pelo esquema (o que ele não conhece é descartado:
 * script, style, atributos on* e style=, javascript:…) e serializa de volta. Use também
 * no servidor, antes de gravar: o navegador do usuário não é fronteira de confiança.
 */
export function sanitizeHtml(html: string, options: SanitizeOptions = {}): string {
  const schema = schemaFor(options.preset ?? 'basic', policyOf(resolveProviders(options.embeds)));
  return docToHtml(htmlToDoc(html, schema));
}
