import { getMessages } from '../core/config';
import { bindAll, type Behavior } from '../core/registry';

/**
 * Conteúdo salvo (`.eds-prose`): tabela larga rola sozinha, sem levar o texto junto. O JS cria o
 * contêiner (`.eds-prose-table`) em volta de cada tabela; o HTML salvo não muda. Só quando a
 * tabela transborda o contêiner vira região focável (`tabindex="0"`, `role="region"`) com o nome
 * da legenda (ou o texto `proseTable`). O conteúdo do editor fica de fora (o editor cuida dele).
 */
export interface ProseOptions {
  /** Envolve as tabelas soltas (padrão `true`). `false`: só cuida dos `.eds-prose-table` do autor. */
  wrap?: boolean;
  /** Nome da região de tabela sem legenda (padrão: `messages.proseTable`). */
  tableLabel?: string;
}

const OWN = '.eds-prose-table';
/** Tabela que já tem contêiner de rolagem próprio. */
const HAS_CONTAINER = `${OWN}, .eds-table-wrap`;

/** Nó criado pelo React: movê-lo de lugar quebraria a próxima atualização da tela. */
const isReactNode = (el: Element) => Object.keys(el).some((key) => key.startsWith('__react'));

let uid = 0;

/** Liga o contêiner `el` (`.eds-prose`). Devolve a limpeza, que desfaz tudo o que criou. */
export function bindProse(el: HTMLElement, options: ProseOptions = {}): () => void {
  const doc = el.ownerDocument;
  const wrap = options.wrap ?? true;
  /** Contêineres acompanhados e se foram criados aqui. */
  const boxes = new Map<HTMLElement, boolean>();
  /** `id` posto aqui em legendas sem `id`. */
  const captionIds = new Map<HTMLElement, string>();

  const mine = (node: Element) => node.closest('.eds-prose') === el;

  const label = (box: HTMLElement) => {
    const overflows = box.scrollWidth > box.clientWidth + 1;
    if (!overflows) {
      for (const name of ['tabindex', 'role', 'aria-label', 'aria-labelledby']) {
        box.removeAttribute(name);
      }
      return;
    }
    box.setAttribute('tabindex', '0');
    box.setAttribute('role', 'region');
    const caption = box.querySelector<HTMLElement>(':scope > table > caption');
    if (caption?.textContent?.trim()) {
      if (!caption.id) {
        caption.id = `eds-prose-caption-${++uid}`;
        captionIds.set(caption, caption.id);
      }
      box.setAttribute('aria-labelledby', caption.id);
      box.removeAttribute('aria-label');
    } else {
      box.setAttribute('aria-label', options.tableLabel ?? getMessages().proseTable);
      box.removeAttribute('aria-labelledby');
    }
  };

  const resize =
    typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver((entries) => {
          for (const entry of entries) {
            const box = (entry.target as HTMLElement).closest<HTMLElement>(OWN);
            if (box && boxes.has(box)) label(box);
          }
        });

  const forget = (box: HTMLElement) => {
    boxes.delete(box);
    resize?.unobserve(box);
  };

  const track = (box: HTMLElement, created: boolean) => {
    if (boxes.has(box)) return;
    boxes.set(box, created);
    resize?.observe(box);
    const table = box.querySelector(':scope > table');
    if (table) resize?.observe(table);
  };

  const scan = () => {
    for (const [box, created] of boxes) {
      // Saiu do conteúdo (innerHTML trocado) ou ficou vazio (a tabela foi removida).
      if (!el.contains(box)) forget(box);
      else if (created && !box.querySelector(':scope > table')) {
        forget(box);
        if (box.childNodes.length === 0) box.remove();
      }
    }
    if (wrap) {
      for (const table of el.querySelectorAll('table')) {
        if (!mine(table) || table.parentElement?.matches(HAS_CONTAINER)) continue;
        if (isReactNode(table)) continue;
        const box = doc.createElement('div');
        box.className = 'eds-prose-table';
        table.before(box);
        box.append(table);
        track(box, true);
      }
    }
    for (const box of el.querySelectorAll<HTMLElement>(OWN)) {
      if (mine(box)) track(box, false);
    }
    for (const box of boxes.keys()) label(box);
  };

  const observer = new MutationObserver(scan);
  observer.observe(el, { childList: true, subtree: true, characterData: true });
  scan();

  return () => {
    observer.disconnect();
    resize?.disconnect();
    for (const [box, created] of boxes) {
      if (created) box.replaceWith(...box.childNodes);
      else {
        for (const name of ['tabindex', 'role', 'aria-label', 'aria-labelledby']) {
          box.removeAttribute(name);
        }
      }
    }
    boxes.clear();
    for (const [caption, id] of captionIds) if (caption.id === id) caption.removeAttribute('id');
    captionIds.clear();
  };
}

export const proseBehavior: Behavior = {
  name: 'prose',
  selector: '.eds-prose',
  bind(el) {
    if (el.closest('.eds-editor-content')) return;
    return bindProse(el);
  },
};

export function initProse(root: ParentNode = document): () => void {
  return bindAll(root, [proseBehavior]);
}
