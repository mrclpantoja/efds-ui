import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const raiz = join(import.meta.dirname, '..', '..', '..', 'packages');
const ler = (caminho: string) => readFileSync(join(raiz, caminho), 'utf8');
const arquivos: Record<string, [string, string]> = {
  'core.css': ['text/css', ler('core/dist/index.css')],
  'behavior.js': ['text/javascript', ler('behavior/dist/eds-behavior.js')],
  'editor.js': ['text/javascript', ler('editor/dist/eds-editor.js')],
};

/** Página só com os arquivos do CDN, como em quem usa HTML puro. */
async function abrir(page: Page, corpo: string): Promise<void> {
  await page.route('**/teste-editor/**', (rota) => {
    const nome = new URL(rota.request().url()).pathname.split('/').pop() ?? '';
    const arquivo = arquivos[nome];
    if (arquivo) return rota.fulfill({ contentType: arquivo[0], body: arquivo[1] });
    return rota.fulfill({
      contentType: 'text/html; charset=utf-8',
      body: `<!doctype html><html lang="pt-BR"><head><title>Teste</title>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <link rel="stylesheet" href="/teste-editor/core.css">
        <script src="/teste-editor/behavior.js" defer></script>
        <script src="/teste-editor/editor.js" defer></script></head>
        <body>${corpo}</body></html>`,
    });
  });
  await page.goto('/teste-editor/');
}

const linha = (tag: string) =>
  `<tr>${Array.from({ length: 12 }, (_, i) => `<${tag}>Coluna${i + 1}comprida</${tag}>`).join('')}</tr>`;
const TABELA = `<table><caption>Metas</caption><tbody>${linha('th')}${linha('td')}</tbody></table>`;
const campo = (conteudo: string, atributos = '') =>
  `<label for="t">Texto</label><textarea id="t" name="t" data-eds-editor="full" ${atributos}>${conteudo
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')}</textarea>`;
const area = (page: Page) => page.getByRole('textbox', { name: 'Texto' });

/** O texto em volta não rola: só o contêiner da tabela. */
const rolagem = (page: Page, seletor: string) =>
  page.locator(seletor).evaluate((el) => {
    const caixa = el.querySelector('.eds-prose-table')!;
    return {
      texto: el.scrollWidth > el.clientWidth,
      tabela: caixa.scrollWidth > caixa.clientWidth,
      pagina: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    };
  });

test('tabela larga no conteúdo exibido: só ela rola e vira região pelo teclado', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await abrir(
    page,
    `<main><h1>Teste</h1><article class="eds-prose"><p>Antes</p>${TABELA}<p>Depois</p></article></main>`,
  );
  const regiao = page.getByRole('region', { name: 'Metas' });
  await expect(regiao).toHaveAttribute('tabindex', '0');
  expect(await rolagem(page, 'article')).toEqual({ texto: false, tabela: true, pagina: false });
  await page.keyboard.press('Tab');
  await expect(regiao).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => regiao.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  // O Firefox do Playwright derruba a aba durante o axe (o Firefox comum não); fica nos outros dois.
  if (browserName !== 'firefox') {
    const { violations } = await new AxeBuilder({ page }).include('article').analyze();
    expect(violations).toEqual([]);
  }

  // Cabendo, não há região nem parada de Tab.
  await page.setViewportSize({ width: 3000, height: 700 });
  await expect(page.getByRole('region', { name: 'Metas' })).toHaveCount(0);
});

test('tabela larga no editor: rola sozinha e o HTML salvo não muda', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await abrir(page, `<main><h1>Teste</h1>${campo(`<p>Antes</p>${TABELA}`)}</main>`);
  await expect(area(page)).toBeVisible();
  expect(await rolagem(page, '.eds-editor-content')).toEqual({
    texto: false,
    tabela: true,
    pagina: false,
  });
  const salvo = await page.locator('textarea').inputValue();
  expect(salvo).not.toContain('eds-prose-table');
  expect(salvo).toContain('<caption>Metas</caption>');
});

