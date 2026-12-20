import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ImageCompare } from '.';

const props = {
  before: 'antes.png',
  after: 'depois.png',
  beforeAlt: 'Fachada antes da reforma',
  afterAlt: 'Fachada depois da reforma',
  label: 'Comparar antes e depois',
};

describe('ImageCompare', () => {
  it('duas imagens e um controle deslizante nativo, com as classes do core', () => {
    const ref = createRef<HTMLDivElement>();
    render(<ImageCompare {...props} ref={ref} className="extra" width={800} height={600} />);
    expect(ref.current).toHaveClass('eds-image-compare', 'extra');
    expect(ref.current).toHaveAttribute('data-ready');
    expect(ref.current).toHaveAttribute('data-eds-before', 'Antes');
    expect(ref.current).toHaveAttribute('data-eds-after', 'Depois');
    expect(screen.getByAltText('Fachada antes da reforma')).toHaveAttribute('width', '800');
    const range = screen.getByRole('slider', { name: 'Comparar antes e depois' });
    expect(range).toHaveClass('eds-image-compare-range');
    expect(range).toHaveAttribute('type', 'range');
    expect(range).toHaveAttribute('aria-valuetext', 'Antes 50%, depois 50%');
    expect(ref.current?.style.getPropertyValue('--_compare')).toBe('50');
  });

  it('mover o controle escreve --_compare, o texto lido e avisa', () => {
    const onValueChange = vi.fn();
    render(<ImageCompare {...props} onValueChange={onValueChange} defaultValue={50} />);
    const range = screen.getByRole('slider');
    // O navegador move o valor nativo com as setas; aqui simulamos o evento de mudança.
    fireEvent.change(range, { target: { value: '60' } });
    expect(onValueChange).toHaveBeenCalledWith(60);
    expect(range).toHaveAttribute('aria-valuetext', 'Antes 60%, depois 40%');
    expect(
      (range.closest('.eds-image-compare') as HTMLElement).style.getPropertyValue('--_compare'),
    ).toBe('60');
  });

  it('controlado: o valor vem da prop e os textos são trocáveis', () => {
    const { rerender } = render(
      <ImageCompare
        {...props}
        value={30}
        texts={{ before: 'Before', after: 'After', valueText: (p) => `${p}% after` }}
      />,
    );
    const range = screen.getByRole('slider');
    expect(range).toHaveValue('30');
    expect(range).toHaveAttribute('aria-valuetext', '30% after');
    expect(range.closest('.eds-image-compare')).toHaveAttribute('data-eds-before', 'Before');
    rerender(<ImageCompare {...props} value={80} />);
    expect(range).toHaveValue('80');
  });
});
