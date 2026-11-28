import { expect, test } from '@playwright/test';
import { abrirExemplo, camadas, focoPresoEm } from '../support/docs.ts';

for (const camada of camadas) {
  test.describe(`Drawer (${camada})`, () => {
    test('abre com foco no primeiro campo, prende o Tab, fecha com Esc e devolve o foco', async ({
      page,
    }) => {
      const bloco = await abrirExemplo(
        page,
        '/componentes/drawer',
        'Filtros (borda final)',
        camada,
      );
      const gatilho = bloco.getByRole('button', { name: 'Filtros' });
      await gatilho.click();

      const gaveta = page.getByRole('dialog', { name: 'Filtros' });
      await expect(gaveta).toBeVisible();
      await expect(gaveta.getByLabel('Buscar')).toBeFocused();

      for (let i = 0; i < 12; i += 1) {
        await page.keyboard.press('Tab');
        expect(await focoPresoEm(page, 'dialog')).toBe(true);
      }

      await page.keyboard.press('Escape');
      await expect(gaveta).toBeHidden();
      await expect(gatilho).toBeFocused();
    });

    test('clicar no fundo fecha a gaveta', async ({ page }) => {
      const bloco = await abrirExemplo(
        page,
        '/componentes/drawer',
        'Filtros (borda final)',
        camada,
      );
      await bloco.getByRole('button', { name: 'Filtros' }).click();
      const gaveta = page.getByRole('dialog', { name: 'Filtros' });
      await expect(gaveta).toBeVisible();
      // A gaveta ocupa a borda final: o canto inicial da janela é o backdrop.
      await page.mouse.click(4, 400);
      await expect(gaveta).toBeHidden();
    });
  });

  test.describe(`Dropdown (${camada})`, () => {
    test('abre pelo gatilho, navega por Tab, fecha com Esc e devolve o foco', async ({ page }) => {
      const bloco = await abrirExemplo(page, '/componentes/dropdown', 'Menu de ações', camada);
      const gatilho = bloco.getByRole('button', { name: 'Ações do pedido' });
      await gatilho.click();

      const editar = page.getByRole('button', { name: 'Editar pedido' });
      const exportar = page.getByRole('button', { name: 'Exportar PDF' });
      await expect(editar).toBeVisible();

      // Padrão disclosure: os itens são botões alcançáveis por Tab.
      await page.keyboard.press('Tab');
      await expect(editar).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(exportar).toBeFocused();

      await page.keyboard.press('Escape');
      await expect(editar).toBeHidden();
      await expect(gatilho).toBeFocused();
    });

    test('escolher um item fecha o menu e clicar fora também', async ({ page }) => {
      const bloco = await abrirExemplo(page, '/componentes/dropdown', 'Menu de ações', camada);
      const gatilho = bloco.getByRole('button', { name: 'Ações do pedido' });
      const editar = page.getByRole('button', { name: 'Editar pedido' });

      await gatilho.click();
      await editar.click();
      await expect(editar).toBeHidden();

      await gatilho.click();
      await expect(editar).toBeVisible();
      await page.getByRole('heading', { level: 1 }).click();
      await expect(editar).toBeHidden();
    });

    test('modo menu: abre no primeiro item, setas, digitação, marcar sem fechar, Esc e Tab', async ({
      page,
    }) => {
      const bloco = await abrirExemplo(page, '/componentes/dropdown', 'Modo menu', camada);
      const gatilho = bloco.getByRole('button', { name: 'Exibir' });
      await expect(gatilho).toHaveAttribute('aria-haspopup', 'menu');

      await gatilho.click();
      const menu = bloco.getByRole('menu');
      await expect(menu).toBeVisible();
      const nome = bloco.getByRole('menuitemradio', { name: 'Nome' });
      await expect(nome).toBeFocused();

      await page.keyboard.press('ArrowDown');
      await expect(bloco.getByRole('menuitemradio', { name: 'Data' })).toBeFocused();
      await page.keyboard.press('End');
      await expect(bloco.getByRole('menuitem', { name: 'Restaurar padrão' })).toBeFocused();
      await page.keyboard.press('ArrowDown');
      await expect(nome).toBeFocused();
      await page.keyboard.press('ArrowUp');
      await expect(bloco.getByRole('menuitem', { name: 'Restaurar padrão' })).toBeFocused();

      // Item desabilitado continua focável por seta; digitar acha pelo começo do texto.
      await page.keyboard.press('ArrowUp');
      await expect(bloco.getByRole('menuitem', { name: /Exportar/ })).toBeFocused();
      await page.keyboard.press('Home');
      await page.keyboard.type('mostrar c');
      await expect(
        bloco.getByRole('menuitemcheckbox', { name: 'Mostrar cancelados' }),
      ).toBeFocused();

      // Marcar não fecha o menu; rádio troca a escolha no grupo.
      await page.keyboard.press('Enter');
      await expect(menu).toBeVisible();
      await expect(
        bloco.getByRole('menuitemcheckbox', { name: 'Mostrar cancelados' }),
      ).toHaveAttribute('aria-checked', 'true');
      await bloco.getByRole('menuitemradio', { name: 'Valor' }).click();
      await expect(bloco.getByRole('menuitemradio', { name: 'Valor' })).toHaveAttribute(
        'aria-checked',
        'true',
      );
      await expect(nome).toHaveAttribute('aria-checked', 'false');
      await expect(menu).toBeVisible();

      await page.keyboard.press('Escape');
      await expect(menu).toBeHidden();
      await expect(gatilho).toBeFocused();

      // Seta para cima no gatilho abre no último item; Tab fecha.
      await page.keyboard.press('ArrowUp');
      await expect(bloco.getByRole('menuitem', { name: 'Restaurar padrão' })).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(menu).toBeHidden();
    });

    test('item indisponível fica com aria-disabled', async ({ page }) => {
      const bloco = await abrirExemplo(page, '/componentes/dropdown', 'Menu de ações', camada);
      await bloco.getByRole('button', { name: 'Ações do pedido' }).click();
      await expect(page.getByRole('button', { name: /Duplicar/ })).toHaveAttribute(
        'aria-disabled',
        'true',
      );
    });
  });
}
