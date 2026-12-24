import { fireEvent, screen } from '@testing-library/dom';
import { TextSelection } from 'prosemirror-state';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearDraft,
  createEditor,
  EDITOR_CONTROLS,
  sanitizeHtml,
  type CreateEditorOptions,
  type EditorInstance,
} from './index';

const instances: EditorInstance[] = [];
beforeEach(() => localStorage.clear());
afterEach(() => {
  for (const i of instances.splice(0)) i.destroy();
  document.body.innerHTML = '';
  vi.useRealTimers();
});

function mount(options: CreateEditorOptions = {}, html = '<p>Olá</p>') {
  const host = document.createElement('div');
  document.body.append(host);
  const editor = createEditor(host, { preset: 'full', debounce: 0, value: html, ...options });
  instances.push(editor);
  return editor;
}
function close(editor: EditorInstance) {
  instances.splice(instances.indexOf(editor), 1);
  editor.destroy();
}
function type(editor: EditorInstance, text: string) {
  const { state } = editor.view;
  const end = TextSelection.atEnd(state.doc);
  editor.view.dispatch(state.tr.setSelection(end).insertText(text));
  editor.flush();
}
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const names = () =>
  Array.from(document.querySelectorAll('.eds-editor-toolbar button, .eds-editor-toolbar select'))
    .filter((b) => !b.closest('.eds-dropdown'))
    .map((b) => b.getAttribute('aria-label') ?? b.textContent);
const item = (name: string) => screen.queryByText(name, { selector: '.eds-dropdown-item' });
const notice = () => document.querySelector('.eds-editor-draft');

describe('tamanho e posição da imagem', () => {
  const full = (html: string) => sanitizeHtml(html, { preset: 'full' });
  const img = '<img src="/a.png" alt="A" loading="lazy" decoding="async">';

  it('preserva as classes da figura e descarta combinação sem sentido', () => {
    for (const name of [
      'eds-prose-figure-md',
      'eds-prose-figure-sm eds-prose-figure-left',
      'eds-prose-figure-md eds-prose-figure-right',
    ]) {
      const html = `<figure class="${name}">${img}</figure>`;
      expect(full(html)).toBe(html);
    }
    expect(full(`<figure class="eds-prose-figure-left outra">${img}</figure>`)).toBe(
      `<figure>${img}</figure>`,
    );
  });

  it('o diálogo grava e relê as duas escolhas; a posição some na largura total', () => {
    const editor = mount();
    fireEvent.click(button('Inserir'));
    fireEvent.click(item('Imagem…')!);
    fireEvent.input(screen.getByLabelText('Endereço da imagem'), { target: { value: '/a.png' } });
    fireEvent.input(screen.getByLabelText('Texto alternativo'), { target: { value: 'A' } });
    const position = screen.getByLabelText('Posição');
    expect(position.closest('.eds-field')).toHaveAttribute('hidden');
    fireEvent.change(screen.getByLabelText('Tamanho'), { target: { value: 'sm' } });
    expect(position.closest('.eds-field')).not.toHaveAttribute('hidden');
    fireEvent.change(position, { target: { value: 'right' } });
    fireEvent.click(button('Aplicar'));
    expect(editor.getHTML()).toContain(
      '<figure class="eds-prose-figure-sm eds-prose-figure-right">',
    );

    fireEvent.click(button('Inserir'));
    fireEvent.click(item('Propriedades da imagem…')!);
    expect(screen.getByLabelText('Tamanho')).toHaveValue('sm');
    expect(screen.getByLabelText('Posição')).toHaveValue('right');
    fireEvent.change(screen.getByLabelText('Tamanho'), { target: { value: 'full' } });
    fireEvent.click(button('Aplicar'));
    expect(editor.getHTML()).toContain('<figure><img');
  });
});

