import type { DOMOutputSpec, Mark, Node as PMNode, Schema } from 'prosemirror-model';
import { describe, expect, it } from 'vitest';
import { sanitizeHtml } from './html';
import {
  EMBED_RATIOS,
  FIGURE_POSITIONS,
  FIGURE_SIZES,
  schemaFor,
  type EditorPreset,
} from './schema';

/**
 * Gera `allowed-html.json`, a lista oficial do HTML que cada edição grava (publicada em
 * `dist/allowed-html.json`, para montar o filtro do servidor). Sai do esquema: tag, atributo ou
 * classe nova no esquema muda o arquivo e este teste falha até ele ser refeito com
 * `pnpm --filter @efds-ui/editor test -u`.
 */

type Rule = Record<string, unknown>;

/** Valores possíveis de cada atributo do esquema. Atributo novo sem linha aqui derruba o teste. */
const ALIGNS = ['left', 'center', 'right', 'justify'];
const DOMAIN: Record<string, readonly unknown[]> = {
  'paragraph.align': ALIGNS,
  'heading.align': ALIGNS,
  'heading.level': [2, 3, 4],
  'ordered_list.start': [1, 3],
  'table.caption': [null, 'texto'],
  'table_cell.align': ALIGNS,
  'table_cell.colspan': [1, 2],
  'table_cell.rowspan': [1, 2],
  'table_cell.colwidth': [null, [100]],
  'table_header.align': ALIGNS,
  'table_header.colspan': [1, 2],
  'table_header.rowspan': [1, 2],
  'table_header.colwidth': [null, [100]],
  'image.src': ['/a.png'],
  'image.alt': [null, 'texto'],
  'image.srcset': [null, '/a.png 1x'],
  'image.sizes': [null, '100vw'],
  'image.width': [null, 1],
  'image.height': [null, 1],
  'figure.size': FIGURE_SIZES,
  'figure.position': FIGURE_POSITIONS,
  'embed.src': ['https://exemplo.test/'],
  'embed.title': ['texto'],
  'embed.ratio': EMBED_RATIOS,
  'link.href': ['/a'],
  'link.target': [null, '_blank'],
  'link.file': [false, true],
  'font.family': ['serif', 'mono'],
};

const TEXT: Rule = { type: 'text' };
const INTEGER: Rule = { type: 'integer', min: 1 };
/** Atributos de valor aberto. Os demais saem como lista fechada de valores. */
const OPEN: Record<string, Rule> = {
  'a.href': { type: 'url', schemes: ['http', 'https', 'mailto', 'tel'], relative: true },
  'ol.start': { type: 'integer' },
  'td.colspan': INTEGER,
  'td.rowspan': INTEGER,
  'th.colspan': INTEGER,
  'th.rowspan': INTEGER,
  'td.data-colwidth': { type: 'integers' },
  'th.data-colwidth': { type: 'integers' },
  'img.src': { type: 'url', schemes: ['http', 'https'], relative: true },
  'img.srcset': { type: 'srcset', schemes: ['http', 'https'], relative: true },
  'img.alt': TEXT,
  'img.sizes': TEXT,
  'img.width': INTEGER,
  'img.height': INTEGER,
  'iframe.src': { type: 'url', schemes: ['https'], relative: false, hosts: 'embeds' },
  'iframe.title': TEXT,
};

type Seen = Map<string, Map<string, Set<string>>>;

function add(seen: Seen, tag: string, attrs: Record<string, unknown>): void {
  if (!seen.has(tag)) seen.set(tag, new Map());
  const known = seen.get(tag)!;
  for (const [name, value] of Object.entries(attrs)) {
    if (value === null || value === undefined) continue;
    if (!known.has(name)) known.set(name, new Set());
    const values = name === 'class' ? String(value).split(/\s+/) : [String(value)];
    for (const v of values) known.get(name)!.add(v);
  }
}

/** Percorre a saída de um `toDOM`: `['tag', { atributos }, ...filhos]`. */
function collect(seen: Seen, spec: DOMOutputSpec): void {
  if (!Array.isArray(spec)) return;
  const [tag, second, ...rest] = spec as [string, ...unknown[]];
  const hasAttrs = second !== null && typeof second === 'object' && !Array.isArray(second);
  add(seen, tag, hasAttrs ? (second as Record<string, unknown>) : {});
  for (const child of hasAttrs ? rest : [second, ...rest]) collect(seen, child as DOMOutputSpec);
}

/** Na Básica não há como mesclar nem dimensionar células: o esquema ignora o que vier. */
const ONLY_FULL = /\.(colspan|rowspan|colwidth)$/;

/** Todas as combinações de atributos de um tipo. */
function combinations(
  preset: EditorPreset,
  name: string,
  attrs: string[],
): Record<string, unknown>[] {
  return attrs.reduce<Record<string, unknown>[]>(
    (all, attr) => {
      const key = `${name}.${attr}`;
      const domain = DOMAIN[key];
      const values = preset === 'basic' && ONLY_FULL.test(key) ? domain?.slice(0, 1) : domain;
      if (!values) throw new Error(`Declare em DOMAIN os valores de "${key}"`);
      return all.flatMap((base) => values.map((value) => ({ ...base, [attr]: value })));
    },
    [{}],
  );
}

