/**
 * Markdown ↔ conteúdo do editor, sem dependência. Exporta o documento para Markdown (CommonMark +
 * tabelas GFM + tachado) e importa Markdown como HTML que o esquema lê em seguida (por isso o
 * HTML escrito no Markdown é tratado como TEXTO, nunca como marcação). O que o Markdown não
 * expressa (sublinhado, alinhamento, fonte serifada, colunas) se perde na exportação.
 */
import type { Mark, Node as PMNode } from 'prosemirror-model';

// ---------------------------------------------------------------------------
// Documento → Markdown
// ---------------------------------------------------------------------------

const escapeText = (text: string): string =>
  text
    .replace(/[\\`*_[\]<>]/g, '\\$&')
    .replace(/^(\s*)([#>+-]|\d+[.)])(\s)/, '$1\\$2$3')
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
  list.forEach((item, _o, index) => {
    const marker = ordered ? `${index + 1}. ` : '- ';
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

function blockToMarkdown(node: PMNode): string {
  switch (node.type.name) {
    case 'paragraph':
      return inlineToMarkdown(node);
    case 'heading':
      return `${'#'.repeat(node.attrs.level as number)} ${inlineToMarkdown(node)}`;
    case 'bullet_list':
    case 'ordered_list':
      return listToMarkdown(node, 0);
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
  text = text.replace(/\\([\\`*_{}[\]()#+\-.!|<>~])/g, (_m, ch: string) => hold(esc(ch)));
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
  ordered: boolean;
  text: string;
}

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
    const tag = item.ordered ? 'ol' : 'ul';
    if (!top || top.indent < item.indent) {
      html += `<${tag}>`;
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
    /^\s{0,3}(#{1,6}\s|```|~~~)/.test(line) || LIST_LINE.test(line) || /^\s*>/.test(line);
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
    if (/^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(line)) {
      i++; // linha horizontal: sem equivalente no editor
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
            ordered: /\d/.test(m[2]!),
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
    // Parágrafo (e citação, que vira parágrafo): linhas seguidas até um branco ou outro bloco.
    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i]!.trim() !== '' &&
      (para.length === 0 || !startsBlock(lines[i]!))
    ) {
      para.push(lines[i++]!.replace(/^\s*>\s?/, ''));
    }
    const text = para.join('\n').trim();
    const image = /^!\[([^\]]*)\]\(([^\s)]+)(?:\s+"([^"]*)")?\)$/.exec(text);
    if (image) {
      html += `<figure><img src="${esc(image[2]!)}" alt="${esc(image[1]!)}">${image[3] ? `<figcaption>${esc(image[3])}</figcaption>` : ''}</figure>`;
    } else html += `<p>${inlineToHtml(text)}</p>`;
  }
  return html;
}
