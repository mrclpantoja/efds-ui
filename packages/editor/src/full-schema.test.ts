import { describe, expect, it } from 'vitest';
import { sanitizeHtml } from './html';
import { docToMarkdown, markdownToHtml } from './markdown';
import { htmlToDoc } from './html';
import { createFullSchema } from './schema';
import { prepareClipboardHtml } from './paste';
import { normalizeSrcset, resolveEmbed, resolveProviders, safeImageSrc } from './embed';

const full = (html: string, providers: ('youtube' | 'vimeo')[] = []) =>
  sanitizeHtml(html, { preset: 'full', embeds: { providers } });

describe('edição Completa: imagens', () => {
  it('mantém imagem com legenda, alt, srcset e sizes, e acrescenta loading e decoding', () => {
    const out = full(
      '<figure><img src="/img/a.jpg" alt="Obra" srcset="/img/a-480.jpg 480w, /img/a-960.jpg 960w" sizes="100vw" width="960" height="540"><figcaption>Vista <strong>aérea</strong></figcaption></figure>',
    );
    expect(out).toBe(
      '<figure><img src="/img/a.jpg" alt="Obra" srcset="/img/a-480.jpg 480w, /img/a-960.jpg 960w" sizes="100vw" width="960" height="540" loading="lazy" decoding="async"><figcaption>Vista <strong>aérea</strong></figcaption></figure>',
    );
  });

  it('imagem solta vira figura e alt vazio (decorativa) é preservado', () => {
    expect(full('<p><img src="/a.png" alt=""></p>')).toBe(
      '<figure><img src="/a.png" alt="" loading="lazy" decoding="async"></figure>',
    );
  });

  it('recusa data:, javascript:, file: e blob: e descarta atributos soltos', () => {
    for (const src of [
      'data:image/png;base64,AAAA',
      'javascript:alert(1)',
      'file:///c/x.png',
      'blob:http://x/1',
    ]) {
      expect(full(`<img src="${src}" alt="x">`)).toBe('');
    }
    expect(full('<img src="/a.png" alt="x" onerror="alert(1)" style="width:9px">')).not.toMatch(
      /onerror|style/,
    );
  });

  it('no esquema Básico a imagem some', () => {
    expect(sanitizeHtml('<p>a</p><img src="/a.png" alt="x">')).toBe('<p>a</p>');
  });

  it('safeImageSrc e normalizeSrcset aceitam só http, https e relativos', () => {
    expect(safeImageSrc('https://x.test/a.png')).toBe('https://x.test/a.png');
    expect(safeImageSrc('  /a.png ')).toBe('/a.png');
    expect(safeImageSrc('java\tscript:x')).toBeNull();
    expect(normalizeSrcset('/a.png 1x, data:image/png;base64,AA 2x, /b.png 480w')).toBe(
      '/a.png 1x, /b.png 480w',
    );
    expect(normalizeSrcset('javascript:x 1x')).toBeNull();
  });
});

