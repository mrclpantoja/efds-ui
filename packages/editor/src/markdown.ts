/**
 * Markdown ↔ conteúdo do editor, sem dependência. Exporta o documento para Markdown (CommonMark +
 * tabelas GFM + tachado + lista de termos com `: `) e importa Markdown como HTML que o esquema lê em seguida (por isso o
 * HTML escrito no Markdown é tratado como TEXTO, nunca como marcação). O que o Markdown não
 * expressa (sublinhado, alinhamento, fonte serifada, colunas, letra menor, sobrescrito) se perde na
 * exportação; o autor da citação vira a última linha dela, com travessão.
 */
import type { Mark, Node as PMNode } from 'prosemirror-model';

// ---------------------------------------------------------------------------
// Documento → Markdown
// ---------------------------------------------------------------------------

const escapeText = (text: string): string =>
  text
    .replace(/[\\`*_[\]<>]/g, '\\$&')
    .replace(/^(\s*)([#>+:-])(\s)/, '$1\\$2$3')
    .replace(/^(\s*\d+)([.)])(\s)/, '$1\\$2$3')
    .replace(/^(\s*)(-(?:\s*-){2,}\s*)$/, '$1\\$2')
    .replace(/\|/g, '\\|');

function markOrder(mark: Mark): number {
  return { link: 0, strong: 1, em: 2, strike: 3, font: 4 }[mark.type.name] ?? 5;
}

const MARKERS: Record<string, [string, string]> = {
  strong: ['**', '**'],
  em: ['*', '*'],
  strike: ['~~', '~~'],
};

function inlineToMarkdown(node: PMNode): string {
  let out = '';
  let open: Mark[] = [];
  const closeAll = (from: number) => {
    // Fecha de dentro para fora.
    for (let i = open.length - 1; i >= from; i--) {
      const m = open[i]!;
      out +=
        m.type.name === 'link'
          ? `](${(m.attrs.href as string).replace(/[()\s]/g, encodeURIComponent)})`
          : (MARKERS[m.type.name]?.[1] ??
            (m.type.name === 'font' && m.attrs.family === 'mono' ? '`' : ''));
    }
    open = open.slice(0, from);
  };
  node.forEach((child) => {
    if (child.type.name === 'hard_break') {
      closeAll(0);
      out += '  \n';
      return;
    }
    const marks = [...child.marks]
      .filter((m) => m.type.name !== 'underline')
      .sort((a, b) => markOrder(a) - markOrder(b));
    const mono = marks.some((m) => m.type.name === 'font' && m.attrs.family === 'mono');
    const wanted = marks.filter((m) => m.type.name !== 'font' || m.attrs.family === 'mono');
    let keep = 0;
    while (keep < open.length && keep < wanted.length && open[keep]!.eq(wanted[keep]!)) keep++;
    closeAll(keep);
    const raw = child.text ?? '';
    // O espaço nas pontas fica fora da marca (`** a**` não é negrito em CommonMark).
    const lead = raw.length - raw.trimStart().length;
    const trail = raw.length - raw.trimEnd().length;
    const core = raw.trim();
    const pad = wanted.length > keep && core !== '';
    if (pad) out += raw.slice(0, lead);
    for (let i = keep; i < wanted.length; i++) {
      const m = wanted[i]!;
      out += m.type.name === 'link' ? '[' : (MARKERS[m.type.name]?.[0] ?? '`');
      open.push(m);
    }
    if (pad) {
      out += mono ? core : escapeText(core);
      // As marcas que seguem abertas fecham no próximo trecho; o espaço final vai depois delas.
      if (trail) {
        closeAll(0);
        out += raw.slice(raw.length - trail);
      }
    } else out += mono ? raw : escapeText(raw);
  });
  closeAll(0);
  return out;
}

