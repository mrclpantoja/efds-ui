import { baseKeymap } from 'prosemirror-commands';
import { keymap } from 'prosemirror-keymap';
import { EditorState, TextSelection, type Command } from 'prosemirror-state';
import { EditorView } from 'prosemirror-view';
import { afterEach, describe, expect, it } from 'vitest';
import * as c from './commands';
import { docToHtml, htmlToDoc, sanitizeHtml } from './html';
import { docToMarkdown, markdownToHtml } from './markdown';
import { prepareClipboardHtml } from './paste';
import { createPlugins } from './plugins';
import { schemaFor, type EditorPreset } from './schema';

let view: EditorView | null = null;

/** Editor de verdade (com os atalhos e as regras de digitação); `|` marca o cursor. */
function mount(html: string, preset: EditorPreset = 'full'): EditorView {
  const schema = schemaFor(preset);
  const doc = htmlToDoc(html, schema);
  view = new EditorView(document.body.appendChild(document.createElement('div')), {
    state: EditorState.create({
      doc,
      plugins: [
        ...createPlugins({ onLink: () => undefined, onToolbar: () => undefined }, schema),
        keymap(baseKeymap),
      ],
    }),
  });
  const positions: number[] = [];
  doc.descendants((node, pos) => {
    if (!node.isText) return;
    for (let i = node.text!.indexOf('|'); i >= 0; i = node.text!.indexOf('|', i + 1)) {
      positions.push(pos + i);
    }
  });
  const tr = view.state.tr;
  for (const pos of [...positions].reverse()) tr.delete(pos, pos + 1);
  const from = positions[0] ?? 1;
  const to = positions[1] === undefined ? from : positions[1] - 1;
  view.dispatch(tr.setSelection(TextSelection.create(tr.doc, from, to)));
  return view;
}

const html = () => docToHtml(view!.state.doc);
const run = (command: Command) => command(view!.state, view!.dispatch);
const press = (key: string, init: KeyboardEventInit = {}) =>
  view!.someProp('handleKeyDown', (f) => f(view!, new KeyboardEvent('keydown', { key, ...init })));
const type = (text: string) => {
  for (const char of text) {
    const { from, to } = view!.state.selection;
    const insert = () => view!.state.tr.insertText(char, from, to);
    if (!view!.someProp('handleTextInput', (f) => f(view!, from, to, char, insert))) {
      view!.dispatch(insert());
    }
  }
};

afterEach(() => {
  view?.destroy();
  view = null;
  document.body.innerHTML = '';
});

const both = [
  '<blockquote><p>Todos são iguais.</p></blockquote>',
  '<blockquote><p>Todos são iguais.</p><cite>Constituição, art. 5º</cite></blockquote>',
  '<blockquote><p>Um.</p><p>Dois.</p></blockquote>',
  '<blockquote><p>Um.</p><p><cite>Autor</cite>, 2026</p></blockquote>',
  '<p>Área de 20 m<sup>2</sup> e CO<sub>2</sub></p>',
  '<p>a</p><hr><p>b</p>',
  '<ol start="3"><li>c</li><li>d</li></ol>',
  '<ol start="0"><li>c</li></ol>',
];
const onlyFull = [
  '<p><small>Fonte: <a href="/x">pesquisa</a> de <strong>2026</strong>.</small></p>',
  '<dl><dt>Cargo</dt><dd>Consultor</dd><dd>Professor</dd><dt>Formação</dt><dd>Direito</dd></dl>',
  '<dl><dt>Cargo</dt><dd>Áreas:<ul><li>Um</li></ul></dd></dl>',
];

