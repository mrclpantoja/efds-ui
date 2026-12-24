import {
  Schema,
  type DOMOutputSpec,
  type MarkSpec,
  type Node as PMNode,
  type NodeSpec,
} from 'prosemirror-model';
import { tableNodes } from 'prosemirror-tables';
import { isAllowedEmbed, normalizeSrcset, safeImageSrc, type EmbedPolicy } from './embed';
import { safeHref } from './url';

export type Align = 'left' | 'center' | 'right' | 'justify';
export type FontFamily = 'serif' | 'mono';

const ALIGNS: readonly Align[] = ['left', 'center', 'right', 'justify'];
const ALIGN_CLASS = 'eds-prose-align-';
const FONT_CLASS = 'eds-prose-font-';

function alignClass(align: Align): Record<string, string> | null {
  return align === 'left' ? null : { class: `${ALIGN_CLASS}${align}` };
}

/** Alinhamento de um elemento: classe do efDS, `style="text-align"` ou `align=` (Word, Google Docs). */
function alignFromDom(dom: HTMLElement): Align {
  for (const align of ALIGNS) if (dom.classList.contains(`${ALIGN_CLASS}${align}`)) return align;
  const raw = (dom.style.textAlign || dom.getAttribute('align') || '').toLowerCase();
  if (raw === 'center' || raw === 'right' || raw === 'justify') return raw;
  if (raw === 'end') return 'right';
  return 'left';
}

const blockAttrs = (dom: HTMLElement) => ({ align: alignFromDom(dom) });

function headingRule(tag: string, level: number) {
  return { tag, getAttrs: (dom: HTMLElement) => ({ level, align: alignFromDom(dom) }) };
}

/** `start` de uma lista numerada; o que não for inteiro vale 1. */
function listStart(value: string | null): number {
  return value && /^-?\d{1,6}$/.test(value.trim()) ? Number(value) : 1;
}

/**
 * Citação, linha divisória e lista de termos não cabem num item de lista nem numa célula: lá a
 * marcação é ignorada e o texto fica (sem isto, o ProseMirror partiria a lista ou a tabela).
 */
const outsideItems = (dom: HTMLElement) =>
  dom.parentElement?.closest('li, td, th, dt, caption, figcaption') ? false : null;

const baseNodes: Record<string, NodeSpec> = {
  doc: { content: 'block+' },
  paragraph: {
    content: 'inline*',
    group: 'block content_block',
    attrs: { align: { default: 'left' } },
    parseDOM: [{ tag: 'p', getAttrs: (dom) => blockAttrs(dom) }],
    toDOM(node: PMNode): DOMOutputSpec {
      const attrs = alignClass(node.attrs.align as Align);
      return attrs ? ['p', attrs, 0] : ['p', 0];
    },
  },
  heading: {
    content: 'inline*',
    group: 'block content_block',
    defining: true,
    attrs: { level: { default: 2 }, align: { default: 'left' } },
    // H1 não existe no conteúdo (o da página é do aplicativo): h1 e h2 viram título 2.
    parseDOM: [
      headingRule('h1', 2),
      headingRule('h2', 2),
      headingRule('h3', 3),
      headingRule('h4', 4),
      headingRule('h5', 4),
      headingRule('h6', 4),
    ],
    toDOM(node: PMNode): DOMOutputSpec {
      const tag = `h${node.attrs.level as number}`;
      const attrs = alignClass(node.attrs.align as Align);
      return attrs ? [tag, attrs, 0] : [tag, 0];
    },
  },
  bullet_list: {
    content: 'list_item+',
    group: 'block content_block',
    parseDOM: [{ tag: 'ul' }],
    toDOM: () => ['ul', 0],
  },
  ordered_list: {
    content: 'list_item+',
    group: 'block content_block',
    attrs: { start: { default: 1 } },
    parseDOM: [{ tag: 'ol', getAttrs: (dom) => ({ start: listStart(dom.getAttribute('start')) }) }],
    toDOM(node: PMNode): DOMOutputSpec {
      const start = node.attrs.start as number;
      return start === 1 ? ['ol', 0] : ['ol', { start: String(start) }, 0];
    },
  },
  list_item: {
    content: '(paragraph | heading) (paragraph | heading | bullet_list | ordered_list)*',
    defining: true,
    parseDOM: [{ tag: 'li' }],
    toDOM: () => ['li', 0],
  },
  blockquote: {
    content: '(content_block | quote_author)+',
    group: 'block content_block',
    defining: true,
    parseDOM: [{ tag: 'blockquote', getAttrs: outsideItems }],
    toDOM: () => ['blockquote', 0],
  },
  // Autor da citação: `<cite>` direto no `<blockquote>`. No meio do texto, `<cite>` é marca.
  quote_author: {
    content: 'inline*',
    defining: true,
    parseDOM: [{ tag: 'cite', context: 'blockquote/', priority: 60 }],
    toDOM: () => ['cite', 0],
  },
  horizontal_rule: {
    group: 'block content_block',
    parseDOM: [{ tag: 'hr', getAttrs: outsideItems }],
    toDOM: () => ['hr'],
  },
  text: { group: 'inline' },
  hard_break: {
    inline: true,
    group: 'inline',
    selectable: false,
    parseDOM: [{ tag: 'br' }],
    toDOM: () => ['br'],
  },
};

