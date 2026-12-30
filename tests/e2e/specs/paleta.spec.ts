import { expect, test, type Page } from '@playwright/test';
import { abrirExemplo, camadas } from '../support/docs.ts';

/** Um painel de outra biblioteca que fecha com Esc ouvido no `document`. */
async function ouvirEsc(page: Page): Promise<() => Promise<{ sobe: number; captura: number }>> {
  await page.evaluate(() => {
    const w = window as unknown as { esc: { sobe: number; captura: number } };
    w.esc = { sobe: 0, captura: 0 };
    const conta = (campo: 'sobe' | 'captura') => (e: KeyboardEvent) => {
      if (e.key === 'Escape') w.esc[campo] += 1;
    };
    document.addEventListener('keydown', conta('sobe'));
    document.addEventListener('keydown', conta('captura'), true);
  });
  return () =>
    page.evaluate(() => (window as unknown as { esc: { sobe: number; captura: number } }).esc);
}

for (const camada of camadas) {
  test.describe(`Paleta de comandos (${camada})`, () => {
    test('teclado: abre, filtra, percorre e fecha com o foco de volta', async ({ page }) => {
      const bloco = await abrirExemplo(page, '/componentes/command', 'Com itens locais', camada);
      const gatilho = bloco.getByRole('button').first();
      await gatilho.click();
      const paleta = page.locator('dialog.eds-command[open]');
      const campo = paleta.getByRole('combobox');
      await expect(campo).toBeFocused();
      await expect(paleta.getByRole('option').first()).toHaveAttribute('aria-selected', 'true');

      await page.keyboard.type('novo');
      const achado = paleta.getByRole('option', { name: /Novo pedido/ });
      await expect(achado).toBeVisible();
      await expect(achado).toHaveAttribute('aria-selected', 'true');
      await expect(campo).toHaveAttribute(
        'aria-activedescendant',
        (await achado.getAttribute('id'))!,
      );
      await page.keyboard.press('Escape');
      await expect(paleta).toHaveCount(0);
      await expect(gatilho).toBeFocused();
    });

    test('o Esc fecha só a paleta: não chega ao painel que está por baixo', async ({ page }) => {
      const bloco = await abrirExemplo(page, '/componentes/command', 'Com itens locais', camada);
      const contagem = await ouvirEsc(page);
      await bloco.getByRole('button').first().click();
      const paleta = page.locator('dialog.eds-command[open]');
      await expect(paleta).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(paleta).toHaveCount(0);
      expect(await contagem()).toEqual({ sobe: 0, captura: 0 });
      await page.keyboard.press('Escape');
      expect(await contagem()).toEqual({ sobe: 1, captura: 1 });
    });
  });

  test(`o Esc fecha só o Modal (${camada})`, async ({ page }) => {
    const bloco = await abrirExemplo(page, '/componentes/modal', 'Confirmação', camada);
    const contagem = await ouvirEsc(page);
    await bloco.getByRole('button', { name: 'Excluir projeto' }).click();
    const dialogo = page.getByRole('dialog', { name: 'Excluir projeto?' });
    await expect(dialogo).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialogo).toBeHidden();
    expect((await contagem()).sobe).toBe(0);
  });
}