function elementsOf(preset: EditorPreset) {
  const schema: Schema = schemaFor(preset);
  const seen: Seen = new Map();
  for (const [name, type] of Object.entries(schema.nodes)) {
    const { toDOM, attrs } = type.spec;
    if (!toDOM) continue;
    // As colunas são o único nó cuja saída depende do número de filhos.
    for (const childCount of name === 'columns' ? [2, 3] : [1]) {
      for (const combo of combinations(preset, name, Object.keys(attrs ?? {}))) {
        collect(seen, toDOM({ type, attrs: combo, childCount } as unknown as PMNode));
      }
    }
  }
  for (const [name, type] of Object.entries(schema.marks)) {
    for (const combo of combinations(preset, name, Object.keys(type.spec.attrs ?? {}))) {
      collect(seen, type.spec.toDOM!({ type, attrs: combo } as unknown as Mark, true));
    }
  }
  // O arremate da gravação (html.ts): linha de cabeçalho em <thead> e o scope dos <th>.
  const box = document.createElement('div');
  box.innerHTML = sanitizeHtml(
    '<table><tr><th>a</th><th>b</th></tr><tr><th>c</th><td>d</td></tr></table>',
  );
  for (const el of Array.from(box.querySelectorAll('*'))) {
    add(
      seen,
      el.localName,
      Object.fromEntries(Array.from(el.attributes, (a) => [a.name, a.value])),
    );
  }

  const elements: Record<string, Record<string, Rule>> = {};
  for (const tag of [...seen.keys()].sort()) {
    elements[tag] = {};
    for (const [name, values] of [...seen.get(tag)!].sort(([a], [b]) => (a < b ? -1 : 1))) {
      elements[tag][name] =
        OPEN[`${tag}.${name}`] ??
        (name === 'class'
          ? { type: 'classes', values: [...values].sort() }
          : { type: 'values', values: [...values].sort() });
    }
  }
  return elements;
}

const allowed: Record<EditorPreset, ReturnType<typeof elementsOf>> = {
  basic: elementsOf('basic'),
  full: elementsOf('full'),
};

/** Tudo o que está em `html` consta da lista da edição? Devolve o que sobrou. */
function outsideOf(preset: EditorPreset, html: string): string[] {
  const box = document.createElement('div');
  box.innerHTML = html;
  const extra: string[] = [];
  for (const el of Array.from(box.querySelectorAll('*'))) {
    const rules = allowed[preset][el.localName];
    if (!rules) {
      extra.push(`<${el.localName}>`);
      continue;
    }
    for (const { name, value } of Array.from(el.attributes)) {
      const rule = rules[name];
      const values = rule?.values as string[] | undefined;
      const parts = rule?.type === 'classes' ? value.split(/\s+/) : [value];
      if (!rule || (values && parts.some((part) => !values.includes(part)))) {
        extra.push(`<${el.localName} ${name}="${value}">`);
      }
    }
  }
  return extra;
}

const sample = `
  <h2 align="center">t</h2><h3>t</h3><h4>t</h4><p style="text-align:justify">a<br>b
  <b>b</b><i>i</i><u>u</u><s>s</s><sup>1</sup><sub>2</sub><small>n</small><cite>c</cite>
  <a href="https://exemplo.test" target="_blank">l</a><a class="eds-prose-file" href="/a.pdf">anexo</a><font face="Georgia">x</font><code>m</code></p>
  <blockquote><p>q</p><cite>a</cite></blockquote><hr><ul><li>a</li></ul><ol start="4"><li>b</li></ol>
  <dl><dt>t</dt><dd>d</dd></dl><pre>x</pre>
  <table><caption>l</caption><tr><th colspan="2" data-colwidth="90,80">a</th></tr>
  <tr><td rowspan="2" class="eds-prose-align-right">b</td><td>c</td></tr><tr><td>d</td></tr></table>
  <table><tr><th>a</th></tr><tr><td>b</td></tr></table>
  <figure class="eds-prose-figure-sm eds-prose-figure-left x"><img src="/a.png" alt="" srcset="/a.png 1x" sizes="100vw" width="4" height="3" onload="x"><figcaption>l</figcaption></figure>
  <div class="eds-prose-columns"><div class="eds-prose-column"><p>a</p></div><div class="eds-prose-column"><p>b</p></div></div>
  <iframe src="https://www.youtube.com/embed/aaaaaaaaaaa" title="v"></iframe><script>1</script><form><input></form>`;

describe('lista oficial do HTML gerado', () => {
  it('allowed-html.json confere com o esquema', async () => {
    const file = {
      about:
        'HTML gravado pelo @efds-ui/editor, por edição. Use para montar o filtro do servidor: aceite só estas tags, atributos e valores. Só aceite iframe se o editor tem provedores de mídia liberados, e apenas dos hosts deles.',
      ...allowed,
    };
    await expect(`${JSON.stringify(file, null, 2)}\n`).toMatchFileSnapshot('../allowed-html.json');
  });

  it.each(['basic', 'full'] as const)('a saída da edição %s cabe na lista e a cobre', (preset) => {
    const out = sanitizeHtml(sample, { preset, embeds: { providers: ['youtube'] } });
    expect(outsideOf(preset, out)).toEqual([]);
    const box = document.createElement('div');
    box.innerHTML = out;
    const used = new Set(Array.from(box.querySelectorAll('*'), (el) => el.localName));
    expect([...used].sort()).toEqual(Object.keys(allowed[preset]));
  });

  it('a Básica é um subconjunto da Completa', () => {
    for (const tag of Object.keys(allowed.basic)) expect(allowed.full).toHaveProperty(tag);
  });
});
