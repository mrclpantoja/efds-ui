/*
 * Verificação de links do site construído (dist/, depois de `pnpm site:build`): todo `href` e `src`
 * interno (começa com `/`) precisa apontar para um arquivo do dist, e todo fragmento (`#id`, também
 * em `/caminho#id`) precisa existir na página de destino. Links externos não são acessados (sem
 * rede); só são contados. Hashes que começam com `/` são as rotas fictícias dos exemplos.
 *
 * Uso: pnpm --filter @efds-ui/docs check:links
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist', import.meta.url));

if (!existsSync(join(dist, 'index.html'))) {
  console.error('check:links: dist/ não existe. Rode `pnpm site:build` antes.');
  process.exit(1);
}

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

/** Quebrados de propósito (o exemplo de estado de erro do Image). */
const INTENTIONAL = new Set(['/img/arquivo-que-nao-existe.svg']);

const htmlFiles = walk(dist).filter((f) => f.endsWith('.html'));
const idCache = new Map();

/** Ids (e `name` de âncoras) de uma página. */
function idsOf(file) {
  if (!idCache.has(file)) {
    const html = readFileSync(file, 'utf8');
    const ids = new Set();
    for (const m of html.matchAll(/\s(?:id|name)="([^"]+)"/g)) ids.add(m[1]);
    idCache.set(file, ids);
  }
  return idCache.get(file);
}

/** Arquivo do dist que atende um caminho, como o nginx do site faz (`try_files`). */
function resolvePath(pathname) {
  const clean = decodeURIComponent(pathname).replace(/^\/+/, '');
  const candidates = [
    join(dist, clean),
    join(dist, clean, 'index.html'),
    join(dist, `${clean.replace(/\/$/, '')}.html`),
  ];
  return candidates.find((c) => existsSync(c) && statSync(c).isFile());
}

const problems = [];
let internal = 0;
let external = 0;

for (const file of htmlFiles) {
  // Exemplos de código ficam em <pre>/<code>: o texto ali é conteúdo, não link.
  const html = readFileSync(file, 'utf8').replace(/<pre[\s\S]*?<\/pre>/g, '');
  const page = '/' + relative(dist, file).split('\\').join('/');
  for (const m of html.matchAll(/\s(?:href|src)="([^"]*)"/g)) {
    const url = m[1].replaceAll('&amp;', '&');
    if (/^(?:https?:|mailto:|tel:|data:|javascript:)/i.test(url) || url.startsWith('//')) {
      external++;
      continue;
    }
    if (url === '' || url === '#' || url.startsWith('#/')) continue;
    if (url.startsWith('#')) {
      internal++;
      const id = decodeURIComponent(url.slice(1));
      if (!idsOf(file).has(id)) problems.push(`${page}: âncora inexistente ${url}`);
      continue;
    }
    if (!url.startsWith('/') || INTENTIONAL.has(url)) continue; // relativos: assets do Vite são absolutos
    internal++;
    const [pathAndQuery, hash] = url.split('#');
    const target = resolvePath(pathAndQuery.split('?')[0]);
    if (!target) {
      problems.push(`${page}: destino inexistente ${url}`);
      continue;
    }
    if (hash && !hash.startsWith('/') && target.endsWith('.html')) {
      if (!idsOf(target).has(decodeURIComponent(hash))) {
        problems.push(`${page}: âncora inexistente ${url}`);
      }
    }
  }
}

if (problems.length > 0) {
  console.error([...new Set(problems)].join('\n'));
  console.error(`\ncheck:links: ${new Set(problems).size} problema(s).`);
  process.exit(1);
}
console.log(
  `check:links: ${htmlFiles.length} páginas, ${internal} links internos ok, ${external} externos não acessados.`,
);
