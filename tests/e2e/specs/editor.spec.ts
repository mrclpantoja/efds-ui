import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { abrirExemplo, camadas } from '../support/docs.ts';

for (const camada of camadas) {
  test.describe(`Editor (${camada})`, () => {
    test('digita, aplica negrito pela barra e o botão reflete o estado', async ({ page }) => {
      const bloco = await abrirExemplo(page, '/componentes/editor', 'Editor básico', camada);
      const area = bloco.getByRole('textbox', { name: 'Descrição' });
      const negrito = bloco.getByRole('button', { name: 'Negrito' });
      await expect(area).toBeVisible();

      await area.click();
      await page.keyboard.press('Control+End');
      await page.keyboard.press('Enter');
      await page.keyboard.press('Enter'); // sai da lista
      await page.keyboard.type('Texto novo');
      await page.keyboard.press('Shift+Home');
      await negrito.click();

      await expect(negrito).toHaveAttribute('aria-pressed', 'true');
      await expect(area.locator('strong', { hasText: 'Texto novo' })).toBeVisible();

      // Atalho: Ctrl+B desfaz o negrito da mesma seleção.
      await area.focus();
      await page.keyboard.press('Control+B');
      await expect(area.locator('strong', { hasText: 'Texto novo' })).toHaveCount(0);
      await expect(negrito).toHaveAttribute('aria-pressed', 'false');
    });

    test('insere um link pelo diálogo da barra e recusa javascript:', async ({ page }) => {
      const bloco = await abrirExemplo(page, '/componentes/editor', 'Editor básico', camada);
      const area = bloco.getByRole('textbox', { name: 'Descrição' });

      await area.click();
      await page.keyboard.press('Control+End');
      await page.keyboard.press('Enter');
      await page.keyboard.press('Enter');
      await page.keyboard.type('Saiba mais');
      await page.keyboard.press('Shift+Home');

      await bloco.getByRole('button', { name: /Link/ }).click();
      // O campo do endereço recebe o foco; Enter confirma.
      await page.keyboard.type('https://exemplo.com.br/contato');
      await page.keyboard.press('Enter');
      const link = area.getByRole('link', { name: 'Saiba mais' });
      await expect(link).toHaveAttribute('href', 'https://exemplo.com.br/contato');

      // Endereço perigoso é recusado: nenhum link novo com javascript:.
      await area.focus();
      await page.keyboard.press('Control+End');
      await page.keyboard.press('Enter');
      await page.keyboard.type('Perigo');
      await page.keyboard.press('Shift+Home');
      await bloco.getByRole('button', { name: /Link/ }).click();
      await page.keyboard.type('javascript:alert(1)');
      await page.keyboard.press('Enter');
      await expect(area.locator('a[href^="javascript:" i]')).toHaveCount(0);
    });

    test('a barra é um toolbar com uma única parada de Tab e setas entre os comandos', async ({
      page,
    }) => {
      const bloco = await abrirExemplo(page, '/componentes/editor', 'Editor básico', camada);
      const barra = bloco.getByRole('toolbar', { name: 'Formatação' });
      await expect(barra.locator('[tabindex="0"]')).toHaveCount(1);

      await barra.getByRole('button', { name: 'Desfazer' }).focus();
      await page.keyboard.press('ArrowRight');
      await expect(barra.getByRole('button', { name: 'Refazer' })).toBeFocused();
    });
  });
}

