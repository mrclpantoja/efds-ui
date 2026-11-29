/**
 * Gera `dist/llms.txt` (índice) e `dist/llms-full.txt` (conteúdo) no formato llmstxt.org, para
 * assistentes de código e buscadores de IA. Roda no `pnpm build` da doc, **depois** de
 * `vite build --ssr` (usa `dist-ssr/entry-server.js`) e **antes** de `scripts/prerender.mjs`, que
 * apaga `dist-ssr`.
 *
 * Fontes (nada é escrito à mão além das convenções e da instalação):
 * - rotas, seções, título e descrição: `src/routes.tsx` e `src/seo.ts`, pelo bundle SSR;
 * - parágrafo de abertura de cada página: o HTML renderizado da própria página;
 * - markup mínimo e uso em React: os exemplos reais de `src/examples` (os mesmos `?raw` que a
 *   página mostra), escolhidos pelos `import` da página;
 * - endereços de CDN e hashes SRI: `src/cdn.ts` (só leitura).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const docs = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(docs, 'dist');
const src = join(docs, 'src');

process.env.NODE_ENV ??= 'production';
const ssr = await import(pathToFileURL(join(docs, 'dist-ssr', 'entry-server.js')).href);
const { routes, sections, render, pageDescription, canonicalUrl, SITE_URL } = ssr;

const read = (file) => readFileSync(file, 'utf8');

// --- CDN (src/cdn.ts) --------------------------------------------------------------------------

const cdnSource = read(join(src, 'cdn.ts'));
const version = /VERSION = '([^']+)'/.exec(cdnSource)?.[1];
if (!version) throw new Error('VERSION não encontrada em src/cdn.ts.');
const cdn = [
  ...cdnSource.matchAll(/(\w+): \{\s*url: `\$\{base\('([a-z]+)'\)\}\/([^`]+)`,\s*sri: '([^']+)'/g),
].map(([, key, pkg, file, sri]) => ({
  key,
  pkg,
  file,
  sri,
  url: `https://cdn.jsdelivr.net/npm/@efds-ui/${pkg}@${version}/dist/${file}`,
}));
const cdnOf = (key) => {
  const item = cdn.find((c) => c.key === key);
  if (!item) throw new Error(`Entrada de CDN ausente em src/cdn.ts: ${key}`);
  return item;
};

// --- Página -> arquivo -> exemplos --------------------------------------------------------------

const routesSource = read(join(src, 'routes.tsx'));
const importFiles = new Map(
  [...routesSource.matchAll(/import (\w+) from '\.\/(pages\/[^']+)';/g)].map((m) => [m[1], m[2]]),
);
const pageFile = new Map();
for (const m of routesSource.matchAll(/path:\s*'([^']+)'[^{}]*?page:\s*(\w+)/g)) {
  const file = importFiles.get(m[2]);
  if (file) pageFile.set(m[1], join(src, `${file}.tsx`));
}

const PREFERRED = ['basico', 'basica', 'padrao', 'simples', 'variantes', 'menu', 'estados'];
const lines = (text) => text.trimEnd().split('\n').length;

/** Escolhe o exemplo mais enxuto da página, preferindo os nomes mais "básicos". */
function pickExample(file) {
  let text;
  try {
    text = read(file);
  } catch {
    return undefined;
  }
  const refs = (ext) =>
    new Map(
      [...text.matchAll(new RegExp(`'\\.\\./\\.\\./examples/([^']+)\\.${ext}\\?raw'`, 'g'))].map(
        (m) => [m[1], join(src, 'examples', `${m[1]}.${ext}`)],
      ),
    );
  const htmls = refs('html');
  const tsxs = refs('tsx');
  const candidates = [...new Set([...htmls.keys(), ...tsxs.keys()])]
    .map((id) => ({
      id,
      html: htmls.has(id) ? read(htmls.get(id)) : undefined,
      react: tsxs.has(id) ? read(tsxs.get(id)) : undefined,
    }))
    .filter((c) => c.html || c.react);
  if (candidates.length === 0) return undefined;
  const size = (c) => lines(c.html ?? '') + lines(c.react ?? '');
  const base = (c) => c.id.split('/').pop();
  const ok = candidates.filter((c) => size(c) <= 70);
  const preferred = PREFERRED.map((name) => ok.find((c) => base(c) === name)).find(Boolean);
  const sorted = [...candidates].sort((a, b) => size(a) - size(b));
  const chosen = preferred ?? sorted[0];
  return size(chosen) > 160 ? undefined : chosen;
}

// --- Texto da página renderizada ----------------------------------------------------------------

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
function toText(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (all, name) => {
      if (name[0] === '#') {
        const code = name[1].toLowerCase() === 'x' ? parseInt(name.slice(2), 16) : +name.slice(1);
        return String.fromCodePoint(code);
      }
      return ENTITIES[name.toLowerCase()] ?? all;
    })
    .replace(/\s+/g, ' ')
    .trim();
}

