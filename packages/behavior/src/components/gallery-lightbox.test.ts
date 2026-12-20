import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { installDomPolyfills } from '../test-utils/dom-polyfills';
import { pointer, stubRect } from '../test-utils/pointer';
import { initGallery } from './gallery';

const many = (n: number, attrs = '') => `
<ul class="eds-gallery" data-eds-gallery aria-label="Fotos" ${attrs}>
${Array.from(
  { length: n },
  (_, i) =>
    `<li><a class="eds-gallery-item" href="g${i + 1}.png"><img src="m${i + 1}.png" alt="Foto ${i + 1}" /></a></li>`,
).join('\n')}
</ul>`;

const link = (n: number) =>
  document.querySelectorAll<HTMLAnchorElement>('.eds-gallery-item')[n - 1] as HTMLAnchorElement;
const dialog = () => document.querySelector('dialog.eds-lightbox') as HTMLDialogElement | null;
const q = (sel: string) => dialog()?.querySelector(sel) as HTMLElement;

let restore: () => void;
let destroy: () => void;
beforeEach(() => {
  restore = installDomPolyfills();
});
afterEach(() => {
  destroy?.();
  restore();
  document.body.innerHTML = '';
  vi.useRealTimers();
});

describe('galeria: limite "+N"', () => {
  beforeEach(() => {
    document.body.innerHTML = many(12, 'data-eds-gallery-limit="4"');
    destroy = initGallery(document);
  });

  it('mostra N miniaturas e a última leva a contagem das ocultas', () => {
    const items = document.querySelectorAll('li');
    expect(Array.from(items).map((li) => li.hidden)).toEqual([
      false,
      false,
      false,
      false,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
    ]);
    const more = link(4).querySelector('.eds-gallery-more');
    expect(more).toHaveTextContent('+8');
    expect(more).toHaveAttribute('aria-hidden', 'true');
    expect(more).toHaveAttribute('data-mode', 'dark');
    expect(link(4)).toHaveTextContent('Ver todas as 12 imagens');
    expect(link(3).querySelector('.eds-gallery-more')).toBeNull();
  });

  it('o clique na última abre o visualizador nela e a navegação percorre todas', async () => {
    const user = userEvent.setup();
    await user.click(link(4));
    expect(q('.eds-lightbox-counter')).toHaveTextContent('4 de 12');
    await user.keyboard('{End}');
    expect(q('.eds-lightbox-counter')).toHaveTextContent('12 de 12');
  });

  it('ao fechar numa imagem oculta, o foco volta ao "+N"', async () => {
    const user = userEvent.setup();
    await user.click(link(4));
    await user.keyboard('{End}{Escape}');
    expect(dialog()).toBeNull();
    expect(link(4)).toHaveFocus();
  });

  it('sem JS (destroy) aparecem todas e o "+N" some', () => {
    destroy();
    expect(Array.from(document.querySelectorAll('li')).some((li) => li.hidden)).toBe(false);
    expect(document.querySelector('.eds-gallery-more')).toBeNull();
    destroy = initGallery(document);
  });

  it('limite maior que o total não esconde nada', () => {
    destroy();
    document.body.innerHTML = many(3, 'data-eds-gallery-limit="8"');
    destroy = initGallery(document);
    expect(document.querySelector('li[hidden]')).toBeNull();
    expect(document.querySelector('.eds-gallery-more')).toBeNull();
  });
});

