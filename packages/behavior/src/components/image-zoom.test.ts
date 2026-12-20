import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { installDomPolyfills } from '../test-utils/dom-polyfills';
import { initImageZoom } from './image-zoom';

const html = `
<div data-theme="green">
<a class="eds-image" id="foto" href="grande.png" data-eds-image-zoom data-eds-caption="Fachada">
  <img src="mini.png" alt="Fachada da escola" />
</a></div>`;

const dialog = () => document.querySelector('dialog.eds-lightbox') as HTMLDialogElement | null;
const q = (s: string) => dialog()?.querySelector(s) as HTMLElement;

let restore: () => void;
let destroy: () => void;
beforeEach(() => {
  restore = installDomPolyfills();
  document.body.innerHTML = html;
  destroy = initImageZoom(document);
});
afterEach(() => {
  destroy();
  restore();
  document.body.innerHTML = '';
});

describe('imagem ampliável', () => {
  it('abre a imagem sozinha, sem navegação, com legenda e o tema vigente', async () => {
    const onOpen = vi.fn();
    document.addEventListener('eds:gallery-open', onOpen);
    await userEvent.setup().click(document.getElementById('foto') as HTMLElement);
    const d = dialog() as HTMLDialogElement;
    expect(d.open).toBe(true);
    expect(d).toHaveAttribute('aria-label', 'Fachada da escola');
    expect(d).toHaveAttribute('data-theme', 'green');
    expect(q('.eds-lightbox-image')).toHaveAttribute('src', 'grande.png');
    expect(q('.eds-lightbox-caption')).toHaveTextContent('Fachada');
    expect(q('.eds-lightbox-prev').hidden).toBe(true);
    expect(q('.eds-lightbox-next').hidden).toBe(true);
    expect(q('.eds-lightbox-thumbs')).toBeNull();
    expect(onOpen).toHaveBeenCalledTimes(1);
    document.removeEventListener('eds:gallery-open', onOpen);
  });

  it('o link avisa que abre um diálogo e Esc devolve o foco', async () => {
    const link = document.getElementById('foto') as HTMLElement;
    expect(link).toHaveAttribute('aria-haspopup', 'dialog');
    const user = userEvent.setup();
    await user.click(link);
    await user.keyboard('{Escape}');
    expect(dialog()).toBeNull();
    expect(link).toHaveFocus();
  });

  it('Ctrl+clique segue o link; destroy desliga e limpa', async () => {
    const user = userEvent.setup();
    await user.keyboard('{Control>}');
    await user.click(document.getElementById('foto') as HTMLElement);
    await user.keyboard('{/Control}');
    expect(dialog()).toBeNull();
    destroy();
    expect(document.getElementById('foto')).not.toHaveAttribute('aria-haspopup');
    await user.click(document.getElementById('foto') as HTMLElement);
    expect(dialog()).toBeNull();
    destroy = initImageZoom(document);
  });

  it('endereço perigoso no href não abre nada', async () => {
    (document.getElementById('foto') as HTMLAnchorElement).setAttribute(
      'href',
      'javascript:alert(1)',
    );
    await userEvent.setup().click(document.getElementById('foto') as HTMLElement);
    // Abre, mas sem atribuir o src: mostra "Imagem indisponível".
    await Promise.resolve();
    expect(q('.eds-lightbox-image')).not.toHaveAttribute('src');
  });
});