test.describe('Editor (HTML): valor enviado no formulário', () => {
  test('citação com autor, divisória, sobrescrito e lista que começa no 3, só pelo teclado', async ({
    page,
  }) => {
    const bloco = await abrirExemplo(page, '/componentes/editor', 'Editor básico', 'html');
    const area = bloco.getByRole('textbox', { name: 'Descrição' });
    await area.click();
    await page.keyboard.press('Control+A');
    await page.keyboard.press('Delete');

    await page.keyboard.type('> Todos são iguais');
    await expect(bloco.getByRole('button', { name: 'Citação' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await page.keyboard.press('Alt+F10');
    await bloco.getByRole('button', { name: 'Inserir', exact: true }).focus();
    await page.keyboard.press('ArrowDown');
    await expect(bloco.getByRole('menuitem', { name: 'Linha divisória' })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(area).toBeFocused();
    await page.keyboard.type('Constituição');
    await page.keyboard.press('Enter');

    await page.keyboard.type('20 m');
    await page.keyboard.press('Control+.');
    await page.keyboard.type('2');
    await page.keyboard.press('Control+.');
    await page.keyboard.press('Enter');
    await page.keyboard.type('---');
    await page.keyboard.type('3. Terceiro');

    await expect(bloco.locator('textarea[data-eds-editor]')).toHaveValue(
      '<blockquote><p>Todos são iguais</p><cite>Constituição</cite></blockquote>' +
        '<p>20 m<sup>2</sup></p><hr><ol start="3"><li>Terceiro</li></ol>',
    );
  });

  test('o textarea original recebe o HTML saneado do conteúdo', async ({ page }) => {
    const bloco = await abrirExemplo(page, '/componentes/editor', 'Editor básico', 'html');
    const area = bloco.getByRole('textbox', { name: 'Descrição' });
    await area.click();
    await page.keyboard.press('Control+End');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await page.keyboard.type('Linha final');
    await expect(bloco.locator('textarea[data-eds-editor]')).toHaveValue(/<p>Linha final<\/p>/);
  });
});

// ---------------------------------------------------------------------------
// Edição Completa (preset="full")
// ---------------------------------------------------------------------------

/** PNG 1x1 válido (o cortador só precisa que o navegador decodifique). */
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

for (const camada of camadas) {
  test.describe(`Editor completo (${camada})`, () => {
    const abrir = async (page: Page) => {
      const bloco = await abrirExemplo(page, '/componentes/editor', 'Editor completo', camada);
      const area = bloco.getByRole('textbox', { name: 'Conteúdo da página' });
      await expect(area).toBeVisible();
      return { bloco, area };
    };
    const escreverNoFim = async (page: Page, area: Locator, texto: string) => {
      await area.click();
      await page.keyboard.press('Control+End');
      await page.keyboard.press('Enter');
      await page.keyboard.type(texto);
    };
    const item = (bloco: Locator, nome: string): Locator =>
      bloco.locator('.eds-dropdown-item', { hasText: nome }).first();

    test('barra com os menus Inserir e Tabela, ferramentas e contador de palavras', async ({
      page,
    }) => {
      const { bloco } = await abrir(page);
      for (const nome of [
        'Inserir',
        'Tabela',
        'Buscar e substituir',
        'Código-fonte',
        'Markdown',
        'Tela cheia',
      ]) {
        await expect(bloco.getByRole('button', { name: nome, exact: true })).toBeVisible();
      }
      await expect(bloco.locator('.eds-editor-counter')).toContainText('palavra');
      // Continua uma só parada de Tab na barra.
      await expect(bloco.getByRole('toolbar').locator('[tabindex="0"]')).toHaveCount(1);
    });

    test('Inserir > Bloco de código vira pre e Ctrl+F busca e conta as ocorrências', async ({
      page,
    }) => {
      const { bloco, area } = await abrir(page);
      await escreverNoFim(page, area, 'gato e gato');
      await bloco.getByRole('button', { name: 'Inserir', exact: true }).click();
      await item(bloco, 'Bloco de código').click();
      await expect(area.locator('pre code')).toContainText('gato e gato');

      await area.click();
      await page.keyboard.press('Control+F');
      const painel = bloco.getByRole('group', { name: 'Buscar e substituir' });
      await expect(painel).toBeVisible();
      await expect(painel.getByLabel('Buscar')).toBeFocused();
      await page.keyboard.type('gato');
      await expect(painel.locator('.eds-editor-find-count')).toHaveText('2 resultados.');
      await page.keyboard.press('Enter');
      await expect(painel.locator('.eds-editor-find-count')).toHaveText('Resultado 1 de 2.');
      await page.keyboard.press('Escape');
      await expect(painel).toBeHidden();
      await expect(area).toBeFocused();
    });

    test('imagem por endereço: o texto alternativo é obrigatório e a figura entra com legenda', async ({
      page,
    }) => {
      const { bloco, area } = await abrir(page);
      await bloco.getByRole('button', { name: 'Inserir', exact: true }).click();
      await item(bloco, 'Imagem…').click();
      const dialogo = page.getByRole('dialog', { name: 'Imagem' });
      await dialogo.getByLabel('Endereço da imagem').fill('/img/obra-2.svg');
      await dialogo.getByRole('button', { name: 'Aplicar' }).click();
      await expect(
        dialogo.getByRole('alert').filter({ hasText: 'Descreva a imagem' }),
      ).toBeVisible();
      await dialogo.getByLabel('Texto alternativo').fill('Fachada da obra');
      await dialogo.getByLabel('Legenda (opcional)').fill('Vista frontal');
      await dialogo.getByRole('button', { name: 'Aplicar' }).click();
      await expect(dialogo).toBeHidden();
      await expect(area.locator('figure img[alt="Fachada da obra"]')).toBeVisible();
      await expect(area.locator('figure figcaption')).toHaveText('Vista frontal');
    });

    test('mídia incorporada: só provedor liberado, espaço reservado no editor e iframe com sandbox no HTML salvo', async ({
      page,
    }) => {
      const { bloco, area } = await abrir(page);
      await bloco.getByRole('button', { name: 'Inserir', exact: true }).click();
      await item(bloco, 'Mídia incorporada…').click();
      const dialogo = page.getByRole('dialog', { name: 'Mídia incorporada' });
      await expect(dialogo).toContainText('YouTube, Vimeo');
      await dialogo.getByLabel('Endereço da mídia').fill('https://exemplo.test/video');
      await dialogo.getByRole('button', { name: 'Aplicar' }).click();
      await expect(dialogo.getByRole('alert').filter({ hasText: 'não permitido' })).toBeVisible();
      await dialogo
        .getByLabel('Endereço da mídia')
        .fill('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
      await dialogo.getByLabel('Título (descreve o conteúdo)').fill('Vídeo institucional');
      await dialogo.getByRole('button', { name: 'Aplicar' }).click();
      await expect(dialogo).toBeHidden();
      await expect(area.locator('.eds-editor-embed')).toContainText('Mídia: Vídeo institucional');
      // No editor o iframe não carrega (nenhuma chamada ao provedor ao editar).
      await expect(area.locator('iframe')).toHaveCount(0);
      const campo =
        camada === 'html'
          ? bloco.locator('textarea[data-eds-editor]')
          : bloco.locator('input[name="conteudo"]');
      await expect(campo).toHaveValue(/youtube-nocookie\.com\/embed\/dQw4w9WgXcQ/);
      await expect(campo).toHaveValue(/sandbox="allow-scripts/);
      await expect(campo).toHaveValue(/title="Vídeo institucional"/);
    });

    test('nota em letra menor e lista de termos entram no HTML salvo', async ({ page }) => {
      const { bloco, area } = await abrir(page);
      await area.click();
      await page.keyboard.press('Control+A');
      await page.keyboard.press('Delete');
      await page.keyboard.type('Cargo');
      await bloco.getByRole('button', { name: 'Lista de termos' }).click();
      await expect(area).toBeFocused();
      await page.keyboard.press('Enter');
      await page.keyboard.type('Consultora');
      await page.keyboard.press('Enter');
      await page.keyboard.type('Professora');
      for (let i = 0; i < 3; i++) await page.keyboard.press('Enter');
      await page.keyboard.type('Fonte');
      const estilo = bloco.getByRole('combobox', { name: 'Estilo do bloco' });
      await estilo.selectOption('note');
      await expect(estilo).toHaveValue('note');
      const campo =
        camada === 'html'
          ? bloco.locator('textarea[data-eds-editor]')
          : bloco.locator('input[name="conteudo"]');
      await expect(campo).toHaveValue(
        '<dl><dt>Cargo</dt><dd>Consultora</dd><dd>Professora</dd></dl><p><small>Fonte</small></p>',
      );
    });

    test('caracteres especiais: setas movem na grade e Enter insere o caractere', async ({
      page,
    }) => {
      const { bloco, area } = await abrir(page);
      await escreverNoFim(page, area, 'Marca');
      await bloco.getByRole('button', { name: 'Inserir', exact: true }).click();
      await item(bloco, 'Caracteres especiais…').click();
      const dialogo = page.getByRole('dialog', { name: 'Caracteres especiais' });
      const grade = dialogo.getByRole('grid', { name: 'Caracteres' });
      await expect(grade.getByRole('button', { name: 'copyright' })).toBeFocused();
      await page.keyboard.press('ArrowRight');
      await expect(grade.getByRole('button', { name: 'marca registrada' })).toBeFocused();
      await expect(dialogo.getByRole('status')).toHaveText('marca registrada');
      await page.keyboard.press('Enter');
      await expect(dialogo).toBeHidden();
      await expect(area).toContainText('Marca®');
    });

    test('tela cheia ocupa a janela, Esc sai e o foco volta ao botão', async ({ page }) => {
      const { bloco, area } = await abrir(page);
      await bloco.getByRole('button', { name: 'Tela cheia', exact: true }).click();
      const editor = bloco.locator('.eds-editor');
      await expect(editor).toHaveAttribute('data-fullscreen', '');
      const caixa = await editor.boundingBox();
      const janela = page.viewportSize()!;
      expect(Math.round(caixa!.width)).toBe(janela.width);
      expect(Math.round(caixa!.height)).toBe(janela.height);
      await area.click();
      await page.keyboard.press('Escape');
      await expect(editor).not.toHaveAttribute('data-fullscreen', '');
      await expect(bloco.getByRole('button', { name: 'Tela cheia', exact: true })).toBeFocused();
    });

    test('tela cheia isola a página (inert) e o Esc na barra sai dela', async ({ page }) => {
      const { bloco } = await abrir(page);
      const botao = bloco.getByRole('button', { name: 'Tela cheia', exact: true });
      await botao.click();
      await expect(botao).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('[inert]').first()).toBeAttached();
      await botao.focus();
      await page.keyboard.press('Escape');
      await expect(bloco.locator('.eds-editor')).not.toHaveAttribute('data-fullscreen', '');
      await expect(page.locator('[inert]')).toHaveCount(0);
      await expect(botao).toBeFocused();
    });

    test('código-fonte passa pelo esquema; Markdown importa de volta', async ({ page }) => {
      const { bloco, area } = await abrir(page);
      await bloco.getByRole('button', { name: 'Código-fonte', exact: true }).click();
      const fonte = page.getByRole('dialog', { name: 'Código-fonte' });
      await fonte
        .getByLabel('HTML do conteúdo')
        .fill('<h2>Novo</h2><p onclick="x()" style="color:red">texto<script>alert(1)</script></p>');
      await fonte.getByRole('button', { name: 'Aplicar' }).click();
      await expect(area.locator('h2')).toHaveText('Novo');
      await expect(area.locator('script, [onclick], [style]')).toHaveCount(0);

      await bloco.getByRole('button', { name: 'Markdown', exact: true }).click();
      const md = page.getByRole('dialog', { name: 'Markdown' });
      await expect(md.getByLabel('Texto em Markdown')).toHaveValue(/## Novo/);
      await md.getByLabel('Texto em Markdown').fill('# Outro\n\n- um\n- dois\n\n**forte**');
      await md.getByRole('button', { name: 'Usar como conteúdo' }).click();
      await expect(area.locator('h2')).toHaveText('Outro');
      await expect(area.locator('ul li')).toHaveCount(2);
      await expect(area.locator('strong')).toHaveText('forte');
    });

    test('tabela avançada: mescla duas células selecionadas', async ({ page }) => {
      const { bloco, area } = await abrir(page);
      await escreverNoFim(page, area, 'Tabela abaixo');
      await bloco.getByRole('button', { name: 'Tabela', exact: true }).click();
      await item(bloco, 'Inserir tabela…').click();
      const tamanho = page.getByRole('dialog', { name: 'Inserir tabela' });
      await expect(tamanho.getByLabel('Linhas')).toBeFocused();
      await tamanho.getByLabel('Colunas').fill('4');
      await tamanho.getByRole('button', { name: 'Inserir' }).click();
      // A tabela nova pode ficar antes ou depois da que já existe: o Ctrl+End varia por navegador.
      const nova = area.locator('table').filter({ hasNotText: 'Metas do trimestre' });
      const celulas = nova.locator('th');
      await expect(celulas).toHaveCount(4);
      await celulas.nth(0).click();
      await celulas.nth(1).click({ modifiers: ['Shift'] });
      await bloco.getByRole('button', { name: 'Tabela', exact: true }).click();
      await item(bloco, 'Mesclar células').click();
      await expect(area.locator('table th[colspan="2"]')).toHaveCount(1);
    });

    test('em tela estreita a barra cabe numa linha e "Mais opções" abre o resto', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      const { bloco } = await abrir(page);
      const barra = bloco.getByRole('toolbar');
      const mais = bloco.getByRole('button', { name: 'Mais opções' });
      const sublinhado = bloco.getByRole('button', { name: 'Sublinhado' });
      await expect(mais).toHaveAttribute('aria-expanded', 'false');
      await expect(sublinhado).toBeHidden();
      expect((await barra.boundingBox())!.height).toBeLessThan(64);
      await page.setViewportSize({ width: 375, height: 812 });
      expect((await barra.boundingBox())!.height).toBeLessThan(64);

      await mais.click();
      await expect(sublinhado).toBeVisible();
      await mais.press('ArrowRight');
      await expect(bloco.getByRole('button', { name: 'Desfazer' })).toBeFocused();
      const axe = await new AxeBuilder({ page }).include('.eds-editor-toolbar').analyze();
      expect(axe.violations.map((v) => v.id)).toEqual([]);

      await page.setViewportSize({ width: 1280, height: 800 });
      await expect(mais).toHaveCount(0);
      await expect(sublinhado).toBeVisible();
    });

    test('envio de imagem com corte (só no exemplo em React, que simula o servidor)', async ({
      page,
    }) => {
      test.skip(camada === 'html', 'o exemplo em HTML não configura envio de arquivo');
      const { bloco, area } = await abrir(page);
      await bloco.getByRole('button', { name: 'Inserir', exact: true }).click();
      await item(bloco, 'Imagem…').click();
      const dialogo = page.getByRole('dialog', { name: 'Imagem' });
      await dialogo
        .getByLabel('Enviar arquivo')
        .setInputFiles({ name: 'obra.png', mimeType: 'image/png', buffer: PNG });
      await dialogo.getByRole('button', { name: 'Cortar…' }).click();
      const corte = page.getByRole('dialog', { name: 'Cortar imagem' });
      await expect(corte.getByRole('group', { name: 'Área de corte' }).first()).toBeVisible();
      await corte.getByLabel('Proporção').selectOption('16:9');
      await corte.getByRole('button', { name: 'Aplicar corte' }).click();
      await expect(corte).toBeHidden();
      await dialogo.getByLabel('Texto alternativo').fill('Obra recortada');
      await dialogo.getByRole('button', { name: 'Aplicar' }).click();
      await expect(dialogo).toBeHidden();
      const imagem = area.locator('figure img[alt="Obra recortada"]');
      await expect(imagem).toHaveAttribute('src', '/img/obra-1.svg');
      await expect(imagem).toHaveAttribute('srcset', /obra-1\.svg 480w/);
    });

    test('axe: painel de busca e diálogos abertos não têm violações (WCAG 2.2 AA)', async ({
      page,
      browserName,
    }) => {
      test.skip(camada === 'react', 'a marcação dos diálogos é a mesma nas duas camadas');
      // O Firefox do Playwright derruba a aba ("Page crashed") ao rodar o axe várias vezes com os
      // diálogos abertos; o axe da rota do editor roda no Firefox em a11y.spec.ts.
      test.skip(browserName === 'firefox', 'Firefox do Playwright: Page crashed no axe repetido');
      const { bloco } = await abrir(page);
      const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
      // Espera as transições (cor do botão, entrada do diálogo) terminarem: no meio delas o axe lê
      // uma cor intermediária e acusa contraste que não existe no estado final.
      const auditar = async () => {
        await page.waitForFunction(() =>
          document.getAnimations().every((a) => a.playState !== 'running'),
        );
        return (await new AxeBuilder({ page }).include('.docs-preview').withTags(tags).analyze())
          .violations;
      };

      await bloco.getByRole('button', { name: 'Buscar e substituir', exact: true }).click();
      expect(await auditar()).toEqual([]);
      await page.keyboard.press('Escape');

      for (const [menu, nome] of [
        ['Inserir', 'Imagem…'],
        ['Inserir', 'Caracteres especiais…'],
        ['Inserir', 'Mídia incorporada…'],
      ]) {
        await bloco.getByRole('button', { name: menu!, exact: true }).click();
        await item(bloco, nome!).click();
        const dialogo = page.locator('dialog[open]');
        await expect(dialogo).toBeVisible();
        const achados = (
          await new AxeBuilder({ page }).include('dialog[open]').withTags(tags).analyze()
        ).violations;
        expect(achados.map((v) => v.id)).toEqual([]);
        await page.keyboard.press('Escape');
        await expect(dialogo).toBeHidden();
      }
      await bloco.getByRole('button', { name: 'Código-fonte', exact: true }).click();
      expect(
        (await new AxeBuilder({ page }).include('dialog[open]').withTags(tags).analyze())
          .violations,
      ).toEqual([]);
    });

    test('modelos (só no exemplo em React): o menu Modelos insere o trecho', async ({ page }) => {
      test.skip(camada === 'html', 'o exemplo em HTML não define modelos');
      const { bloco, area } = await abrir(page);
      await bloco.getByRole('button', { name: 'Modelos', exact: true }).click();
      await item(bloco, 'Aviso de manutenção').click();
      await expect(area.locator('h3', { hasText: 'Aviso de manutenção' })).toBeVisible();
    });
  });
}