describe('formatos: leitura e gravação do mesmo HTML', () => {
  it.each([...both, ...onlyFull])('Completa: %s', (source) => {
    expect(sanitizeHtml(source, { preset: 'full' })).toBe(source);
  });

  it.each(both)('Básica: %s', (source) => {
    expect(sanitizeHtml(source)).toBe(source);
  });

  it('a Básica mantém o texto do que só existe na Completa', () => {
    expect(sanitizeHtml('<p><small>Fonte</small></p>')).toBe('<p>Fonte</p>');
    expect(sanitizeHtml('<dl><dt>Cargo</dt><dd>Consultor</dd></dl>')).toBe(
      '<p>Cargo</p><p>Consultor</p>',
    );
  });

  it('start igual a 1 ou inválido não é gravado', () => {
    for (const start of ['1', 'x', '', '2.5', '99999999999']) {
      expect(sanitizeHtml(`<ol start="${start}"><li>a</li></ol>`)).toBe('<ol><li>a</li></ol>');
    }
  });

  it.each(['basic', 'full'] as const)(
    'citação, divisória e termos não partem listas nem tabelas (%s)',
    (preset) => {
      const inner = '<blockquote><p>x</p></blockquote><hr><dl><dt>t</dt><dd>d</dd></dl>';
      const list = sanitizeHtml(`<ul><li>${inner}</li><li>fim</li></ul>`, { preset });
      const table = sanitizeHtml(`<table><tr><td>${inner}</td><td>fim</td></tr></table>`, {
        preset,
      });
      expect(list).toBe('<ul><li><p>x</p><p>t</p><p>d</p></li><li>fim</li></ul>');
      expect(table).toBe(
        '<table><tbody><tr><td><p>x</p><p>t</p><p>d</p></td><td>fim</td></tr></tbody></table>',
      );
    },
  );

  it('parágrafo dentro do termo e do autor perde só o invólucro', () => {
    expect(
      sanitizeHtml('<dl><dt><p>Cargo</p></dt><dd><p>Consultor</p></dd></dl>', { preset: 'full' }),
    ).toBe('<dl><dt>Cargo</dt><dd>Consultor</dd></dl>');
  });
});

describe('citação', () => {
  it('liga e desliga mantendo o cursor; o autor vira parágrafo', () => {
    mount('<p>Tex|to</p>', 'basic');
    run(c.toggleQuote);
    expect(html()).toBe('<blockquote><p>Texto</p></blockquote>');
    expect(c.inQuote(view!.state)).toBe(true);
    type('X');
    expect(html()).toBe('<blockquote><p>TexXto</p></blockquote>');
    run(c.editQuoteAuthor);
    type('Autor');
    expect(html()).toBe('<blockquote><p>TexXto</p><cite>Autor</cite></blockquote>');
    run(c.toggleQuote);
    expect(html()).toBe('<p>TexXto</p><p>Autor</p>');
    type('!');
    expect(html()).toBe('<p>TexXto</p><p>Autor!</p>');
  });

  it('a partir de um item de lista, cita a lista inteira', () => {
    mount('<ul><li>a|</li><li>b</li></ul>');
    run(c.toggleQuote);
    expect(html()).toBe('<blockquote><ul><li>a</li><li>b</li></ul></blockquote>');
  });

  it('não se aplica dentro da tabela', () => {
    mount('<table><tr><td>a|</td></tr></table>');
    expect(c.toggleQuote(view!.state)).toBe(false);
    expect(c.insertRule(view!.state)).toBe(false);
    expect(c.toggleTermList(view!.state)).toBe(false);
  });

  it('Enter num parágrafo vazio sai; na linha do autor, também', () => {
    mount('<blockquote><p>a|</p></blockquote>');
    press('Enter');
    press('Enter');
    type('fora');
    expect(html()).toBe('<blockquote><p>a</p></blockquote><p>fora</p>');
    view!.destroy();

    mount('<blockquote><p>a|</p><cite>Autor</cite></blockquote><p>b</p>');
    press('Enter');
    press('Enter');
    type('fora');
    expect(html()).toBe('<blockquote><p>a</p><cite>Autor</cite></blockquote><p>fora</p><p>b</p>');
    view!.destroy();

    mount('<blockquote><p>a</p><cite>Autor|</cite></blockquote>');
    press('Enter');
    type('fora');
    expect(html()).toBe('<blockquote><p>a</p><cite>Autor</cite></blockquote><p>fora</p>');
  });

  it('Enter com o nome do autor selecionado o apaga e sai, sem criar outro autor', () => {
    mount('<blockquote><p>a</p><cite>Au|tora|</cite></blockquote>');
    press('Enter');
    type('b');
    expect(html()).toBe('<blockquote><p>a</p><cite>Au</cite></blockquote><p>b</p>');
  });

  it('autor e termo não têm estilo, alinhamento nem lista: os comandos não fazem nada', () => {
    for (const source of [
      '<blockquote><p>a</p><cite>Autora|</cite></blockquote>',
      '<dl><dt>Cargo|</dt><dd>a</dd></dl>',
    ]) {
      mount(source);
      expect(c.currentStyle(view!.state)).toBeNull();
      for (const command of [
        c.setStyle('h2'),
        c.setStyle('note'),
        c.setAlign('center'),
        c.toggleList('bullet'),
      ]) {
        expect(run(command), source).toBe(false);
      }
      expect(html()).toBe(source.replace('|', ''));
      view!.destroy();
    }
  });

  it('a linha de autor vazia não é gravada, e Backspace a remove', () => {
    mount('<blockquote><p>a|</p></blockquote>');
    run(c.editQuoteAuthor);
    expect(html()).toBe('<blockquote><p>a</p></blockquote>');
    press('Backspace');
    type('b');
    expect(html()).toBe('<blockquote><p>ab</p></blockquote>');
  });
});

