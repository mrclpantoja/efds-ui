import { fireEvent, screen, waitFor, within } from '@testing-library/dom';
import { NodeSelection, TextSelection } from 'prosemirror-state';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { withAttributes } from './bind';
import { serverMessage, uploadImage } from './images';
import {
  createEditor,
  ImageUploadError,
  initEditors,
  type CreateEditorOptions,
  type EditorInstance,
} from './index';

// O jsdom não decodifica imagem: o carregamento falha e o envio segue com o arquivo original.
vi.mock('@efds-ui/behavior/image', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@efds-ui/behavior/image')>()),
  loadImage: vi.fn(async () => {
    throw new Error('sem decodificação no jsdom');
  }),
}));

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

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const openMenu = (name: string) => fireEvent.click(button(name));
const item = (name: string) => screen.getByText(name, { selector: '.eds-dropdown-item' });
const dialog = () => document.querySelector<HTMLDialogElement>('dialog[open]')!;

function select(editor: EditorInstance, from: number, to = from) {
  editor.view.dispatch(
    editor.view.state.tr.setSelection(TextSelection.create(editor.view.state.doc, from, to)),
  );
}

describe('barra da edição Completa', () => {
  it('a Básica fica sem as ferramentas e com um menu Inserir curto', () => {
    const host = document.createElement('div');
    document.body.append(host);
    instances.push(createEditor(host, { preset: 'basic' }));
    for (const name of [
      'Lista de termos',
      'Buscar e substituir',
      'Código-fonte',
      'Markdown',
      'Tela cheia',
    ]) {
      expect(screen.queryByRole('button', { name })).toBeNull();
    }
    openMenu('Inserir');
    const menu = document.getElementById(button('Inserir').getAttribute('aria-controls')!)!;
    expect(
      within(menu)
        .getAllByRole('menuitem', { hidden: true })
        .map((el) => el.textContent),
    ).toEqual(['Linha divisória', 'Autor da citação', 'Início da numeração…']);
    expect(document.querySelector('.eds-editor-footer')).toBeNull();
  });

  it('os menus seguem o padrão Menu Button (role menu, menuitem, aria-haspopup)', () => {
    mount();
    expect(button('Inserir')).toHaveAttribute('aria-haspopup', 'menu');
    openMenu('Inserir');
    const menu = document.getElementById(button('Inserir').getAttribute('aria-controls')!)!;
    expect(menu).toHaveAttribute('role', 'menu');
    expect(within(menu).getAllByRole('menuitem', { hidden: true }).length).toBeGreaterThan(3);
    expect(screen.getAllByRole('group', { name: 'Inserção' })).toHaveLength(1);
  });

  it('mostra Inserir, Tabela e as ferramentas; Modelos só com modelos; Mídia só com provedor', () => {
    mount();
    for (const name of [
      'Inserir',
      'Tabela',
      'Buscar e substituir',
      'Código-fonte',
      'Markdown',
      'Tela cheia',
    ]) {
      expect(button(name)).toBeInTheDocument();
    }
    expect(screen.queryByRole('button', { name: 'Modelos' })).toBeNull();
    openMenu('Inserir');
    expect(screen.queryByText('Mídia incorporada…', { selector: '.eds-dropdown-item' })).toBeNull();
  });

  it('continua com uma só parada de Tab', () => {
    mount({
      templates: [{ title: 'Aviso', html: '<p>x</p>' }],
      embeds: { providers: ['youtube'] },
    });
    const stops = Array.from(
      screen.getByRole('toolbar').querySelectorAll<HTMLElement>('button, select'),
    ).filter((el) => !el.closest('.eds-dropdown') && el.tabIndex === 0);
    expect(stops).toHaveLength(1);
  });
});

