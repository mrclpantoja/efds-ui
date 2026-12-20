/**
 * Benchmark do DataGrid (sob demanda; não roda no CI): `pnpm bench:datagrid`.
 *
 * Abre o IIFE já construído (`pnpm --filter @efds-ui/datagrid build` e `@efds-ui/core build`) no Chrome do
 * Playwright e mede, para 1 mil, 10 mil e 100 mil linhas × 10 e 100 colunas × altura única e variável:
 * montagem, ordenação, filtro, quadros por segundo e a tarefa mais longa durante a rolagem, memória do
 * JS e quantidade de nós do DOM. Escreve o JSON em `bench/datagrid-<data>.json` (fora do Git) com a máquina,
 * a versão e a data. Dados fictícios, semente fixa. Opções: `--quick` (só 1 mil e 10 mil linhas),
 * `--out=caminho.json`, `--rows=1000,10000`, `--cols=10,100`.
 */
/* global document, window, requestAnimationFrame */
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { cpus, platform, release, totalmem } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import process from 'node:process';

const root = resolve(import.meta.dirname, '..');
const args = new Map(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, '').split('=');
    return [k, v ?? 'true'];
  }),
);
const list = (name, fallback) =>
  args.has(name) ? String(args.get(name)).split(',').map(Number) : fallback;
const rowCounts = list('rows', args.has('quick') ? [1000, 10000] : [1000, 10000, 100000]);
const colCounts = list('cols', [10, 100]);

const require = createRequire(join(root, 'tests', 'e2e', 'package.json'));
const { chromium } = require('@playwright/test');

const iife = join(root, 'packages', 'datagrid', 'dist', 'eds-datagrid.js');
const css = join(root, 'packages', 'core', 'dist', 'index.css');
const version = JSON.parse(
  readFileSync(join(root, 'packages', 'datagrid', 'package.json'), 'utf8'),
).version;

const page = `<!doctype html><html lang="pt-BR" data-theme="default" data-mode="light"><head><meta charset="utf-8">
<link rel="stylesheet" href="${pathToFileURL(css)}"></head>
<body style="margin:0"><div id="host" style="inline-size:1200px;block-size:700px"></div>
<script src="${pathToFileURL(iife)}"></script></body></html>`;

/** Executa dentro da página: devolve as medidas de um cenário. */
async function scenario(config) {
  const { rows, cols, auto } = config;
  // Gerador com semente fixa (mulberry32): dados fictícios e repetíveis.
  let seed = 20260101;
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const cidades = ['Pelotas', 'Rio Grande', 'Bagé', 'Jaguarão', 'Santa Maria', 'Canoas'];
  const columns = Array.from({ length: cols }, (_, c) =>
    c === 0
      ? { key: 'c0', label: 'Nome', width: 180, sortable: true, filterable: true }
      : c % 3 === 1
        ? { key: `c${c}`, label: `Valor ${c}`, type: 'number', width: 120, sortable: true }
        : { key: `c${c}`, label: `Texto ${c}`, width: 160, sortable: true, wrap: auto },
  );
  const data = Array.from({ length: rows }, (_, r) => {
    const row = { id: r + 1 };
    for (let c = 0; c < cols; c++) {
      row[`c${c}`] =
        c === 0
          ? `Pessoa ${String(r + 1).padStart(6, '0')}`
          : c % 3 === 1
            ? Math.round(rnd() * 100000) / 100
            : `${cidades[Math.floor(rnd() * cidades.length)]}${auto && rnd() > 0.7 ? ' - ' + 'texto mais longo para quebrar linha '.repeat(1 + Math.floor(rnd() * 3)) : ''}`;
    }
    return row;
  });
  const host = document.getElementById('host');
  host.replaceChildren();
  const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
  await frame();
  const heap = () => (performance.memory ? performance.memory.usedJSHeapSize : null);
  const collect = async () => {
    if (typeof window.gc === 'function') {
      window.gc();
      await frame();
      window.gc();
    }
  };
  await collect();
  const before = heap();
  let t0 = performance.now();
  const api = window.EDSDataGrid.createDataGrid(host, {
    columns,
    data,
    rowId: 'id',
    label: 'Benchmark',
    toolbar: false,
    ...(auto ? { rowHeight: 'auto' } : {}),
  });
  await frame();
  await frame();
  const mount = performance.now() - t0;
  await collect();
  const after = heap();
  const timeIt = async (fn) => {
    const s = performance.now();
    fn();
    await frame();
    await frame();
    return performance.now() - s;
  };
  const sort = await timeIt(() => api.setSort([{ key: 'c0', direction: 'descending' }]));
  api.setSort([]);
  await frame();
  const filter = await timeIt(() => api.setFilters({ c0: '00005' }));
  api.setFilters({});
  await frame();
  api.setSearch('');
  // Rolagem: 3 s descendo em passos, medindo quadros e tarefas longas.
  const viewport = host.querySelector('.eds-datagrid-viewport');
  const longTasks = [];
  let observer = null;
  try {
    observer = new PerformanceObserver((l) => {
      for (const e of l.getEntries()) longTasks.push(e.duration);
    });
    observer.observe({ entryTypes: ['longtask'] });
  } catch {
    observer = null;
  }
  const frames = [];
  let last = performance.now();
  const start = last;
  const duration = 3000;
  const max = viewport.scrollHeight - viewport.clientHeight;
  await new Promise((resolveScroll) => {
    const tick = (now) => {
      frames.push(now - last);
      last = now;
      const p = Math.min(1, (now - start) / duration);
      viewport.scrollTop = p * max;
      if (p < 1) requestAnimationFrame(tick);
      else resolveScroll();
    };
    requestAnimationFrame(tick);
  });
  observer?.disconnect();
  const sorted = [...frames].sort((a, b) => a - b);
  const mean = frames.reduce((a, b) => a + b, 0) / Math.max(1, frames.length);
  const result = {
    rows,
    cols,
    rowHeight: auto ? 'auto' : 'fixa',
    mountMs: Math.round(mount),
    sortMs: Math.round(sort),
    filterMs: Math.round(filter),
    fps: Math.round(1000 / mean),
    frameP95Ms: Math.round((sorted[Math.floor(sorted.length * 0.95)] ?? 0) * 10) / 10,
    longestTaskMs: longTasks.length ? Math.round(Math.max(...longTasks)) : 0,
    longTasks: longTasks.length,
    domNodes: host.getElementsByTagName('*').length,
    rowsDrawn: host.querySelectorAll('.eds-datagrid-body > .eds-datagrid-row').length,
    colsDrawnPerRow:
      host.querySelector('.eds-datagrid-body > .eds-datagrid-row')?.children.length ?? 0,
    heapMB: after === null ? null : Math.round(((after - (before ?? 0)) / 1048576) * 10) / 10,
  };
  api.destroy();
  return result;
}