function listToMarkdown(list: PMNode, depth: number): string {
  const ordered = list.type.name === 'ordered_list';
  const lines: string[] = [];
  const start = ordered ? (list.attrs.start as number) : 1;
  list.forEach((item, _o, index) => {
    const marker = ordered ? `${start + index}. ` : '- ';
    const pad = ' '.repeat(marker.length);
    const parts: string[] = [];
    item.forEach((child) => {
      if (child.type.name === 'bullet_list' || child.type.name === 'ordered_list') {
        parts.push(listToMarkdown(child, depth + 1));
      } else parts.push(inlineToMarkdown(child).replace(/^#+\s/, ''));
    });
    const [first = '', ...rest] = parts;
    lines.push(
      marker + first.split('\n').join(`\n${pad}`),
      ...rest.map((p) =>
        p
          .split('\n')
          .map((l) => pad + l)
          .join('\n'),
      ),
    );
  });
  return lines.join('\n');
}

function tableToMarkdown(table: PMNode): string {
  const rows: string[][] = [];
  table.forEach((row) => {
    const cells: string[] = [];
    row.forEach((cell) =>
      cells.push(cell.textContent.replace(/\s*\n\s*/g, ' ').replace(/\|/g, '\\|')),
    );
    rows.push(cells);
  });
  if (rows.length === 0) return '';
  const width = Math.max(...rows.map((r) => r.length));
  const pad = (r: string[]) => Array.from({ length: width }, (_, i) => r[i] ?? '');
  const line = (r: string[]) => `| ${pad(r).join(' | ')} |`;
  const [head = [], ...body] = rows;
  return [
    line(head),
    `| ${Array.from({ length: width }, () => '---').join(' | ')} |`,
    ...body.map(line),
  ].join('\n');
}

/** Primeira linha com `first`, as outras com `rest` (sem espaço sobrando nas linhas vazias). */
const prefixLines = (text: string, first: string, rest: string): string =>
  text
    .split('\n')
    .map((line, i) => (line === '' && i > 0 ? rest.trimEnd() : (i === 0 ? first : rest) + line))
    .join('\n');

function childrenToMarkdown(node: PMNode): string {
  const parts: string[] = [];
  node.forEach((child) => parts.push(blockToMarkdown(child)));
  return parts.filter((part) => part !== '').join('\n\n');
}

function blockToMarkdown(node: PMNode): string {
  switch (node.type.name) {
    case 'paragraph':
      return inlineToMarkdown(node);
    case 'heading':
      return `${'#'.repeat(node.attrs.level as number)} ${inlineToMarkdown(node)}`;
    case 'bullet_list':
    case 'ordered_list':
      return listToMarkdown(node, 0);
    case 'blockquote':
      return prefixLines(childrenToMarkdown(node), '> ', '> ');
    case 'quote_author':
      return node.content.size > 0 ? `— ${inlineToMarkdown(node)}` : '';
    case 'horizontal_rule':
      return '---';
    case 'term_list': {
      let out = '';
      node.forEach((item, _offset, index) => {
        const isTerm = item.type.name === 'term';
        const text = isTerm
          ? inlineToMarkdown(item)
          : prefixLines(childrenToMarkdown(item), ': ', '  ');
        out += (index === 0 ? '' : isTerm ? '\n\n' : '\n') + text;
      });
      return out;
    }
    case 'code_block':
      return `\`\`\`\n${node.textContent}\n\`\`\``;
    case 'table': {
      const caption = node.attrs.caption as string | null;
      return (caption ? `*${escapeText(caption)}*\n\n` : '') + tableToMarkdown(node);
    }
    case 'figure': {
      const img = node.firstChild!;
      const caption = node.childCount > 1 ? node.child(1).textContent : '';
      const title = caption ? ` "${caption.replace(/"/g, '\\"')}"` : '';
      const alt = ((img.attrs.alt as string | null) ?? '').replace(/[[\]]/g, '\\$&');
      return `![${alt}](${(img.attrs.src as string).replace(/[()\s]/g, encodeURIComponent)}${title})`;
    }
    case 'embed':
      return `[${escapeText(node.attrs.title as string)}](${node.attrs.src as string})`;
    case 'columns': {
      const parts: string[] = [];
      node.forEach((col) => col.forEach((child) => parts.push(blockToMarkdown(child))));
      return parts.join('\n\n');
    }
    default:
      return node.textContent;
  }
}

/** Documento do editor → Markdown. */
export function docToMarkdown(doc: PMNode): string {
  const blocks: string[] = [];
  doc.forEach((node) => blocks.push(blockToMarkdown(node)));
  return `${blocks.join('\n\n').trim()}\n`;
}

// ---------------------------------------------------------------------------
// Markdown → HTML (lido pelo esquema do editor)
// ---------------------------------------------------------------------------

const esc = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const ph = (n: number) => `${n}`;

/** Texto em linha (Markdown) → HTML. */
function inlineToHtml(source: string): string {
  const slots: string[] = [];
  const hold = (html: string) => {
    slots.push(html);
    return ph(slots.length - 1);
  };
  let text = source;
  // Código em linha primeiro: nada dentro dele é interpretado.
  text = text.replace(/(`+)([\s\S]*?[^`])\1(?!`)/g, (_m, _t, code: string) =>
    hold(`<code>${esc(code.trim())}</code>`),
  );
  // Escapes (\*) viram texto literal.
  text = text.replace(/\\([\\`*_{}[\]()#+\-.!|<>~:])/g, (_m, ch: string) => hold(esc(ch)));
  // Autolinks <https://...>.
  text = text.replace(/<((?:https?:\/\/|mailto:)[^\s<>]+)>/g, (_m, url: string) =>
    hold(`<a href="${esc(url)}">${esc(url)}</a>`),
  );
  // Imagens e links: o texto interno ainda recebe ênfase.
  text = text.replace(
    /!\[([^\]]*)\]\(([^\s)]+)(?:\s+"([^"]*)")?\)/g,
    (_m, alt: string, src: string, title?: string) =>
      hold(`<img src="${esc(src)}" alt="${esc(alt)}"${title ? ` title="${esc(title)}"` : ''}>`),
  );
  text = text.replace(
    /\[([^\]]+)\]\(([^\s)]+)(?:\s+"[^"]*")?\)/g,
    (_m, label: string, href: string) => {
      const inner = inlineToHtml(label);
      return hold(`<a href="${esc(href)}">${inner}</a>`);
    },
  );
  text = esc(text);
  text = text
    .replace(/\*\*([^*\s](?:[^*]*[^*\s])?)\*\*/g, '<strong>$1</strong>')
    .replace(/__([^_\s](?:[^_]*[^_\s])?)__/g, '<strong>$1</strong>')
    .replace(/~~([^~\s](?:[^~]*[^~\s])?)~~/g, '<s>$1</s>')
    .replace(/(^|[^*\w])\*([^*\s](?:[^*]*[^*\s])?)\*(?!\w)/g, '$1<em>$2</em>')
    .replace(/(^|[^_\w])_([^_\s](?:[^_]*[^_\s])?)_(?![_\w])/g, '$1<em>$2</em>');
  // Quebra forçada: dois espaços (ou barra) no fim da linha.
  text = text
    .replace(/ {2,}\n/g, '<br>')
    .replace(/\\\n/g, '<br>')
    .replace(/\n/g, ' ');
  return text.replace(/(\d+)/g, (_m, n: string) => slots[Number(n)] ?? '');
}