describe('edição Completa: mídia incorporada', () => {
  const iframe =
    '<div class="eds-prose-embed eds-prose-embed-4x3"><iframe src="https://www.youtube-nocookie.com/embed/AAAAAAAAAAA" title="Vídeo de exemplo"></iframe></div>';

  it('sem provedores o iframe nunca entra', () => {
    expect(full(iframe)).toBe('');
    expect(full('<iframe src="https://evil.test/x" title="t"></iframe>', ['youtube'])).toBe('');
  });

  it('com YouTube liberado mantém, impõe sandbox, lazy e referrerpolicy', () => {
    const out = full(iframe, ['youtube']);
    expect(out).toContain('class="eds-prose-embed eds-prose-embed-4x3"');
    expect(out).toContain('src="https://www.youtube-nocookie.com/embed/AAAAAAAAAAA"');
    expect(out).toContain('title="Vídeo de exemplo"');
    expect(out).toContain(
      'sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"',
    );
    expect(out).toContain('loading="lazy"');
    expect(out).toContain('referrerpolicy="strict-origin-when-cross-origin"');
  });

  it('descarta iframe sem título, http simples e atributos como srcdoc', () => {
    expect(full(iframe.replace(' title="Vídeo de exemplo"', ''), ['youtube'])).toBe('');
    expect(
      full('<iframe src="http://www.youtube-nocookie.com/embed/AAAAAAAAAAA" title="t"></iframe>', [
        'youtube',
      ]),
    ).toBe('');
    expect(
      full(
        '<iframe src="https://www.youtube-nocookie.com/embed/AAAAAAAAAAA" title="t" srcdoc="<script>1</script>" sandbox="allow-top-navigation"></iframe>',
        ['youtube'],
      ),
    ).not.toMatch(/srcdoc|allow-top-navigation/);
  });

  it('resolveEmbed converte o endereço da página no de incorporação sem cookies', () => {
    const providers = resolveProviders({ providers: ['youtube', 'vimeo'] });
    expect(resolveEmbed('https://www.youtube.com/watch?v=dQw4w9WgXcQ', providers)?.src).toBe(
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
    );
    expect(resolveEmbed('https://youtu.be/dQw4w9WgXcQ', providers)?.src).toBe(
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
    );
    expect(resolveEmbed('https://vimeo.com/123456789', providers)?.src).toBe(
      'https://player.vimeo.com/video/123456789?dnt=1',
    );
    expect(resolveEmbed('https://outro.test/v', providers)).toBeNull();
    expect(resolveEmbed('http://youtu.be/dQw4w9WgXcQ', providers)).toBeNull();
    expect(resolveEmbed('javascript:alert(1)', providers)).toBeNull();
  });

  it('provedor próprio aceita só o host declarado', () => {
    const providers = resolveProviders({
      providers: [{ id: 'tv', name: 'TV do órgão', hosts: ['video.orgao.test'] }],
    });
    expect(resolveEmbed('https://video.orgao.test/v/1', providers)?.src).toBe(
      'https://video.orgao.test/v/1',
    );
    expect(resolveEmbed('https://video.orgao.test.evil.test/v/1', providers)).toBeNull();
  });
});

describe('edição Completa: código, colunas e tabela', () => {
  it('bloco de código preserva quebras e espaços e escapa o HTML', () => {
    const out = full('<pre><code>if (a &lt; b) {\n  x();\n}</code></pre>');
    expect(out).toBe('<pre><code>if (a &lt; b) {\n  x();\n}</code></pre>');
  });

  it('colunas saem com classes eds-prose-columns-N, sem style', () => {
    const out = full(
      '<div class="eds-prose-columns"><div class="eds-prose-column"><p>A</p></div><div class="eds-prose-column"><p>B</p></div><div class="eds-prose-column"><h3>C</h3></div></div>',
    );
    expect(out).toBe(
      '<div class="eds-prose-columns eds-prose-columns-3"><div class="eds-prose-column"><p>A</p></div><div class="eds-prose-column"><p>B</p></div><div class="eds-prose-column"><h3>C</h3></div></div>',
    );
    expect(out).not.toContain('style=');
  });

  it('tabela mantém legenda, mescla (colspan/rowspan) e alinhamento da célula por classe', () => {
    const out = full(
      '<table><caption>Resumo</caption><thead><tr><th colspan="2">Cabeçalho</th></tr></thead><tbody><tr><td rowspan="2" style="text-align:right">1</td><td>2</td></tr><tr><td class="eds-prose-align-center">3</td></tr></tbody></table>',
    );
    expect(out).toContain('<caption>Resumo</caption>');
    expect(out).toContain('colspan="2"');
    expect(out).toContain('rowspan="2"');
    expect(out).toContain('class="eds-prose-align-right"');
    expect(out).toContain('class="eds-prose-align-center"');
    expect(out).not.toContain('style=');
  });

  it('no esquema Básico a mescla continua ignorada e a legenda some', () => {
    const out = sanitizeHtml('<table><caption>x</caption><tr><td colspan="2">a</td></tr></table>');
    expect(out).not.toContain('colspan');
    expect(out).not.toContain('caption');
  });
});