const MONO_STYLE = /\b(courier|consolas|monaco|menlo|monospace|lucida console)\b/i;

const isBold = (value: string) => /^(bold(er)?|[5-9]\d{2,})$/.test(value);

// A ordem das marcas é a do aninhamento na saída (a primeira fica por fora): `small` e `cite`
// envolvem links e negritos; `sup` e `sub` ficam por dentro, para não partir um link em dois.
const baseMarks: Record<string, MarkSpec> = {
  cite: {
    parseDOM: [{ tag: 'cite' }],
    toDOM: () => ['cite', 0],
  },
  link: {
    attrs: { href: {}, target: { default: null } },
    inclusive: false,
    parseDOM: [
      {
        tag: 'a[href]',
        getAttrs(dom) {
          const href = safeHref(dom.getAttribute('href'));
          if (href === null) return false;
          return { href, target: dom.getAttribute('target') === '_blank' ? '_blank' : null };
        },
      },
    ],
    toDOM(mark): DOMOutputSpec {
      const attrs: Record<string, string> = { href: mark.attrs.href as string };
      if (mark.attrs.target === '_blank') {
        attrs.target = '_blank';
        attrs.rel = 'noopener noreferrer';
      }
      return ['a', attrs, 0];
    },
  },
  font: {
    attrs: { family: { default: 'serif' } },
    parseDOM: [
      {
        tag: 'span',
        getAttrs(dom) {
          if (dom.classList.contains(`${FONT_CLASS}serif`)) return { family: 'serif' };
          if (dom.classList.contains(`${FONT_CLASS}mono`)) return { family: 'mono' };
          return false;
        },
      },
      { tag: 'code', getAttrs: () => ({ family: 'mono' }) },
      {
        style: 'font-family',
        getAttrs: (value) => (MONO_STYLE.test(value) ? { family: 'mono' } : false),
      },
    ],
    toDOM: (mark): DOMOutputSpec => [
      'span',
      { class: `${FONT_CLASS}${mark.attrs.family as string}` },
      0,
    ],
  },
  strong: {
    parseDOM: [
      { tag: 'strong' },
      // Google Docs envolve tudo num <b style="font-weight:normal">.
      { tag: 'b', getAttrs: (dom) => dom.style.fontWeight !== 'normal' && null },
      { style: 'font-weight', getAttrs: (value) => isBold(value) && null },
    ],
    toDOM: () => ['strong', 0],
  },
  em: {
    parseDOM: [
      { tag: 'em' },
      { tag: 'i', getAttrs: (dom) => dom.style.fontStyle !== 'normal' && null },
      { style: 'font-style=italic' },
    ],
    toDOM: () => ['em', 0],
  },
  underline: {
    parseDOM: [
      { tag: 'u' },
      { style: 'text-decoration', getAttrs: (v) => /underline/.test(v) && null },
    ],
    toDOM: () => ['u', 0],
  },
  strike: {
    parseDOM: [
      { tag: 's' },
      { tag: 'strike' },
      { tag: 'del' },
      { style: 'text-decoration', getAttrs: (v) => /line-through/.test(v) && null },
    ],
    toDOM: () => ['s', 0],
  },
  superscript: {
    excludes: 'superscript subscript',
    // O Google Docs usa vertical-align no lugar de <sup> e <sub>.
    parseDOM: [{ tag: 'sup' }, { style: 'vertical-align=super' }],
    toDOM: () => ['sup', 0],
  },
  subscript: {
    excludes: 'superscript subscript',
    parseDOM: [{ tag: 'sub' }, { style: 'vertical-align=sub' }],
    toDOM: () => ['sub', 0],
  },
};