test('tela cheia cobre o cabeçalho fixo, com o texto em coluna de leitura', async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 800 });
  await abrir(
    page,
    `<header id="topo" style="position:fixed;inset:0 0 auto 0;height:80px;z-index:9999;background:red">Site</header>
     <main style="padding-top:90px;transform:translateZ(0)"><h1>Teste</h1>${campo('<p>Texto</p>')}</main>`,
  );
  await area(page).click();
  const botao = page.getByRole('button', { name: 'Tela cheia' });
  await botao.click();
  await expect(botao).toHaveAttribute('aria-pressed', 'true');
  // O foco continua no texto: entrar na tela cheia não o move.
  await expect(area(page)).toBeFocused();
  const medir = () =>
    page.locator('.eds-editor').evaluate((el) => {
      const caixa = el.getBoundingClientRect();
      const conteudo = el.querySelector<HTMLElement>('.eds-editor-content')!;
      const paragrafo = conteudo.querySelector('p')!.getBoundingClientRect();
      const barra = el.querySelector('.eds-editor-toolbar')!.getBoundingClientRect();
      return {
        janela: [caixa.x, caixa.y, caixa.width, caixa.height],
        porCima: el.contains(document.elementFromPoint(20, 20)),
        barra: barra.width > 1300,
        coluna: paragrafo.width < 750 && paragrafo.width > 400,
        centrada: Math.abs(paragrafo.x - (window.innerWidth - paragrafo.right)) < 20,
      };
    });
  expect(await medir()).toEqual({
    janela: [0, 0, 1400, 800],
    porCima: true,
    barra: true,
    coluna: true,
    centrada: true,
  });
  // Menu e diálogo abrem por cima da tela cheia.
  await page.getByRole('button', { name: 'Inserir' }).click();
  await page.getByRole('menuitem', { name: 'Imagem…' }).click();
  await expect(page.getByRole('dialog', { name: 'Imagem' })).toBeVisible();
  await page.getByRole('button', { name: 'Cancelar' }).click();
  // Toast continua visível e clicável.
  await page.evaluate(() => {
    (window as unknown as { EDS: { toast: (o: object) => void } }).EDS.toast({
      message: 'Salvo.',
      tone: 'success',
    });
  });
  await page.getByRole('button', { name: 'Fechar notificação' }).click({ trial: true });
  await area(page).click();
  await page.keyboard.press('Escape');
  await expect(botao).toHaveAttribute('aria-pressed', 'false');
  await expect(botao).toBeFocused();
  await expect(page.locator('.eds-editor')).not.toHaveAttribute('popover', /.*/);
});

test('anexar arquivo: envia, insere o link e mostra o motivo da recusa', async ({ page }) => {
  let recusar = true;
  await page.route('**/api/anexos', (rota) =>
    recusar
      ? rota.fulfill({ status: 413, json: { error: 'O arquivo passa de 2 MB.' } })
      : rota.fulfill({ json: { url: '/arquivos/edital.pdf' } }),
  );
  await abrir(
    page,
    `<main><h1>Teste</h1>${campo('<p>Veja: </p>', 'data-eds-editor-file-upload-url="/api/anexos"')}</main>`,
  );
  await area(page).click();
  await page.keyboard.press('Control+End');
  await page.getByRole('button', { name: 'Inserir' }).click();
  await page.getByRole('menuitem', { name: 'Anexar arquivo…' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Anexar arquivo' });
  await dialogo.getByLabel('Arquivo', { exact: true }).setInputFiles({
    name: 'edital-exemplo.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.alloc(2048),
  });
  await expect(dialogo.getByLabel('Texto do link')).toHaveValue('edital-exemplo');
  const { violations } = await new AxeBuilder({ page }).include('dialog').analyze();
  expect(violations).toEqual([]);
  await dialogo.getByRole('button', { name: 'Inserir' }).click();
  await expect(dialogo.getByRole('alert')).toHaveText('O arquivo passa de 2 MB.');
  recusar = false;
  await dialogo.getByRole('button', { name: 'Inserir' }).click();
  await expect(dialogo).toBeHidden();
  await expect(page.locator('textarea')).toHaveValue(
    /<a class="eds-prose-file" href="\/arquivos\/edital\.pdf">edital-exemplo \(PDF, 2 KB\)<\/a>/,
  );
  const icone = await area(page)
    .locator('a.eds-prose-file')
    .evaluate((el) => getComputedStyle(el, '::before').maskImage);
  expect(icone).toContain('url(');
});