interface ListItem {
  indent: number;
  /** Número do marcador, ou `null` se a lista não é numerada. */
  number: number | null;
  text: string;
}

const RULE_LINE = /^\s{0,3}([-*_])(\s*\1){2,}\s*$/;
const DESCRIPTION_LINE = /^\s{0,3}:\s+(.*)$/;
const LIST_LINE = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;

function listToHtml(items: ListItem[]): string {
  let html = '';
  const stack: { indent: number; tag: string }[] = [];
  const closeTo = (indent: number) => {
    while (stack.length > 0 && stack[stack.length - 1]!.indent > indent) {
      html += `</li></${stack.pop()!.tag}>`;
    }
  };
  for (const item of items) {
    closeTo(item.indent);
    const top = stack[stack.length - 1];
    const tag = item.number === null ? 'ul' : 'ol';
    if (!top || top.indent < item.indent) {
      html +=
        item.number === null || item.number === 1 ? `<${tag}>` : `<ol start="${item.number}">`;
      stack.push({ indent: item.indent, tag });
    } else {
      html += '</li>';
    }
    html += `<li>${inlineToHtml(item.text)}`;
  }
  closeTo(-1);
  return html;
}

const splitRow = (line: string): string[] =>
  line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split(/(?<!\\)\|/)
    .map((c) => c.trim().replace(/\\\|/g, '|'));

const isTableSep = (line: string) =>
  /^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)*\|?\s*$/.test(line) &&
  line.includes('-') &&
  line.includes('|');

function tableToHtml(head: string[], aligns: string[], body: string[][]): string {
  const cls = (i: number) => {
    const a = aligns[i];
    return a === 'center' || a === 'right' ? ` class="eds-prose-align-${a}"` : '';
  };
  const cell = (tag: string, text: string, i: number) =>
    `<${tag}${cls(i)}>${inlineToHtml(text)}</${tag}>`;
  return (
    `<table><tr>${head.map((c, i) => cell('th', c, i)).join('')}</tr>` +
    body.map((r) => `<tr>${head.map((_, i) => cell('td', r[i] ?? '', i)).join('')}</tr>`).join('') +
    '</table>'
  );
}