describe('sobrescrito, subscrito e nota', () => {
  it('um desliga o outro', () => {
    mount('<p>m|2|</p>', 'basic');
    run(c.toggleSuperscript);
    expect(html()).toBe('<p>m<sup>2</sup></p>');
    run(c.toggleSubscript);
    expect(html()).toBe('<p>m<sub>2</sub></p>');
    run(c.toggleSubscript);
    expect(html()).toBe('<p>m2</p>');
  });

  it('limpar formatação os remove', () => {
    mount('<p>|m<sup>2</sup> <small>n</small>|</p>');
    run(c.clearFormat);
    expect(html()).toBe('<p>m2 n</p>');
  });

  it('nota: vale para o parágrafo inteiro, troca título e desfaz', () => {
    mount('<h2>Fon|te</h2><p>b</p>');
    run(c.setStyle('note'));
    expect(html()).toBe('<p><small>Fonte</small></p><p>b</p>');
    expect(c.currentStyle(view!.state)).toBe('note');
    run(c.setStyle('paragraph'));
    expect(html()).toBe('<p>Fonte</p><p>b</p>');
    run(c.setStyle('note'));
    run(c.setStyle('h3'));
    expect(html()).toBe('<h3>Fonte</h3><p>b</p>');
  });

  it('nota num parágrafo vazio vale para o que for digitado; o próximo parágrafo é comum', () => {
    mount('<p></p>');
    run(c.setStyle('note'));
    expect(c.currentStyle(view!.state)).toBe('note');
    type('ab');
    press('Enter');
    type('c');
    expect(html()).toBe('<p><small>ab</small></p><p>c</p>');
  });

  it('letra menor em parte do parágrafo não é nota', () => {
    mount('<p>a| <small>b</small></p>');
    expect(c.currentStyle(view!.state)).toBe('paragraph');
  });
});

