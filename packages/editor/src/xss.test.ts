import { describe, expect, it } from 'vitest';
import { findInjections, XSS_TEXTS, XSS_URLS } from '../../behavior/src/test-utils/xss';
import { resolveEmbed, resolveProviders, safeImageSrc } from './embed';
import { htmlToDoc, sanitizeHtml, type SanitizeOptions } from './html';
import { docToMarkdown, markdownToHtml } from './markdown';
import { prepareClipboardHtml } from './paste';
import { createFullSchema } from './schema';
import { safeHref } from './url';

/**
 * Segurança do conteúdo rico: o HTML que entra (carregado, colado ou vindo de Markdown) sai só com
 * o que o esquema conhece. A saída é lida de novo, como a página que a exibir vai fazer: um HTML
 * que só vira perigoso na segunda leitura (mutation XSS) também reprova.
 */
const presets: [string, SanitizeOptions][] = [
  ['basic', { preset: 'basic' }],
  ['full', { preset: 'full', embeds: { providers: ['youtube', 'vimeo'] } }],
];

function expectSafe(html: string): void {
  let current = html;
  for (let pass = 0; pass < 3; pass++) {
    const box = document.createElement('div');
    box.innerHTML = current;
    expect(findInjections(box)).toEqual([]);
    expect(box.querySelector('script, style, object, embed, form, svg, math, template')).toBeNull();
    expect(box.querySelector('[style]')).toBeNull();
    current = box.innerHTML;
  }
}

/** Formas de embrulhar um vetor que já enganaram outros sanitizadores. */
const wrappers: ((v: string) => string)[] = [
  (v) => v,
  (v) => `<p>antes ${v} depois</p>`,
  (v) => `<table><tr><td>${v}</td></tr></table>`,
  (v) => `<ul><li>${v}</li></ul>`,
  (v) => `<form><math><mtext></form><form><mglyph><style></math>${v}`,
  (v) => `<svg></p><style><a id="</style>${v}">`,
  (v) => `<!--><p>${v}--><p>fim</p>`,
];

describe.each(presets)('conteúdo rico, edição %s', (_, options) => {
  it.each(XSS_TEXTS)('HTML carregado ou colado: %s', (vector) => {
    for (const wrap of wrappers) {
      const html = wrap(vector);
      expectSafe(sanitizeHtml(html, options));
      expectSafe(sanitizeHtml(prepareClipboardHtml(html), options));
    }
  });

  it.each(XSS_TEXTS)('Markdown: %s', (vector) => {
    const texts = [vector, `# ${vector}`, `- ${vector}`, `| a |\n|---|\n| ${vector} |`];
    texts.push(`\`\`\`\n${vector}\n\`\`\``, `[${vector}](https://exemplo.test)`);
    for (const markdown of texts) expectSafe(sanitizeHtml(markdownToHtml(markdown), options));
  });

  it.each(XSS_URLS)('endereço em link, imagem, mídia e iframe: %j', (url) => {
    const holder = document.createElement('div');
    for (const [tag, name] of [
      ['a', 'href'],
      ['img', 'src'],
      ['img', 'srcset'],
      ['iframe', 'src'],
      ['video', 'src'],
      ['video', 'poster'],
      ['audio', 'src'],
    ] as const) {
      const el = document.createElement(tag);
      el.setAttribute(name, url);
      if (tag === 'a') el.textContent = 'texto';
      holder.append(el);
    }
    const out = sanitizeHtml(holder.innerHTML, options);
    expectSafe(out);
    expect(out).toContain('texto');
    expectSafe(sanitizeHtml(markdownToHtml(`[texto](${url}) ![x](${url}) <${url}>`), options));
  });
});

describe('endereços digitados nos diálogos do editor', () => {
  it.each(XSS_URLS)('%j é recusado', (url) => {
    expect(safeHref(url)).toBeNull();
    expect(safeImageSrc(url)).toBeNull();
    expect(resolveEmbed(url, resolveProviders({ providers: ['youtube', 'vimeo'] }))).toBeNull();
  });

  it('host parecido com o do provedor é recusado', () => {
    const providers = resolveProviders({ providers: ['youtube', 'vimeo'] });
    for (const url of [
      'https://youtube.com.exemplo.test/watch?v=dQw4w9WgXcQ',
      'https://exemplo.test/https://www.youtube.com/embed/dQw4w9WgXcQ',
      'https://www.youtube.com@exemplo.test/embed/dQw4w9WgXcQ',
      'http://www.youtube.com/embed/dQw4w9WgXcQ',
    ]) {
      expect(resolveEmbed(url, providers)).toBeNull();
    }
  });
});

it('ida e volta por Markdown não ressuscita HTML escapado', () => {
  const schema = createFullSchema({ hosts: [] });
  for (const vector of XSS_TEXTS) {
    const p = document.createElement('p');
    p.textContent = vector;
    const doc = htmlToDoc(p.outerHTML, schema);
    expectSafe(sanitizeHtml(markdownToHtml(docToMarkdown(doc)), { preset: 'full' }));
  }
});
