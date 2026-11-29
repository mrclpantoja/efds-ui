import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';
import { AreaChart, BarChart, DonutChart, LineChart, Sparkline } from './index';

const categories = ['Jan', 'Fev', 'Mar'];
const series = [
  { name: 'Receita', values: [10, 20, 15] },
  { name: 'Despesa', values: [5, 8, 7] },
];

describe('wrappers React', () => {
  it('BarChart emite o mesmo markup do core e repassa ref e className', () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(
      <BarChart
        ref={ref}
        className="extra"
        title="Resultado"
        description="Fictício"
        categories={categories}
        series={series}
        width={400}
        stacked
      />,
    );
    const fig = container.querySelector('figure')!;
    expect(ref.current).toBe(fig);
    expect(fig.className).toContain('eds-chart');
    expect(fig.className).toContain('extra');
    expect(fig.dataset.type).toBe('bar');
    expect(screen.getByRole('img', { name: /Gráfico de barras: Resultado/ })).toBeInTheDocument();
    expect(container.querySelectorAll('.eds-chart-bar')).toHaveLength(6);
  });

  it('tabela alternativa por botão e textos substituíveis', async () => {
    render(
      <LineChart
        title="Série"
        data={{ categories, series }}
        width={400}
        texts={{ showTable: 'Abrir dados' }}
      />,
    );
    const btn = screen.getByRole('button', { name: 'Abrir dados' });
    await userEvent.click(btn);
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(btn).toHaveAttribute('aria-expanded', 'true');
  });

  it('atualiza ao trocar os dados, sem recriar a figura', () => {
    const { container, rerender } = render(
      <AreaChart title="A" categories={categories} series={series} width={400} />,
    );
    const fig = container.querySelector('figure');
    rerender(
      <AreaChart
        title="A"
        categories={['x', 'y']}
        series={[{ name: 's', values: [1, 2] }]}
        width={400}
      />,
    );
    expect(container.querySelector('figure')).toBe(fig);
    expect(container.querySelector('svg.eds-chart-svg')!.getAttribute('aria-label')).toContain(
      '1 série, 2 categorias',
    );
  });

  it('DonutChart e Sparkline', () => {
    const { container } = render(
      <>
        <DonutChart
          title="Partes"
          categories={['A', 'B']}
          series={[{ name: 'v', values: [1, 3] }]}
          width={300}
        />
        <Sparkline title="Pedidos" values={[1, 4, 2]} />
      </>,
    );
    expect(container.querySelectorAll('.eds-chart-slice')).toHaveLength(2);
    expect(screen.getByRole('img', { name: /Tendência: Pedidos/ })).toBeInTheDocument();
  });

  it('desmonta limpando o conteúdo', () => {
    const { container, unmount } = render(
      <BarChart title="x" categories={categories} series={series} width={400} />,
    );
    unmount();
    expect(container.innerHTML).toBe('');
  });
});
