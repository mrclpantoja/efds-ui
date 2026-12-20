import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

/**
 * Regressões que só aparecem com layout e ponteiro de verdade (o jsdom não calcula nem um nem
 * outro). Página mínima com os arquivos gerados para quem não usa build.
 */
const PACOTES = join(import.meta.dirname, '..', '..', '..', 'packages');

async function pagina(page: Page, html: string, scripts: string[]): Promise<void> {
  await page.setContent(`<!doctype html><html lang="pt-BR"><body>${html}</body></html>`);
  await page.addStyleTag({ path: join(PACOTES, 'core', 'dist', 'index.css') });
  for (const script of scripts) await page.addScriptTag({ path: join(PACOTES, script) });
}

for (const tipo of ['heatmap', 'treemap'] as const) {
  test(`${tipo}: o mouse que anda entre apertar e soltar ainda seleciona a célula`, async ({
    page,
  }) => {
    await pagina(page, '<div id="g" style="inline-size: 600px"></div><output id="s"></output>', [
      'charts/dist/eds-charts.js',
    ]);
    await page.evaluate((type) => {
      const alvo = document.getElementById('g') as HTMLElement;
      alvo.addEventListener('eds:chart-select', (e) => {
        const d = (e as CustomEvent<{ category: string; value: number }>).detail;
        (document.getElementById('s') as HTMLElement).textContent += `${d.category}=${d.value};`;
      });
      const api = (window as unknown as { EDSCharts: { createChart: (...a: unknown[]) => void } })
        .EDSCharts;
      api.createChart(alvo, {
        type,
        title: 'Teste',
        selectable: true,
        data: { categories: ['Jan', 'Fev', 'Mar'], series: [{ name: 'A', values: [10, 20, 30] }] },
      });
    }, tipo);
    const celula = page.locator('svg.eds-chart-svg [data-i="1"][data-s="0"]').first();
    const caixa = await celula.boundingBox();
    if (!caixa) throw new Error('célula sem caixa');
    const x = caixa.x + caixa.width / 2;
    const y = caixa.y + caixa.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 2, y + 1, { steps: 3 });
    await page.mouse.up();
    await expect(page.locator('#s')).toHaveText('Fev=20;');
  });
}

test('DataGrid: estreitar uma coluna larga não deixa área vazia', async ({ page }) => {
  await pagina(page, '<div id="g" style="inline-size: 900px"></div>', [
    'datagrid/dist/eds-datagrid.js',
  ]);
  await page.evaluate(() => {
    const columns = Array.from({ length: 60 }, (_, i) => ({
      key: `c${i}`,
      label: `Coluna ${i}`,
      width: i === 0 ? 1400 : 120,
    }));
    const data = Array.from({ length: 20 }, (_, r) =>
      Object.fromEntries([['id', r + 1], ...columns.map((c, i) => [c.key, `${r}-${i}`])]),
    );
    const api = (
      window as unknown as { EDSDataGrid: { createDataGrid: (...a: unknown[]) => unknown } }
    ).EDSDataGrid;
    api.createDataGrid(document.getElementById('g'), {
      label: 'Teste',
      columns,
      data,
      rowId: 'id',
      height: 300,
    });
  });
  const titulo = page.getByRole('columnheader', { name: 'Coluna 0' });
  await titulo.focus();
  for (let i = 0; i < 25; i++) await page.keyboard.press('Alt+Shift+ArrowLeft');
  // A última coluna desenhada passa da borda direita da área visível.
  await expect
    .poll(() =>
      page.evaluate(() => {
        const area = document.querySelector('.eds-datagrid-viewport') as HTMLElement;
        const celulas = [
          ...document.querySelectorAll('.eds-datagrid-body [data-index="0"] [role="gridcell"]'),
        ];
        const fim = Math.max(...celulas.map((c) => c.getBoundingClientRect().right));
        return fim >= area.getBoundingClientRect().left + area.clientWidth;
      }),
    )
    .toBe(true);
  const largura = (await titulo.boundingBox())?.width ?? 1400;
  expect(largura).toBeLessThan(700);
});

test('carrossel: escolhido enquanto oculto, aparece no item certo', async ({ page }) => {
  const itens = [1, 2, 3, 4]
    .map((n) => `<li class="eds-carousel-slide"><p>Item ${n}</p></li>`)
    .join('');
  await pagina(
    page,
    `<div id="aba" hidden><section class="eds-carousel" id="c" data-eds-carousel aria-label="Obras">
      <ul class="eds-carousel-track">${itens}</ul></section></div>`,
    ['behavior/dist/eds-behavior.js'],
  );
  await page.evaluate(() => {
    const eds = (
      window as unknown as {
        EDS: { init: (r: Document) => void; carousel: (el: Element) => { goTo(i: number): void } };
      }
    ).EDS;
    const el = document.getElementById('c') as HTMLElement;
    if (!el.hasAttribute('data-ready')) eds.init(document);
    eds.carousel(el).goTo(2);
    (document.getElementById('aba') as HTMLElement).hidden = false;
  });
  await expect(page.getByText('Item 3')).toBeInViewport({ ratio: 1 });
  await expect
    .poll(() =>
      page.evaluate(() => {
        const faixa = document.querySelector('.eds-carousel-track') as HTMLElement;
        const item = faixa.children[2] as HTMLElement;
        return Math.abs(item.getBoundingClientRect().left - faixa.getBoundingClientRect().left);
      }),
    )
    .toBeLessThan(2);
});
