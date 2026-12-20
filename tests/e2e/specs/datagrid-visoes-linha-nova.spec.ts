import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { abrirExemplo, camadas } from '../support/docs.ts';

/**
 * DataGrid: seleção por intervalo, linha nova e visões salvas (docs/architecture/datagrid.md,
 * seção 11), e visões da Table avançada. Escrito e não executado nesta rodada.
 */
const ROTA = '/componentes/datagrid';

for (const camada of camadas) {
  test.describe(`DataGrid, intervalo (${camada})`, () => {
    test('Shift+clique marca o intervalo e Shift+Seta estende uma linha', async ({ page }) => {
      const bloco = await abrirExemplo(page, ROTA, 'Seleção por intervalo', camada);
      const caixa = (n: number) =>
        bloco.locator(`.eds-datagrid-body [data-index="${n}"] input.eds-checkbox`);
      await caixa(0).click();
      await caixa(3).click({ modifiers: ['Shift'] });
      await expect(bloco.locator('.eds-datagrid-body [aria-selected="true"]')).toHaveCount(4);
      await bloco.locator('.eds-datagrid-body [data-index="3"] [data-col="1"]').focus();
      await page.keyboard.press('Shift+ArrowDown');
      await expect(bloco.locator('.eds-datagrid-body [aria-selected="true"]')).toHaveCount(5);
      // O Shift é solto entre um toque e outro: ainda assim a seta contrária encolhe.
      await page.keyboard.press('Shift+ArrowUp');
      await expect(bloco.locator('.eds-datagrid-body [aria-selected="true"]')).toHaveCount(4);
    });
  });

  test.describe(`DataGrid, linha nova (${camada})`, () => {
    test('abre fixa no topo, valida com erro visível e devolve o foco ao cancelar', async ({
      page,
    }) => {
      const bloco = await abrirExemplo(page, ROTA, 'Linha nova', camada);
      const botao = bloco.getByRole('button', { name: 'Nova linha' });
      await botao.click();
      const linha = bloco.locator('.eds-datagrid-add-row');
      await expect(linha).toBeVisible();
      await expect(linha.locator('input').first()).toBeFocused();
      // Valor que não é número: erro visível por campo, a linha continua aberta.
      await linha.getByLabel('Total').fill('abc');
      await page.keyboard.press('Enter');
      await expect(
        bloco.locator('.eds-datagrid-edit p.eds-error, .eds-datagrid-edit ul'),
      ).toBeVisible();
      await expect(linha).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(linha).toHaveCount(0);
      await expect(botao).toBeFocused();
    });

    test('inclui a linha e anuncia', async ({ page }) => {
      const bloco = await abrirExemplo(page, ROTA, 'Linha nova', camada);
      await bloco.getByRole('button', { name: 'Nova linha' }).click();
      await page.keyboard.type('Fulana Exemplo');
      await page.keyboard.press('Enter');
      await expect(bloco.locator('.eds-datagrid-add-row')).toHaveCount(0);
      await expect(bloco.locator('[role="status"]')).toContainText('Linha incluída');
    });
  });

  test.describe(`DataGrid, visões (${camada})`, () => {
    test('salva, aplica, renomeia e exclui, com a atual marcada', async ({ page }) => {
      const bloco = await abrirExemplo(page, ROTA, 'Visões salvas', camada);
      await page.evaluate(() => localStorage.clear());
      await bloco.getByRole('button', { name: /^Visões/ }).click();
      await bloco.getByRole('button', { name: 'Salvar visão atual…' }).click();
      // Nome vazio: erro visível e ligado ao campo.
      await bloco.getByRole('button', { name: 'Salvar', exact: true }).click();
      await expect(bloco.getByRole('alert')).toContainText('Informe um nome.');
      await bloco.getByLabel('Nome da visão').fill('Minha visão');
      await bloco.getByRole('button', { name: 'Salvar', exact: true }).click();
      await expect(bloco.locator('[data-view="Minha visão"]')).toHaveAttribute(
        'aria-current',
        'true',
      );
      await expect(bloco.getByRole('button', { name: 'Visão: Minha visão' })).toBeVisible();
      await bloco.getByRole('button', { name: 'Excluir Minha visão' }).click();
      await bloco.getByRole('button', { name: 'Excluir', exact: true }).click();
      await expect(bloco.locator('[data-view="Minha visão"]')).toHaveCount(0);
    });

    test('painel de visões sem violações de acessibilidade', async ({ page }) => {
      const bloco = await abrirExemplo(page, ROTA, 'Visões salvas', camada);
      await bloco.getByRole('button', { name: /^Visões/ }).click();
      const resultado = await new AxeBuilder({ page }).include('.eds-datagrid-views').analyze();
      expect(resultado.violations).toEqual([]);
    });
  });
}

test.describe('Table avançada, visões', () => {
  test('salva a busca, volta ao padrão e aplica a visão', async ({ page }) => {
    const bloco = await abrirExemplo(
      page,
      '/componentes/table-avancada',
      'Guardar e voltar a uma combinação',
      'html',
    );
    await page.evaluate(() => localStorage.clear());
    await bloco.getByRole('searchbox', { name: 'Buscar contrato' }).fill('transportes');
    await bloco.getByRole('button', { name: /^Visões/ }).click();
    await bloco.getByRole('button', { name: 'Salvar visão atual…' }).click();
    await bloco.getByLabel('Nome da visão').fill('Só transportes');
    await bloco.getByRole('button', { name: 'Salvar', exact: true }).click();
    await expect(bloco.getByRole('button', { name: 'Visão: Só transportes' })).toBeVisible();
    await bloco.getByRole('button', { name: 'Voltar ao padrão' }).click();
    await expect(bloco.getByRole('button', { name: 'Visões', exact: true })).toBeVisible();
    await bloco.getByRole('button', { name: 'Visões', exact: true }).click();
    await bloco.locator('[data-view="Só transportes"]').click();
    await expect(bloco.getByRole('searchbox', { name: 'Buscar contrato' })).toHaveValue(
      'transportes',
    );
  });
});
