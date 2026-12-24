import { afterEach, describe, expect, it, vi } from 'vitest';
import { resetMessages, setMessages } from '../core/config';
import { bindProse, initProse } from './prose';

/** O jsdom não tem layout: a largura vem daqui. */
function widths(scroll: number, client: number) {
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(scroll);
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(client);
}

const TABLE = '<table><tbody><tr><td>a</td></tr></tbody></table>';
let stop: (() => void) | undefined;

function mount(html: string): HTMLElement {
  document.body.innerHTML = `<article class="eds-prose">${html}</article>`;
  return document.querySelector('article')!;
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

afterEach(() => {
  stop?.();
  stop = undefined;
  document.body.innerHTML = '';
  vi.restoreAllMocks();
  resetMessages();
});

describe('tabela larga no conteúdo salvo', () => {
  it('envolve a tabela e vira região focável com o nome da legenda', () => {
    widths(900, 300);
    const el = mount('<table><caption>Metas</caption><tbody><tr><td>a</td></tr></tbody></table>');
    stop = initProse();
    const box = el.querySelector<HTMLElement>('.eds-prose-table')!;
    expect(box.firstElementChild?.tagName).toBe('TABLE');
    expect(box.getAttribute('tabindex')).toBe('0');
    expect(box.getAttribute('role')).toBe('region');
    const caption = box.querySelector('caption')!;
    expect(box.getAttribute('aria-labelledby')).toBe(caption.id);
    expect(caption.id).not.toBe('');
  });

  it('sem legenda usa o texto configurável; sem transbordo não há região nem Tab', () => {
    widths(900, 300);
    setMessages({ proseTable: 'Tabela larga' });
    const el = mount(TABLE);
    stop = initProse();
    expect(el.querySelector('.eds-prose-table')!.getAttribute('aria-label')).toBe('Tabela larga');
    stop();
    widths(300, 300);
    stop = bindProse(el);
    const box = el.querySelector('.eds-prose-table')!;
    expect(box.hasAttribute('tabindex')).toBe(false);
    expect(box.hasAttribute('role')).toBe(false);
  });

  it('destroy devolve o HTML igual ao de antes', () => {
    widths(900, 300);
    const html = `<p>x</p><table><caption>c</caption><tbody><tr><td>a</td></tr></tbody></table>`;
    const el = mount(html);
    const destroy = initProse();
    expect(el.innerHTML).not.toBe(html);
    destroy();
    expect(el.innerHTML).toBe(html);
  });

  it('trata conteúdo trocado por innerHTML e não envolve o que já tem contêiner', async () => {
    widths(900, 300);
    const el = mount('<p>x</p>');
    stop = initProse();
    el.innerHTML = `${TABLE}<div class="eds-table-wrap">${TABLE}</div>`;
    await tick();
    expect(el.querySelectorAll('.eds-prose-table')).toHaveLength(1);
    expect(el.querySelector('.eds-table-wrap > table')).not.toBeNull();
    el.innerHTML = TABLE;
    await tick();
    expect(el.querySelectorAll('.eds-prose-table')).toHaveLength(1);
    expect(el.querySelector('.eds-prose-table')!.getAttribute('role')).toBe('region');
  });

  it('contêiner vazio sai quando a tabela é removida', async () => {
    const el = mount(TABLE);
    stop = initProse();
    el.querySelector('table')!.remove();
    await tick();
    expect(el.querySelector('.eds-prose-table')).toBeNull();
  });

  it('wrap: false não move nada, só cuida do contêiner do autor', () => {
    widths(900, 300);
    const el = mount(`${TABLE}<div class="eds-prose-table">${TABLE}</div>`);
    stop = bindProse(el, { wrap: false, tableLabel: 'Preços' });
    expect(el.firstElementChild?.tagName).toBe('TABLE');
    expect(el.querySelector('.eds-prose-table')!.getAttribute('aria-label')).toBe('Preços');
    stop();
    expect(el.querySelector('.eds-prose-table')!.hasAttribute('role')).toBe(false);
  });

  it('não move tabela criada pelo React (a próxima atualização da tela quebraria)', () => {
    const el = mount(`${TABLE}${TABLE}`);
    const [first, second] = el.querySelectorAll('table');
    Object.assign(first!, { __reactFiber$abc: {} });
    stop = initProse();
    expect(first!.parentElement).toBe(el);
    expect(second!.parentElement!.className).toBe('eds-prose-table');
  });

  it('não toca no conteúdo do editor', () => {
    document.body.innerHTML = `<div class="eds-editor-content eds-prose">${TABLE}</div>`;
    stop = initProse();
    expect(document.querySelector('.eds-prose-table')).toBeNull();
  });
});