const FILE_CLASS = 'eds-prose-file';

/** Link da edição Completa: o mesmo da Básica, mais a marca de arquivo anexado. */
const fileLink: MarkSpec = {
  ...baseMarks.link,
  attrs: { ...baseMarks.link!.attrs, file: { default: false } },
  parseDOM: [
    {
      tag: 'a[href]',
      getAttrs(dom) {
        const href = safeHref(dom.getAttribute('href'));
        if (href === null) return false;
        return {
          href,
          target: dom.getAttribute('target') === '_blank' ? '_blank' : null,
          file: dom.classList.contains(FILE_CLASS),
        };
      },
    },
  ],
  toDOM(mark): DOMOutputSpec {
    const attrs: Record<string, string> = {};
    if (mark.attrs.file) attrs.class = FILE_CLASS;
    attrs.href = mark.attrs.href as string;
    if (mark.attrs.target === '_blank') {
      attrs.target = '_blank';
      attrs.rel = 'noopener noreferrer';
    }
    return ['a', attrs, 0];
  },
};

/** Só na edição Completa: nota em letra menor (fonte de tabela, observação). */
const fullMarks: Record<string, MarkSpec> = {
  small: {
    parseDOM: [{ tag: 'small' }],
    toDOM: () => ['small', 0],
  },
  // A chave repetida mantém a posição (ordem de aninhamento) das marcas da Básica.
  ...baseMarks,
  link: fileLink,
};

export type EditorPreset = 'basic' | 'full';

/** Sem mesclar células: `colspan`/`rowspan` vindos de HTML colado são ignorados. */
const plainCell = (tag: string) => [
  { tag, getAttrs: () => ({ colspan: 1, rowspan: 1, colwidth: null }) },
];

function basicTable(): Record<string, NodeSpec> {
  const table = tableNodes({
    tableGroup: 'block content_block',
    cellContent: 'paragraph+',
    cellAttributes: {},
  });
  table.table_cell = { ...table.table_cell, parseDOM: plainCell('td') };
  table.table_header = { ...table.table_header, parseDOM: plainCell('th') };
  return table;
}

/** Tabela da edição Completa: mescla, alinhamento por célula e legenda (`<caption>`). */
function fullTable(): Record<string, NodeSpec> {
  const table = tableNodes({
    tableGroup: 'block content_block',
    cellContent: 'paragraph+',
    cellAttributes: {
      align: {
        default: 'left',
        getFromDOM: (dom) => alignFromDom(dom),
        setDOMAttr(value, attrs) {
          if (value && value !== 'left') attrs.class = `${ALIGN_CLASS}${value as string}`;
        },
      },
    },
  });
  table.table = {
    ...table.table,
    attrs: { caption: { default: null } },
    parseDOM: [
      {
        tag: 'table',
        getAttrs(dom) {
          const caption = dom.querySelector(':scope > caption')?.textContent?.trim();
          return { caption: caption || null };
        },
      },
      // O texto da legenda vai para o atributo; o elemento em si não vira conteúdo.
      { tag: 'caption', ignore: true },
    ],
    toDOM(node: PMNode): DOMOutputSpec {
      const caption = node.attrs.caption as string | null;
      return caption ? ['table', ['caption', caption], ['tbody', 0]] : ['table', ['tbody', 0]];
    },
  };
  return table;
}

