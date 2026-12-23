import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { abrirExemplo, camadas } from '../support/docs.ts';

/**
 * Gráficos novos da 1.6.0 (docs/architecture/graficos.md), nas duas camadas: o tipo certo, a
 * tabela de dados, o teclado (uma parada de Tab, setas, Esc), o evento de seleção e o axe.
 */
const ROTA = '/componentes/graficos';

const tipos = [
  { titulo: 'Pizza', tipo: 'pie' },
  { titulo: 'Barras e linha (combinado)', tipo: 'combo' },
  { titulo: 'Dispersão e bolhas', tipo: 'scatter' },
  { titulo: 'Radar', tipo: 'radar' },
  { titulo: 'Indicador', tipo: 'gauge' },
  { titulo: 'Funil', tipo: 'funnel' },
  { titulo: 'Cascata', tipo: 'waterfall' },
  { titulo: 'Mapa de calor', tipo: 'heatmap' },
  { titulo: 'Mapa de árvore', tipo: 'treemap' },
  { titulo: 'Mapa do Brasil', tipo: 'map' },
] as const;

for (const camada of camadas) {
  test.describe(`Gráficos novos (${camada})`, () => {
    for (const { titulo, tipo } of tipos) {
      test(`${titulo}: figura, resumo, teclado e tabela`, async ({ page }) => {
        const bloco = await abrirExemplo(page, ROTA, titulo, camada);
        const figura = bloco.locator(`figure.eds-chart[data-type="${tipo}"]`);
        await expect(figura).toBeVisible();
        await expect(figura.locator('svg[role="img"]')).toHaveAttribute('aria-label', /.+/);

        // Uma só parada de Tab; a seta anuncia o valor e Esc fecha a dica.
        const area = figura.locator('.eds-chart-plot');
        await expect(area).toHaveAttribute('tabindex', '0');
        await area.focus();
        await page.keyboard.press('ArrowRight');
        await expect(figura.locator('.eds-chart-status')).not.toHaveText('');
        await page.keyboard.press('Escape');
        await expect(figura.locator('.eds-chart-tooltip:not([hidden])')).toHaveCount(0);

        // A tabela de dados existe atrás do botão.
        await figura.getByRole('button', { name: /tabela/i }).click();
        await expect(figura.locator('.eds-chart-table table')).toBeVisible();
      });
    }

    test('mapa: estado e lista se destacam juntos e a lista seleciona', async ({ page }) => {
      const bloco = await abrirExemplo(page, ROTA, 'Mapa do Brasil', camada);
      const figura = bloco.locator('figure.eds-chart');
      await expect(figura.locator('.eds-chart-region[data-i]')).toHaveCount(27);
      const linhas = figura.locator('.eds-chart-list > li');
      await expect(linhas).toHaveCount(27);
      await expect(linhas.first()).toContainText('Distrito Federal');
      await expect(linhas.last()).toContainText('Sem dado');

      const minas = linhas.filter({ hasText: 'Minas Gerais' });
      const i = (await minas.getAttribute('data-i')) ?? '';
      const area = figura.locator(`.eds-chart-region[data-i="${i}"]`);
      await minas.scrollIntoViewIfNeeded();
      await minas.hover();
      await expect(area).toHaveAttribute('data-active', '');
      await expect(figura.locator('.eds-chart-tooltip')).toContainText('Minas Gerais');
      await page.mouse.move(0, 0);
      await expect(area).not.toHaveAttribute('data-active', '');
      await area.hover();
      await expect(minas).toHaveAttribute('data-active', '');

      const detalhe = page.evaluate(
        () =>
          new Promise<unknown>((ok) => {
            document.addEventListener('eds:chart-select', (e) => ok((e as CustomEvent).detail), {
              once: true,
            });
          }),
      );
      await linhas.first().getByRole('button').click();
      expect(await detalhe).toMatchObject({ category: 'DF', series: 'Por 100 mil', value: 92.7 });
    });

    test('mapa sem rolagem horizontal a 320 px', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      await abrirExemplo(page, ROTA, 'Mapa do Brasil', camada);
      const sobra = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(sobra).toBeLessThanOrEqual(0);
    });

    test('sem rolagem horizontal a 320 px', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      await abrirExemplo(page, ROTA, 'Radar', camada);
      const largura = await page.evaluate(() => ({
        doc: document.documentElement.scrollWidth,
        vista: document.documentElement.clientWidth,
      }));
      expect(largura.doc).toBeLessThanOrEqual(largura.vista);
    });

    test('empilhado a 100%: eixo em porcentagem e seleção emite o detalhe', async ({ page }) => {
      const bloco = await abrirExemplo(page, ROTA, 'Empilhado a 100% e seleção', camada);
      const figura = bloco.locator('figure.eds-chart');
      await expect(figura).toHaveAttribute('data-selectable', '');
      await expect(figura.locator('.eds-chart-svg')).toContainText('100%');

      const detalhe = page.evaluate(
        () =>
          new Promise<unknown>((ok) => {
            document.addEventListener('eds:chart-select', (e) => ok((e as CustomEvent).detail), {
              once: true,
            });
          }),
      );
      const area = figura.locator('.eds-chart-plot');
      await area.focus();
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Enter');
      expect(await detalhe).toMatchObject({
        category: 'Jan',
        categoryIndex: 0,
        series: 'Portal',
        seriesIndex: 0,
        value: 120,
      });
    });

    test('indicador: valor em texto, faixa e meta', async ({ page }) => {
      const bloco = await abrirExemplo(page, ROTA, 'Indicador', camada);
      const figura = bloco.locator('figure.eds-chart');
      await expect(figura.locator('.eds-chart-center-value')).toHaveText('62');
      await expect(figura.locator('.eds-chart-center-label')).toHaveText('Atenção');
      await expect(figura.locator('.eds-chart-target')).toHaveCount(1);
    });

    test('cascata: sinais escritos e saldos marcados na tabela', async ({ page }) => {
      const bloco = await abrirExemplo(page, ROTA, 'Cascata', camada);
      const figura = bloco.locator('figure.eds-chart');
      await expect(
        figura.locator('.eds-chart-value-label').filter({ hasText: '+320' }),
      ).toHaveCount(1);
      await expect(
        figura.locator('.eds-chart-value-label').filter({ hasText: '−410' }),
      ).toHaveCount(1);
      await expect(figura.locator('tr[data-eds-total]')).toHaveCount(2);
    });

    test('axe nos gráficos novos', async ({ page }) => {
      await abrirExemplo(page, ROTA, 'Mapa de calor', camada);
      const r = await new AxeBuilder({ page }).include('figure.eds-chart').analyze();
      expect(r.violations).toEqual([]);
    });
  });
}
