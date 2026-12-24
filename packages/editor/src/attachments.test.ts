import { fireEvent, screen, waitFor } from '@testing-library/dom';
import { TextSelection } from 'prosemirror-state';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { attachmentMeta, checkAttachment, type AttachmentUploadContext } from './attachments';
import {
  createEditor,
  docToMarkdown,
  sanitizeHtml,
  UploadError,
  type CreateEditorOptions,
  type EditorInstance,
} from './index';

const instances: EditorInstance[] = [];
afterEach(() => {
  for (const i of instances.splice(0)) i.destroy();
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('data-eds-editor-fullscreen');
  vi.unstubAllGlobals();
});

function mount(options: CreateEditorOptions = {}, html = '<p>Olá mundo</p>') {
  const host = document.createElement('div');
  document.body.append(host);
  const editor = createEditor(host, { preset: 'full', debounce: 5, value: html, ...options });
  instances.push(editor);
  return editor;
}

const button = (name: string) => screen.getByRole('button', { name });
const menuItem = (name: string) => screen.queryByText(name, { selector: '.eds-dropdown-item' });
const dialog = () => document.querySelector<HTMLDialogElement>('dialog[open]');
const pdf = (name = 'relatorio-anual.pdf', size = 240 * 1024, type = 'application/pdf') => {
  const file = new File(['x'], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
};

function choose(file: File) {
  const input = dialog()!.querySelector<HTMLInputElement>('input[type="file"]')!;
  Object.defineProperty(input, 'files', { value: [file], configurable: true });
  fireEvent.change(input);
}
const textField = () => dialog()!.querySelector<HTMLInputElement>('input[type="text"]')!;

function open() {
  fireEvent.click(button('Inserir'));
  fireEvent.click(menuItem('Anexar arquivo…')!);
}

const atEnd = (editor: EditorInstance) =>
  editor.view.dispatch(
    editor.view.state.tr.setSelection(TextSelection.atEnd(editor.view.state.doc)),
  );

describe('anexar arquivo', () => {
  it('sem envio configurado (ou na Básica) o item não existe', () => {
    mount({ attachments: { accept: '.pdf' } });
    fireEvent.click(button('Inserir'));
    expect(menuItem('Anexar arquivo…')).toBeNull();
    instances.splice(0)[0]!.destroy();
    mount({ preset: 'basic', attachments: { uploadUrl: '/api/anexos' } });
    fireEvent.click(button('Inserir'));
    expect(menuItem('Anexar arquivo…')).toBeNull();
  });

  it('hide tira o item', () => {
    mount({ attachments: { uploadUrl: '/api/anexos' }, hide: ['attachment'] });
    fireEvent.click(button('Inserir'));
    expect(menuItem('Anexar arquivo…')).toBeNull();
  });

  it('envia, mostra o andamento e insere o link com nome, tipo e tamanho', async () => {
    let context!: AttachmentUploadContext;
    let finish!: (value: { url: string }) => void;
    const upload = vi.fn((_file: File, ctx: AttachmentUploadContext) => {
      context = ctx;
      return new Promise<{ url: string }>((resolve) => (finish = resolve));
    });
    const editor = mount({ attachments: { upload } });
    atEnd(editor);
    open();
    choose(pdf());
    expect(textField().value).toBe('relatorio-anual');
    const apply = dialog()!.querySelector<HTMLButtonElement>('.eds-button-primary')!;
    fireEvent.click(apply);
    await waitFor(() => expect(upload).toHaveBeenCalledTimes(1));
    context.onProgress(45);
    expect(dialog()!.querySelector('progress')!.value).toBe(45);
    expect(dialog()!.textContent).toContain('45%');
    finish({ url: '/arquivos/relatorio.pdf' });
    await waitFor(() => expect(dialog()).toBeNull());
    expect(editor.getHTML()).toBe(
      '<p>Olá mundo<a class="eds-prose-file" href="/arquivos/relatorio.pdf">relatorio-anual (PDF, 240 KB)</a></p>',
    );
    expect(sanitizeHtml(editor.getHTML(), { preset: 'full' })).toBe(editor.getHTML());
    expect(docToMarkdown(editor.view.state.doc)).toContain(
      '[relatorio-anual (PDF, 240 KB)](/arquivos/relatorio.pdf)',
    );
  });

  it('respeita o texto escrito e, em bloco de código, cria um parágrafo abaixo', async () => {
    const editor = mount(
      { attachments: { upload: async () => ({ url: '/a.pdf' }) } },
      '<pre><code>x</code></pre>',
    );
    atEnd(editor);
    open();
    fireEvent.input(textField(), { target: { value: 'Edital' } });
    choose(pdf('e.pdf', 1.5 * 1024 * 1024));
    fireEvent.click(dialog()!.querySelector('.eds-button-primary')!);
    await waitFor(() => expect(dialog()).toBeNull());
    expect(editor.getHTML()).toBe(
      '<pre><code>x</code></pre><p><a class="eds-prose-file" href="/a.pdf">Edital (PDF, 1,5 MB)</a></p>',
    );
  });

  it('cancelar aborta o envio e não insere nada, mesmo que o envio termine depois', async () => {
    let context!: AttachmentUploadContext;
    let finish!: (value: { url: string }) => void;
    const editor = mount({
      attachments: {
        upload: (_file, ctx) => {
          context = ctx;
          return new Promise((resolve) => (finish = resolve));
        },
      },
    });
    open();
    choose(pdf());
    fireEvent.click(dialog()!.querySelector('.eds-button-primary')!);
    await waitFor(() => expect(context).toBeDefined());
    fireEvent.click(button('Cancelar'));
    expect(context.signal.aborted).toBe(true);
    finish({ url: '/a.pdf' });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(editor.getHTML()).toBe('<p>Olá mundo</p>');
  });

  it('recusa tipo e tamanho antes de enviar', () => {
    const upload = vi.fn();
    mount({ attachments: { upload, maxSize: 100 } });
    open();
    choose(pdf('a.exe', 10, 'application/x-msdownload'));
    expect(dialog()!.textContent).toContain('Tipo de arquivo não aceito.');
    choose(pdf('a.pdf', 200));
    expect(dialog()!.textContent).toContain('O arquivo passa do limite de 1 KB.');
    fireEvent.click(dialog()!.querySelector('.eds-button-primary')!);
    expect(dialog()!.textContent).toContain('Escolha um arquivo.');
    expect(upload).not.toHaveBeenCalled();
  });

  it('endereço javascript:, mailto: ou motivo do envio próprio aparecem como erro', async () => {
    for (const [result, message] of [
      [() => Promise.resolve({ url: 'javascript:alert(1)' }), 'Não foi possível enviar o arquivo.'],
      [() => Promise.resolve({ url: 'mailto:a@exemplo.test' }), 'Não foi possível enviar'],
      [() => Promise.reject(new UploadError('Sem espaço.')), 'Sem espaço.'],
    ] as const) {
      const editor = mount({ attachments: { upload: result } });
      open();
      choose(pdf());
      fireEvent.click(dialog()!.querySelector('.eds-button-primary')!);
      await waitFor(() =>
        expect(
          dialog()!.querySelector('.eds-error[role="alert"]:not([hidden])')!.textContent,
        ).toContain(message),
      );
      expect(editor.getHTML()).toBe('<p>Olá mundo</p>');
      editor.destroy();
      instances.splice(0);
      document.body.innerHTML = '';
    }
  });

  it('editar o link mantém a marca de arquivo', () => {
    const editor = mount(
      {},
      '<p><a class="eds-prose-file" href="/a.pdf">anexo (PDF, 1 KB)</a></p>',
    );
    editor.view.dispatch(
      editor.view.state.tr.setSelection(TextSelection.create(editor.view.state.doc, 3)),
    );
    fireEvent.click(button('Link'));
    const href = dialog()!.querySelector<HTMLInputElement>('input[inputmode="url"]')!;
    fireEvent.input(href, { target: { value: '/b.pdf' } });
    fireEvent.click(dialog()!.querySelector('[data-part="apply"]')!);
    expect(editor.getHTML()).toContain('<a class="eds-prose-file" href="/b.pdf">');
  });

  it('a Básica não grava a classe', () => {
    expect(sanitizeHtml('<p><a class="eds-prose-file" href="/a.pdf">a</a></p>')).toBe(
      '<p><a href="/a.pdf">a</a></p>',
    );
  });

  it('confere tipos por mime, curinga e extensão; rótulo do arquivo', () => {
    expect(checkAttachment(pdf())).toBeNull();
    expect(checkAttachment(pdf('a.docx', 1, ''), { accept: '.pdf, .docx' })).toBeNull();
    expect(checkAttachment(pdf('a.png', 1, 'image/png'), { accept: ['image/*'] })).toBeNull();
    expect(checkAttachment(pdf('a.png', 1, 'image/png'))).toEqual({ kind: 'type' });
    expect(attachmentMeta(pdf('a.docx', 2 * 1024 * 1024))).toBe('DOCX, 2 MB');
  });
});

/** XHR de mentira para o envio a `uploadUrl`. */
function stubXhr(status: number, body: string, auto = true) {
  const calls: FakeXhr[] = [];
  class FakeXhr {
    upload: { onprogress: ((e: unknown) => void) | null } = { onprogress: null };
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    onabort: (() => void) | null = null;
    status = status;
    responseText = body;
    withCredentials = false;
    headers: Record<string, string> = {};
    url = '';
    aborted = false;
    sent: FormData | null = null;
    open(_method: string, url: string) {
      this.url = url;
    }
    setRequestHeader(name: string, value: string) {
      this.headers[name] = value;
    }
    send(data: FormData) {
      this.sent = data;
      calls.push(this);
      if (auto) queueMicrotask(() => this.onload?.());
    }
    abort() {
      this.aborted = true;
      this.onabort?.();
    }
  }
  vi.stubGlobal('XMLHttpRequest', FakeXhr);
  return calls;
}

describe('envio a data-eds-editor-file-upload-url', () => {
  function fromHtml() {
    document.head.insertAdjacentHTML('beforeend', '<meta name="csrf-token" content="t0k3n">');
    document.body.innerHTML = `<form><textarea data-eds-editor="full"
      data-eds-editor-file-upload-url="/api/anexos"
      data-eds-editor-upload-headers='{"X-Area":"anexos"}'></textarea></form>`;
    const editor = createEditor(document.querySelector('textarea')!);
    instances.push(editor);
    open();
    choose(pdf());
    fireEvent.click(dialog()!.querySelector('.eds-button-primary')!);
    return editor;
  }
  afterEach(() => document.querySelector('meta[name="csrf-token"]')?.remove());

  it('envia com os cabeçalhos da mesma origem e insere o link', async () => {
    const calls = stubXhr(200, '{"url":"/arquivos/1.pdf"}');
    const editor = fromHtml();
    await waitFor(() => expect(dialog()).toBeNull());
    expect(calls[0]!.url).toBe('/api/anexos');
    expect(calls[0]!.headers).toMatchObject({ 'x-csrf-token': 't0k3n', 'x-area': 'anexos' });
    expect((calls[0]!.sent!.get('file') as File).name).toBe('relatorio-anual.pdf');
    expect(editor.getHTML()).toContain('href="/arquivos/1.pdf"');
  });

  it.each([
    [413, '{"error":"O arquivo passa de 2 MB."}', 'O arquivo passa de 2 MB.'],
    [422, '{"errors":{"file":["Só PDF."]}}', 'Só PDF.'],
    [500, '{"message":"SQLSTATE"}', 'Não foi possível enviar o arquivo. Tente de novo.'],
    [200, '<html>', 'Não foi possível enviar o arquivo. Tente de novo.'],
  ])('resposta %i mostra o motivo e não insere', async (status, body, message) => {
    stubXhr(status, body);
    const editor = fromHtml();
    await waitFor(() =>
      expect(dialog()!.querySelector('[role="alert"]:not([hidden])')?.textContent).toBe(message),
    );
    expect(editor.getHTML()).toBe('');
  });

  it('cancelar aborta a requisição', () => {
    const calls = stubXhr(200, '{}', false);
    fromHtml();
    fireEvent.click(button('Cancelar'));
    expect(calls[0]!.aborted).toBe(true);
  });
});