describe('linha divisória e início da numeração', () => {
  it('entra depois do bloco e o cursor segue no parágrafo seguinte', () => {
    mount('<p>a|</p>', 'basic');
    run(c.insertRule);
    type('b');
    expect(html()).toBe('<p>a</p><hr><p>b</p>');
  });

  it('inserir e digitar: o texto entra depois da linha, na citação e na descrição', () => {
    const cases: [string, string][] = [
      ['<blockquote><p>a|</p></blockquote>', '<blockquote><p>a</p><hr><p>z</p></blockquote>'],
      [
        '<blockquote><p>a|</p><cite>Autora</cite></blockquote>',
        '<blockquote><p>a</p><hr><p>z</p><cite>Autora</cite></blockquote>',
      ],
      [
        '<blockquote><p>a</p><cite>Autora|</cite></blockquote>',
        '<blockquote><p>a</p><cite>Autora</cite></blockquote><hr><p>z</p>',
      ],
      ['<dl><dt>t</dt><dd>a|</dd></dl>', '<dl><dt>t</dt><dd><p>a</p><hr><p>z</p></dd></dl>'],
      ['<p>a|</p><hr>', '<p>a</p><hr><p>z</p><hr>'],
    ];
    for (const [before, after] of cases) {
      mount(before);
      run(c.insertRule);
      type('z');
      expect(html(), before).toBe(after);
      view!.destroy();
    }
  });

  it('digitação: "---", "> " e "3. "', () => {
    mount('<p></p>', 'basic');
    type('---');
    expect(html()).toBe('<hr><p></p>');
    type('> ');
    type('q');
    expect(html()).toBe('<hr><blockquote><p>q</p></blockquote>');
    view!.destroy();
    mount('<p></p>', 'basic');
    type('3. c');
    expect(html()).toBe('<ol start="3"><li>c</li></ol>');
    view!.destroy();
    mount('<p></p>', 'basic');
    type('2026. c');
    expect(html()).toBe('<p>2026. c</p>');
  });

  it('muda o início e sugere o número que continua a lista anterior', () => {
    mount('<ol start="2"><li>a</li><li>b</li></ol><p>x</p><ol><li>c|</li></ol>', 'basic');
    expect(c.findListStart(view!.state)).toMatchObject({ start: 1, next: 4 });
    run(c.setListStart(4));
    expect(html()).toBe(
      '<ol start="2"><li>a</li><li>b</li></ol><p>x</p><ol start="4"><li>c</li></ol>',
    );
    run(c.toggleList('bullet'));
    expect(c.findListStart(view!.state)).toBeNull();
  });
});

