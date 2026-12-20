import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { alert, confirm, prompt } from './components/dialogs';
import { initAgenda } from './components/agenda';
import { initCarousel } from './components/carousel';
import { initCombobox } from './components/combobox';
import { initCommand } from './components/command';
import { filesHandle, initFiles } from './components/files';
import { initFormSubmit, resetSubmitConfig } from './components/form-submit';
import { initGallery } from './components/gallery';
import { initImageCompare } from './components/image-compare';
import { initImageZoom } from './components/image-zoom';
import { initUpload } from './components/upload';
import { initValidate } from './components/validate-init';
import { initViewer, viewer } from './components/viewer';
import { toast } from './components/toast';
import { createMemoryAdapter } from './files/memory-adapter';
import { resetFilesConfig, setFilesConfig } from './files/config';
import {
  flush,
  installDataTransferPolyfill,
  installDomPolyfills,
  pickFiles,
} from './test-utils/dom-polyfills';
import { findInjections, XSS_TEXTS, XSS_URLS } from './test-utils/xss';

/**
 * Segurança: todo texto ou endereço que vem de dados (servidor, usuário, nome de arquivo) entra na
 * página como texto. Nenhum vetor pode virar elemento, atributo `on*` ou URL ativa.
 */
const win = window as unknown as { __xss?: number };
const clean = () => {
  expect(findInjections(document)).toEqual([]);
  expect(win.__xss).toBeUndefined();
};
/** O texto aparece inteiro para a pessoa: foi escapado, e não apagado. */
const shows = (text: string) => {
  const norm = (value: string) => value.replace(/\s+/g, ' ').trim();
  expect(norm(document.body.textContent ?? '')).toContain(norm(text));
};
/** JSON dentro de `<script>`, escrito como um servidor correto faz. */
const inScript = (value: unknown) => JSON.stringify(value).replaceAll('<', '\\u003c');

describe('a suíte reconhece uma injeção de verdade', () => {
  it.each([
    '<img src=x onerror=1>',
    '<script>1</script>',
    '<a href="java\nscript:alert(1)">x</a>',
    '<iframe src="data:text/html,x"></iframe>',
    '<template><svg onload=1></svg></template>',
  ])('%s', (html) => {
    const box = document.createElement('div');
    box.innerHTML = html;
    expect(findInjections(box).length).toBeGreaterThan(0);
  });
});