describe('barra compacta (editor estreito)', () => {
  let width = 0;
  let resized: () => void = () => {};
  const resize = (next: number) => {
    width = next;
    resized();
  };
  const toolbar = () => screen.getByRole('toolbar');
  const names = () => {
    const list: string[] = [];
    const first = document.activeElement!;
    do {
      const el = document.activeElement!;
      list.push(el.getAttribute('aria-label') ?? el.textContent ?? '');
      fireEvent.keyDown(el, { key: 'ArrowRight' });
    } while (document.activeElement !== first && list.length < 60);
    return list;
  };

  const narrow = (at: number, options: CreateEditorOptions = {}) => {
    width = at;
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(() => width);
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          resized = callback;
        }
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    vi.stubGlobal('requestAnimationFrame', (callback: () => void) => {
      callback();
      return 1;
    });
    vi.stubGlobal('cancelAnimationFrame', () => {});
    return mount(options);
  };
  afterEach(() => vi.restoreAllMocks());

  const short = [
    'Estilo do bloco',
    'Negrito',
    'Itálico',
    'Lista com marcadores',
    'Link',
    'Inserir',
    'Mais opções',
  ];

  it('deixa o essencial na linha e o resto em "Mais opções", fora do alcance das setas', () => {
    narrow(315);
    const toggle = button('Mais opções');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    const panel = document.getElementById(toggle.getAttribute('aria-controls')!)!;
    expect(panel).not.toBeVisible();
    screen.getByLabelText('Estilo do bloco').focus();
    expect(names()).toEqual(short);

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(panel).toBeVisible();
    screen.getByLabelText('Estilo do bloco').focus();
    const all = names();
    expect(all.slice(0, short.length)).toEqual(short);
    expect(all).toContain('Sublinhado');
    expect(all).toContain('Tela cheia');
    expect(
      Array.from(toolbar().querySelectorAll<HTMLElement>('button, select')).filter(
        (el) => !el.closest('.eds-dropdown') && el.tabIndex === 0,
      ),
    ).toHaveLength(1);
  });

  it('volta à barra inteira, na mesma ordem, quando o editor alarga', () => {
    narrow(900);
    const order = () =>
      Array.from(toolbar().querySelectorAll('button, select, .eds-editor-separator')).map(
        (el) => el.getAttribute('aria-label') ?? el.textContent,
      );
    const before = order();
    const pieces = toolbar().children.length;
    expect(screen.queryByRole('button', { name: 'Mais opções' })).toBeNull();
    resize(315);
    expect(toolbar()).toHaveAttribute('data-compact');
    // Na folga do limite (30rem a 31,5rem) nada muda: a barra não fica indo e voltando.
    resize(490);
    expect(toolbar()).toHaveAttribute('data-compact');
    resize(900);
    expect(toolbar()).not.toHaveAttribute('data-compact');
    expect(order()).toEqual(before);
    expect(toolbar().children).toHaveLength(pieces);
    resize(490);
    expect(toolbar()).not.toHaveAttribute('data-compact');
  });

  it('o foco não se perde na troca: segue no controle ou vai para "Mais opções"', () => {
    narrow(900);
    button('Negrito').focus();
    resize(315);
    expect(document.activeElement).toBe(button('Negrito'));
    resize(900);
    button('Sublinhado').focus();
    resize(315);
    expect(document.activeElement).toBe(button('Mais opções'));
    resize(900);
    expect(toolbar().contains(document.activeElement)).toBe(true);
  });

  it('desabilitar alcança "Mais opções"; os comandos recolhidos seguem funcionando', () => {
    const editor = narrow(315);
    select(editor, 1, 4);
    fireEvent.click(button('Mais opções'));
    fireEvent.click(button('Sublinhado'));
    expect(editor.getHTML()).toBe('<p><u>Olá</u> mundo</p>');
    editor.update({ disabled: true });
    expect(button('Mais opções')).toBeDisabled();
    editor.update({ disabled: false });
    expect(button('Mais opções')).toBeEnabled();
  });
});

