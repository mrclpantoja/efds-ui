import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { abrirExemplo, camadas, exemplo } from '../support/docs.ts';

/**
 * DataGrid: seleção entre páginas, ações em lote e edição por linha (docs/architecture/datagrid.md,
 * seção 10). O lote só tem exemplo React (precisa da fonte remota simulada).
 */
const ROTA = '/componentes/datagrid';
const LINHA = 'Edição por linha';
const LOTE = 'Seleção entre páginas e ações em lote';
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function auditar(page: Page, estado: string): Promise<void> {
  const resultado = await new AxeBuilder({ page })
    .withTags(TAGS)
    .include('.eds-datagrid')
    .analyze();
  const achados = resultado.violations.map((v) => ({
    regra: v.id,
    alvos: v.nodes.map((n) => n.target.join(' ')),
  }));
  expect(achados, `violações em "${estado}"`).toEqual([]);
}

for (const camada of camadas) {
  test.describe(`DataGrid edição por linha (${camada})`, () => {
    test('abre todos os campos, Esc descarta e Enter grava', async ({ page }) => {
      const bloco = await abrirExemplo(page, ROTA, LINHA, camada);
      const celula = bloco.locator('[data-index="0"] [data-col="1"]');
      const original = (await celula.textContent()) ?? '';
      await celula.focus();
      await page.keyboard.press('Enter');
      const campos = bloco.locator('[data-index="0"] .eds-datagrid-editor');
      await expect(campos).toHaveCount(camada === 'html' ? 2 : 3);
      await expect(campos.first()).toBeFocused();
      await campos.first().fill('Nome Fictício');
      await page.keyboard.press('Escape');
      await expect(celula).toHaveText(original);
      await expect(celula).toBeFocused();

      await page.keyboard.press('F2');
      await campos.first().fill('Nome Fictício');
      await page.keyboard.press('Enter');
      await expect(bloco.locator('.eds-datagrid-edit')).toBeHidden();
      await expect(celula).toHaveText('Nome Fictício');
      await expect(celula).toBeFocused();
    });

    test('Tab percorre os campos e chega a Salvar', async ({ page, browserName }) => {
      test.skip(browserName === 'webkit', 'Tab em botões depende de preferência do sistema');
      const bloco = await abrirExemplo(page, ROTA, LINHA, camada);
      await bloco.locator('[data-index="0"] [data-col="1"]').focus();
      await page.keyboard.press('Enter');
      const total = await bloco.locator('.eds-datagrid-editor').count();
      for (let i = 0; i < total; i++) {
        await expect(bloco.locator('.eds-datagrid-editor').nth(i)).toBeFocused();
        await page.keyboard.press('Tab');
      }
      await expect(bloco.getByRole('button', { name: 'Salvar' })).toBeFocused();
    });
  });
}

test('erro local e recusa do servidor aparecem por campo, sem perder o digitado', async ({
  page,
}) => {
  const bloco = await abrirExemplo(page, ROTA, LINHA, 'react');
  await bloco.locator('[data-index="0"] [data-col="1"]').focus();
  await page.keyboard.press('Enter');
  const cidade = bloco.getByRole('textbox', { name: 'Editar Cidade' });
  const total = bloco.getByRole('textbox', { name: 'Editar Total' });
  await total.fill('-5');
  await page.keyboard.press('Enter');
  const erros = bloco.locator('.eds-datagrid-edit-error');
  await expect(erros).toHaveText([/^Total: Informe um valor igual ou maior que zero\./]);
  await expect(total).toBeFocused();
  await expect(total).toHaveAttribute('aria-invalid', 'true');

  await total.fill('10');
  await cidade.fill('Atlântida');
  await page.keyboard.press('Enter');
  await expect(erros).toHaveText([/^Cidade: Cidade não encontrada no cadastro\./]);
  await expect(cidade).toHaveValue('Atlântida');
  await expect(total).toHaveValue('10');
  await erros.first().click();
  await expect(cidade).toBeFocused();

  await cidade.fill('Pelotas');
  await page.keyboard.press('Enter');
  await expect(bloco.locator('.eds-datagrid-edit')).toBeHidden();
  await expect(bloco.locator('[data-index="0"] [data-col="2"]')).toHaveText('Pelotas');
});