describe('texto e endereço vindos de dados não viram código', () => {
  let restore: () => void;
  let stops: (() => void)[] = [];

  beforeEach(() => {
    restore = installDomPolyfills();
    delete win.__xss;
  });
  afterEach(async () => {
    viewer.close();
    await flush();
    for (const stop of stops.reverse()) stop();
    stops = [];
    resetFilesConfig();
    resetSubmitConfig();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    restore();
    document.body.innerHTML = '';
  });

  describe.each(XSS_TEXTS)('%s', (text) => {
    it('toast: título, mensagem e ação', async () => {
      vi.useFakeTimers();
      toast({ title: text, message: text, action: { label: text, onClick() {} } });
      await vi.advanceTimersByTimeAsync(100);
      shows(text);
      clean();
      toast.closeAll();
      await vi.runAllTimersAsync();
      vi.useRealTimers();
    });

    it('alert, confirm e prompt', async () => {
      const options = { okText: text, cancelText: text, placeholder: text };
      const open = [
        () => alert(text, text, 'danger', options),
        () => confirm(text, text, 'warning', options),
        () => prompt(text, text, text, options),
      ];
      for (const show of open) {
        const answer = show();
        await flush();
        shows(text);
        clean();
        const buttons = document.querySelectorAll<HTMLElement>('dialog[open] button');
        buttons[buttons.length - 1]?.click();
        await answer;
      }
    });

    it('combobox com fonte remota', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn(() => Promise.resolve(Response.json([{ value: text, label: text }]))),
      );
      document.body.innerHTML = `
        <div class="eds-combobox" data-eds-source="/busca?q=" data-eds-min-chars="1">
          <input class="eds-input" role="combobox" aria-label="Cidade" aria-expanded="false" aria-controls="l" />
          <input type="hidden" name="cidade" />
          <div class="eds-combobox-popup" popover="manual"><ul id="l" class="eds-combobox-listbox" role="listbox"></ul></div>
        </div>`;
      stops.push(initCombobox(document));
      const input = document.querySelector('input') as HTMLInputElement;
      input.focus();
      input.value = 'a';
      input.dispatchEvent(new InputEvent('input', { bubbles: true }));
      await vi.waitFor(() => expect(document.querySelector('[role="option"]')).toBeTruthy());
      shows(text);
      clean();
    });

    it('paleta de comandos', async () => {
      const item = { value: text, label: text, description: text, group: text, shortcut: text };
      document.body.innerHTML = `<dialog id="cmd" class="eds-modal eds-command" data-eds-command>
        <script type="application/json" data-eds-command-items>${inScript([item])}</script></dialog>`;
      stops.push(initCommand(document));
      (document.getElementById('cmd') as HTMLDialogElement).showModal();
      await vi.waitFor(() => expect(document.querySelector('[role="option"]')).toBeTruthy());
      shows(text);
      clean();
    });

    it('agenda', async () => {
      const events = [{ id: text, title: text, date: '2026-03-10', time: text }];
      document.body.innerHTML = `<div class="eds-agenda" data-eds-agenda data-eds-agenda-month="2026-03" aria-label="Agenda">
        <script type="application/json" data-eds-agenda-events>${inScript(events)}</script></div>`;
      stops.push(initAgenda(document));
      await flush();
      shows(text);
      clean();
    });

    it('legenda da galeria', async () => {
      document.body.innerHTML = `<ul class="eds-gallery" data-eds-gallery aria-label="Fotos">
        <li><a class="eds-gallery-item" href="g.png"><img src="m.png" alt="" /></a></li></ul>`;
      const link = document.querySelector('a') as HTMLAnchorElement;
      link.setAttribute('data-eds-caption', text);
      (link.firstElementChild as HTMLImageElement).alt = text;
      stops.push(initGallery(document));
      link.click();
      await flush();
      expect(document.querySelector('dialog.eds-lightbox')).toBeTruthy();
      shows(text);
      clean();
    });

    it('tira de miniaturas, legenda e "+N" da galeria', async () => {
      document.body.innerHTML = `<ul class="eds-gallery" data-eds-gallery data-eds-gallery-thumbs data-eds-gallery-download data-eds-gallery-limit="1">
        ${'<li><a class="eds-gallery-item" href="/a.png"><img src="/m.png" alt="Foto" /></a></li>'.repeat(3)}</ul>`;
      for (const link of document.querySelectorAll('a')) {
        link.setAttribute('data-eds-caption', text);
        (link.firstElementChild as HTMLImageElement).alt = text;
      }
      stops.push(initGallery(document));
      (document.querySelector('a') as HTMLElement).click();
      await flush();
      expect(document.querySelectorAll('.eds-lightbox-thumbs img')).toHaveLength(3);
      shows(text);
      clean();
    });

    it('imagem ampliável', async () => {
      document.body.innerHTML =
        '<a class="eds-image" data-eds-image-zoom href="/a.png"><img src="/m.png" alt="Foto" /></a>';
      const link = document.querySelector('a') as HTMLAnchorElement;
      link.setAttribute('data-eds-caption', text);
      (link.firstElementChild as HTMLImageElement).alt = text;
      stops.push(initImageZoom(document));
      link.click();
      await flush();
      expect(document.querySelector('dialog.eds-lightbox')).toBeTruthy();
      shows(text);
      clean();
    });

    it('rótulos do carrossel e da comparação', async () => {
      document.body.innerHTML = `<section class="eds-carousel" data-eds-carousel>
          <ul class="eds-carousel-track"><li class="eds-carousel-slide">a</li><li class="eds-carousel-slide">b</li></ul></section>
        <div class="eds-image-compare" data-eds-image-compare><img src="/a.png" alt="" /><img src="/b.png" alt="" />
          <input type="range" class="eds-image-compare-range" min="0" max="100" value="50" /></div>`;
      document.querySelector('section')?.setAttribute('aria-label', text);
      const compare = document.querySelector('.eds-image-compare') as HTMLElement;
      compare.setAttribute('data-eds-before', text);
      compare.setAttribute('data-eds-after', text);
      stops.push(initCarousel(document), initImageCompare(document));
      await flush();
      expect(document.querySelector('.eds-carousel-controls')).toBeTruthy();
      expect(compare).toHaveAttribute('data-ready');
      clean();
    });

    it('nome do arquivo no visualizador', async () => {
      stops.push(initViewer(document));
      viewer.open([{ src: '/f/a.zip', name: text, type: 'application/zip' }]);
      await flush();
      shows(text);
      clean();
    });

    it('nome do arquivo no envio', async () => {
      const undo = installDataTransferPolyfill();
      try {
        document.body.innerHTML = `<div class="eds-upload" data-eds-upload>
          <label class="eds-upload-dropzone"><input type="file" name="anexos" class="eds-upload-input" multiple /></label>
          <ul class="eds-upload-list"></ul><p role="status"></p></div>`;
        stops.push(initUpload(document));
        const input = document.querySelector('input') as HTMLInputElement;
        pickFiles(input, [new File(['a'], text, { type: 'application/pdf' })]);
        await flush();
        shows(text);
        clean();
      } finally {
        undo();
      }
    });

    it('gerenciador de arquivos', async () => {
      const adapter = createMemoryAdapter();
      setFilesConfig({
        adapter: {
          ...adapter,
          list: async (...args: Parameters<typeof adapter.list>) => {
            const page = await adapter.list(...args);
            const item = { id: 'a', path: '/a', type: 'file' as const, name: text, size: 1 };
            return { ...page, items: [item], total: 1 };
          },
        },
      });
      document.body.innerHTML = `<div id="fm" data-eds-files data-eds-files-api="/api" aria-label="Arquivos"></div>`;
      stops.push(initFiles(document));
      await vi.waitFor(() => expect(document.querySelector('.eds-files-label')).toBeTruthy());
      expect(filesHandle(document.getElementById('fm') as HTMLElement)).toBeTruthy();
      shows(text);
      clean();
    });

    it('erros do servidor no formulário', async () => {
      const body = { message: text, errors: { nome: [text], outro: [text] } };
      vi.stubGlobal(
        'fetch',
        vi.fn(() => Promise.resolve(Response.json(body, { status: 422 }))),
      );
      document.body.innerHTML = `
        <div class="eds-error-summary" data-eds-error-summary="f" tabindex="-1" hidden>
          <h2 class="eds-error-summary-title"></h2><ul class="eds-error-summary-list"></ul></div>
        <form id="f" data-eds-validate-form data-eds-submit="fetch" action="/salvar" method="post">
          <label for="nome">Nome</label><input id="nome" name="nome" /><button id="ok">Salvar</button></form>`;
      stops.push(initValidate(document), initFormSubmit(document));
      document.getElementById('f')?.dispatchEvent(
        new SubmitEvent('submit', {
          bubbles: true,
          cancelable: true,
          submitter: document.getElementById('ok'),
        }),
      );
      await vi.waitFor(() =>
        expect(document.querySelector('.eds-error-summary-list')?.textContent).not.toBe(''),
      );
      shows(text);
      clean();
    });
  });

  describe.each(XSS_URLS)('endereço %j', (url) => {
    it('agenda', async () => {
      const events = [{ title: 'Reunião', date: '2026-03-10', href: url }];
      document.body.innerHTML = `<div class="eds-agenda" data-eds-agenda data-eds-agenda-month="2026-03" aria-label="Agenda">
        <script type="application/json" data-eds-agenda-events>${inScript(events)}</script></div>`;
      stops.push(initAgenda(document));
      await flush();
      shows('Reunião');
      clean();
    });

    it('visualizador: conteúdo, download, capa e legenda', async () => {
      stops.push(initViewer(document));
      for (const type of [
        'application/pdf',
        'image/png',
        'video/mp4',
        'audio/mpeg',
        'text/plain',
      ]) {
        viewer.open([{ src: url, downloadUrl: url, poster: url, name: 'Arquivo', type }]);
        await flush();
        clean();
        viewer.close();
        await flush();
      }
    });

    it('galeria: endereço da imagem grande', async () => {
      document.body.innerHTML = `<ul class="eds-gallery" data-eds-gallery aria-label="Fotos">
        <li><a class="eds-gallery-item"><img src="m.png" alt="Foto" /></a></li></ul>`;
      const link = document.querySelector('a') as HTMLAnchorElement;
      link.setAttribute('href', url);
      stops.push(initGallery(document));
      link.click();
      await flush();
      // O link da página é do autor; o que o componente monta é o visualizador.
      const box = document.querySelector('dialog.eds-lightbox');
      expect(box ? findInjections(box) : []).toEqual([]);
      expect(win.__xss).toBeUndefined();
    });

    it('endereço da imagem ampliável', async () => {
      document.body.innerHTML =
        '<a class="eds-image" data-eds-image-zoom><img src="m.png" alt="Foto" /></a>';
      const link = document.querySelector('a') as HTMLAnchorElement;
      link.setAttribute('href', url);
      stops.push(initImageZoom(document));
      link.click();
      await flush();
      const box = document.querySelector('dialog.eds-lightbox');
      expect(box ? findInjections(box) : []).toEqual([]);
      expect(win.__xss).toBeUndefined();
    });
  });
});