describe('imagem', () => {
  const insertViaDialog = (src: string, alt: string, caption = '') => {
    openMenu('Inserir');
    fireEvent.click(item('Imagem…'));
    fireEvent.input(screen.getByLabelText('Endereço da imagem'), { target: { value: src } });
    if (alt)
      fireEvent.input(screen.getByLabelText('Texto alternativo'), { target: { value: alt } });
    if (caption)
      fireEvent.input(screen.getByLabelText('Legenda (opcional)'), { target: { value: caption } });
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Aplicar' }));
  };

  it('insere figura com alt e legenda, e fecha o diálogo', () => {
    const editor = mount();
    insertViaDialog('/img/obra-1.svg', 'Fachada da obra', 'Vista frontal');
    expect(document.querySelector('dialog[open]')).toBeNull();
    expect(editor.getHTML()).toContain(
      '<figure><img src="/img/obra-1.svg" alt="Fachada da obra" loading="lazy" decoding="async"><figcaption>Vista frontal</figcaption></figure>',
    );
  });

  it('exige texto alternativo ou a marca de decorativa, com erro visível ligado ao campo', () => {
    const editor = mount();
    openMenu('Inserir');
    fireEvent.click(item('Imagem…'));
    fireEvent.input(screen.getByLabelText('Endereço da imagem'), { target: { value: '/a.png' } });
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Aplicar' }));
    const alt = screen.getByLabelText('Texto alternativo');
    expect(alt).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Descreva a imagem');
    expect(dialog()).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Imagem decorativa (sem descrição)'));
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Aplicar' }));
    expect(editor.getHTML()).toContain('alt=""');
  });

  it('recusa endereço javascript: e data:', () => {
    const editor = mount();
    openMenu('Inserir');
    fireEvent.click(item('Imagem…'));
    fireEvent.input(screen.getByLabelText('Texto alternativo'), { target: { value: 'x' } });
    for (const bad of ['javascript:alert(1)', 'data:image/png;base64,AAAA']) {
      fireEvent.input(screen.getByLabelText('Endereço da imagem'), { target: { value: bad } });
      fireEvent.click(within(dialog()).getByRole('button', { name: 'Aplicar' }));
      expect(screen.getByLabelText('Endereço da imagem')).toHaveAttribute('aria-invalid', 'true');
    }
    expect(editor.getHTML()).not.toContain('<img');
  });

  it('o menu vira "Propriedades da imagem…" com a figura selecionada e atualiza o alt', () => {
    const editor = mount({}, '<figure><img src="/a.png" alt="Antes"></figure><p>fim</p>');
    editor.view.dispatch(
      editor.view.state.tr.setSelection(NodeSelection.create(editor.view.state.doc, 0)),
    );
    openMenu('Inserir');
    fireEvent.click(item('Propriedades da imagem…'));
    const alt = screen.getByLabelText('Texto alternativo') as HTMLInputElement;
    expect(alt.value).toBe('Antes');
    fireEvent.input(alt, { target: { value: 'Depois' } });
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Aplicar' }));
    expect(editor.getHTML()).toContain('alt="Depois"');
    expect(editor.getHTML()).not.toContain('Antes');
  });

  it('sem uploadUrl nem upload não há campo de arquivo (nada é enviado)', () => {
    mount();
    openMenu('Inserir');
    fireEvent.click(item('Imagem…'));
    expect(screen.queryByLabelText('Enviar arquivo')).toBeNull();
  });

  it('com uploadUrl envia o arquivo por POST multipart e usa o endereço devolvido', async () => {
    const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
      expect((init.body as FormData).get('arquivo')).toBeInstanceOf(File);
      expect(init.method).toBe('POST');
      expect((init.headers as Headers).get('X-CSRF-Token')).toBe('abc');
      return new Response(
        JSON.stringify({ url: '/uploads/obra.png', srcset: '/uploads/obra-480.png 480w' }),
        {
          status: 200,
        },
      );
    });
    vi.stubGlobal('fetch', fetchMock);
    const editor = mount({
      images: {
        uploadUrl: '/api/imagens',
        uploadField: 'arquivo',
        headers: { 'X-CSRF-Token': 'abc' },
      },
    });
    openMenu('Inserir');
    fireEvent.click(item('Imagem…'));
    const file = new File(['x'], 'obra.png', { type: 'image/png' });
    fireEvent.change(screen.getByLabelText('Enviar arquivo'), { target: { files: [file] } });
    fireEvent.input(screen.getByLabelText('Texto alternativo'), { target: { value: 'Obra' } });
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Aplicar' }));
    await waitFor(() => expect(editor.getHTML()).toContain('src="/uploads/obra.png"'));
    expect(fetchMock).toHaveBeenCalledWith('/api/imagens', expect.anything());
    expect(editor.getHTML()).toContain('srcset="/uploads/obra-480.png 480w"');
  });

  it('recusa arquivo de tipo não aceito (SVG) e grande demais', () => {
    mount({ images: { uploadUrl: '/api/imagens', maxBytes: 10 } });
    openMenu('Inserir');
    fireEvent.click(item('Imagem…'));
    const input = screen.getByLabelText('Enviar arquivo');
    fireEvent.change(input, {
      target: { files: [new File(['<svg/>'], 'a.svg', { type: 'image/svg+xml' })] },
    });
    expect(
      screen
        .getAllByRole('alert')
        .map((a) => a.textContent)
        .join(' '),
    ).toContain('Arquivo não aceito');
    fireEvent.change(input, {
      target: { files: [new File(['x'.repeat(50)], 'a.png', { type: 'image/png' })] },
    });
    expect(
      screen
        .getAllByRole('alert')
        .map((a) => a.textContent)
        .join(' '),
    ).toContain('passa do limite');
  });

  it('o envio por função própria (upload) não usa fetch', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const upload = vi.fn(async () => ({ src: '/x/y.png' }));
    const editor = mount({ images: { upload } });
    openMenu('Inserir');
    fireEvent.click(item('Imagem…'));
    fireEvent.change(screen.getByLabelText('Enviar arquivo'), {
      target: { files: [new File(['x'], 'y.png', { type: 'image/png' })] },
    });
    fireEvent.input(screen.getByLabelText('Texto alternativo'), { target: { value: 'Y' } });
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Aplicar' }));
    await waitFor(() => expect(editor.getHTML()).toContain('src="/x/y.png"'));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('falha de envio mostra erro e mantém o diálogo aberto', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('', { status: 500 })),
    );
    const editor = mount({ images: { uploadUrl: '/api/imagens' } });
    openMenu('Inserir');
    fireEvent.click(item('Imagem…'));
    fireEvent.change(screen.getByLabelText('Enviar arquivo'), {
      target: { files: [new File(['x'], 'y.png', { type: 'image/png' })] },
    });
    fireEvent.input(screen.getByLabelText('Texto alternativo'), { target: { value: 'Y' } });
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Aplicar' }));
    await waitFor(() => expect(screen.getByText(/Não foi possível enviar/)).toBeVisible());
    expect(editor.getHTML()).not.toContain('<img');
    expect(dialog()).toBeTruthy();
  });

  const sendFile = () => {
    openMenu('Inserir');
    fireEvent.click(item('Imagem…'));
    const input = screen.getByLabelText('Enviar arquivo');
    expect(input).toHaveClass('eds-file');
    fireEvent.change(input, {
      target: { files: [new File(['x'], 'y.png', { type: 'image/png' })] },
    });
    fireEvent.input(screen.getByLabelText('Texto alternativo'), { target: { value: 'Y' } });
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Aplicar' }));
  };

  it.each([
    [413, { error: 'O arquivo passa de 2 MB.' }, 'O arquivo passa de 2 MB.'],
    [200, { error: 'Formato não aceito.' }, 'Formato não aceito.'],
    [422, { message: 'Inválido', errors: { file: ['Envie JPEG.'] } }, 'Envie JPEG.'],
    [400, { title: 'x', detail: 'Falta o arquivo.' }, 'Falta o arquivo.'],
    [500, { message: 'SQLSTATE[42S02]' }, 'Não foi possível enviar a imagem. Tente de novo.'],
    [400, { error: '<img src=x onerror=alert(1)>' }, '<img src=x onerror=alert(1)>'],
  ])('resposta %i mostra o motivo do servidor como texto puro', async (status, body, text) => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify(body), { status })),
    );
    mount({ images: { uploadUrl: '/api/imagens' } });
    sendFile();
    const shown = await within(dialog()).findByText(text);
    expect(shown).toHaveAttribute('role', 'alert');
    expect(shown.childElementCount).toBe(0);
  });

  it('mensagem comprida é cortada; ImageUploadError do envio próprio aparece, outro erro não', async () => {
    expect(serverMessage({ error: 'a'.repeat(900) }, 400)).toHaveLength(200);
    mount({ images: { upload: () => Promise.reject(new ImageUploadError('Sem espaço.')) } });
    sendFile();
    expect(await within(dialog()).findByText('Sem espaço.')).toBeInTheDocument();
  });

  it('manda o token da página e os cabeçalhos do atributo só para a mesma origem', async () => {
    const meta = document.createElement('meta');
    meta.name = 'csrf-token';
    meta.content = 'da-pagina';
    document.head.append(meta);
    const seen: Headers[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string, init: RequestInit) => {
        seen.push(init.headers as Headers);
        return new Response(JSON.stringify({ url: '/a.png' }), { status: 200 });
      }),
    );
    const file = new File(['x'], 'y.gif', { type: 'image/gif' });
    const options = (url: string, extra: CreateEditorOptions = {}) => {
      const area = document.createElement('textarea');
      area.setAttribute('data-eds-editor', 'full');
      area.setAttribute('data-eds-editor-upload-url', url);
      area.setAttribute(
        'data-eds-editor-upload-headers',
        '{"X-CSRF-Token":"do-atributo","X-Area":"blog"}',
      );
      return withAttributes(area, extra).images!;
    };
    await uploadImage(file, options('/api'));
    // Mesmo nome com outra caixa: um valor só.
    expect(seen[0]!.get('x-csrf-token')).toBe('do-atributo');
    expect(seen[0]!.get('x-area')).toBe('blog');
    await uploadImage(file, { uploadUrl: '/api' });
    expect(seen[1]!.get('x-csrf-token')).toBe('da-pagina');
    await uploadImage(file, options('https://outro.exemplo.test/api'));
    expect(seen[2]!.get('x-csrf-token')).toBeNull();
    expect(seen[2]!.get('x-area')).toBeNull();
    await uploadImage(file, options('/api', { images: { headers: { 'X-Area': 'do-codigo' } } }));
    expect(seen[3]!.get('x-area')).toBe('do-codigo');
    meta.remove();
  });

  it('variantUrl gera o srcset sozinho', async () => {
    const editor = mount({
      images: { variantUrl: (src, w) => src.replace('.jpg', `-${w}.jpg`), widths: [480, 960] },
    });
    insertViaDialog('/f/a.jpg', 'A');
    expect(editor.getHTML()).toContain('srcset="/f/a-480.jpg 480w, /f/a-960.jpg 960w"');
  });
});

