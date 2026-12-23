import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Template Observatório regional, nas duas versões. As demonstrações vêm de `pnpm site:build`
 * (templates:vendor + templates:site).
 */
const versoes = [
  {
    nome: 'HTML',
    base: '/demos/observatorio/html/',
    tela: (t: string, busca = '') => `${t || 'index'}.html${busca}`,
  },
  {
    nome: 'React',
    base: '/demos/observatorio/react/',
    tela: (t: string, busca = '') => `#/${t}${busca}`,
  },
] as const;

const semViolacoes = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
};

for (const { nome, base, tela } of versoes) {
  test.describe(`Observatório regional (${nome})`, () => {
    test.beforeEach(async ({ request }) => {
      const resposta = await request.get(base);
      test.skip(!resposta.ok(), 'demonstração do Observatório ausente em apps/docs/dist/demos');
    });

    test('mapa: escolher um estado troca o destaque, anuncia e leva ao perfil', async ({
      page,
      browserName,
    }) => {
      // O Firefox do Playwright derruba a aba ("Page crashed") ao rodar o axe com o mapa na tela (o
      // Firefox comum não). Só o axe fica de fora nele; os passos do mapa são conferidos nos três.
      const comAxe = browserName !== 'firefox';
      await page.goto(base + tela(''));
      const mapa = page.locator('figure.eds-chart[data-type="map"]');
      await expect(mapa.locator('.eds-chart-list li')).toHaveCount(27);

      await mapa.locator('.eds-chart-list button', { hasText: 'Paraná' }).click();
      const destaque = page.getByRole('region', { name: 'Paraná', exact: true });
      await expect(destaque).toBeVisible();
      await expect(page.getByLabel('Estado em destaque')).toHaveValue('PR');
      await expect(destaque.getByRole('status')).toContainText('Em destaque: Paraná');
      await expect(page).toHaveURL(/uf=PR/);
      if (comAxe) await semViolacoes(page);

      await destaque.getByRole('link', { name: 'Ver perfil completo' }).click();
      await expect(page.getByRole('heading', { level: 1, name: 'Paraná' })).toBeVisible();
      if (comAxe) await semViolacoes(page);
    });

    test('mapa: o indicador escolhido muda o título e o endereço', async ({ page }) => {
      await page.goto(base + tela(''));
      await page.getByLabel('Indicador', { exact: true }).selectOption('desocupacao');
      await page.getByLabel('Ano', { exact: true }).selectOption('2023');
      await expect(page.locator('figure.eds-chart[data-type="map"]')).toContainText(
        'Desocupação por estado, 2023',
      );
      await expect(page).toHaveURL(/indicador=desocupacao&ano=2023/);
      await expect(page.getByText('o menor valor é o melhor resultado')).toBeVisible();
    });

    test('perfil: sigla inexistente explica e oferece a volta', async ({ page }) => {
      await page.goto(base + tela('estado', '?uf=XX'));
      await expect(page.getByRole('heading', { name: 'Estado não encontrado' })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Voltar ao panorama' })).toBeVisible();
    });

    test('comparar: tirar todos os estados mostra o aviso', async ({ page }) => {
      await page.goto(base + tela('comparar', '?ufs=SP'));
      await expect(page.locator('figure.eds-chart[data-type="line"]')).toBeVisible();
      await page.getByRole('button', { name: 'Remover São Paulo' }).click();
      await expect(page.getByRole('heading', { name: 'Nenhum estado escolhido' })).toBeVisible();
    });

    test('dados: a busca filtra e a região continua mesclada', async ({ page }) => {
      await page.goto(base + tela('dados'));
      await page.getByRole('searchbox', { name: 'Buscar estado ou região' }).fill('centro-oeste');
      const linhas = page.locator('tbody tr:visible');
      await expect(linhas).toHaveCount(4);
      await expect(linhas.first().locator('td').first()).toHaveAttribute('rowspan', '4');
      await semViolacoes(page);
    });

    test('320 px: nenhuma tela rola na horizontal', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      for (const t of ['', 'estado', 'comparar', 'dados', 'metodologia']) {
        await page.goto(base + tela(t));
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        const sobra = await page.locator('main').evaluate((m) => m.scrollWidth - m.clientWidth);
        expect(sobra, t || 'panorama').toBeLessThanOrEqual(0);
      }
    });
  });
}
