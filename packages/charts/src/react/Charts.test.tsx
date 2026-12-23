import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';
import {
  AreaChart,
  BarChart,
  ComboChart,
  DonutChart,
  FunnelChart,
  GaugeChart,
  Heatmap,
  LineChart,
  MapChart,
  PieChart,
  RadarChart,
  ScatterChart,
  Sparkline,
  TreemapChart,
  WaterfallChart,
} from './index';
import { brazilMap } from '../maps/br';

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

describe('tipos novos', () => {
  it('cada wrapper emite o markup do core com o tipo certo', () => {
    const points = [{ name: 'P', values: [], points: [{ x: 1, y: 2 }] }];
    const parts = { categories: ['a', 'b', 'c'], series: [{ name: 'V', values: [3, 2, 1] }] };
    const { container } = render(
      <>
        <PieChart title="pie" {...parts} width={300} />
        <ComboChart
          title="combo"
          categories={['a', 'b']}
          series={[
            { name: 'x', values: [1, 2] },
            { name: 'y', kind: 'line', values: [2, 1] },
          ]}
          referenceLines={[{ value: 1, label: 'L' }]}
          width={300}
        />
        <ScatterChart title="scatter" series={points} xLabel="X" width={300} />
        <RadarChart title="radar" {...parts} width={300} />
        <GaugeChart title="gauge" value={4} max={10} target={8} width={300} />
        <FunnelChart title="funnel" {...parts} width={300} />
        <WaterfallChart
          title="waterfall"
          categories={['a', 'b', 'c']}
          series={[{ name: 'V', values: [5, -2, 3] }]}
          totals={[0, 2]}
          width={300}
        />
        <Heatmap title="heat" {...parts} width={300} />
        <TreemapChart title="tree" {...parts} width={300} />
      </>,
    );
    const types = [...container.querySelectorAll('figure')].map((f) => f.dataset.type);
    expect(types).toEqual([
      'pie',
      'combo',
      'scatter',
      'radar',
      'gauge',
      'funnel',
      'waterfall',
      'heatmap',
      'treemap',
    ]);
    expect(container.querySelectorAll('.eds-chart-reference')).toHaveLength(1);
    expect(container.querySelectorAll('.eds-chart-target')).toHaveLength(1);
  });

  it('MapChart: desenho, lista e seleção pela lista; novo render igual não redesenha', async () => {
    const calls: unknown[] = [];
    const chart = (value: number) => (
      <MapChart
        title="Unidades"
        map={brazilMap}
        scale="quantile"
        categories={['SP', 'BA']}
        series={[{ name: 'Unidades', values: [value, 2] }]}
        width={600}
        onSelect={(d) => calls.push(d)}
      />
    );
    const { container, rerender } = render(chart(9));
    expect(container.querySelectorAll('.eds-chart-region')).toHaveLength(27);
    const before = container.querySelector('svg.eds-chart-svg');
    rerender(chart(9));
    expect(container.querySelector('svg.eds-chart-svg')).toBe(before);
    rerender(chart(1));
    const first = screen.getByRole('button', { name: 'Bahia 2' });
    expect(first.closest('li')).toBe(container.querySelector('.eds-chart-list > li'));
    await userEvent.click(first);
    expect(calls).toEqual([
      { category: 'BA', categoryIndex: 1, series: 'Unidades', seriesIndex: 0, value: 2 },
    ]);
  });

  it('onSelect liga selectable e recebe o detalhe', async () => {
    const calls: unknown[] = [];
    const { container } = render(
      <BarChart
        title="Sel"
        categories={['a', 'b']}
        series={[{ name: 'S', values: [1, 2] }]}
        width={300}
        stacked="percent"
        onSelect={(d) => calls.push(d)}
      />,
    );
    expect(container.querySelector('figure')!.hasAttribute('data-selectable')).toBe(true);
    const plot = container.querySelector<HTMLElement>('.eds-chart-plot')!;
    plot.focus();
    const user = userEvent.setup();
    await user.keyboard('{ArrowRight}{Enter}');
    expect(calls).toEqual([
      { category: 'a', categoryIndex: 0, series: 'S', seriesIndex: 0, value: 1 },
    ]);
  });
});