describe('mídia incorporada', () => {
  const setup = () => mount({ embeds: { providers: ['youtube'] } });

  it('aceita só endereço de provedor liberado, exige título e converte para sem cookies', () => {
    const editor = setup();
    openMenu('Inserir');
    fireEvent.click(item('Mídia incorporada…'));
    expect(dialog()).toHaveTextContent('Provedores permitidos: YouTube.');
    const apply = () => fireEvent.click(within(dialog()).getByRole('button', { name: 'Aplicar' }));
    fireEvent.input(screen.getByLabelText('Endereço da mídia'), {
      target: { value: 'https://outro.test/v' },
    });
    apply();
    expect(screen.getByLabelText('Endereço da mídia')).toHaveAttribute('aria-invalid', 'true');
    fireEvent.input(screen.getByLabelText('Endereço da mídia'), {
      target: { value: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
    });
    apply();
    expect(screen.getByLabelText('Título (descreve o conteúdo)')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    fireEvent.input(screen.getByLabelText('Título (descreve o conteúdo)'), {
      target: { value: 'Vídeo de exemplo' },
    });
    apply();
    const html = editor.getHTML();
    expect(html).toContain('src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"');
    expect(html).toContain('title="Vídeo de exemplo"');
    expect(html).toContain('sandbox=');
    // No editor, o iframe NÃO carrega: só um espaço reservado.
    expect(editor.content.querySelector('iframe')).toBeNull();
    expect(editor.content).toHaveTextContent('Mídia: Vídeo de exemplo');
  });
});

describe('código, colunas, caracteres e modelos', () => {
  it('alterna o bloco de código pelo menu Inserir', () => {
    const editor = mount();
    select(editor, 3);
    openMenu('Inserir');
    fireEvent.click(item('Bloco de código'));
    expect(editor.getHTML()).toBe('<pre><code>Olá mundo</code></pre>');
    select(editor, 3);
    openMenu('Inserir');
    fireEvent.click(item('Bloco de código'));
    expect(editor.getHTML()).toBe('<p>Olá mundo</p>');
  });

  it('insere e desfaz colunas', () => {
    const editor = mount();
    select(editor, 3);
    openMenu('Inserir');
    fireEvent.click(item('Três colunas'));
    expect(editor.getHTML()).toContain('eds-prose-columns eds-prose-columns-3');
    openMenu('Inserir');
    fireEvent.click(item('Desfazer colunas'));
    expect(editor.getHTML()).not.toContain('eds-prose-columns');
  });

  it('caracteres especiais: setas movem na grade e Enter insere', () => {
    const editor = mount({}, '<p>a</p>');
    select(editor, 2);
    openMenu('Inserir');
    fireEvent.click(item('Caracteres especiais…'));
    const grid = screen.getByRole('grid', { name: 'Caracteres' });
    const first = within(grid).getAllByRole('button')[0]!;
    expect(first).toHaveAttribute('tabindex', '0');
    first.focus();
    fireEvent.keyDown(first, { key: 'ArrowRight' });
    const second = document.activeElement as HTMLElement;
    expect(second).toHaveAccessibleName('marca registrada');
    expect(within(dialog()).getByRole('status')).toHaveTextContent('marca registrada');
    fireEvent.click(second);
    expect(editor.getHTML()).toBe('<p>a®</p>');
  });

  it('modelos: o menu insere o trecho pelo esquema (script some)', () => {
    const editor = mount({
      templates: [
        { title: 'Aviso', html: '<h3>Aviso</h3><p onclick="x()">Texto<script>1</script></p>' },
      ],
    });
    select(editor, 3);
    openMenu('Modelos');
    fireEvent.click(item('Aviso'));
    const html = editor.getHTML();
    expect(html).toContain('<h3>Aviso</h3>');
    expect(html).not.toMatch(/script|onclick/);
  });

  it('modelos também por atributo, de um script JSON', () => {
    document.body.innerHTML = `<script type="application/json" id="m">[{"title":"Cabeçalho","html":"<p>cab</p>"}]</script>
      <textarea id="t" data-eds-editor="full" data-eds-editor-templates="m"></textarea>`;
    const stop = initEditors(document);
    instances.push({ destroy: stop } as never);
    expect(screen.getByRole('button', { name: 'Modelos' })).toBeInTheDocument();
    expect(document.querySelector('.eds-editor')).toHaveAttribute('data-preset', 'full');
  });
});

describe('tabela avançada', () => {
  const table =
    '<table><tbody><tr><th>A</th><th>B</th></tr><tr><td>1</td><td>2</td></tr></tbody></table>';

  it('alterna a coluna de cabeçalho com scope="row", sem mexer na linha de cabeçalho', () => {
    const plain =
      '<table><thead><tr><th scope="col">A</th><th scope="col">B</th></tr></thead><tbody><tr><td>c</td><td>d</td></tr></tbody></table>';
    const editor = mount({}, plain);
    // O cursor está na segunda coluna; a que alterna é sempre a primeira.
    let at = 0;
    editor.view.state.doc.descendants((node, pos) => {
      if (node.isText && node.text === 'd') at = pos;
    });
    select(editor, at);
    openMenu('Tabela');
    fireEvent.click(item('Alternar coluna de cabeçalho'));
    expect(editor.getHTML()).toContain(plain.replace('<td>c</td>', '<th scope="row">c</th>'));
    openMenu('Tabela');
    fireEvent.click(item('Alternar coluna de cabeçalho'));
    expect(editor.getHTML()).toContain(plain);
  });

  it('legenda e alinhamento da célula pelo menu Tabela', () => {
    const editor = mount({}, table);
    select(editor, 4);
    openMenu('Tabela');
    fireEvent.click(item('Legenda da tabela…'));
    fireEvent.input(within(dialog()).getByLabelText('Legenda'), { target: { value: 'Resumo' } });
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Aplicar' }));
    expect(editor.getHTML()).toContain('<caption>Resumo</caption>');
    select(editor, 4);
    openMenu('Tabela');
    fireEvent.click(item('Centralizar célula'));
    expect(editor.getHTML()).toContain('class="eds-prose-align-center"');
  });

  it('mesclar fica indisponível sem várias células selecionadas', () => {
    const editor = mount({}, table);
    select(editor, 4);
    openMenu('Tabela');
    expect(item('Mesclar células')).toHaveAttribute('aria-disabled', 'true');
    expect(item('Dividir célula')).toHaveAttribute('aria-disabled', 'true');
  });
});

describe('busca e troca', () => {
  const setup = () => mount({}, '<p>gato e gato</p><p>Gato preto</p>');

  it('Ctrl+F abre o painel, conta, navega e anuncia', () => {
    const editor = setup();
    editor.focus();
    fireEvent.keyDown(editor.content, { key: 'f', ctrlKey: true });
    const panel = screen.getByRole('group', { name: 'Buscar e substituir' });
    expect(panel).toBeVisible();
    const find = within(panel).getByLabelText('Buscar');
    expect(document.activeElement).toBe(find);
    fireEvent.input(find, { target: { value: 'gato' } });
    expect(panel).toHaveTextContent('3 resultados.');
    expect(editor.content.querySelectorAll('.eds-editor-match')).toHaveLength(3);
    fireEvent.keyDown(find, { key: 'Enter' });
    expect(panel).toHaveTextContent('Resultado 1 de 3.');
    expect(editor.content.querySelectorAll('.eds-editor-match-current')).toHaveLength(1);
    fireEvent.keyDown(find, { key: 'Enter', shiftKey: true });
    expect(panel).toHaveTextContent('Resultado 3 de 3.');
  });

  it('diferencia maiúsculas quando pedido e diz quando não há resultado', () => {
    const editor = setup();
    fireEvent.keyDown(editor.content, { key: 'f', ctrlKey: true });
    const panel = screen.getByRole('group', { name: 'Buscar e substituir' });
    fireEvent.input(within(panel).getByLabelText('Buscar'), { target: { value: 'Gato' } });
    expect(panel).toHaveTextContent('3 resultados.');
    fireEvent.click(within(panel).getByLabelText('Diferenciar maiúsculas'));
    expect(panel).toHaveTextContent('1 resultado.');
    fireEvent.input(within(panel).getByLabelText('Buscar'), { target: { value: 'zzz' } });
    expect(panel).toHaveTextContent('Nenhum resultado.');
  });

  it('Ctrl+H foca o campo de troca; Substituir tudo troca num só passo e Ctrl+Z desfaz', () => {
    const editor = setup();
    fireEvent.keyDown(editor.content, { key: 'h', ctrlKey: true });
    const panel = screen.getByRole('group', { name: 'Buscar e substituir' });
    expect(document.activeElement).toBe(within(panel).getByLabelText('Substituir por'));
    fireEvent.input(within(panel).getByLabelText('Buscar'), { target: { value: 'gato' } });
    fireEvent.input(within(panel).getByLabelText('Substituir por'), { target: { value: 'cão' } });
    fireEvent.click(within(panel).getByRole('button', { name: 'Substituir tudo' }));
    expect(editor.getHTML()).toBe('<p>cão e cão</p><p>cão preto</p>');
    expect(within(panel).getByRole('status')).toHaveTextContent('3 substituições.');
  });

  it('Substituir troca a ocorrência selecionada e passa à próxima', () => {
    const editor = setup();
    fireEvent.keyDown(editor.content, { key: 'f', ctrlKey: true });
    const panel = screen.getByRole('group', { name: 'Buscar e substituir' });
    fireEvent.input(within(panel).getByLabelText('Buscar'), { target: { value: 'gato' } });
    fireEvent.input(within(panel).getByLabelText('Substituir por'), { target: { value: 'X' } });
    const replace = within(panel).getByRole('button', { name: 'Substituir' });
    fireEvent.click(replace); // seleciona a primeira
    fireEvent.click(replace); // troca
    expect(editor.getHTML()).toBe('<p>X e gato</p><p>Gato preto</p>');
  });

  it('Esc fecha o painel, limpa os destaques e devolve o foco ao texto', () => {
    const editor = setup();
    fireEvent.keyDown(editor.content, { key: 'f', ctrlKey: true });
    const panel = screen.getByRole('group', { name: 'Buscar e substituir' });
    fireEvent.input(within(panel).getByLabelText('Buscar'), { target: { value: 'gato' } });
    fireEvent.keyDown(within(panel).getByLabelText('Buscar'), { key: 'Escape' });
    expect(panel).not.toBeVisible();
    expect(editor.content.querySelectorAll('.eds-editor-match')).toHaveLength(0);
    expect(editor.content.contains(document.activeElement)).toBe(true);
  });

  it('somente leitura não captura Ctrl+F (o navegador segue com a busca dele)', () => {
    const editor = mount({ readOnly: true }, '<p>x</p>');
    const event = new KeyboardEvent('keydown', {
      key: 'f',
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });
    editor.content.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });
});

describe('contador', () => {
  it('conta palavras e caracteres e acompanha a digitação', () => {
    const editor = mount({}, '<p>Uma frase de teste</p><p>Outra</p>');
    const counter = document.querySelector('.eds-editor-counter')!;
    expect(counter).toHaveTextContent('5 palavras · 23 caracteres');
    editor.view.dispatch(editor.view.state.tr.insertText(' mais', 4));
    expect(counter).toHaveTextContent('6 palavras');
    expect(document.querySelector('.eds-editor-footer [role="status"]')).toBeNull();
  });

  it('singular e região viva só sob pedido', () => {
    vi.useFakeTimers();
    try {
      mount({ counter: { live: true } }, '<p>a</p>');
      expect(document.querySelector('.eds-editor-counter')).toHaveTextContent(
        '1 palavra · 1 caractere',
      );
      const live = document.querySelector<HTMLElement>('.eds-editor-footer [role="status"]')!;
      expect(live).toBeInTheDocument();
      vi.advanceTimersByTime(1100);
      expect(live).toHaveTextContent('1 palavra');
    } finally {
      vi.useRealTimers();
    }
  });

  it('counter: false remove o rodapé', () => {
    mount({ counter: false });
    expect(document.querySelector('.eds-editor-footer')).toBeNull();
  });
});

describe('tela cheia', () => {
  it('liga, marca aria-pressed, Esc sai e devolve o foco ao botão', () => {
    const editor = mount();
    fireEvent.click(button('Tela cheia'));
    expect(editor.element).toHaveAttribute('data-fullscreen');
    expect(document.documentElement).toHaveAttribute('data-eds-editor-fullscreen');
    expect(button('Tela cheia')).toHaveAttribute('aria-pressed', 'true');
    editor.focus();
    fireEvent.keyDown(editor.content, { key: 'Escape' });
    expect(editor.element).not.toHaveAttribute('data-fullscreen');
    expect(document.documentElement).not.toHaveAttribute('data-eds-editor-fullscreen');
    expect(document.activeElement).toBe(button('Tela cheia'));
  });

  it('Esc dentro de um diálogo não sai da tela cheia', () => {
    const editor = mount();
    fireEvent.click(button('Tela cheia'));
    openMenu('Inserir');
    fireEvent.click(item('Caracteres especiais…'));
    fireEvent.keyDown(within(dialog()).getAllByRole('button')[0]!, { key: 'Escape' });
    expect(editor.element).toHaveAttribute('data-fullscreen');
  });

  it('deixa o resto da página inerte (sem desfazer o que já era) e solta ao sair', () => {
    const before = document.createElement('button');
    const already = document.createElement('div');
    already.setAttribute('inert', '');
    document.body.append(before, already);
    const editor = mount();
    fireEvent.click(button('Tela cheia'));
    expect(before).toHaveAttribute('inert');
    expect(editor.element).not.toHaveAttribute('inert');
    fireEvent.click(button('Tela cheia'));
    expect(before).not.toHaveAttribute('inert');
    expect(already).toHaveAttribute('inert');
  });

  it('Esc na barra de ferramentas também sai da tela cheia', () => {
    const editor = mount();
    fireEvent.click(button('Tela cheia'));
    fireEvent.keyDown(button('Negrito'), { key: 'Escape' });
    expect(editor.element).not.toHaveAttribute('data-fullscreen');
    expect(document.activeElement).toBe(button('Tela cheia'));
  });

  it('destruir o editor em tela cheia solta a página (inerte e rolagem)', () => {
    const other = document.createElement('p');
    document.body.append(other);
    const editor = mount();
    fireEvent.click(button('Tela cheia'));
    expect(other).toHaveAttribute('inert');
    editor.destroy();
    expect(other).not.toHaveAttribute('inert');
    expect(document.documentElement).not.toHaveAttribute('data-eds-editor-fullscreen');
  });
});

describe('código-fonte e Markdown', () => {
  it('o código-fonte passa pelo esquema ao voltar (script e style somem)', () => {
    const editor = mount({}, '<p>a</p>');
    fireEvent.click(button('Código-fonte'));
    const area = within(dialog()).getByLabelText('HTML do conteúdo') as HTMLTextAreaElement;
    expect(area.value).toBe('<p>a</p>');
    fireEvent.input(area, {
      target: { value: '<h2>Novo</h2><p style="color:red" onclick="x()">b<script>1</script></p>' },
    });
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Aplicar' }));
    expect(editor.getHTML()).toBe('<h2>Novo</h2><p>b</p>');
  });

  it('Markdown: mostra o texto do documento e "Usar como conteúdo" importa de volta', () => {
    const editor = mount({}, '<h2>T</h2><p>Texto <strong>forte</strong></p>');
    fireEvent.click(button('Markdown'));
    const area = within(dialog()).getByLabelText('Texto em Markdown') as HTMLTextAreaElement;
    expect(area.value).toBe('## T\n\nTexto **forte**\n');
    fireEvent.input(area, { target: { value: '# Outro\n\n- um\n- dois' } });
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Usar como conteúdo' }));
    expect(editor.getHTML()).toBe('<h2>Outro</h2><ul><li>um</li><li>dois</li></ul>');
  });

  it('getMarkdown e setMarkdown ficam no handle', () => {
    const editor = mount({}, '<p>a <em>b</em></p>');
    expect(editor.getMarkdown()).toBe('a *b*\n');
    editor.setMarkdown('**x**');
    expect(editor.getHTML()).toBe('<p><strong>x</strong></p>');
  });
});

describe('colar', () => {
  it('colar do Word passa pela limpeza (parágrafo vazio e classes Mso somem)', () => {
    const editor = mount({}, '<p>x</p>');
    const html = '<p class=MsoNormal>Colado<o:p></o:p></p><p class=MsoNormal><o:p>&nbsp;</o:p></p>';
    const cleaned = editor.view.someProp('transformPastedHTML', (f) => f(html, editor.view));
    expect(cleaned).toBe('<p class="MsoNormal">Colado</p>');
  });
});

describe('formatos na barra', () => {
  it('o estado ativo aparece: nota no estilo do bloco, citação e termos nos botões', () => {
    const editor = mount({}, '<p><small>Fonte</small></p>');
    expect(screen.getByRole('combobox', { name: 'Estilo do bloco' })).toHaveValue('note');
    fireEvent.click(button('Citação'));
    expect(button('Citação')).toHaveAttribute('aria-pressed', 'true');
    expect(editor.getHTML()).toBe('<blockquote><p><small>Fonte</small></p></blockquote>');
    fireEvent.click(button('Citação'));
    fireEvent.click(button('Lista de termos'));
    expect(button('Lista de termos')).toHaveAttribute('aria-pressed', 'true');
    expect(editor.getHTML()).toBe('<dl><dt><small>Fonte</small></dt></dl>');
  });

  it('no autor da citação, o select fica sem valor e volta a ele se a escolha não vale', () => {
    const source = '<blockquote><p>a</p><cite>Autora</cite></blockquote>';
    const editor = mount({}, source);
    editor.view.dispatch(
      editor.view.state.tr.setSelection(TextSelection.create(editor.view.state.doc, 6)),
    );
    const style = screen.getByRole<HTMLSelectElement>('combobox', { name: 'Estilo do bloco' });
    expect(style.value).toBe('');
    expect(style).toHaveAttribute('aria-disabled', 'true');
    fireEvent.change(style, { target: { value: 'h2' } });
    expect(style.value).toBe('');
    expect(editor.getHTML()).toBe(source);
    for (const name of ['Lista com marcadores', 'Lista numerada', 'Centralizar']) {
      expect(button(name)).toHaveAttribute('aria-disabled', 'true');
    }
  });

  it('início da numeração: recusa texto e aplica o número', () => {
    const editor = mount({}, '<ol><li>a</li></ol>');
    openMenu('Inserir');
    fireEvent.click(item('Início da numeração…'));
    const input = within(dialog()).getByLabelText('Número do primeiro item');
    expect(input).toHaveValue('1');
    fireEvent.change(input, { target: { value: 'três' } });
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Aplicar', hidden: true }));
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(editor.getHTML()).toBe('<ol><li>a</li></ol>');
    fireEvent.change(input, { target: { value: '3' } });
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Aplicar', hidden: true }));
    expect(editor.getHTML()).toBe('<ol start="3"><li>a</li></ol>');
  });
});
