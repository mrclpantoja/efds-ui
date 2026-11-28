import { expect, test } from '@playwright/test';
import { abrirExemplo, camadas } from '../support/docs.ts';

/**
 * Sem leitura de textos por `evaluateAll`/`allTextContents`: o Firefox do Playwright derrubava a aba
 * ("Page crashed") ao ler o texto destes exemplos no CI. As conferências usam asserções do próprio
 * Playwright (`toHaveText` com lista), que funcionam nos três navegadores.
 */

/** Totais esperados por camada: o HTML ordena as 3 linhas no DOM; o React ordena os 9 pedidos e mostra a 1ª página. */
const TOTAIS = {
  html: { asc: [/459,00/, /1\.280,50/, /8\.920,90/], desc: [/8\.920,90/, /1\.280,50/, /459,00/] },
  react: { asc: [/75,00/, /189,90/, /312,25/], desc: [/8\.920,90/, /5\.033,10/, /2\.140,00/] },
};

for (const camada of camadas) {
  test.describe(`Table (${camada})`, () => {
    test('ordena por coluna, alterna crescente/decrescente e atualiza aria-sort', async ({
      page,
    }) => {
      const bloco = await abrirExemplo(
        page,
        '/componentes/table',
        'Ordenação, seleção e paginação',
        camada,
      );
      const codigos = bloco.locator('tbody tr td:nth-child(2)');
      const total = bloco.getByRole('columnheader', { name: 'Total' });
      const codigo = bloco.getByRole('columnheader', { name: 'Código' });

      const totais = bloco.locator('tbody tr td.eds-table-num');

      await expect(codigo).toHaveAttribute('aria-sort', 'ascending');
      await expect(codigos.first()).toHaveText('PED-0001');

      await total.getByRole('button', { name: 'Total' }).click();
      await expect(total).toHaveAttribute('aria-sort', 'ascending');
      await expect(codigo).toHaveAttribute('aria-sort', 'none');
      await expect(totais).toHaveText(TOTAIS[camada].asc);

      await total.getByRole('button', { name: 'Total' }).click();
      await expect(total).toHaveAttribute('aria-sort', 'descending');
      await expect(totais).toHaveText(TOTAIS[camada].desc);

      // Teclado: o botão de ordenação é nativo (Enter ativa).
      await codigo.getByRole('button', { name: 'Código' }).focus();
      await page.keyboard.press('Enter');
      await expect(codigo).toHaveAttribute('aria-sort', 'ascending');
      await expect(codigos.first()).toHaveText('PED-0001');
    });

    test('seleciona linhas, o "selecionar todos" fica indeterminado e depois marca tudo', async ({
      page,
    }) => {
      const bloco = await abrirExemplo(
        page,
        '/componentes/table',
        'Ordenação, seleção e paginação',
        camada,
      );
      const todos = bloco.getByRole('checkbox', { name: 'Selecionar todos desta página' });
      const linha1 = bloco.getByRole('checkbox', { name: 'Selecionar PED-0001' });
      const linha3 = bloco.getByRole('checkbox', { name: 'Selecionar PED-0003' });
      const indeterminado = () => todos.evaluate((el) => (el as HTMLInputElement).indeterminate);

      // O exemplo já traz PED-0003 selecionada: seleção parcial.
      await expect(linha3).toBeChecked();
      await expect(linha1).not.toBeChecked();
      expect(await indeterminado()).toBe(true);

      await todos.check();
      await expect(linha1).toBeChecked();
      await expect(bloco.getByRole('checkbox', { name: 'Selecionar PED-0002' })).toBeChecked();
      expect(await indeterminado()).toBe(false);

      await todos.uncheck();
      await expect(linha1).not.toBeChecked();
      await expect(linha3).not.toBeChecked();

      await linha1.check();
      expect(await indeterminado()).toBe(true);
      await expect(todos).not.toBeChecked();
    });

    test('o filtro local ignora acento e caixa, mostra o resultado e Esc limpa', async ({
      page,
    }) => {
      const bloco = await abrirExemplo(
        page,
        '/componentes/table',
        'Busca local (filtro de linhas)',
        camada,
      );
      const busca = bloco.getByRole('searchbox', { name: 'Buscar pedido' });
      const linhas = bloco.locator('tbody tr:visible');
      const total = await linhas.count();
      expect(total).toBeGreaterThan(2);

      // "clinica" sem acento acha "Clínica Fictícia".
      await busca.fill('CLINICA');
      await expect(linhas).toHaveCount(1);
      await expect(linhas.first()).toContainText('Clínica Fictícia');
      await expect(bloco.getByRole('status').filter({ hasText: 'resultado' })).toHaveText(
        '1 resultado.',
      );

      await busca.press('Escape');
      await expect(busca).toHaveValue('');
      await expect(linhas).toHaveCount(total);
    });

    test('filtro sem correspondência mostra a linha de vazio', async ({ page }) => {
      const bloco = await abrirExemplo(
        page,
        '/componentes/table',
        'Busca local (filtro de linhas)',
        camada,
      );
      await bloco.getByRole('searchbox', { name: 'Buscar pedido' }).fill('zzzzz');
      await expect(bloco.getByRole('status').filter({ hasText: /resultado|nenhum/i })).toHaveCount(
        1,
      );
      await expect(bloco.getByText('PED-0001')).toBeHidden();
    });
  });
}