/** Primeiro parágrafo de abertura (`eds-text-body-lg`) da página renderizada. */
function leadOf(route) {
  const html = render(route.path);
  const main = html.slice(Math.max(0, html.indexOf('<main')));
  const m = /<p class="[^"]*eds-text-body-lg[^"]*"[^>]*>([\s\S]*?)<\/p>/.exec(main);
  return m ? toText(m[1]) : '';
}

// --- Montagem ----------------------------------------------------------------------------------

const url = (route) => canonicalUrl(route.path);
const stable = (route) =>
  route.stability === 'experimental'
    ? ' (experimental)'
    : route.stability === 'deprecated'
      ? ' (depreciado)'
      : '';
const oneLine = (text) => text.replace(/\s+/g, ' ').trim();

const sectionList = sections
  .map((s) => ({ ...s, routes: routes.filter((r) => r.section === s.id) }))
  .filter((s) => s.routes.length > 0);

const summary =
  'Design system gratuito (MIT) em português para ERPs, painéis e sistemas de governo: CSS e HTML primeiro (`@efds-ui/core`), JavaScript sem dependência ligado por atributos `data-*` (`@efds-ui/behavior`) e componentes React (`@efds-ui/react`), com acessibilidade WCAG 2.2 AA.';

// llms.txt (índice)
const index = [
  '# efDS.ui',
  '',
  `> ${summary}`,
  '',
  `Versão documentada: ${version}. Documentação em português do Brasil. Prefixos: classes \`.eds-*\`, tokens \`--eds-*\`, atributos \`data-eds-*\`, eventos \`eds:*\`. O conteúdo completo, com o markup mínimo e o uso em React de cada componente, está em ${SITE_URL}/llms-full.txt.`,
  '',
];
for (const section of sectionList) {
  index.push(`## ${section.title}`, '');
  for (const route of section.routes) {
    index.push(
      `- [${route.title}](${url(route)}): ${oneLine(pageDescription(route))}${stable(route)}`,
    );
  }
  index.push('');
}
index.push(
  '## Optional',
  '',
  `- [Conteúdo completo para modelos de linguagem](${SITE_URL}/llms-full.txt): instalação, convenções e, por componente, markup HTML mínimo e uso em React.`,
  `- [Mapa do site](${SITE_URL}/sitemap.xml)`,
  '- [Código-fonte no GitHub](https://github.com/mrclpantoja/efds-ui)',
  '',
);

// llms-full.txt
const fence = (lang, code) => ['```' + lang, code.trimEnd(), '```', ''];
const cdnLinks = ['coreCss', 'themesCss', 'behavior'].map(cdnOf);