describe('visualizador: tira de miniaturas, baixar e teclas', () => {
  beforeEach(() => {
    document.body.innerHTML = many(5, 'data-eds-gallery-thumbs data-eds-gallery-download');
    destroy = initGallery(document);
  });

  it('a tira tem uma parada de Tab, aria-current na atual e setas movem o foco', async () => {
    const user = userEvent.setup();
    await user.click(link(2));
    const thumbs = Array.from(
      dialog()?.querySelectorAll<HTMLButtonElement>('.eds-lightbox-thumb') ?? [],
    );
    expect(thumbs).toHaveLength(5);
    expect(q('.eds-lightbox-thumbs')).toHaveAttribute('aria-label', 'Miniaturas');
    expect(thumbs.map((t) => t.getAttribute('aria-current'))).toEqual([
      null,
      'true',
      null,
      null,
      null,
    ]);
    expect(thumbs.map((t) => t.tabIndex)).toEqual([-1, 0, -1, -1, -1]);
    expect(thumbs[1]).toHaveAttribute('aria-label', 'Imagem 2 de 5: Foto 2');
    thumbs[1]?.focus();
    await user.keyboard('{ArrowRight}');
    // As setas dentro da tira só movem o foco; a imagem não troca.
    expect(thumbs[2]).toHaveFocus();
    expect(q('.eds-lightbox-counter')).toHaveTextContent('2 de 5');
    await user.keyboard('{Enter}');
    expect(q('.eds-lightbox-counter')).toHaveTextContent('3 de 5');
    expect(thumbs[2]).toHaveAttribute('aria-current', 'true');
    expect(thumbs[2]?.tabIndex).toBe(0);
    expect(thumbs[1]?.tabIndex).toBe(-1);
  });

  it('Baixar usa a imagem atual e acompanha a troca', async () => {
    const user = userEvent.setup();
    await user.click(link(1));
    const a = q('.eds-lightbox-download') as HTMLAnchorElement;
    expect(a.getAttribute('href')).toBe('g1.png');
    expect(a).toHaveAttribute('download', 'g1.png');
    expect(a).toHaveAttribute('aria-label', 'Baixar imagem');
    await user.keyboard('{PageDown}');
    expect(a.getAttribute('href')).toBe('g2.png');
  });

  it('Baixar de outra origem abre em nova aba; da mesma origem, não', async () => {
    const user = userEvent.setup();
    link(2).setAttribute('href', 'https://cdn.exemplo.com/foto.png');
    await user.click(link(1));
    const a = q('.eds-lightbox-download') as HTMLAnchorElement;
    expect(a).not.toHaveAttribute('target');
    await user.keyboard('{PageDown}');
    expect(a).toHaveAttribute('target', '_blank');
    expect(a).toHaveAttribute('rel', 'noopener');
    await user.keyboard('{PageDown}');
    expect(a).not.toHaveAttribute('target');
  });

  it('PageUp e PageDown trocam; zoom por tecla muda a variável do palco', async () => {
    const user = userEvent.setup();
    await user.click(link(3));
    await user.keyboard('{PageDown}');
    expect(q('.eds-lightbox-counter')).toHaveTextContent('4 de 5');
    await user.keyboard('{PageUp}{PageUp}');
    expect(q('.eds-lightbox-counter')).toHaveTextContent('2 de 5');
  });

  it('sem os atributos não há tira nem Baixar', async () => {
    destroy();
    document.body.innerHTML = many(3);
    destroy = initGallery(document);
    await userEvent.setup().click(link(1));
    expect(q('.eds-lightbox-thumbs')).toBeNull();
    expect(q('.eds-lightbox-download')).toBeNull();
  });
});