/** Tamanho e posição da imagem. `full` ocupa a largura do texto, e aí a posição não se aplica. */
export const FIGURE_SIZES = ['full', 'md', 'sm'] as const;
export const FIGURE_POSITIONS = ['center', 'left', 'right'] as const;
export type FigureSize = (typeof FIGURE_SIZES)[number];
export type FigurePosition = (typeof FIGURE_POSITIONS)[number];
const FIGURE_CLASS = 'eds-prose-figure-';

function figureClass(size: FigureSize, position: FigurePosition): string | null {
  if (size === 'full') return null;
  const side = position === 'center' ? '' : ` ${FIGURE_CLASS}${position}`;
  return `${FIGURE_CLASS}${size}${side}`;
}

export const EMBED_RATIOS = ['16x9', '4x3', '1x1'] as const;
export type EmbedRatio = (typeof EMBED_RATIOS)[number];
export const EMBED_SANDBOX = 'allow-scripts allow-same-origin allow-presentation allow-popups';
export const EMBED_REFERRER_POLICY = 'strict-origin-when-cross-origin';

function positiveInt(value: string | null): number | null {
  if (!value || !/^\d{1,5}$/.test(value)) return null;
  const n = Number(value);
  return n > 0 ? n : null;
}

function fullNodes(policy: EmbedPolicy): Record<string, NodeSpec> {
  const embedAttrs = (src: string | null, title: string | null, dom: HTMLElement) => {
    const safe = isAllowedEmbed(src, policy);
    // Sem título não há como descrever a mídia (WCAG 4.1.2): o iframe é descartado.
    if (!safe || !title?.trim()) return false;
    const ratio = EMBED_RATIOS.find((r) => dom.classList.contains(`eds-prose-embed-${r}`));
    return { src: safe, title: title.trim(), ratio: ratio ?? '16x9' };
  };
  return {
    image: {
      atom: true,
      draggable: true,
      attrs: {
        // Padrão vazio só para o ProseMirror conseguir preencher a figura; todo caminho real traz src.
        src: { default: '' },
        alt: { default: null },
        srcset: { default: null },
        sizes: { default: null },
        width: { default: null },
        height: { default: null },
      },
      parseDOM: [
        {
          tag: 'img[src]',
          getAttrs(dom) {
            const src = safeImageSrc(dom.getAttribute('src'));
            if (src === null) return false;
            const sizes = dom.getAttribute('sizes');
            return {
              src,
              alt: dom.getAttribute('alt'),
              srcset: normalizeSrcset(dom.getAttribute('srcset')),
              sizes: sizes && /^[\w\s().,%+*/-]{1,200}$/.test(sizes) ? sizes.trim() : null,
              width: positiveInt(dom.getAttribute('width')),
              height: positiveInt(dom.getAttribute('height')),
            };
          },
        },
      ],
      toDOM(node: PMNode): DOMOutputSpec {
        const a = node.attrs;
        const attrs: Record<string, string> = { src: a.src as string };
        if (a.alt !== null) attrs.alt = a.alt as string;
        if (a.srcset) attrs.srcset = a.srcset as string;
        if (a.srcset && a.sizes) attrs.sizes = a.sizes as string;
        if (a.width) attrs.width = String(a.width);
        if (a.height) attrs.height = String(a.height);
        attrs.loading = 'lazy';
        attrs.decoding = 'async';
        return ['img', attrs];
      },
    },
    figcaption: {
      content: 'inline*',
      parseDOM: [{ tag: 'figcaption' }],
      toDOM: () => ['figcaption', 0],
    },
    figure: {
      content: 'image figcaption?',
      group: 'block content_block',
      defining: true,
      isolating: true,
      attrs: { size: { default: 'full' }, position: { default: 'center' } },
      parseDOM: [
        {
          tag: 'figure',
          getAttrs(dom) {
            const has = (name: string) => dom.classList.contains(`${FIGURE_CLASS}${name}`);
            const size = FIGURE_SIZES.find(has) ?? 'full';
            const position = size === 'full' ? undefined : FIGURE_POSITIONS.find(has);
            return { size, position: position ?? 'center' };
          },
        },
      ],
      toDOM(node: PMNode): DOMOutputSpec {
        const name = figureClass(
          node.attrs.size as FigureSize,
          node.attrs.position as FigurePosition,
        );
        return name ? ['figure', { class: name }, 0] : ['figure', 0];
      },
    },
    embed: {
      atom: true,
      draggable: true,
      group: 'block content_block',
      attrs: { src: {}, title: {}, ratio: { default: '16x9' } },
      parseDOM: [
        {
          tag: 'div.eds-prose-embed',
          getAttrs(dom) {
            const frame = dom.querySelector('iframe');
            return embedAttrs(
              frame?.getAttribute('src') ?? null,
              frame?.getAttribute('title') ?? null,
              dom,
            );
          },
        },
        {
          tag: 'iframe[src]',
          getAttrs: (dom) => embedAttrs(dom.getAttribute('src'), dom.getAttribute('title'), dom),
        },
      ],
      toDOM(node: PMNode): DOMOutputSpec {
        return [
          'div',
          { class: `eds-prose-embed eds-prose-embed-${node.attrs.ratio as string}` },
          [
            'iframe',
            {
              src: node.attrs.src as string,
              title: node.attrs.title as string,
              sandbox: EMBED_SANDBOX,
              loading: 'lazy',
              referrerpolicy: EMBED_REFERRER_POLICY,
              allowfullscreen: '',
            },
          ],
        ];
      },
    },
    // Lista de termos: um termo pode ter várias descrições.
    term_list: {
      content: '(term | description)+',
      group: 'block content_block',
      parseDOM: [{ tag: 'dl', getAttrs: outsideItems }],
      toDOM: () => ['dl', 0],
    },
    term: {
      content: 'inline*',
      defining: true,
      // Backspace e Delete genéricos não atravessam a borda (ver termDelete em commands-quote).
      isolating: true,
      parseDOM: [{ tag: 'dt', getAttrs: outsideItems }],
      toDOM: () => ['dt', 0],
    },
    description: {
      content: 'content_block+',
      defining: true,
      isolating: true,
      parseDOM: [{ tag: 'dd', getAttrs: outsideItems }],
      toDOM: () => ['dd', 0],
    },
    code_block: {
      content: 'text*',
      marks: '',
      group: 'block content_block',
      code: true,
      defining: true,
      parseDOM: [{ tag: 'pre', preserveWhitespace: 'full' }],
      toDOM: () => ['pre', ['code', 0]],
    },
    columns: {
      content: 'column{2,3}',
      group: 'block',
      defining: true,
      isolating: true,
      parseDOM: [{ tag: 'div.eds-prose-columns' }],
      toDOM: (node: PMNode): DOMOutputSpec => [
        'div',
        { class: `eds-prose-columns eds-prose-columns-${node.childCount}` },
        0,
      ],
    },
    column: {
      content: 'content_block+',
      defining: true,
      isolating: true,
      parseDOM: [{ tag: 'div.eds-prose-column' }],
      toDOM: () => ['div', { class: 'eds-prose-column' }, 0],
    },
  };
}

/** Esquema da edição Básica. */
export const basicSchema = new Schema({
  nodes: { ...baseNodes, ...basicTable() },
  marks: baseMarks,
});

const fullSchemas = new Map<string, Schema>();

/**
 * Esquema da edição Completa. Os hosts de iframe permitidos entram no esquema (o que não
 * estiver na lista é descartado ao ler o HTML), por isso há um esquema por política.
 */
export function createFullSchema(policy: EmbedPolicy = { hosts: [] }): Schema {
  const key = [...policy.hosts].sort().join('|');
  let schema = fullSchemas.get(key);
  if (!schema) {
    schema = new Schema({
      nodes: { ...baseNodes, ...fullNodes(policy), ...fullTable() },
      marks: fullMarks,
    });
    fullSchemas.set(key, schema);
  }
  return schema;
}

export function schemaFor(preset: EditorPreset, policy?: EmbedPolicy): Schema {
  return preset === 'full' ? createFullSchema(policy) : basicSchema;
}
