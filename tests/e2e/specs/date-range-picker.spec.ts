import { expect, test } from '@playwright/test';
import { abrirExemplo, camadas } from '../support/docs.ts';

/** Data fixa: o calendário abre no mês de "hoje", e o teste não pode depender do relógio real. */
const HOJE = new Date('2026-03-15T12:00:00-03:00');

for (const camada of camadas) {
  test.describe(`DateRangePicker, dois meses (${camada})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.clock.setFixedTime(HOJE);
    });

    test('abre com dois meses lado a lado e as setas atravessam de um para o outro', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1200, height: 900 });
      const bloco = await abrirExemplo(page, '/componentes/date-range-picker', 'Básico', camada);
      await bloco.getByRole('button', { name: /Escolher período/ }).click();
      const calendario = page.getByRole('dialog', { name: 'Escolher período' });
      await expect(calendario).toBeVisible();

      await expect(calendario.getByRole('grid')).toHaveCount(2);
      await expect(calendario.getByRole('heading', { name: 'março de 2026' })).toBeVisible();
      await expect(calendario.getByRole('heading', { name: 'abril de 2026' })).toBeVisible();
      // Cada grade é nomeada pelo título do seu mês.
      await expect(calendario.getByRole('grid', { name: 'março de 2026' })).toBeVisible();
      await expect(calendario.getByRole('grid', { name: 'abril de 2026' })).toBeVisible();

      // Ordem de foco: anterior e próximo vêm antes das grades e ficam nas pontas do topo.
      const anterior = await calendario.getByRole('button', { name: 'Mês anterior' }).boundingBox();
      const proximo = await calendario.getByRole('button', { name: 'Próximo mês' }).boundingBox();
      const grade = await calendario.getByRole('grid', { name: 'março de 2026' }).boundingBox();
      expect(anterior && proximo && grade && anterior.y < grade.y && proximo.y < grade.y).toBe(
        true,
      );
      expect(anterior && proximo && anterior.x < proximo.x).toBe(true);

      // Lado a lado: a grade de abril começa à direita da de março.
      const marco = await calendario.getByRole('grid', { name: 'março de 2026' }).boundingBox();
      const abril = await calendario.getByRole('grid', { name: 'abril de 2026' }).boundingBox();
      expect(marco && abril && abril.x >= marco.x + marco.width).toBe(true);
      expect(marco && abril && Math.abs(abril.y - marco.y) < 2).toBe(true);

      await expect(calendario.locator('[data-date="2026-03-15"]')).toBeFocused();
      // Atravessa o fim de março sem trocar os painéis.
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('ArrowDown');
      await expect(calendario.locator('[data-date="2026-04-05"]')).toBeFocused();
      await expect(calendario.getByRole('heading', { name: 'março de 2026' })).toBeVisible();

      // PageDown anda os dois painéis juntos.
      await page.keyboard.press('PageDown');
      await expect(calendario.locator('[data-date="2026-05-05"]')).toBeFocused();
      await expect(calendario.getByRole('heading', { name: 'abril de 2026' })).toBeVisible();
      await expect(calendario.getByRole('heading', { name: 'maio de 2026' })).toBeVisible();
      await expect(calendario.getByRole('heading', { name: 'março de 2026' })).toHaveCount(0);
    });

    test('o período atravessa os meses com a faixa contínua e preenche os dois campos', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1200, height: 900 });
      const bloco = await abrirExemplo(page, '/componentes/date-range-picker', 'Básico', camada);
      await bloco.getByRole('button', { name: /Escolher período/ }).click();
      const calendario = page.getByRole('dialog', { name: 'Escolher período' });
      await calendario.locator('[data-date="2026-03-30"]').click();
      await calendario.locator('[data-date="2026-04-02"]').hover();
      await expect(calendario.locator('[data-date="2026-03-31"]')).toHaveAttribute(
        'data-range-preview',
        '',
      );
      await expect(calendario.locator('[data-date="2026-04-01"]')).toHaveAttribute(
        'data-range-preview',
        '',
      );
      await calendario.locator('[data-date="2026-04-02"]').click();
      await expect(calendario).toBeHidden();
      await expect(bloco.getByRole('textbox', { name: 'Data inicial' })).toHaveValue('30/03/2026');
      await expect(bloco.getByRole('textbox', { name: 'Data final' })).toHaveValue('02/04/2026');

      // Reaberto: a faixa continua do fim de março ao início de abril.
      await bloco.getByRole('button', { name: /Escolher período/ }).click();
      await expect(calendario.locator('[data-date="2026-03-31"]')).toHaveAttribute(
        'data-range',
        'middle',
      );
      await expect(calendario.locator('[data-date="2026-04-01"]')).toHaveAttribute(
        'data-range',
        'middle',
      );
    });

    test('em tela estreita (< 768 px) mostra um mês e não rola na horizontal a 320 px', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      const bloco = await abrirExemplo(page, '/componentes/date-range-picker', 'Básico', camada);
      await bloco.getByRole('button', { name: /Escolher período/ }).click();
      const calendario = page.getByRole('dialog', { name: 'Escolher período' });
      await expect(calendario).toBeVisible();
      await expect(calendario.getByRole('grid')).toHaveCount(1);
      const sobra = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(sobra).toBeLessThanOrEqual(0);
      const caixa = await calendario.boundingBox();
      expect(caixa && caixa.x >= 0 && caixa.x + caixa.width <= 320).toBe(true);
    });

    test('data-eds-months="1" / months={1} mantém um mês em tela larga', async ({ page }) => {
      await page.setViewportSize({ width: 1200, height: 900 });
      const bloco = await abrirExemplo(page, '/componentes/date-range-picker', 'Um mês só', camada);
      await bloco.getByRole('button', { name: /Escolher período/ }).click();
      const calendario = page.getByRole('dialog', { name: 'Escolher período' });
      await expect(calendario.getByRole('grid')).toHaveCount(1);
    });
  });
}

test.describe('DatePicker, dois meses por opção', () => {
  test('months=2 liga os dois meses em tela larga', async ({ page }) => {
    await page.clock.setFixedTime(HOJE);
    await page.setViewportSize({ width: 1200, height: 900 });
    const bloco = await abrirExemplo(page, '/componentes/date-picker', 'Dois meses', 'react');
    await bloco.getByRole('button', { name: /Escolher data/ }).click();
    const calendario = page.getByRole('dialog', { name: 'Escolher data' });
    await expect(calendario.getByRole('grid')).toHaveCount(2);
  });

  test('o Básico segue com um mês só', async ({ page }) => {
    await page.clock.setFixedTime(HOJE);
    await page.setViewportSize({ width: 1200, height: 900 });
    const bloco = await abrirExemplo(page, '/componentes/date-picker', 'Básico', 'react');
    await bloco.getByRole('button', { name: /Escolher data/ }).click();
    const calendario = page.getByRole('dialog', { name: 'Escolher data' });
    await expect(calendario.getByRole('grid')).toHaveCount(1);
  });
});