describe('lista de termos', () => {
  it('cria do parágrafo, segue com Enter e sai no termo vazio', () => {
    mount('<p>Cargo|</p>');
    run(c.toggleTermList);
    type(':');
    press('Enter');
    type('Consultor');
    press('Enter');
    type('Professor');
    press('Enter');
    press('Enter');
    type('Formação');
    press('Enter');
    type('Direito');
    press('Enter');
    press('Enter');
    press('Enter');
    type('fim');
    expect(html()).toBe(
      '<dl><dt>Cargo:</dt><dd>Consultor</dd><dd>Professor</dd><dt>Formação</dt><dd>Direito</dd></dl><p>fim</p>',
    );
  });

  it('várias linhas: a primeira é o termo; desfazer devolve os parágrafos e o cursor', () => {
    mount('<p>|Cargo</p><p>A</p><p>B|</p>');
    run(c.toggleTermList);
    expect(html()).toBe('<dl><dt>Cargo</dt><dd>A</dd><dd>B</dd></dl>');
    view!.destroy();
    mount('<p>x</p><dl><dt>Cargo</dt><dd>A</dd><dd>B|C</dd></dl>');
    run(c.toggleTermList);
    type('!');
    expect(html()).toBe('<p>x</p><p>Cargo</p><p>A</p><p>B!C</p>');
  });

  it('Enter no meio divide o termo e a descrição', () => {
    mount('<dl><dt>ab|cd</dt><dd>x</dd></dl>');
    press('Enter');
    expect(html()).toBe('<dl><dt>ab</dt><dd>cd</dd><dd>x</dd></dl>');
    view!.destroy();
    mount('<dl><dt>t</dt><dd>ab|cd</dd></dl>');
    press('Enter');
    expect(html()).toBe('<dl><dt>t</dt><dd>ab</dd><dd>cd</dd></dl>');
  });

  it('Backspace no item vazio o remove; no único, desfaz a lista', () => {
    mount('<dl><dt>t</dt><dd>a|</dd></dl>');
    press('Enter');
    press('Backspace');
    type('b');
    expect(html()).toBe('<dl><dt>t</dt><dd>ab</dd></dl>');
    view!.destroy();
    mount('<p>a</p><dl><dt></dt></dl>');
    view!.dispatch(view!.state.tr.setSelection(TextSelection.create(view!.state.doc, 5)));
    press('Backspace');
    type('b');
    expect(html()).toBe('<p>a</p><p>b</p>');
  });

  it('Backspace no começo e Delete no fim nunca colam termo e descrição', () => {
    const cases: [string, string, string][] = [
      // [HTML com o cursor, tecla, resultado depois de digitar "!"]
      [
        '<dl><dt>A</dt><dd>a</dd><dt>|B</dt><dd>b</dd></dl>',
        'Backspace',
        '<dl><dt>A</dt><dd>a!</dd><dt>B</dt><dd>b</dd></dl>',
      ],
      ['<dl><dt>A</dt><dd>|a</dd></dl>', 'Backspace', '<dl><dt>A!</dt><dd>a</dd></dl>'],
      ['<dl><dt>A|</dt><dd>a</dd></dl>', 'Delete', '<dl><dt>A</dt><dd>!a</dd></dl>'],
      [
        '<dl><dt>A</dt><dd>a|</dd><dt>B</dt></dl>',
        'Delete',
        '<dl><dt>A</dt><dd>a</dd><dt>!B</dt></dl>',
      ],
      ['<dl><dt>A</dt><dd>a</dd><dd>|b</dd></dl>', 'Backspace', '<dl><dt>A</dt><dd>a!b</dd></dl>'],
      ['<dl><dt>A</dt><dd>a|</dd><dd>b</dd></dl>', 'Delete', '<dl><dt>A</dt><dd>a!b</dd></dl>'],
      ['<dl><dt>A</dt><dt>|B</dt><dd>b</dd></dl>', 'Backspace', '<dl><dt>A!B</dt><dd>b</dd></dl>'],
      [
        '<p>x</p><dl><dt>|A</dt><dd>a</dd></dl>',
        'Backspace',
        '<p>x!</p><dl><dt>A</dt><dd>a</dd></dl>',
      ],
      [
        '<dl><dt>A</dt><dd>a|</dd></dl><p>x</p>',
        'Delete',
        '<dl><dt>A</dt><dd>a</dd></dl><p>!x</p>',
      ],
      ['<p></p><dl><dt>|A</dt><dd>a</dd></dl>', 'Backspace', '<dl><dt>!A</dt><dd>a</dd></dl>'],
      ['<dl><dt>A</dt><dd></dd><dt>|B</dt></dl>', 'Backspace', '<dl><dt>A</dt><dt>!B</dt></dl>'],
    ];
    for (const [before, key, after] of cases) {
      mount(before);
      expect(press(key), before).toBe(true);
      type('!');
      expect(html(), before).toBe(after);
      view!.destroy();
    }
  });

  it('o primeiro termo vazio não sai enquanto tiver descrição', () => {
    mount('<dl><dt></dt><dd>a</dd></dl>');
    view!.dispatch(view!.state.tr.setSelection(TextSelection.create(view!.state.doc, 2)));
    press('Backspace');
    expect(html()).toBe('<dl><dt></dt><dd>a</dd></dl>');
  });

  it('Backspace no primeiro parágrafo da descrição fica nela; item de lista sai só da lista', () => {
    mount('<dl><dt>t</dt><dd><ul><li>|b</li></ul></dd></dl>');
    press('Backspace');
    type('!');
    expect(html()).toBe('<dl><dt>t</dt><dd>!b</dd></dl>');
  });

  it('Enter no começo do termo abre um termo antes; vazio no topo, sai por cima da lista', () => {
    mount('<dl><dt>|Cargo</dt><dd>a</dd></dl>');
    press('Enter');
    type('!');
    expect(html()).toBe('<dl><dt>!Cargo</dt><dd>a</dd></dl>');
    view!.dispatch(view!.state.tr.setSelection(TextSelection.create(view!.state.doc, 2)));
    press('Enter');
    type('antes');
    expect(html()).toBe('<p>antes</p><dl><dt>!Cargo</dt><dd>a</dd></dl>');
  });

  it('termo, descrição e citação sem conteúdo não são gravados', () => {
    const clean = (value: string) => sanitizeHtml(value, { preset: 'full' });
    expect(clean('<p>x</p><dl><dt></dt><dd></dd></dl><blockquote><p></p></blockquote>')).toBe(
      '<p>x</p>',
    );
    expect(clean('<dl><dt>A</dt><dd></dd><dd>a</dd><dt></dt></dl>')).toBe(
      '<dl><dt>A</dt><dd>a</dd></dl>',
    );
  });

  it('dentro da descrição, a lista com marcadores segue a regra da lista', () => {
    mount('<dl><dt>t</dt><dd>a<ul><li>b|</li></ul></dd></dl>');
    press('Enter');
    type('c');
    expect(html()).toBe('<dl><dt>t</dt><dd>a<ul><li>b</li><li>c</li></ul></dd></dl>');
  });
});

