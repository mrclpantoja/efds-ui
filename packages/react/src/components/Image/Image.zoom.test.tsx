import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { initImageZoom } from '@efds-ui/behavior';
import { installDialogPolyfill } from '../../test-utils/dom-polyfills';
import { Image } from '.';

let restore: () => void;
beforeEach(() => {
  restore = installDialogPolyfill();
});
afterEach(() => restore());

const dialog = () => document.querySelector('dialog.eds-lightbox') as HTMLDialogElement | null;

describe('Image zoomable', () => {
  it('vira um link para a imagem grande que abre o visualizador, sem navegação', async () => {
    const user = userEvent.setup();
    render(
      <Image
        src="mini.png"
        zoomSrc="grande.png"
        alt="Fachada"
        zoomCaption="Fachada norte"
        zoomable
      />,
    );
    const link = screen.getByRole('link', { name: /Fachada/ });
    expect(link).toHaveClass('eds-image');
    expect(link).toHaveAttribute('href', 'grande.png');
    expect(link).toHaveAttribute('data-zoomable');
    expect(link).toHaveAttribute('aria-haspopup', 'dialog');
    await user.click(link);
    expect(dialog()?.open).toBe(true);
    expect(dialog()).toHaveAttribute('aria-label', 'Fachada');
    expect(dialog()?.querySelector('.eds-lightbox-image')).toHaveAttribute('src', 'grande.png');
    expect(dialog()?.querySelector('.eds-lightbox-caption')).toHaveTextContent('Fachada norte');
    expect(dialog()?.querySelector('.eds-lightbox-prev')).toHaveAttribute('hidden');
    await user.keyboard('{Escape}');
    expect(dialog()).toBeNull();
    expect(link).toHaveFocus();
  });

  it('sem zoomable continua sendo a div de sempre', () => {
    const ref = createRef<HTMLDivElement>();
    render(<Image src="a.png" alt="A" ref={ref} />);
    expect(ref.current?.tagName).toBe('DIV');
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('endereço perigoso não vira href e não abre nada', async () => {
    render(<Image src="javascript:alert(1)" alt="Mal" zoomable />);
    const link = document.querySelector('a.eds-image') as HTMLElement;
    expect(link).not.toHaveAttribute('href');
    await userEvent.setup().click(link);
    expect(dialog()).toBeNull();
  });

  it('com o behavior na página, abre um só visualizador', async () => {
    render(<Image src="mini.png" alt="Fachada" zoomable />);
    const stop = initImageZoom(document);
    await userEvent.setup().click(screen.getByRole('link'));
    expect(document.querySelectorAll('dialog.eds-lightbox')).toHaveLength(1);
    stop();
  });

  it('o redesenho do pai não desfaz o zoom', async () => {
    const user = userEvent.setup();
    const view = () => <Image src="mini.png" zoomSrc="grande.png" alt="Fachada" zoomable />;
    const { rerender } = render(view());
    await user.click(screen.getByRole('link'));
    act(() => {
      dialog()?.querySelector('.eds-lightbox-image')?.dispatchEvent(new Event('load'));
    });
    await user.click(screen.getByRole('button', { name: 'Ampliar' }));
    const out = screen.getByRole('button', { name: 'Reduzir' });
    expect(out).not.toHaveAttribute('aria-disabled', 'true');
    rerender(view());
    expect(out).not.toHaveAttribute('aria-disabled', 'true');
  });

  it('repassa ref ao link', () => {
    const ref = createRef<HTMLDivElement>();
    render(<Image src="a.png" alt="A" zoomable ref={ref} />);
    expect(ref.current?.tagName).toBe('A');
  });
});
