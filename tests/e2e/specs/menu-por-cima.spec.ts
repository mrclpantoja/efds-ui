import { expect, test, type Page } from '@playwright/test';

/** As demonstrações dos templates são app shells inteiros, um em cada camada. */
const shells = [
  { camada: 'html', url: '/demos/painel/html/' },
  { camada: 'react', url: '/demos/painel/react/' },
] as const;

async function abrirShell(page: Page, url: string): Promise<void> {
  const resposta = await page.request.get(url);
  // A demonstração vem de `pnpm site:build` (templates:vendor + templates:site).
  test.skip(!resposta.ok(), `demonstração ausente em apps/docs/dist${url}`);
  await page.goto(url);
  await expect(page.locator('.eds-app > .eds-sidebar')).toHaveAttribute('popover', /.*/);
  if (url.includes('/html/'))
    await page.waitForFunction(() => !!(window as unknown as { EDS?: unknown }).EDS);
  await expect(page.getByRole('main')).toBeVisible();
}

for (const { camada, url } of shells) {
  test.describe(`Menu compacto a 900 px (${camada})`, () => {
    test.use({ viewport: { width: 900, height: 700 } });

    test('o botão abre o menu inteiro por cima, sem mexer a página; Esc, botão e clique fora fecham', async ({
      page,
    }) => {
      await abrirShell(page, url);
      const menu = page.locator('.eds-app > .eds-sidebar');
      const main = page.locator('.eds-app-main');
      const botao = menu.locator('.eds-sidebar-footer > button[aria-expanded]');
      await expect(botao).toBeVisible();
      await expect(botao).toHaveAttribute('aria-expanded', 'false');
      const antes = await main.boundingBox();

      await botao.focus();
      await page.keyboard.press('Enter');
      await expect(botao).toHaveAttribute('aria-expanded', 'true');
      await expect(botao).toBeFocused();
      await expect(main).toHaveAttribute('inert', /.*/);
      await expect.poll(async () => (await menu.boundingBox())!.width).toBeGreaterThan(200);
      expect(await main.boundingBox()).toEqual(antes);

      await page.keyboard.press('Escape');
      await expect(botao).toHaveAttribute('aria-expanded', 'false');
      await expect(botao).toBeFocused();
      await expect(main).not.toHaveAttribute('inert', /.*/);
      await expect.poll(async () => (await menu.boundingBox())!.width).toBeLessThan(100);
      expect(await main.boundingBox()).toEqual(antes);

      await botao.click();
      await expect(botao).toHaveAttribute('aria-expanded', 'true');
      await botao.click();
      await expect(botao).toHaveAttribute('aria-expanded', 'false');

      await botao.click();
      await expect(botao).toHaveAttribute('aria-expanded', 'true');
      await page.mouse.click(700, 400);
      await expect(botao).toHaveAttribute('aria-expanded', 'false');
      await expect(main).not.toHaveAttribute('inert', /.*/);
    });

    test('ao alargar a janela o menu volta ao lugar, sem ficar recolhido', async ({ page }) => {
      await abrirShell(page, url);
      const menu = page.locator('.eds-app > .eds-sidebar');
      const main = page.locator('.eds-app-main');
      const botao = menu.locator('.eds-sidebar-footer > button[aria-expanded]');
      await botao.click();
      await expect(botao).toHaveAttribute('aria-expanded', 'true');
      await page.setViewportSize({ width: 1280, height: 700 });
      await expect(main).not.toHaveAttribute('inert', /.*/);
      await expect(menu).not.toHaveAttribute('data-collapsed', /.*/);
      await expect(botao).toHaveAttribute('aria-expanded', 'true');
      await expect
        .poll(async () => (await main.boundingBox())!.x)
        .toBe((await menu.boundingBox())!.width);
    });
  });

  test.describe(`Menu no celular (${camada})`, () => {
    test.use({ viewport: { width: 390, height: 800 } });

    test('depois de escolher um item, o foco vai para o conteúdo da página nova', async ({
      page,
    }) => {
      await abrirShell(page, url);
      const menu = page.locator('.eds-app > .eds-sidebar');
      await page.getByRole('button', { name: 'Abrir navegação' }).click();
      await expect(menu).toBeVisible();
      await menu.locator('a.eds-sidebar-item:not([aria-current])').first().click();
      await expect(menu).toBeHidden();
      // O HTML troca de documento: ali o foco recomeça do início da página. No React, o template
      // remonta o shell e foca o título da página nova; o foco não pode sobrar no <body>.
      if (camada === 'react') {
        await expect
          .poll(() => page.evaluate(() => !!document.activeElement?.closest('main.eds-app-main')))
          .toBe(true);
      }
    });
  });
}

test.describe('Rótulo cortado no menu', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('o balão mostra o texto inteiro no ponteiro e no foco; Esc dispensa', async ({ page }) => {
    await abrirShell(page, shells[0].url);
    const item = page.locator('.eds-app > .eds-sidebar a.eds-sidebar-item').nth(1);
    const rotulo = 'Relatórios financeiros consolidados do exercício anterior';
    await item.locator('.eds-sidebar-label').evaluate((el, texto) => {
      el.textContent = texto;
    }, rotulo);
    const balao = page.locator('.eds-sidebar > .eds-tooltip');

    await item.hover();
    await expect(balao).toHaveText(rotulo);
    await balao.hover();
    await expect(balao).toBeVisible();
    await page.mouse.move(900, 600);
    await expect(balao).toHaveCount(0);

    await page.locator('.eds-app > .eds-sidebar a.eds-sidebar-item').first().focus();
    await page.keyboard.press('Tab');
    await expect(item).toBeFocused();
    await expect(balao).toHaveText(rotulo);
    await page.keyboard.press('Escape');
    await expect(balao).toHaveCount(0);
    await expect(item).toBeFocused();
  });
});

test.describe('Alto contraste', () => {
  test.use({ viewport: { width: 1280, height: 800 }, forcedColors: 'active' });

  test('o foco no item atual se distingue da marca de página atual', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === 'webkit', 'forced-colors não existe no WebKit');
    await abrirShell(page, shells[0].url);
    const atual = page.locator('.eds-app > .eds-sidebar a[aria-current="page"]');
    const contorno = () => atual.evaluate((el) => getComputedStyle(el).outlineWidth);
    expect(await contorno()).toBe('1px');
    await page.keyboard.press('Tab');
    await atual.focus();
    expect(await contorno()).toBe('2px');
  });
});