describe('Markdown', () => {
  const roundTrip = (source: string) =>
    sanitizeHtml(markdownToHtml(docToMarkdown(htmlToDoc(source, schemaFor('full')))), {
      preset: 'full',
    });

  it.each([
    '<blockquote><p>Um</p><p>Dois</p><ul><li>a</li></ul></blockquote><p>fora</p>',
    '<blockquote><p>a</p><blockquote><p>b</p></blockquote></blockquote>',
    '<p>a</p><hr><p>b</p>',
    '<ol start="3"><li>c</li><li>d</li></ol>',
    '<dl><dt>T</dt><dd>um</dd><dd>dois</dd><dt>U</dt><dd><p>x</p><p>y</p></dd></dl><p>fora</p>',
    '<p>---</p><p>: a</p><p>&gt; b</p><p>3. c</p>',
  ])('ida e volta: %s', (source) => {
    expect(roundTrip(source)).toBe(source);
  });

  it('escreve a marcação comum', () => {
    const md = docToMarkdown(
      htmlToDoc(
        '<blockquote><p>Q</p><cite>Autor</cite></blockquote><hr><ol start="9"><li>a</li><li>b</li></ol><dl><dt>T</dt><dd>D</dd></dl>',
        schemaFor('full'),
      ),
    );
    expect(md).toBe('> Q\n>\n> — Autor\n\n---\n\n9. a\n10. b\n\nT\n: D\n');
  });

  it('lê a continuação sem ">" e para no parágrafo seguinte', () => {
    expect(markdownToHtml('> a\nb\n\nc')).toBe('<blockquote><p>a b</p></blockquote><p>c</p>');
  });
});

describe('colar do Word', () => {
  const item = (n: string, text: string) =>
    `<p class=MsoListParagraph style='mso-list:l0 level1 lfo1'><span style='mso-list:Ignore'>${n}<span>&nbsp;</span></span>${text}</p>`;

  it('a lista interrompida continua do número mostrado', () => {
    const word = `${item('1.', 'a')}${item('2.', 'b')}<p class=MsoNormal>meio</p>${item('3.', 'c')}${item('4.', 'd')}`;
    expect(sanitizeHtml(prepareClipboardHtml(word, { office: true }))).toBe(
      '<ol><li>a</li><li>b</li></ol><p>meio</p><ol start="3"><li>c</li><li>d</li></ol>',
    );
  });

  it('os estilos de citação viram uma citação só', () => {
    const word =
      '<p class=MsoNormal>antes</p><p class=MsoQuote>a</p><p class=MsoIntenseQuote>b</p><p class=MsoNormal>CO<sub>2</sub></p>';
    expect(sanitizeHtml(prepareClipboardHtml(word))).toBe(
      '<p>antes</p><blockquote><p>a</p><p>b</p></blockquote><p>CO<sub>2</sub></p>',
    );
  });
});
