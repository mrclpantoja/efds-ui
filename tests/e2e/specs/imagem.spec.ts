import { expect, test } from '@playwright/test';
import { abrirExemplo, camadas } from '../support/docs.ts';
import { criarPng } from '../support/png.ts';

for (const camada of camadas) {
  test.describe(`Galeria e visualizador (${camada})`, () => {
    test('abre o visualizador no clique, navega com as setas e devolve o foco ao item', async ({
      page,
    }) => {
      const bloco = await abrirExemplo(
        page,
        '/componentes/gallery',
        'Galeria com legendas',
        camada,
      );
      const miniaturas = bloco.getByRole('link');
      await miniaturas.first().click();

      const visualizador = page.getByRole('dialog', { name: 'Fotos da obra (imagens fictícias)' });
      await expect(visualizador).toBeVisible();
      await expect(visualizador.getByRole('img')).toHaveAttribute(
        'alt',
        'Paisagem azul, fundação concluída',
      );
      await expect(visualizador.locator('.eds-lightbox-caption')).toHaveText('Fundação concluída');
      // Foco inicial no Fechar; sem laço: no primeiro item "anterior" está desabilitado.
      await expect(visualizador.getByRole('button', { name: 'Fechar' })).toBeFocused();
      await expect(visualizador.getByRole('button', { name: 'Imagem anterior' })).toBeDisabled();

      await page.keyboard.press('ArrowRight');
      await expect(visualizador.getByRole('img')).toHaveAttribute(
        'alt',
        'Paisagem laranja, estrutura em andamento',
      );
      await expect(visualizador.locator('.eds-lightbox-caption')).toHaveText(
        'Estrutura em andamento',
      );
      await expect(visualizador.getByRole('status')).toContainText('2 de 4');

      await visualizador.getByRole('button', { name: 'Próxima imagem' }).click();
      await page.keyboard.press('ArrowLeft');
      await expect(visualizador.getByRole('img')).toHaveAttribute(
        'alt',
        'Paisagem laranja, estrutura em andamento',
      );

      await page.keyboard.press('Escape');
      await expect(visualizador).toBeHidden();
      await expect(miniaturas.nth(1)).toBeFocused();
    });
  });

  test.describe(`Carrossel (${camada})`, () => {
    test('botões e indicadores trocam o item; fora da vista fica inert; nas pontas o botão guarda o foco', async ({
      page,
    }) => {
      const bloco = await abrirExemplo(page, '/componentes/carousel', 'Carrossel básico', camada);
      const regiao = bloco.getByRole('region', { name: 'Obras em andamento (imagens fictícias)' });
      await expect(regiao).toBeVisible();

      const anterior = regiao.getByRole('button', { name: 'Item anterior' });
      const proximo = regiao.getByRole('button', { name: 'Próximo item' });
      await expect(anterior).toHaveAttribute('aria-disabled', 'true');

      const itens = regiao.locator('.eds-carousel-slide');
      await expect(itens.first()).not.toHaveAttribute('inert', /.*/);
      await expect(itens.nth(1)).toHaveAttribute('inert', /.*/);

      await proximo.click();
      await expect(itens.nth(1)).not.toHaveAttribute('inert', /.*/);
      await expect(itens.first()).toHaveAttribute('inert', /.*/);
      await expect(anterior).not.toHaveAttribute('aria-disabled', 'true');
      await expect(regiao.getByRole('status')).toContainText('2 de 5');

      await regiao.locator('.eds-carousel-dot').nth(4).click();
      await expect(itens.nth(4)).not.toHaveAttribute('inert', /.*/);
      await expect(proximo).toHaveAttribute('aria-disabled', 'true');
    });

    test('avanço automático nasce com o botão Pausar e Pausar o interrompe', async ({ page }) => {
      const bloco = await abrirExemplo(page, '/componentes/carousel', 'Avanço automático', camada);
      const regiao = bloco.getByRole('region', { name: 'Destaques (imagens fictícias)' });
      const pausar = regiao.getByRole('button', { name: 'Pausar avanço automático' });
      await expect(pausar).toBeVisible();
      await pausar.click();
      await expect(regiao.getByRole('button', { name: 'Retomar avanço automático' })).toBeVisible();
    });
  });

  test.describe(`Antes e depois (${camada})`, () => {
    test('o controle nativo move a divisão e escreve o texto lido', async ({ page }) => {
      const bloco = await abrirExemplo(
        page,
        '/componentes/image-compare',
        'Antes e depois',
        camada,
      );
      const controle = bloco.getByRole('slider', { name: 'Comparar antes e depois da reforma' });
      await expect(controle).toHaveAttribute('aria-valuetext', 'Antes 50%, depois 50%');
      await controle.focus();
      await page.keyboard.press('Home');
      await expect(controle).toHaveAttribute('aria-valuetext', 'Antes 0%, depois 100%');
      await page.keyboard.press('End');
      await expect(controle).toHaveAttribute('aria-valuetext', 'Antes 100%, depois 0%');
    });
  });

  test.describe(`Galeria: limite, zoom e miniaturas (${camada})`, () => {
    test('"+N" abre o visualizador na imagem escondida; a tira de miniaturas e o zoom funcionam', async ({
      page,
    }) => {
      const bloco = await abrirExemplo(
        page,
        '/componentes/gallery',
        'Limite com “+N”, tira de miniaturas e Baixar',
        camada,
      );
      await expect(bloco.locator('.eds-gallery-more')).toContainText('+4');
      await bloco.locator('.eds-gallery-more').locator('xpath=ancestor::a[1]').click();

      const visualizador = page.getByRole('dialog', { name: 'Fotos da obra (imagens fictícias)' });
      await expect(visualizador).toBeVisible();
      await expect(visualizador.getByRole('status')).toContainText('6 de 10');
      await expect(visualizador.getByRole('link', { name: 'Baixar imagem' })).toBeVisible();
      await expect(visualizador.locator('.eds-lightbox-thumb')).toHaveCount(10);

      const ampliar = visualizador.getByRole('button', { name: 'Ampliar' });
      await ampliar.click();
      await expect(visualizador.getByRole('status')).toContainText(/Zoom de \d+%/);

      await visualizador.getByRole('button', { name: 'Fechar' }).click();
      await expect(visualizador).toBeHidden();
    });

    test('imagem ampliável abre o visualizador e Esc devolve o foco ao link', async ({ page }) => {
      const bloco = await abrirExemplo(page, '/componentes/image', 'Imagem ampliável', camada);
      const link = bloco.locator('a.eds-image');
      await link.click();
      const visualizador = page.getByRole('dialog');
      await expect(visualizador).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(visualizador).toBeHidden();
      await expect(link).toBeFocused();
    });
  });

  test.describe(`Cortador de imagem (${camada})`, () => {
    test('escolher uma imagem abre "Ajustar foto" e Aplicar põe um arquivo pronto no campo', async ({
      page,
    }) => {
      const bloco = await abrirExemplo(
        page,
        '/componentes/image-cropper',
        'Foto do perfil',
        camada,
      );
      const campo = bloco.locator('input[type="file"]');
      await campo.setInputFiles({
        name: 'foto-ficticia.png',
        mimeType: 'image/png',
        buffer: criarPng(320, 200),
      });

      const dialogo = page.getByRole('dialog', { name: 'Ajustar foto' });
      await expect(dialogo).toBeVisible();
      await expect(dialogo.getByRole('group', { name: 'Área de corte' })).toBeVisible();

      // Teclado no palco: + amplia (o valor do zoom acompanha).
      const zoom = dialogo.getByRole('slider', { name: 'Zoom' });
      const antes = Number(await zoom.inputValue());
      await dialogo.getByRole('group', { name: 'Área de corte' }).focus();
      await page.keyboard.press('+');
      await expect.poll(async () => Number(await zoom.inputValue())).toBeGreaterThan(antes);

      await dialogo.getByRole('button', { name: 'Aplicar' }).click();
      await expect(dialogo).toBeHidden();

      // O navegador entregou o arquivo recortado: imagem comprimida, não o PNG original.
      const resultado = await campo.evaluate((el) => {
        const arquivo = (el as HTMLInputElement).files?.[0];
        return arquivo ? { tipo: arquivo.type, nome: arquivo.name } : null;
      });
      expect(resultado).not.toBeNull();
      expect(resultado?.tipo).toMatch(/^image\/(webp|jpeg|png)$/);
      expect(resultado?.nome).not.toBe('foto-ficticia.png');
    });

    test('Cancelar fecha o diálogo e deixa o campo sem arquivo', async ({ page }) => {
      const bloco = await abrirExemplo(
        page,
        '/componentes/image-cropper',
        'Foto do perfil',
        camada,
      );
      const campo = bloco.locator('input[type="file"]');
      await campo.setInputFiles({
        name: 'foto-ficticia.png',
        mimeType: 'image/png',
        buffer: criarPng(160, 160),
      });
      const dialogo = page.getByRole('dialog', { name: 'Ajustar foto' });
      await expect(dialogo).toBeVisible();

      await dialogo.getByRole('button', { name: 'Cancelar' }).click();
      await expect(dialogo).toBeHidden();
      expect(await campo.evaluate((el) => (el as HTMLInputElement).files?.length ?? 0)).toBe(0);
    });
  });
}