const full = [
  '# efDS.ui',
  '',
  `> ${summary}`,
  '',
  `Versão documentada: ${version}. Texto gerado a partir do código do site; cada seção cita a página de origem.`,
  '',
  '## Instalação',
  '',
  'Pacotes npm do conjunto (mesma versão): `@efds-ui/core` (CSS), `@efds-ui/themes` (temas), `@efds-ui/behavior` (JavaScript para HTML), `@efds-ui/react` (componentes React), `@efds-ui/icons` (ícones), `@efds-ui/editor` (editor de conteúdo). Pacotes experimentais: `@efds-ui/datagrid`, `@efds-ui/charts`, `@efds-ui/vue`.',
  '',
  '### HTML puro por CDN (com integridade SRI)',
  '',
  ...fence(
    'html',
    [
      '<!doctype html>',
      '<html lang="pt-BR" data-theme="blue" data-mode="light" data-density="comfortable" data-shape="soft">',
      '  <head>',
      ...cdnLinks
        .slice(0, 2)
        .map(
          (c) =>
            `    <link rel="stylesheet" href="${c.url}"\n          integrity="${c.sri}" crossorigin="anonymous" />`,
        ),
      `    <script src="${cdnLinks[2].url}"\n            integrity="${cdnLinks[2].sri}" crossorigin="anonymous" defer></script>`,
      '  </head>',
      '  <body>',
      '    <button type="button" class="eds-button eds-button-primary">Salvar</button>',
      '  </body>',
      '</html>',
    ].join('\n'),
  ),
  'O `@efds-ui/core` é CSS: `dist/index.css` (CSS único) ou arquivos por componente (`@efds-ui/core/tokens.css`, `base.css`, `components/<nome>.css`). O JavaScript é opcional: sem ele, Modal, Drawer, Tabs, Toast e a ordenação da Table não funcionam. Há `eds-behavior.js` (completo) e `eds-behavior-core.js` (enxuto, sem os componentes experimentais).',
  '',
  '### npm com bundler',
  '',
  ...fence(
    'sh',
    'pnpm add @efds-ui/core @efds-ui/themes\n# React: pnpm add @efds-ui/react react react-dom\n# HTML com JavaScript: pnpm add @efds-ui/behavior',
  ),
  ...fence(
    'tsx',
    "import '@efds-ui/core/index.css'; // o React não importa CSS por você\nimport '@efds-ui/themes/index.css';\nimport { Button } from '@efds-ui/react';\n\nexport const Exemplo = () => <Button variant=\"primary\">Salvar</Button>;",
  ),
  '## Convenções',
  '',
  '- **Prefixos:** classes `.eds-*` (BEM-like: `.eds-button`, `.eds-button-primary`, `.eds-modal-header`), tokens `--eds-*`, atributos de comportamento `data-eds-*`, eventos `eds:<componente>-<ação>` (CustomEvent no próprio elemento, sobem pela árvore), objeto global `window.EDS` no IIFE.',
  '- **Eixos de aparência no `<html>`:** `data-theme` (blue, green, neutral, orange, purple), `data-mode` (light, dark), `data-density` (compact, comfortable, spacious), `data-shape` (sharp, soft, rounded). Trocar um eixo troca tokens, nunca componentes. Tema numa subárvore exige `data-theme` e `data-mode` no mesmo elemento.',
  '- **Tokens:** três níveis (primitivo, semântico, de componente). Componentes usam só tokens semânticos. Para a cor da marca, `createTheme` em `@efds-ui/behavior/theme` gera um tema com contraste AA.',
  '- **Estado por atributo, não por classe:** `disabled`, `aria-invalid`, `aria-busy`, `aria-current`, `aria-selected`, `open`. Tom semântico (`info`, `success`, `warning`, `danger`) em Alert, Badge e Toast por classe `eds-<componente>-<tom>` e prop `tone`; Button usa `variant` (`primary`, `secondary`, `tertiary`, `ghost`, `danger`) e `size` (`sm`, `md`, `lg`).',
  '- **Booleanos em `data-eds-*`:** a presença do atributo liga; `="false"` desliga.',
  '- **Plataforma primeiro:** Modal e Drawer são `<dialog>` (`data-eds-open="id"` abre, `data-eds-close` fecha), Dropdown e Popover usam a Popover API, Accordion usa `<details>`.',
  '- **Sem utilitários atômicos:** não há classes de margem, cor ou display. Espaçamento com `.eds-stack` e `.eds-gap-*`; grade de 12 colunas com `.eds-grid` e `.eds-col-span-*` (responde ao contêiner).',
  '- **React:** wrappers finos que emitem o mesmo markup do HTML; sem estilo próprio. Todo texto interno é substituível pela prop `texts`; `tone` e `variant` em vez de aparência por prop.',
  '- **Acessibilidade:** WCAG 2.2 AA. Botão só de ícone exige `aria-label`; tabela exige legenda; diálogo exige título.',
  '- **Dados dos exemplos** são fictícios. Textos e mensagens padrão em pt-BR; `configure({ locale })` no behavior e `LocaleProvider` no React.',
  '',
];

const overview = ['## Páginas de referência', ''];
for (const section of sectionList) {
  if (section.id === 'templates' || section.routes.every((r) => r.path.startsWith('/componentes/')))
    continue;
  overview.push(`### ${section.title}`, '');
  for (const route of section.routes) {
    const lead = leadOf(route);
    overview.push(
      `- [${route.title}](${url(route)}): ${oneLine(pageDescription(route))}${lead ? ` ${lead}` : ''}`,
    );
  }
  overview.push('');
}
full.push(...overview);

full.push('## Componentes', '');
let withExample = 0;
let withoutExample = [];
for (const route of routes.filter((r) => r.path.startsWith('/componentes/'))) {
  const section = sections.find((s) => s.id === route.section);
  full.push(`### ${route.title}${stable(route)}`, '');
  full.push(`Página: ${url(route)}${section ? ` · Categoria: ${section.title}` : ''}`, '');
  const lead = leadOf(route);
  full.push(oneLine(pageDescription(route)), '');
  if (lead) full.push(lead, '');
  const file = pageFile.get(route.path);
  const example = file ? pickExample(file) : undefined;
  if (example?.html) full.push('Markup HTML mínimo:', '', ...fence('html', example.html));
  if (example?.react) full.push('Uso em React:', '', ...fence('tsx', example.react));
  if (example) withExample += 1;
  else withoutExample.push(route.path);
}

const text = (parts) =>
  parts
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trimEnd() + '\n';
mkdirSync(dist, { recursive: true });
writeFileSync(join(dist, 'llms.txt'), text(index));
writeFileSync(join(dist, 'llms-full.txt'), text(full));

const kb = (name) => (Buffer.byteLength(read(join(dist, name))) / 1024).toFixed(1);
console.log(
  `llms: llms.txt ${kb('llms.txt')} kB, llms-full.txt ${kb('llms-full.txt')} kB; ` +
    `${withExample} componentes com exemplo, ${withoutExample.length} sem (${withoutExample.join(', ') || '-'}).`,
);
