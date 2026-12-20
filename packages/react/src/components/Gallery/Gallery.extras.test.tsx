import { StrictMode } from 'react';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { installDialogPolyfill } from '../../test-utils/dom-polyfills';
import { Gallery, type GalleryItem } from '.';

let restore: () => void;
beforeEach(() => {
  restore = installDialogPolyfill();
});
afterEach(() => restore());

const make = (n: number): GalleryItem[] =>
  Array.from({ length: n }, (_, i) => ({
    src: `g${i + 1}.png`,
    thumb: `m${i + 1}.png`,
    alt: `Foto ${i + 1}`,
    caption: i === 0 ? 'Primeira' : undefined,
    width: 400,
    height: 300,
  }));

const dialog = () => document.querySelector('dialog.eds-lightbox') as HTMLDialogElement | null;
const q = (sel: string) => dialog()?.querySelector(sel) as HTMLElement;

describe('Gallery: variantes da grade', () => {
  it('layout mosaico, legenda visível e tamanho', () => {
    render(<Gallery label="Fotos" items={make(3)} layout="mosaic" captions size="lg" />);
    const list = screen.getByRole('list', { name: 'Fotos' });
    expect(list).toHaveClass('eds-gallery-mosaic', 'eds-gallery-captions', 'eds-gallery-lg');
    expect(list).not.toHaveClass('eds-gallery-4x3');
    expect(document.querySelectorAll('.eds-gallery-caption')).toHaveLength(1);
    expect(document.querySelector('.eds-gallery-caption')).toHaveTextContent('Primeira');
  });

  it('limite: esconde o excedente, "+N" na última e abre o visualizador nela', async () => {
    const user = userEvent.setup();
    render(<Gallery label="Fotos" items={make(12)} limit={4} />);
    const lis = Array.from(document.querySelectorAll('li'));
    expect(lis.map((li) => li.hidden)).toEqual([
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
    const last = document.querySelectorAll<HTMLAnchorElement>(
      '.eds-gallery-item',
    )[3] as HTMLElement;
    expect(last.querySelector('.eds-gallery-more')).toHaveTextContent('+8');
    // Véu sobre foto: escuro nos dois modos.
    expect(last.querySelector('.eds-gallery-more')).toHaveAttribute('data-mode', 'dark');
    expect(last).toHaveTextContent('Ver todas as 12 imagens');
    await user.click(last);
    expect(q('.eds-lightbox-counter')).toHaveTextContent('4 de 12');
    await user.keyboard('{End}');
    expect(q('.eds-lightbox-counter')).toHaveTextContent('12 de 12');
    await user.keyboard('{Escape}');
    expect(last).toHaveFocus();
  });

  it('limite maior que o total não esconde nada', () => {
    render(<Gallery label="Fotos" items={make(3)} limit={8} />);
    expect(document.querySelector('li[hidden]')).toBeNull();
    expect(document.querySelector('.eds-gallery-more')).toBeNull();
  });
});

describe('Gallery: visualizador', () => {
  it('tira de miniaturas com aria-current, uma parada de Tab e setas que movem só o foco', async () => {
    const user = userEvent.setup();
    render(<Gallery label="Fotos" items={make(5)} thumbs />);
    await user.click(screen.getByRole('link', { name: 'Foto 2' }));
    const thumbs = Array.from(
      dialog()?.querySelectorAll<HTMLButtonElement>('.eds-lightbox-thumb') ?? [],
    );
    expect(thumbs.map((t) => t.getAttribute('aria-current'))).toEqual([
      null,
      'true',
      null,
      null,
      null,
    ]);
    expect(thumbs.map((t) => t.tabIndex)).toEqual([-1, 0, -1, -1, -1]);
    thumbs[1]?.focus();
    await user.keyboard('{ArrowRight}');
    expect(thumbs[2]).toHaveFocus();
    expect(q('.eds-lightbox-counter')).toHaveTextContent('2 de 5');
    await user.keyboard('{Enter}');
    expect(q('.eds-lightbox-counter')).toHaveTextContent('3 de 5');
  });

  it('Baixar só com downloadable e acompanha a imagem', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Gallery label="Fotos" items={make(3)} />);
    await user.click(screen.getByRole('link', { name: 'Foto 1' }));
    expect(q('.eds-lightbox-download')).toBeNull();
    unmount();
    render(<Gallery label="Fotos" items={make(3)} downloadable />);
    await user.click(screen.getByRole('link', { name: 'Foto 1' }));
    expect(q('.eds-lightbox-download')).toHaveAttribute('href', 'g1.png');
    expect(q('.eds-lightbox-download')).toHaveAttribute('download', 'g1.png');
    await user.keyboard('{PageDown}');
    expect(q('.eds-lightbox-download')).toHaveAttribute('href', 'g2.png');
  });

  it('zoom: botões, teclas e limites com aria-disabled; trocar de imagem volta a 1×', async () => {
    const user = userEvent.setup();
    render(<Gallery label="Fotos" items={make(3)} />);
    await user.click(screen.getByRole('link', { name: 'Foto 1' }));
    const stage = q('.eds-lightbox-stage');
    q('.eds-lightbox-image').dispatchEvent(new Event('load'));
    await screen.findByRole('button', { name: 'Ampliar' });
    expect(q('.eds-lightbox-zoom-out')).toHaveAttribute('aria-disabled', 'true');
    await user.click(q('.eds-lightbox-zoom-in'));
    expect(stage.style.getPropertyValue('--_lightbox-zoom')).toBe('1.5');
    expect(q('.eds-lightbox-zoom-out')).not.toHaveAttribute('aria-disabled');
    await user.keyboard('+++');
    expect(stage.style.getPropertyValue('--_lightbox-zoom')).toBe('4');
    expect(q('.eds-lightbox-zoom-in')).toHaveAttribute('aria-disabled', 'true');
    await user.keyboard('{PageDown}');
    expect(stage.style.getPropertyValue('--_lightbox-zoom')).toBe('1');
    await user.keyboard('{+}0');
    expect(stage.style.getPropertyValue('--_lightbox-zoom')).toBe('1');
  });

  it('endereço perigoso na miniatura grande não vira src nem Baixar', async () => {
    const user = userEvent.setup();
    render(
      <Gallery
        label="Fotos"
        downloadable
        items={[
          { src: 'javascript:alert(1)', thumb: 'm1.png', alt: 'Mal' },
          { src: 'g2.png', thumb: 'm2.png', alt: 'Bom' },
        ]}
      />,
    );
    await user.click(screen.getByAltText('Mal').closest('a') as HTMLElement);
    expect(q('.eds-lightbox-image')).not.toHaveAttribute('src');
    expect(q('.eds-lightbox-download')).toHaveAttribute('hidden');
    expect(q('.eds-lightbox-download')).not.toHaveAttribute('href');
  });

  it('com uma imagem só não há setas visíveis nem contador', async () => {
    const user = userEvent.setup();
    render(<Gallery label="Fotos" items={make(1)} thumbs />);
    await user.click(screen.getByRole('link', { name: 'Foto 1' }));
    expect(q('.eds-lightbox-prev')).toHaveAttribute('hidden');
    expect(q('.eds-lightbox-counter')).toHaveAttribute('hidden');
    expect(q('.eds-lightbox-thumbs')).toBeNull();
  });
});

