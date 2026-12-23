import { afterEach, describe, expect, it } from 'vitest';
import { findInjections, XSS_TEXTS } from '../../behavior/src/test-utils/xss';
import { createChart, initCharts } from './index';
import { brazilMap } from './maps/br';
import type { ChartOptions, ChartType } from './types';

/** Segurança: rótulos e nomes que vêm de dados entram no SVG, na dica e na tabela como texto. */
const win = window as unknown as { __xss?: number };
const clean = () => {
  expect(findInjections(document)).toEqual([]);
  expect(win.__xss).toBeUndefined();
};
const TYPES: ChartType[] = [
  'bar',
  'line',
  'area',
  'donut',
  'sparkline',
  'pie',
  'combo',
  'scatter',
  'radar',
  'gauge',
  'funnel',
  'waterfall',
  'heatmap',
  'treemap',
  'map',
];

afterEach(() => {
  document.body.innerHTML = '';
  delete win.__xss;
});

describe.each(TYPES)('%s não executa texto vindo de dados', (type) => {
  it.each(XSS_TEXTS)('%s', (text) => {
    const el = document.createElement('figure');
    document.body.append(el);
    const options: ChartOptions = {
      type,
      title: text,
      description: text,
      xLabel: text,
      yLabel: text,
      width: 900,
      map: brazilMap,
      selectable: true,
      referenceLines: [{ value: 2, label: text }],
      bands: [{ from: 0, to: 10, label: text, tone: 'success' }],
      data: {
        categories: [text, 'b', 'c'],
        series: [
          {
            name: text,
            values: [3, 2, 1],
            ...(type === 'scatter' ? { points: [{ x: 1, y: 2, size: 3, label: text }] } : {}),
          },
        ],
      },
    };
    const chart = createChart(el, options);
    const plot = el.querySelector('.eds-chart-plot') as HTMLElement;
    plot.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(el.textContent?.replace(/\s+/g, ' ')).toContain(text.replace(/\s+/g, ' '));
    clean();
    chart.destroy();
    clean();
  });
});

describe('dados lidos da página', () => {
  it.each(XSS_TEXTS)('JSON com %s', (text) => {
    const data = JSON.stringify({ categories: [text], series: [{ name: text, values: [1] }] });
    const figure = document.createElement('figure');
    figure.setAttribute('data-eds-chart', 'bar');
    figure.setAttribute('data-eds-chart-title', text);
    const script = document.createElement('script');
    script.type = 'application/json';
    script.setAttribute('data-eds-chart-data', '');
    script.textContent = data.replaceAll('<', '\\u003c');
    figure.append(script);
    document.body.append(figure);
    const stop = initCharts(document);
    expect(figure.querySelector('svg.eds-chart-svg')).toBeTruthy();
    clean();
    stop();
    clean();
  });
});
