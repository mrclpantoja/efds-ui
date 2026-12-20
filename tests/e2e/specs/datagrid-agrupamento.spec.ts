import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { abrirExemplo, camadas } from '../support/docs.ts';

/**
 * DataGrid: agrupamento, totais e filtro com operadores (docs/architecture/datagrid.md), nas duas
 * camadas: exemplo HTML (6 pedidos) e exemplo React (2.000 pedidos).
 */
const ROTA = '/componentes/datagrid';
const TITULO = 'Agrupamento e totais';

for (const camada of camadas) {
  test.describe(`DataGrid agrupado (${camada})`, () => {
    test('contagem só de linhas de dados, tab stop inicial no corpo e foco ao alternar', async ({
      page,
    }) => {
      const bloco = await abrirExemplo(page, ROTA, TITULO, camada);
      const contagem = bloco.locator('.eds-datagrid-count:not(.eds-datagrid-position)');
      await expect(contagem).toHaveText(camada === 'html' ? '6 linhas.' : '2.000 linhas.');

      // Um só tab stop, na primeira linha do corpo (a primeira linha de grupo), nunca na de total.
      await expect(bloco.locator('[tabindex="0"]')).toHaveCount(1);
      await expect(
        bloco.locator('.eds-datagrid-body [role="row"]').first().locator('[tabindex="0"]'),
      ).toHaveCount(1);
      await expect(bloco.locator('.eds-datagrid-foot [tabindex="0"]')).toHaveCount(0);

      // Enter na linha de grupo fecha o grupo e o foco continua na mesma célula.
      const grupo = bloco.locator('.eds-datagrid-group').first();
      const celula = grupo.locator('[data-col="0"]');
      await celula.focus();
      await page.keyboard.press('Enter');
      await expect(grupo).toHaveAttribute('aria-expanded', 'false');
      await expect(celula).toBeFocused();
      await page.keyboard.press('Space');
      await expect(grupo).toHaveAttribute('aria-expanded', 'true');
      await expect(celula).toBeFocused();
      await expect(contagem).toHaveText(camada === 'html' ? '6 linhas.' : '2.000 linhas.');
    });

    test('o rótulo do grupo cobre as células vazias e não fica cortado', async ({ page }) => {
      const bloco = await abrirExemplo(page, ROTA, TITULO, camada);
      const rotulo = bloco.locator('.eds-datagrid-group-label').first();
      // Pedido (a primeira) tem subtotal; o rótulo cobre as vazias até a próxima com subtotal.
      const cobertas = camada === 'html' ? 2 : 3;
      await expect(rotulo).toHaveCSS('grid-column-end', `span ${cobertas + 1}`);
      await expect(
        bloco.locator('.eds-datagrid-group').first().locator('[data-covered]'),
      ).toHaveCount(cobertas);
      const nome = rotulo.locator('.eds-datagrid-group-name');
      const cortado = await nome.evaluate((el) => el.scrollWidth > el.clientWidth);
      expect(cortado).toBe(false);
    });

    test('filtro de coluna numérica com "maior que" aplica e mostra o chip', async ({ page }) => {
      const bloco = await abrirExemplo(page, ROTA, TITULO, camada);
      // Focar antes: no exemplo React a coluna Total fica à direita e o foco rola a grade; sem isso o
      // botão se move entre o mouse descer e subir e o clique cai na grade.
      const botao = bloco.getByRole('button', { name: 'Filtrar Total' });
      await botao.focus();
      await botao.click();
      const popover = bloco.locator('.eds-datagrid-pop');
      await expect(popover).toBeVisible();
      await popover.getByLabel('Operador').selectOption({ label: 'maior que' });
      await popover.getByLabel('Valor', { exact: true }).fill('1000');
      await popover.getByRole('button', { name: 'Aplicar' }).click();
      await expect(popover).toBeHidden();
      await expect(bloco.locator('.eds-datagrid-filters .eds-chip')).toHaveText(
        /Total: maior que 1000/,
      );
      await expect(
        bloco.getByRole('button', { name: /^Filtrar Total\. Ativo: maior que 1000/ }),
      ).toBeFocused();
    });
  });
}

/**
 * axe-core nos estados que a rota carregada não mostra: grupos com subtotais e total, popover de
 * filtro aberto (duas condições, com erro), chips dos filtros ativos e popover "Agrupar", em claro e
 * escuro (a pasta `a11y.spec.ts` só analisa a página ao carregar).
 */
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