const browser = await chromium.launch({
  channel: process.env.CI ? undefined : 'chrome',
  args: ['--enable-precise-memory-info', '--js-flags=--expose-gc'],
});
const results = [];
try {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    locale: 'pt-BR',
  });
  const tab = await context.newPage();
  const url = pathToFileURL(join(root, 'bench', '.pagina.html'));
  mkdirSync(dirname(resolve(root, 'bench', '.pagina.html')), { recursive: true });
  writeFileSync(resolve(root, 'bench', '.pagina.html'), page);
  const browserVersion = browser.version();
  // Aquecimento: a primeira montagem paga a compilação do script e não entra no resultado.
  await tab.goto(url.href);
  const warm = { rows: 1000, cols: 10, auto: false };
  for (let i = 0; i < 2; i++)
    await tab.evaluate(`(${scenario.toString()})(${JSON.stringify(warm)})`);
  for (const rows of rowCounts) {
    for (const cols of colCounts) {
      for (const auto of [false, true]) {
        await tab.goto(url.href);
        const r = await tab.evaluate(
          `(${scenario.toString()})(${JSON.stringify({ rows, cols, auto })})`,
        );
        results.push(r);
        console.log(JSON.stringify(r));
      }
    }
  }
  const out = {
    pacote: '@efds-ui/datagrid',
    versao: version,
    data: new Date().toISOString(),
    maquina: {
      so: `${platform()} ${release()}`,
      cpu: cpus()[0]?.model ?? 'desconhecida',
      nucleos: cpus().length,
      memoriaGB: Math.round(totalmem() / 1073741824),
      navegador: `Chrome ${browserVersion}`,
    },
    metodo: {
      janela: '1200 x 700 px, uma aba, sem outras cargas',
      rolagem: 'descida linear de 3 s por requestAnimationFrame, do topo ao fim',
      montagem: 'createDataGrid até dois quadros depois',
      ordenacao: 'setSort na primeira coluna, até dois quadros depois',
      filtro: 'setFilters na primeira coluna, até dois quadros depois',
      memoria:
        'diferença de usedJSHeapSize (com coleta de lixo forçada) antes e depois da montagem; as linhas de dados já existiam antes e não entram',
      sementeDosDados: 20260101,
    },
    resultados: results,
  };
  const file = resolve(
    root,
    String(args.get('out') ?? join('bench', `datagrid-${out.data.slice(0, 10)}.json`)),
  );
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(out, null, 2)}\n`);
  console.log(`Escrito em ${file}`);
} finally {
  await browser.close();
}
