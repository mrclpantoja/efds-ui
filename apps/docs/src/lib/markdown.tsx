/**
 * Conversor do subconjunto de Markdown usado no CHANGELOG: títulos (## a ####), listas com um nível
 * de aninhamento, parágrafos, `código`, **negrito**, *itálico* e [links](url). Devolve elementos
 * React: nada de HTML cru.
 */
import type { ReactNode } from 'react';

const REPOSITORY = 'https://github.com/mrclpantoja/efds-ui';

/** Só http(s) e âncoras passam; caminho relativo aponta para o arquivo no repositório. */
export function safeHref(url: string): string {
  if (/^https?:\/\//i.test(url) || url.startsWith('#')) return url;
  if (/^[a-z][a-z0-9+.-]*:/i.test(url)) return REPOSITORY;
  return `${REPOSITORY}/blob/main/${url.replace(/^(\.\/|\/)+/, '')}`;
}

const INLINE = /`([^`]+)`|\*\*([\s\S]+?)\*\*|\*([^*\s][^*]*)\*|\[([^\]]+)\]\(([^)\s]+)\)/;

export function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let rest = text;
  while (rest) {
    const match = INLINE.exec(rest);
    if (!match) {
      out.push(rest);
      break;
    }
    const [whole, code, strong, emphasis, label, url] = match;
    if (match.index > 0) out.push(rest.slice(0, match.index));
    const key = out.length;
    if (code !== undefined) out.push(<code key={key}>{code}</code>);
    else if (strong !== undefined) out.push(<strong key={key}>{inline(strong)}</strong>);
    else if (emphasis !== undefined) out.push(<em key={key}>{inline(emphasis)}</em>);
    else {
      out.push(
        <a key={key} href={safeHref(url as string)}>
          {inline(label as string)}
        </a>,
      );
    }
    rest = rest.slice(match.index + whole.length);
  }
  return out;
}

interface Item {
  text: string;
  children: string[];
}

/** O `# Título` do arquivo é ignorado: o h1 é o da página. */
export function renderMarkdown(source: string): ReactNode[] {
  const blocks: ReactNode[] = [];
  let paragraph: string[] = [];
  let items: Item[] = [];

  const flush = (): void => {
    if (paragraph.length > 0) {
      blocks.push(<p key={blocks.length}>{inline(paragraph.join(' '))}</p>);
      paragraph = [];
    }
    if (items.length > 0) {
      blocks.push(
        <ul key={blocks.length} className="docs-list">
          {items.map((item, i) => (
            <li key={i}>
              {inline(item.text)}
              {item.children.length > 0 ? (
                <ul className="docs-list">
                  {item.children.map((child, j) => (
                    <li key={j}>{inline(child)}</li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>,
      );
      items = [];
    }
  };

  for (const line of source.replace(/\r\n/g, '\n').split('\n')) {
    const heading = /^(#{1,4}) (.+)$/.exec(line);
    const bullet = /^(\s*)- (.+)$/.exec(line);
    if (heading) {
      flush();
      const level = (heading[1] as string).length;
      if (level === 1) continue;
      const Tag = `h${level}` as 'h2' | 'h3' | 'h4';
      blocks.push(
        <Tag key={blocks.length} className={`eds-text-h${level}`}>
          {inline(heading[2] as string)}
        </Tag>,
      );
    } else if (bullet) {
      if (paragraph.length > 0) flush();
      const parent = items.at(-1);
      if ((bullet[1] as string).length > 0 && parent) parent.children.push(bullet[2] as string);
      else items.push({ text: bullet[2] as string, children: [] });
    } else if (line.trim() === '') {
      flush();
    } else if (items.length > 0 && /^\s/.test(line)) {
      const last = items.at(-1) as Item;
      if (last.children.length > 0) {
        last.children[last.children.length - 1] += ` ${line.trim()}`;
      } else last.text += ` ${line.trim()}`;
    } else {
      if (items.length > 0) flush();
      paragraph.push(line.trim());
    }
  }
  flush();
  return blocks;
}