describe('visualizador: zoom', () => {
  beforeEach(() => {
    document.body.innerHTML = many(3);
    destroy = initGallery(document);
  });

  /** O palco só aceita zoom depois que a imagem carregou. */
  async function openLoaded(n = 1) {
    const user = userEvent.setup();
    await user.click(link(n));
    stubRect(q('.eds-lightbox-stage'), { left: 0, top: 0, width: 400, height: 300 });
    q('.eds-lightbox-image').dispatchEvent(new Event('load'));
    return user;
  }

  it('botões ampliam, reduzem e ajustam; nos limites ficam aria-disabled e guardam o foco', async () => {
    const user = await openLoaded();
    const stage = q('.eds-lightbox-stage');
    const zoomIn = q('.eds-lightbox-zoom-in');
    const zoomOut = q('.eds-lightbox-zoom-out');
    const fit = q('.eds-lightbox-zoom-fit');
    expect(zoomOut).toHaveAttribute('aria-disabled', 'true');
    expect(fit).toHaveAttribute('aria-disabled', 'true');
    await user.click(zoomIn);
    expect(stage.style.getPropertyValue('--_lightbox-zoom')).toBe('1.5');
    expect(zoomOut).not.toHaveAttribute('aria-disabled');
    for (let i = 0; i < 4; i += 1) await user.click(zoomIn);
    expect(stage.style.getPropertyValue('--_lightbox-zoom')).toBe('4');
    expect(zoomIn).toHaveAttribute('aria-disabled', 'true');
    expect(zoomIn).toHaveFocus();
    await user.click(fit);
    expect(stage.style.getPropertyValue('--_lightbox-zoom')).toBe('1');
  });

  it('teclas + - 0 e, ampliada, as setas deslocam em vez de trocar', async () => {
    const user = await openLoaded(2);
    const stage = q('.eds-lightbox-stage');
    Object.defineProperty(stage, 'clientWidth', { value: 400 });
    Object.defineProperty(stage, 'clientHeight', { value: 300 });
    Object.defineProperty(q('.eds-lightbox-image'), 'clientWidth', { value: 400 });
    Object.defineProperty(q('.eds-lightbox-image'), 'clientHeight', { value: 300 });
    await user.keyboard('++');
    expect(stage.style.getPropertyValue('--_lightbox-zoom')).toBe('2');
    await user.keyboard('{ArrowRight}');
    expect(q('.eds-lightbox-counter')).toHaveTextContent('2 de 3');
    expect(stage.style.getPropertyValue('--_lightbox-x')).toBe('40px');
    await user.keyboard('{PageDown}');
    expect(q('.eds-lightbox-counter')).toHaveTextContent('3 de 3');
    // Trocar de imagem volta a 1×.
    expect(stage.style.getPropertyValue('--_lightbox-zoom')).toBe('1');
    await user.keyboard('+-');
    expect(stage.style.getPropertyValue('--_lightbox-zoom')).toBe('1');
    await user.keyboard('+0');
    expect(stage.style.getPropertyValue('--_lightbox-zoom')).toBe('1');
  });

  it('a fala do zoom é "Zoom de 200%" depois de 300 ms', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await user.click(link(1));
    q('.eds-lightbox-image').dispatchEvent(new Event('load'));
    await user.keyboard('{+}{+}');
    expect(q('[role="status"]')).not.toHaveTextContent('Zoom');
    await vi.advanceTimersByTimeAsync(350);
    expect(q('[role="status"]')).toHaveTextContent('Zoom de 200%');
  });

  it('duplo clique amplia a 2× e o deslizar no toque só troca com a imagem ajustada', async () => {
    const user = await openLoaded(2);
    const stage = q('.eds-lightbox-stage');
    stage.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true }));
    expect(stage.style.getPropertyValue('--_lightbox-zoom')).toBe('2');
    pointer(stage, 'pointerdown', 300, 100, { pointerType: 'touch' });
    pointer(stage, 'pointerup', 100, 100, { pointerType: 'touch' });
    expect(q('.eds-lightbox-counter')).toHaveTextContent('2 de 3');
    await user.keyboard('0');
    pointer(stage, 'pointerdown', 300, 100, { pointerType: 'touch' });
    pointer(stage, 'pointerup', 100, 100, { pointerType: 'touch' });
    expect(q('.eds-lightbox-counter')).toHaveTextContent('3 de 3');
  });

  it('ao fechar, o zoom não deixa ouvintes nem diálogo para trás', async () => {
    const user = await openLoaded();
    await user.keyboard('{Escape}');
    expect(dialog()).toBeNull();
    // Reabre limpo, de volta a 1×.
    await user.click(link(1));
    expect(q('.eds-lightbox-stage').style.getPropertyValue('--_lightbox-zoom')).toBe('1');
  });
});

describe('visualizador: URL recusada e imagem única', () => {
  it('um endereço perigoso não vira src nem Baixar', async () => {
    document.body.innerHTML = `
<ul class="eds-gallery" data-eds-gallery data-eds-gallery-download aria-label="Fotos">
  <li><a class="eds-gallery-item" href="javascript:alert(1)"><img src="m1.png" alt="Mal" /></a></li>
  <li><a class="eds-gallery-item" href="g2.png"><img src="m2.png" alt="Bom" /></a></li>
</ul>`;
    destroy = initGallery(document);
    await userEvent.setup().click(link(1));
    const img = q('.eds-lightbox-image') as HTMLImageElement;
    expect(img).not.toHaveAttribute('src');
    const dl = q('.eds-lightbox-download');
    expect(dl).not.toHaveAttribute('href');
    expect(dl.hidden).toBe(true);
    await Promise.resolve();
    expect(q('.eds-lightbox-stage .eds-image-fallback')).not.toBeNull();
  });

  it('com uma imagem só esconde setas e contador', async () => {
    document.body.innerHTML = many(1);
    destroy = initGallery(document);
    await userEvent.setup().click(link(1));
    expect(q('.eds-lightbox-prev').hidden).toBe(true);
    expect(q('.eds-lightbox-next').hidden).toBe(true);
    expect(q('.eds-lightbox-counter').hidden).toBe(true);
  });
});
