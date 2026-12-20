import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { abrir, abrirExemplo, camadas } from '../support/docs.ts';

/**
 * DataGrid grande: altura de linha variável e colunas virtuais (docs/architecture/datagrid.md,
 * seções 11.4 e 11.5).
 */
const ROTA = '/componentes/datagrid';

for (const camada of camadas) {
  test.describe(`DataGrid, altura variável (${camada})`, () => {
    test('as linhas têm alturas diferentes e as posições acompanham a medida', async ({ page }) => {
      const bloco = await abrirExemplo(page, ROTA, 'Altura de linha variável', camada);
      await expect(bloco.locator('.eds-datagrid[data-row-height="auto"]')).toBeVisible();
      // Sem `evaluateAll`: o Firefox do Playwright derruba a aba ("Page crashed").
      await expect(bloco.locator('.eds-datagrid-body > .eds-datagrid-row').nth(1)).toBeAttached();
      const alturas = await bloco.evaluate((el) =>
        [...el.querySelectorAll('.eds-datagrid-body > .eds-datagrid-row')].map((l) =>
          Math.round(l.getBoundingClientRect().height),
        ),
      );
      expect(new Set(alturas).size).toBeGreaterThan(1);
      // Uma linha começa onde a anterior termina.
      const colados = await bloco.evaluate((el) =>
        [...el.querySelectorAll('.eds-datagrid-body > .eds-datagrid-row')]
          .slice(0, 6)
          .every((linha, i, todas) => {
            if (i === 0) return true;
            const anterior = todas[i - 1] as HTMLElement;
            return (
              Math.abs(
                linha.getBoundingClientRect().top - anterior.getBoundingClientRect().bottom,
              ) <= 1
            );
          }),
      );
      expect(colados).toBe(true);
    });

    test('rolar até o fim e voltar não faz as linhas visíveis pularem', async ({ page }) => {
      const bloco = await abrirExemplo(page, ROTA, 'Altura de linha variável', camada);
      const area = bloco.locator('.eds-datagrid-viewport');
      await area.evaluate((el) => {
        el.scrollTop = 40_000;
      });
      await page.waitForTimeout(300);
      const antes = await area.evaluate((el) => {
        const primeira = [...el.querySelectorAll<HTMLElement>('.eds-datagrid-body [data-index]')]
          .map((n) => ({ n, r: n.getBoundingClientRect() }))
          .find((x) => x.r.bottom > el.getBoundingClientRect().top + 40);
        return { id: primeira?.n.dataset.index, y: primeira?.r.top ?? 0 };
      });
      await page.waitForTimeout(500);
      const depois = await area.evaluate((el, id) => {
        const n = el.querySelector<HTMLElement>(`.eds-datagrid-body [data-index="${id}"]`);
        return n?.getBoundingClientRect().top ?? 0;
      }, antes.id);
      expect(Math.abs(depois - antes.y)).toBeLessThan(2);
    });

    test('PageDown move pela altura visível e o foco fica numa célula', async ({ page }) => {
      const bloco = await abrirExemplo(page, ROTA, 'Altura de linha variável', camada);
      await bloco.locator('.eds-datagrid-body [data-index="0"] [role="gridcell"]').first().focus();
      await page.keyboard.press('PageDown');
      const indice = await page.evaluate(() =>
        Number(document.activeElement?.closest<HTMLElement>('[data-index]')?.dataset.index),
      );
      expect(indice).toBeGreaterThan(0);
      await expect(bloco.locator('.eds-datagrid-body [role="gridcell"]:focus')).toHaveCount(1);
    });

    test('sem violações de acessibilidade', async ({ page }) => {
      const bloco = await abrirExemplo(page, ROTA, 'Altura de linha variável', camada);
      await expect(bloco.locator('.eds-datagrid-body > .eds-datagrid-row').first()).toBeVisible();
      const resultado = await new AxeBuilder({ page })
        .include('.eds-datagrid[data-row-height="auto"]')
        .analyze();
      expect(resultado.violations).toEqual([]);
    });
  });
}

// A aba HTML do exemplo tem só 5 colunas (o JSON fica na página); as 120 estão na aba React.
test.describe('DataGrid, colunas virtuais (react)', () => {
  test('só parte das colunas existe e o aria-colindex segue o da grade completa', async ({
    page,
  }) => {
    const bloco = await abrirExemplo(page, ROTA, 'Cento e vinte colunas', 'react');
    await expect(bloco.locator('[role="grid"]')).toHaveAttribute('aria-colcount', '120');
    const celulas = bloco.locator('.eds-datagrid-body [data-index="0"] [role="gridcell"]');
    const total = await celulas.count();
    expect(total).toBeLessThan(120);
    const confere = await bloco.evaluate((el) =>
      [
        ...el.querySelectorAll<HTMLElement>(
          '.eds-datagrid-body [data-index="0"] [role="gridcell"]',
        ),
      ].every((c) => c.getAttribute('aria-colindex') === String(Number(c.dataset.col) + 1)),
    );
    expect(confere).toBe(true);
  });

  test('End leva o foco à última coluna, mesmo fora do DOM', async ({ page }) => {
    const bloco = await abrirExemplo(page, ROTA, 'Cento e vinte colunas', 'react');
    await bloco.locator('.eds-datagrid-body [data-index="0"] [role="gridcell"]').nth(1).focus();
    await page.keyboard.press('End');
    const foco = bloco.locator('.eds-datagrid-body [role="gridcell"]:focus');
    await expect(foco).toHaveCount(1);
    await expect(foco).toHaveAttribute('aria-colindex', '120');
    await expect(foco).toBeInViewport();
    await page.keyboard.press('Home');
    await expect(bloco.locator('.eds-datagrid-body [role="gridcell"]:focus')).toHaveAttribute(
      'aria-colindex',
      '1',
    );
  });

  test('a coluna fixa continua à vista ao rolar na horizontal', async ({ page }) => {
    const bloco = await abrirExemplo(page, ROTA, 'Cento e vinte colunas', 'react');
    await bloco.locator('.eds-datagrid-viewport').evaluate((el) => {
      el.scrollLeft = 6000;
    });
    const fixa = bloco.locator('.eds-datagrid-body [data-index="0"] [data-pin="start"]');
    await expect(fixa).toBeInViewport();
    await expect(fixa).toContainText('Unidade 0001');
  });

  test('sem violações de acessibilidade', async ({ page }) => {
    const bloco = await abrirExemplo(page, ROTA, 'Cento e vinte colunas', 'react');
    await expect(bloco.locator('.eds-datagrid-body > .eds-datagrid-row').first()).toBeVisible();
    const resultado = await new AxeBuilder({ page })
      .include('.eds-datagrid[data-virtual-cols]')
      .analyze();
    expect(resultado.violations).toEqual([]);
  });
});

test('End e Home rolam a grade até a coluna, mesmo sem colunas virtuais', async ({ page }) => {
  await page.setViewportSize({ width: 500, height: 800 });
  await abrir(page, ROTA);
  const grade = page.locator('.eds-datagrid:not([data-virtual-cols])').first();
  await grade.locator('.eds-datagrid-body [role="gridcell"]').first().focus();
  const visivel = () =>
    grade.locator('.eds-datagrid-viewport').evaluate((area) => {
      const a = area.getBoundingClientRect();
      const c = document.activeElement?.getBoundingClientRect();
      return !!c && c.left >= a.left - 1 && c.right <= a.right + 1;
    });
  await page.keyboard.press('End');
  await expect.poll(visivel).toBe(true);
  await page.keyboard.press('Home');
  await expect.poll(visivel).toBe(true);
});