describe('Gallery em StrictMode', () => {
  it('o visualizador continua aberto: o close da desmontagem chega atrasado', async () => {
    // O navegador dispara `close` depois; a versão de teste dispara na hora.
    const close = HTMLDialogElement.prototype.close;
    HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
      this.removeAttribute('open');
      setTimeout(() => this.dispatchEvent(new Event('close')), 0);
    };
    try {
      const user = userEvent.setup();
      render(
        <StrictMode>
          <Gallery label="Fotos" items={make(3)} />
        </StrictMode>,
      );
      await user.click(screen.getByRole('link', { name: /Foto 2/ }));
      await act(() => new Promise((r) => setTimeout(r, 20)));
      expect(dialog()?.open).toBe(true);
      await user.click(q('.eds-lightbox-close'));
      await act(() => new Promise((r) => setTimeout(r, 20)));
      expect(dialog()).toBeNull();
    } finally {
      HTMLDialogElement.prototype.close = close;
    }
  });
});

describe('Gallery: baixar de outra origem', () => {
  it('abre em nova aba, sem tirar a pessoa da página', async () => {
    const items = make(1).map((i) => ({ ...i, src: 'https://cdn.exemplo.com/foto.png' }));
    render(<Gallery label="Fotos" items={items} downloadable />);
    await userEvent.setup().click(screen.getByRole('link'));
    expect(q('.eds-lightbox-download')).toHaveAttribute('target', '_blank');
    expect(q('.eds-lightbox-download')).toHaveAttribute('rel', 'noopener');
  });
});
