import { expect, test } from '@playwright/test';
import { abrir, abrirExemplo, camadas } from '../support/docs.ts';

for (const camada of camadas) {
  test.describe(`Sidebar com grupos (${camada})`, () => {
    test('grupo abre e fecha; compacta, os itens vão para um painel que Esc fecha', async ({
      page,
    }) => {
      const bloco = await abrirExemplo(
        page,
        '/componentes/sidebar',
        'Grupos e seletor de módulo',
        camada,
      );
      const folha = bloco.locator('summary', { hasText: 'Folha' });
      const calculo = bloco.getByRole('link', { name: 'Cálculo mensal' });
      const menu = bloco.locator('nav.eds-sidebar');

      await expect(calculo).toBeVisible();
      await folha.click();
      await expect(calculo).toBeHidden();
      await folha.press('Enter');
      await expect(calculo).toBeVisible();

      await bloco.locator('.eds-sidebar-footer button').click();
      await expect(menu).toHaveAttribute('data-compact', /.*/);
      await expect(calculo).toBeHidden();

      await folha.press('Enter');
      await expect(calculo).toBeVisible();
      const painel = bloco.locator('[data-flyout] > .eds-sidebar-group-items');
      const [caixaMenu, caixaPainel] = [await menu.boundingBox(), await painel.boundingBox()];
      expect(caixaPainel!.x).toBeGreaterThanOrEqual(caixaMenu!.x + caixaMenu!.width - 12);

      await calculo.focus();
      await page.keyboard.press('Escape');
      await expect(calculo).toBeHidden();
      await expect(folha).toBeFocused();

      // Um painel por vez; voltar a ter rótulos devolve o grupo que estava aberto.
      await folha.click();
      await bloco.locator('summary', { hasText: 'Avisos' }).click();
      await expect(calculo).toBeHidden();
      await expect(bloco.getByRole('link', { name: 'Recebidos' })).toBeVisible();
      await page.keyboard.press('Escape');
      await bloco.locator('.eds-sidebar-footer button').click();
      await expect(calculo).toBeVisible();
      await expect(bloco.getByRole('link', { name: 'Recebidos' })).toBeHidden();
    });

    test('o seletor de módulo abre a lista com o atual marcado', async ({ page }) => {
      const bloco = await abrirExemplo(
        page,
        '/componentes/sidebar',
        'Grupos e seletor de módulo',
        camada,
      );
      await bloco.getByRole('button', { name: 'Módulo: Pessoal' }).click();
      const atual = bloco.locator('.eds-dropdown-item[aria-current="true"]');
      await expect(atual).toBeVisible();
      await expect(atual).toContainText('Pessoal');
      const area = bloco.getByRole('group', { name: 'Pessoas' });
      await expect(area.locator('.eds-dropdown-item')).toHaveCount(2);
      await expect(bloco.getByRole('group', { name: 'Finanças' })).toContainText('Financeiro');
      await page.keyboard.press('Escape');
      await expect(atual).toBeHidden();
    });
  });
}

test.describe('App shell', () => {
  test('marca e rodapé ficam à vista: só a lista do menu rola', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 600 });
    await abrir(page, '/componentes/sidebar');
    const menu = page.getByRole('navigation', { name: 'Documentação' });
    const corpo = menu.locator('.eds-sidebar-body');
    await corpo.evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
    expect(await corpo.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    await expect(menu.locator('.eds-sidebar-header')).toBeInViewport({ ratio: 1 });
  });

  test('o conteúdo não faz o shell rolar por dentro (texto oculto preso na main)', async ({
    page,
  }) => {
    await abrir(page, '/componentes/sidebar');
    const shell = page.locator('.eds-app').first();
    const sobra = await shell.evaluate((el) => el.scrollHeight - el.clientHeight);
    expect(sobra).toBeLessThanOrEqual(1);
  });
});
