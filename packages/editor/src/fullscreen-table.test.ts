import { fireEvent, screen, waitFor } from '@testing-library/dom';
import { afterEach, describe, expect, it } from 'vitest';
import { createEditor, type EditorInstance } from './index';

const instances: EditorInstance[] = [];
afterEach(() => {
  for (const i of instances.splice(0)) i.destroy();
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('data-eds-editor-fullscreen');
});

function mount(html: string, preset: 'basic' | 'full' = 'full') {
  const host = document.createElement('div');
  document.body.append(host);
  const editor = createEditor(host, { preset, value: html, debounce: 5 });
  instances.push(editor);
  return editor;
}

const TABLE =
  '<table><thead><tr><th scope="col">A</th><th scope="col">B</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table>';

describe('tabela dentro do editor', () => {
  it.each(['basic', 'full'] as const)(
    'ganha contêiner de rolagem sem mudar o HTML salvo (%s)',
    (preset) => {
      const editor = mount(TABLE, preset);
      const table = editor.content.querySelector('table')!;
      expect(table.parentElement!.className).toBe('eds-prose-table');
      expect(table.parentElement!.hasAttribute('tabindex')).toBe(false);
      expect(editor.getHTML()).toBe(TABLE);
    },
  );

  it('editar a célula e a legenda continua funcionando', () => {
    const editor = mount(
      `<table><caption>Antiga</caption><tbody><tr><td>x</td></tr></tbody></table>`,
    );
    editor.view.dispatch(editor.view.state.tr.insertText('y', 4));
    expect(editor.content.querySelector('td')!.textContent).toBe('yx');
    editor.view.dispatch(editor.view.state.tr.setNodeAttribute(0, 'caption', 'Nova'));
    expect(editor.content.querySelector('.eds-prose-table > table > caption')!.textContent).toBe(
      'Nova',
    );
  });
});

describe('tela cheia na top layer', () => {
  const toggle = () => fireEvent.click(screen.getByRole('button', { name: 'Tela cheia' }));

  it('usa popover manual ao entrar e devolve ao sair, sem inertizar os toasts', async () => {
    const toasts = document.createElement('div');
    toasts.className = 'eds-toast-region';
    document.body.append(toasts);
    const other = document.createElement('header');
    document.body.append(other);
    const editor = mount('<p>a</p>');
    toggle();
    expect(editor.element.getAttribute('popover')).toBe('manual');
    expect(editor.element.matches(':popover-open')).toBe(true);
    expect(toasts.matches(':popover-open')).toBe(true);
    expect(toasts.hasAttribute('inert')).toBe(false);
    expect(other.hasAttribute('inert')).toBe(true);
    // Região criada depois também sobe.
    const late = toasts.cloneNode() as HTMLElement;
    late.removeAttribute('popover');
    document.body.append(late);
    await waitFor(() => expect(late.matches(':popover-open')).toBe(true));
    toggle();
    for (const el of [editor.element, toasts, late]) {
      expect(el.hasAttribute('popover')).toBe(false);
    }
  });

  it('destroy em tela cheia solta os toasts', () => {
    const toasts = document.createElement('div');
    toasts.className = 'eds-toast-region';
    document.body.append(toasts);
    mount('<p>a</p>');
    toggle();
    instances.splice(0)[0]!.destroy();
    expect(toasts.hasAttribute('popover')).toBe(false);
    expect(document.documentElement.hasAttribute('data-eds-editor-fullscreen')).toBe(false);
  });
});