/** Markdown → HTML. O HTML escrito no Markdown vira texto; o esquema do editor lê o resultado. */
export function markdownToHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n?/g, '\n').replace(/\t/g, '    ').split('\n');
  let html = '';
  let i = 0;
  const startsBlock = (line: string) =>
    /^\s{0,3}(#{1,6}\s|```|~~~)/.test(line) ||
    LIST_LINE.test(line) ||
    RULE_LINE.test(line) ||
    /^\s*>/.test(line);
  while (i < lines.length) {
    const line = lines[i]!;
    if (line.trim() === '') {
      i++;
      continue;
    }
    // Bloco de código cercado.
    const fence = /^\s{0,3}(```|~~~)/.exec(line);
    if (fence) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !lines[i]!.trim().startsWith(fence[1]!)) body.push(lines[i++]!);
      i++;
      html += `<pre><code>${esc(body.join('\n'))}</code></pre>`;
      continue;
    }
    const heading = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line);
    if (heading) {
      html += `<h${heading[1]!.length}>${inlineToHtml(heading[2]!)}</h${heading[1]!.length}>`;
      i++;
      continue;
    }
    if (RULE_LINE.test(line)) {
      html += '<hr>';
      i++;
      continue;
    }
    // Citação: as linhas com `>` (e a continuação sem ele) são lidas de novo como Markdown.
    if (/^\s*>/.test(line)) {
      const body: string[] = [];
      while (i < lines.length) {
        const current = lines[i]!;
        const quoted = /^\s*>\s?(.*)$/.exec(current);
        const lazy =
          body.length > 0 && body[body.length - 1]!.trim() !== '' && current.trim() !== '';
        if (!quoted && (!lazy || startsBlock(current))) break;
        body.push(quoted ? quoted[1]! : current);
        i++;
      }
      html += `<blockquote>${markdownToHtml(body.join('\n'))}</blockquote>`;
      continue;
    }
    // Lista de termos: uma linha com o termo e, logo abaixo, as descrições com `: `.
    if (i + 1 < lines.length && !LIST_LINE.test(line) && DESCRIPTION_LINE.test(lines[i + 1]!)) {
      html += '<dl>';
      while (
        i + 1 < lines.length &&
        lines[i]!.trim() !== '' &&
        DESCRIPTION_LINE.test(lines[i + 1]!)
      ) {
        html += `<dt>${inlineToHtml(lines[i++]!.trim())}</dt>`;
        while (i < lines.length && DESCRIPTION_LINE.test(lines[i]!)) {
          const body = [DESCRIPTION_LINE.exec(lines[i++]!)![1]!];
          // A descrição continua nas linhas recuadas (e nas vazias entre elas).
          while (
            i < lines.length &&
            (/^ {2,}\S/.test(lines[i]!) ||
              (lines[i]!.trim() === '' && /^ {2,}\S/.test(lines[i + 1] ?? '')))
          ) {
            body.push(lines[i++]!.replace(/^ {2}/, ''));
          }
          html += `<dd>${markdownToHtml(body.join('\n'))}</dd>`;
        }
        // Uma linha vazia separa um termo do seguinte.
        if (lines[i]?.trim() === '' && DESCRIPTION_LINE.test(lines[i + 2] ?? '')) i++;
      }
      html += '</dl>';
      continue;
    }
    // Tabela GFM: linha de cabeçalho seguida da linha de separação.
    if (line.includes('|') && i + 1 < lines.length && isTableSep(lines[i + 1]!)) {
      const head = splitRow(line);
      const aligns = splitRow(lines[i + 1]!).map((c) =>
        c.startsWith(':') && c.endsWith(':') ? 'center' : c.endsWith(':') ? 'right' : 'left',
      );
      const body: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i]!.trim() !== '' && lines[i]!.includes('|')) {
        body.push(splitRow(lines[i++]!));
      }
      html += tableToHtml(head, aligns, body);
      continue;
    }
    if (LIST_LINE.test(line)) {
      const items: ListItem[] = [];
      while (i < lines.length) {
        const current = lines[i]!;
        const m = LIST_LINE.exec(current);
        if (m) {
          items.push({
            indent: Math.floor(m[1]!.length / 2),
            number: /\d/.test(m[2]!) ? parseInt(m[2]!, 10) : null,
            text: m[3]!,
          });
        } else if (current.trim() !== '' && /^\s+\S/.test(current) && items.length > 0) {
          items[items.length - 1]!.text += ` ${current.trim()}`;
        } else break;
        i++;
      }
      html += listToHtml(items);
      continue;
    }
    // Parágrafo: linhas seguidas até um branco ou outro bloco.
    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i]!.trim() !== '' &&
      (para.length === 0 || !startsBlock(lines[i]!))
    ) {
      para.push(lines[i++]!);
    }
    const text = para.join('\n').trim();
    const image = /^!\[([^\]]*)\]\(([^\s)]+)(?:\s+"([^"]*)")?\)$/.exec(text);
    if (image) {
      html += `<figure><img src="${esc(image[2]!)}" alt="${esc(image[1]!)}">${image[3] ? `<figcaption>${esc(image[3])}</figcaption>` : ''}</figure>`;
    } else html += `<p>${inlineToHtml(text)}</p>`;
  }
  return html;
}