describe('Markdown', () => {
  const schema = createFullSchema();
  const roundtrip = (html: string) => docToMarkdown(htmlToDoc(html, schema));

  it('exporta títulos, ênfase, listas, links, código e tabela', () => {
    const md = roundtrip(
      '<h2>Título</h2><p>Texto <strong>forte</strong>, <em>itálico</em> e <s>riscado</s> com <a href="https://x.test/a">link</a>.</p>' +
        '<ul><li>um<ul><li>filho</li></ul></li><li>dois</li></ul><ol><li>a</li><li>b</li></ol>' +
        '<pre><code>x = 1</code></pre>' +
        '<table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table>',
    );
    expect(md).toContain('## Título');
    expect(md).toContain('**forte**');
    expect(md).toContain('*itálico*');
    expect(md).toContain('~~riscado~~');
    expect(md).toContain('[link](https://x.test/a)');
    expect(md).toContain('- um\n  - filho');
    expect(md).toContain('1. a\n2. b');
    expect(md).toContain('```\nx = 1\n```');
    expect(md).toContain('| A | B |\n| --- | --- |\n| 1 | 2 |');
  });

  it('exporta figura com legenda como imagem Markdown', () => {
    expect(
      roundtrip('<figure><img src="/a.png" alt="Obra"><figcaption>Vista</figcaption></figure>'),
    ).toContain('![Obra](/a.png "Vista")');
  });

  it('importa Markdown e passa pelo esquema (HTML escrito vira texto)', () => {
    const html = markdownToHtml(
      '# Titulo\n\nTexto com **negrito**, *itálico*, `código` e [link](https://x.test).\n\n- a\n- b\n  - c\n\n1. um\n2. dois\n\n| A | B |\n| :-: | --- |\n| 1 | 2 |\n\n```\nlinha\n```\n\n<script>alert(1)</script>',
    );
    const out = full(html);
    expect(out).toContain('<h2>Titulo</h2>');
    expect(out).toContain('<strong>negrito</strong>');
    expect(out).toContain('<em>itálico</em>');
    expect(out).toContain('<a href="https://x.test">link</a>');
    expect(out).toContain('<ul><li>a</li><li>b<ul><li>c</li></ul></li></ul>');
    expect(out).toContain('<ol><li>um</li><li>dois</li></ol>');
    expect(out).toContain('<pre><code>linha</code></pre>');
    expect(out).toContain('eds-prose-align-center');
    expect(out).not.toContain('<script');
    expect(out).toContain('&lt;script&gt;');
  });

  it('importa imagem sozinha no parágrafo como figura com legenda', () => {
    expect(full(markdownToHtml('![Obra](/a.png "Vista aérea")'))).toContain(
      '<figcaption>Vista aérea</figcaption>',
    );
  });

  it('links javascript: do Markdown perdem o endereço mas mantêm o texto', () => {
    const out = full(markdownToHtml('[clique](javascript:alert(1))'));
    expect(out).not.toContain('javascript');
    expect(out).toContain('clique');
  });
});

describe('colar do Word (edição Completa)', () => {
  const word =
    '<html xmlns:o="urn:schemas-microsoft-com:office:office"><body><!--[if gte mso 9]><xml>x</xml><![endif]-->' +
    '<p class=MsoNormal><span style="mso-spacerun:yes">&nbsp;&nbsp;&nbsp;</span>Texto <b>forte</b><o:p></o:p></p>' +
    '<p class=MsoNormal><o:p>&nbsp;</o:p></p>' +
    '<p class=MsoListParagraph style="mso-list:l0 level1 lfo1"><span style="mso-list:Ignore">·<span>&nbsp;</span></span>Item 1<o:p></o:p></p>' +
    '<p class=MsoListParagraph style="mso-list:l0 level1 lfo1"><span style="mso-list:Ignore">·<span>&nbsp;</span></span>Item 2<o:p></o:p></p>' +
    '</body></html>';

  it('remove vazios, o-p, classes Mso, nbsp em sequência e converte lista', () => {
    const cleaned = prepareClipboardHtml(word, { office: true });
    const out = full(cleaned);
    expect(out).toBe('<p>Texto <strong>forte</strong></p><ul><li>Item 1</li><li>Item 2</li></ul>');
    expect(out).not.toMatch(/Mso|mso-|o:p|&nbsp;/);
  });

  it('sem o modo Office, parágrafos vazios do Word não são removidos', () => {
    const cleaned = prepareClipboardHtml(word);
    expect(cleaned).toContain('MsoNormal');
  });
});