describe('hide', () => {
  it('tira botões, selects e itens de menu, sem divisória nem grupo sobrando', () => {
    mount({ hide: ['font', 'source', 'markdown', 'codeBlock', 'history', 'align'] });
    expect(names()).not.toEqual(expect.arrayContaining(['Fonte']));
    for (const name of ['Desfazer', 'Código-fonte', 'Markdown', 'Centralizar']) {
      expect(names()).not.toContain(name);
    }
    expect(names()).toContain('Tela cheia');
    expect(item('Bloco de código')).toBeNull();
    expect(item('Duas colunas')).not.toBeNull();
    const bar = document.querySelector('.eds-editor-toolbar')!;
    const kinds = Array.from(bar.children, (c) => c.className);
    expect(kinds[0]).not.toBe('eds-editor-separator');
    expect(kinds.at(-1)).not.toBe('eds-editor-separator');
    kinds.forEach((kind, i) => {
      if (kind === 'eds-editor-separator') expect(kinds[i + 1]).not.toBe(kind);
    });
    for (const g of Array.from(bar.querySelectorAll('.eds-editor-group'))) {
      expect(g.childElementCount).toBeGreaterThan(0);
    }
  });

  it('menu sem itens some, e o formato escondido continua valendo no texto', () => {
    const html = '<p><span class="eds-prose-font-serif">a</span></p><pre><code>x</code></pre>';
    const editor = mount(
      {
        preset: 'full',
        hide: [
          'font',
          'rule',
          'quoteAuthor',
          'listStart',
          'image',
          'codeBlock',
          'columns',
          'chars',
        ],
      },
      html,
    );
    expect(names()).not.toContain('Inserir');
    expect(names()).toContain('Tabela');
    expect(editor.getHTML()).toBe(html);
  });

  it('tudo escondido: a barra some; todo nome da lista é aceito', () => {
    mount({ hide: EDITOR_CONTROLS });
    expect(names()).toEqual([]);
    expect(document.querySelector('.eds-editor-toolbar')).toHaveAttribute('hidden');
  });

  it('o Ctrl+F volta ao navegador quando a busca está escondida', () => {
    const editor = mount({ hide: ['find'] });
    const event = new KeyboardEvent('keydown', {
      key: 'f',
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });
    editor.content.querySelector('[contenteditable]')?.dispatchEvent(event);
    editor.view.dom.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  it('data-eds-editor-hide e -draft no textarea; nome desconhecido é ignorado', () => {
    document.body.innerHTML =
      '<textarea data-eds-editor="full" data-eds-editor-hide="font, source xyz" data-eds-editor-draft="k"><p>a</p></textarea>';
    const editor = createEditor(document.querySelector('textarea')!, { debounce: 0 });
    instances.push(editor);
    expect(names()).not.toContain('Fonte');
    expect(names()).not.toContain('Código-fonte');
    type(editor, 'b');
    close(editor);
    expect(localStorage.getItem('eds-editor-draft:k')).toContain('ab');
  });
});

describe('draft', () => {
  const key = 'eds-editor-draft:m1';

  it('desligado por padrão: nada é guardado', () => {
    const editor = mount();
    type(editor, ' mundo');
    close(editor);
    expect(localStorage).toHaveLength(0);
  });

  it('oferece a cópia ao reabrir, sem aplicá-la sozinha; Recuperar traz o texto', () => {
    const first = mount({ draft: 'm1' });
    expect(notice()).toBeNull();
    type(first, ' mundo');
    close(first);

    const onChange = vi.fn();
    const second = mount({ draft: 'm1', onChange });
    expect(second.getHTML()).toBe('<p>Olá</p>');
    expect(notice()).toHaveTextContent('Há um texto não salvo neste navegador');
    fireEvent.click(button('Recuperar'));
    expect(second.getHTML()).toBe('<p>Olá mundo</p>');
    expect(onChange).toHaveBeenLastCalledWith('<p>Olá mundo</p>');
    expect(notice()).toBeNull();
  });

  it('Descartar apaga; cópia igual ao texto salvo nem é oferecida', () => {
    const first = mount({ draft: 'm1' });
    type(first, ' mundo');
    close(first);
    close(mount({ draft: 'm1' }, '<p>Olá mundo</p>'));
    expect(localStorage.getItem(key)).toBeNull();

    const again = mount({ draft: 'm1' });
    type(again, '!');
    close(again);
    mount({ draft: 'm1' });
    fireEvent.click(button('Descartar'));
    expect(notice()).toBeNull();
    expect(localStorage.getItem(key)).toBeNull();
  });

  it('digitar sem responder ao aviso não perde nenhum dos dois textos', () => {
    const first = mount({ draft: 'm1' });
    type(first, ' antigo');
    close(first);
    const second = mount({ draft: 'm1' });
    type(second, ' novo');
    close(second);

    const third = mount({ draft: 'm1' });
    fireEvent.click(button('Descartar'));
    expect(notice()).not.toBeNull();
    fireEvent.click(button('Recuperar'));
    expect(third.getHTML()).toBe('<p>Olá antigo</p>');
  });

  it('voltar ao texto original e clearDraft apagam a cópia', () => {
    const editor = mount({ draft: 'm1' });
    type(editor, 'x');
    editor.clearDraft();
    expect(localStorage.getItem(key)).toBeNull();
    type(editor, 'y');
    close(editor);
    expect(localStorage.getItem(key)).not.toBeNull();
    clearDraft('m1');
    expect(localStorage.getItem(key)).toBeNull();
  });

  it('guarda durante a digitação, sem esperar sair da página', () => {
    vi.useFakeTimers();
    const editor = mount({ draft: 'm1' });
    type(editor, 'x');
    expect(localStorage.getItem(key)).toBeNull();
    vi.advanceTimersByTime(1000);
    expect(localStorage.getItem(key)).toContain('Oláx');
  });

  it('fechar a página ou o editor antes da pausa da digitação não perde o fim do texto', () => {
    const first = mount({ draft: 'm1', debounce: 5000 });
    const { state } = first.view;
    first.view.dispatch(state.tr.insertText(' fim', state.doc.content.size - 1));
    window.dispatchEvent(new Event('pagehide'));
    expect(localStorage.getItem(key)).toContain('Olá fim');
    first.view.dispatch(first.view.state.tr.insertText('!', first.view.state.doc.content.size - 1));
    close(first);
    expect(localStorage.getItem(key)).toContain('Olá fim!');
  });

  it('editor liberado depois de carregar oferece e guarda; bloqueado de novo, o aviso some', () => {
    localStorage.setItem(key, JSON.stringify([{ html: '<p>z</p>', at: Date.now() }]));
    const editor = mount({ draft: 'm1', disabled: true });
    expect(notice()).toBeNull();
    editor.setHTML('<p>do servidor</p>');
    editor.update({ disabled: false });
    expect(notice()).not.toBeNull();
    editor.update({ readOnly: true });
    expect(notice()).toBeNull();
    editor.update({ readOnly: false });
    fireEvent.click(button('Recuperar'));
    expect(editor.getHTML()).toBe('<p>z</p>');
    type(editor, '!');
    close(editor);
    expect(localStorage.getItem(key)).toContain('z!');
  });

  it('texto devolvido ao campo pelo navegador (Firefox, ao recarregar) não conta como salvo', () => {
    const open = (typed?: string) => {
      document.body.innerHTML =
        '<textarea data-eds-editor data-eds-editor-draft="m1">&lt;p>Salvo&lt;/p></textarea>';
      const field = document.querySelector('textarea')!;
      if (typed) field.value = typed;
      const editor = createEditor(field, { debounce: 0 });
      instances.push(editor);
      return editor;
    };
    const first = open();
    type(first, ' novo');
    close(first);
    const reloaded = open('<p>Salvo novo</p>');
    expect(reloaded.getHTML()).toBe('<p>Salvo novo</p>');
    expect(notice()).toBeNull();
    close(reloaded);
    const later = open();
    expect(later.getHTML()).toBe('<p>Salvo</p>');
    fireEvent.click(button('Recuperar'));
    expect(later.getHTML()).toBe('<p>Salvo novo</p>');
  });

  it('vence em 7 dias, ou 1 hora depois do envio, e apaga cópias vencidas de outras chaves', () => {
    const hour = 3600 * 1000;
    const at = (hours: number, sent?: boolean) =>
      JSON.stringify([{ html: '<p>z</p>', at: Date.now() - hours * hour, sent }]);
    localStorage.setItem('eds-editor-draft:velha', at(24 * 8));
    localStorage.setItem('eds-editor-draft:enviada', at(2, true));
    localStorage.setItem('eds-editor-draft:valida', at(24 * 6));
    localStorage.setItem('outra', 'fica');
    mount({ draft: 'm1' });
    expect(Object.keys(localStorage).sort()).toEqual(['eds-editor-draft:valida', 'outra']);
  });

  it('o envio do formulário marca a cópia; envio bloqueado não', () => {
    document.body.innerHTML =
      '<form><textarea name="t" data-eds-editor="full" data-eds-editor-draft="m1" required></textarea></form>';
    const form = document.querySelector('form')!;
    form.addEventListener('submit', (e) => e.preventDefault());
    const editor = createEditor(document.querySelector('textarea')!, { debounce: 0 });
    instances.push(editor);
    fireEvent.submit(form);
    expect(localStorage.getItem(key)).toBeNull();
    type(editor, 'texto');
    fireEvent.submit(form);
    expect(JSON.parse(localStorage.getItem(key)!)[0]).toMatchObject({ sent: true });
  });

  it('cópia corrompida ou com HTML perigoso não passa pelo esquema', () => {
    localStorage.setItem(key, '{quebrado');
    close(mount({ draft: 'm1' }));
    localStorage.setItem(
      key,
      JSON.stringify([
        { html: '<p>a<img src=x onerror=alert(1)></p><script>1</script>', at: Date.now() },
      ]),
    );
    const editor = mount({ draft: 'm1' });
    fireEvent.click(button('Recuperar'));
    expect(editor.getHTML()).not.toMatch(/onerror|script/);
  });

  it('setHTML vira o novo ponto de partida; somente leitura não oferece', () => {
    const editor = mount({ draft: 'm1' });
    type(editor, 'x');
    editor.setHTML('<p>do servidor</p>');
    close(editor);
    expect(localStorage.getItem(key)).toBeNull();
    localStorage.setItem(key, JSON.stringify([{ html: '<p>z</p>', at: Date.now() }]));
    mount({ draft: 'm1', readOnly: true });
    expect(notice()).toBeNull();
  });
});