test('selecionar todos os resultados, exceção e busca que limpa', async ({ page }) => {
  const bloco = await abrirExemplo(page, ROTA, LOTE, 'react');
  const barra = bloco.locator('.eds-datagrid-bulk');
  await expect(bloco.locator('[data-index="0"] .eds-checkbox')).toBeVisible();
  await expect(barra).toBeHidden();
  await bloco.locator('[data-eds-select-all]').check();
  await barra.getByRole('button', { name: 'Selecionar todas as 5.000' }).click();
  await expect(barra.locator('.eds-table-bulk-count')).toHaveText(
    'Todas as 5.000 linhas selecionadas.',
  );

  // O foco não cai numa ação do app (um Enter repetido a executaria em tudo).
  await expect(barra.getByRole('button', { name: 'Limpar seleção' })).toBeFocused();

  await bloco.locator('[data-index="0"] .eds-checkbox').uncheck();
  await expect(barra.locator('.eds-table-bulk-count')).toHaveText(
    '4.999 de 5.000 linhas selecionadas.',
  );

  await bloco.getByRole('searchbox').fill('Ana');
  await expect(barra).toBeHidden();
  await expect(bloco.locator('.eds-datagrid-count').first()).toContainText(
    'Seleção limpa: a consulta mudou.',
  );
});

test('ação em lote: desistir mantém a seleção, concluir limpa', async ({ page }) => {
  const bloco = await abrirExemplo(page, ROTA, LOTE, 'react');
  const barra = bloco.locator('.eds-datagrid-bulk');
  await bloco.locator('[data-index="1"] .eds-checkbox').check();
  await barra.getByRole('button', { name: 'Cancelar pedidos' }).click();
  const dialogo = page.getByRole('alertdialog').or(page.getByRole('dialog', { name: /Cancelar/ }));
  await dialogo.getByRole('button', { name: 'Cancelar', exact: true }).click();
  await expect(barra).toBeVisible();
  await barra.getByRole('button', { name: 'Arquivar' }).click();
  await expect(barra).toHaveAttribute('aria-busy', 'true');
  await expect(barra).toBeHidden();
  await expect(bloco.getByText(/arquivar: 1 pedido/)).toBeVisible();
});

for (const modo of ['light', 'dark'] as const) {
  test(`axe: edição com erro e barra de lote (${modo})`, async ({ page, browserName }) => {
    test.skip(modo === 'dark' && browserName !== 'chromium', 'modo escuro: só no chromium');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const linha = await abrirExemplo(page, ROTA, LINHA, 'react');
    // Mesma página: abrir de novo recarregaria e voltaria o outro exemplo à aba HTML.
    const lote = exemplo(page, LOTE).locator('.docs-preview:visible');
    await page.evaluate(
      (m) => document.documentElement.setAttribute('data-mode', m),
      modo as string,
    );
    await lote.locator('[data-index="1"] .eds-checkbox').check();
    await linha.locator('[data-index="0"] [data-col="1"]').focus();
    await page.keyboard.press('Enter');
    await linha.getByRole('textbox', { name: 'Editar Total' }).fill('-5');
    await page.keyboard.press('Enter');
    await expect(linha.locator('.eds-datagrid-edit-error')).toHaveCount(1);
    await auditar(page, 'edição com erro e lote');
  });
}

test('a 320 px as barras quebram linha sem rolagem horizontal', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const bloco = await abrirExemplo(page, ROTA, LINHA, 'react');
  await bloco.locator('[data-index="0"] [data-col="1"]').focus();
  await page.keyboard.press('Enter');
  await expect(bloco.getByRole('button', { name: 'Salvar' })).toBeInViewport();
  // Com erro na barra, sobram ao menos o cabeçalho e duas linhas visíveis.
  await bloco.getByRole('textbox', { name: 'Editar Total' }).fill('-5');
  await page.keyboard.press('Enter');
  await expect(bloco.locator('.eds-datagrid-edit-error')).toBeVisible();
  const alturas = await bloco
    .locator('.eds-datagrid')
    .evaluate((el) => [
      el.querySelector('.eds-datagrid-viewport')?.clientHeight ?? 0,
      el.querySelector('.eds-datagrid-row')?.clientHeight ?? 0,
    ]);
  expect(alturas[0]).toBeGreaterThanOrEqual((alturas[1] ?? 0) * 3);
  const barra = await bloco
    .locator('.eds-datagrid-edit')
    .evaluate((el) => [el.scrollWidth, el.clientWidth]);
  expect(barra[0]).toBeLessThanOrEqual(barra[1] ?? 0);
  const pagina = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);
  expect(pagina[0]).toBeLessThanOrEqual(pagina[1] ?? 0);
});
