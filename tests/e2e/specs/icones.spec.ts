import { expect, test } from '@playwright/test';

test('catálogo de ícones: busca em português, sem acento, por mais de uma palavra', async ({
  page,
}) => {
  await page.goto('/fundamentos/icones');
  const busca = page.getByRole('searchbox', { name: 'Buscar ícone' });
  const lista = page.getByRole('list', { name: 'Ícones' });
  await busca.fill('contas a pagar');
  await expect(lista.getByRole('listitem')).toHaveCount(1);
  await expect(lista).toContainText('PayableIcon');
  await busca.fill('orgao publico');
  await expect(lista).toContainText('PublicBuildingIcon');
  await busca.fill('chevron');
  await expect(lista.getByRole('listitem')).toHaveCount(4);
  await busca.fill('zzz');
  await expect(page.getByText('Nenhum ícone com esse termo.')).toBeVisible();
});