for (const camada of camadas) {
  for (const modo of ['light', 'dark'] as const) {
    test(`axe: grupos, popovers e chips (${camada}, ${modo})`, async ({ page, browserName }) => {
      test.skip(modo === 'dark' && browserName !== 'chromium', 'modo escuro: só no chromium');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const bloco = await abrirExemplo(page, ROTA, TITULO, camada);
      await page.evaluate(
        (m) => document.documentElement.setAttribute('data-mode', m),
        modo as string,
      );
      // Só a grade do exemplo: as outras da página já passam pelo a11y.spec.ts, e quatro análises de
      // todas elas estouravam o tempo do teste.
      const grade = bloco.locator('.eds-datagrid');
      await expect(grade).toHaveCount(1);
      await grade.evaluate((el) => el.setAttribute('data-auditada', ''));
      const auditar = async (estado: string): Promise<void> => {
        const resultado = await new AxeBuilder({ page })
          .withTags(TAGS)
          .include('[data-auditada]')
          .analyze();
        const achados = resultado.violations.map((v) => ({
          estado,
          regra: v.id,
          alvos: v.nodes.map((n) => n.target.join(' ')),
        }));
        expect(achados, `violações em "${estado}"`).toEqual([]);
      };

      await auditar('grupos, subtotais e total');

      // Filtro com duas condições e erro visível (a segunda sem valor).
      const botao = bloco.getByRole('button', { name: 'Filtrar Total' });
      await botao.focus();
      await botao.click();
      const popover = bloco.locator('.eds-datagrid-pop');
      await popover.getByLabel('Operador').first().selectOption({ label: 'maior que' });
      await popover.getByLabel('Valor', { exact: true }).fill('100');
      await popover.getByRole('button', { name: 'Adicionar condição' }).click();
      await popover.getByRole('button', { name: 'Aplicar' }).click();
      await expect(popover.locator('p.eds-error')).toHaveCount(1);
      await expect(popover.locator('[aria-invalid="true"]')).toBeFocused();
      await auditar('popover de filtro com erro');

      // Remove a segunda condição, aplica: chip e botão de filtro ativo.
      await popover.getByRole('button', { name: 'Remover condição 2' }).click();
      await expect(popover.getByRole('button', { name: 'Adicionar condição' })).toBeFocused();
      await popover.getByRole('button', { name: 'Aplicar' }).click();
      await expect(bloco.locator('.eds-datagrid-filters .eds-chip')).toHaveCount(1);
      await auditar('chips de filtros ativos');

      // Popover Agrupar.
      const agrupar = bloco.getByRole('button', { name: 'Agrupar', exact: true });
      await agrupar.click();
      await expect(bloco.locator('.eds-datagrid-pop')).toBeVisible();
      await auditar('popover Agrupar');
      await page.keyboard.press('Escape');
      await expect(agrupar).toBeFocused();
    });
  }
}

test('a 320 px o popover de filtro com duas condições e erro cabe na janela, sem rolagem horizontal da página', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const bloco = await abrirExemplo(page, ROTA, TITULO, 'html');
  const botao = bloco.getByRole('button', { name: 'Filtrar Total' });
  await botao.focus();
  await botao.click();
  const popover = bloco.locator('.eds-datagrid-pop');
  await popover.getByLabel('Operador').first().selectOption({ label: 'entre' });
  await popover.getByRole('button', { name: 'Adicionar condição' }).click();
  await popover.getByRole('button', { name: 'Aplicar' }).click();
  await expect(popover.locator('p.eds-error').first()).toBeVisible();
  const caixa = await popover.boundingBox();
  expect(caixa).not.toBeNull();
  expect(caixa?.x ?? -1).toBeGreaterThanOrEqual(0);
  expect((caixa?.x ?? 0) + (caixa?.width ?? 0)).toBeLessThanOrEqual(320);
  const pagina = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);
  expect(pagina[0]).toBeLessThanOrEqual(pagina[1] ?? 0);
  // O popover não rola na horizontal: o conteúdo cabe na largura dele.
  const interna = await popover.evaluate((el) => [el.scrollWidth, el.clientWidth]);
  expect(interna[0]).toBeLessThanOrEqual(interna[1] ?? 0);
});
