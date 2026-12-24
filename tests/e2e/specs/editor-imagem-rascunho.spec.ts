import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const raiz = join(import.meta.dirname, '..', '..', '..', 'packages');
const css = readFileSync(join(raiz, 'core/dist/index.css'), 'utf8');
const js = readFileSync(join(raiz, 'editor/dist/eds-editor.js'), 'utf8');

/** Página só com o CSS do core e o script do editor, como em quem usa pelo CDN. */
async function abrir(page: Page, atributos: string, conteudo: string): Promise<void> {
  const texto = conteudo.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
  await page.route('**/teste-editor/**', (rota) => {
    const { pathname } = new URL(rota.request().url());
    if (pathname.endsWith('.css')) return rota.fulfill({ contentType: 'text/css', body: css });
    if (pathname.endsWith('.js')) return rota.fulfill({ contentType: 'text/javascript', body: js });
    return rota.fulfill({
      contentType: 'text/html; charset=utf-8',
      body: `<!doctype html><html lang="pt-BR"><head><title>Teste</title>
        <link rel="stylesheet" href="/teste-editor/core.css">
        <script src="/teste-editor/editor.js" defer></script></head>
        <body><main><h1>Teste</h1><form><label for="t">Texto</label>
        <textarea id="t" name="t" ${atributos}>${texto}</textarea></form></main></body></html>`,
    });
  });
  await page.goto('/teste-editor/');
  await expect(page.getByRole('textbox', { name: 'Texto' })).toBeVisible();
}

const area = (page: Page) => page.getByRole('textbox', { name: 'Texto' });

test('imagem: tamanho e lado escolhidos valem na tela larga; no celular volta à largura total', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await abrir(
    page,
    'data-eds-editor="full"',
    `<figure><img src="/img/obra-2.svg" alt="Obra"></figure><p>${'Texto ao lado da imagem. '.repeat(30)}</p>`,
  );
  await area(page).locator('figure img').dblclick();
  const dialogo = page.getByRole('dialog', { name: 'Imagem' });
  await expect(dialogo.getByLabel('Posição')).toBeHidden();
  await dialogo.getByLabel('Tamanho', { exact: true }).selectOption('md');
  await dialogo.getByLabel('Posição').selectOption('right');
  await dialogo.getByRole('button', { name: 'Aplicar' }).click();
  await expect(page.locator('textarea')).toHaveValue(
    /<figure class="eds-prose-figure-md eds-prose-figure-right">/,
  );

  /** Fração da largura do texto e se o parágrafo começa na altura da figura (ao lado dela). */
  const medir = () =>
    area(page).evaluate((el) => {
      const figura = el.querySelector('figure')!.getBoundingClientRect();
      const faixa = document.createRange();
      faixa.selectNodeContents(el.querySelector('p')!);
      const linha = faixa.getClientRects()[0]!;
      const estilo = getComputedStyle(el);
      const largura =
        el.clientWidth - parseFloat(estilo.paddingLeft) - parseFloat(estilo.paddingRight);
      return {
        fracao: Math.round((figura.width / largura) * 100),
        aoLado: linha.top < figura.bottom - 4 && linha.left < figura.left,
        rola: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      };
    });
  expect(await medir()).toEqual({ fracao: 50, aoLado: true, rola: false });

  await page.setViewportSize({ width: 375, height: 812 });
  expect(await medir()).toEqual({ fracao: 100, aoLado: false, rola: false });
});

test('controles escondidos não aparecem na barra nem em "Mais opções"', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await abrir(
    page,
    'data-eds-editor="full" data-eds-editor-hide="font,source,markdown"',
    '<p>a</p>',
  );
  const barra = page.getByRole('toolbar');
  await expect(barra.getByRole('button', { name: 'Tela cheia' })).toBeVisible();
  for (const nome of ['Código-fonte', 'Markdown']) {
    await expect(barra.getByRole('button', { name: nome })).toHaveCount(0);
  }
  await expect(barra.getByRole('combobox', { name: 'Fonte' })).toHaveCount(0);

  await page.setViewportSize({ width: 375, height: 812 });
  await barra.getByRole('button', { name: 'Mais opções' }).click();
  await expect(barra.getByRole('button', { name: 'Tela cheia' })).toBeVisible();
  await expect(barra.getByRole('button', { name: 'Código-fonte' })).toHaveCount(0);
});

test('texto não salvo: recarregar logo depois de digitar e voltar oferece a cópia, pelo teclado', async ({
  page,
  browserName,
}) => {
  await abrir(page, 'data-eds-editor data-eds-editor-draft="u1-teste-1"', '<p>Salvo</p>');
  await area(page).click();
  await page.keyboard.press('Control+End');
  await page.keyboard.type(' e mais isto');
  // O Firefox devolve o texto ao campo ao recarregar; os outros mostram o aviso. A cópia fica nos dois.
  await page.reload();
  await expect(area(page)).toContainText('Salvo');
  await page.goto('/teste-editor/');

  const aviso = page.getByRole('group', { name: 'Texto não salvo' });
  await expect(aviso).toContainText('Há um texto não salvo neste navegador');
  await expect(area(page)).toHaveText('Salvo');
  // O Firefox do Playwright derruba a aba durante o axe; a checagem fica nos outros dois.
  if (browserName !== 'firefox') {
    const axe = await new AxeBuilder({ page }).include('.eds-editor').analyze();
    expect(axe.violations.map((v) => v.id)).toEqual([]);
  }

  await aviso.getByRole('button', { name: 'Recuperar' }).press('Enter');
  await expect(aviso).toHaveCount(0);
  await expect(area(page)).toHaveText('Salvo e mais isto');
  await expect(area(page)).toBeFocused();
  await expect(page.locator('textarea')).toHaveValue('<p>Salvo e mais isto</p>');

  await page.goto('/teste-editor/');
  await page.getByRole('button', { name: 'Descartar' }).click();
  await page.goto('/teste-editor/');
  await expect(area(page)).toHaveText('Salvo');
  await expect(aviso).toHaveCount(0);
});
