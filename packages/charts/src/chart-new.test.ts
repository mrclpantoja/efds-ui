import { afterEach, describe, expect, it } from 'vitest';
import { createChart, initCharts, resetMessages } from './index';
import { foldSlices, normalizeData, readJsonOptions, readTable, readTableTotals } from './model';
import { squarify } from './draw-treemap';
import { waterfallSteps } from './draw-waterfall';
import type { ChartData, ChartOptions, ChartSelectDetail } from './types';

const cats = ['Jan', 'Fev', 'Mar', 'Abr'];
const base: ChartData = {
  categories: cats,
  series: [
    { name: 'A', values: [10, 20, 15, 30] },
    { name: 'B', values: [5, 8, null, 12] },
  ],
};

function mount(options: Partial<ChartOptions> & { type: ChartOptions['type'] }, data = base) {
  const el = document.createElement('figure');
  document.body.append(el);
  const c = createChart(el, { data, title: 'Teste', width: 400, ...options });
  return { el, c };
}
const key = (el: HTMLElement, k: string) =>
  el
    .querySelector('.eds-chart-plot')!
    .dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
const status = (el: HTMLElement) => el.querySelector('.eds-chart-status')!.textContent;
const label = (el: HTMLElement) =>
  el.querySelector('svg.eds-chart-svg')!.getAttribute('aria-label')!;
const rows = (el: HTMLElement) => el.querySelectorAll('.eds-chart-table tbody tr').length;

afterEach(() => {
  document.body.innerHTML = '';
  resetMessages();
});

describe('pie', () => {
  const data: ChartData = {
    categories: ['A', 'B', 'C'],
    series: [{ name: 'Q', values: [50, 30, 20] }],
  };
  it('desenha fatias sem furo, sem total no centro, e fala como a rosca', () => {
    const { el } = mount({ type: 'pie' }, data);
    expect(el.dataset.type).toBe('pie');
    expect(el.querySelectorAll('.eds-chart-slice')).toHaveLength(3);
    expect(el.querySelector('.eds-chart-center-value')).toBeNull();
    expect(label(el)).toContain('Gráfico de pizza: Teste. 3 partes, total 100.');
    expect(rows(el)).toBe(3);
  });
  it('teclado percorre fatias e fala a participação', () => {
    const { el } = mount({ type: 'pie' }, data);
    key(el, 'ArrowRight');
    expect(status(el)).toBe('A: 50 (50%).');
    key(el, 'End');
    expect(status(el)).toBe('C: 20 (20%).');
  });
  it('uma fatia só preenche o círculo; tudo zero não quebra', () => {
    const one = mount({ type: 'pie' }, { categories: ['A'], series: [{ name: 'Q', values: [7] }] });
    expect(one.el.querySelectorAll('.eds-chart-slice')).toHaveLength(1);
    const zero = mount(
      { type: 'pie' },
      { categories: ['A', 'B'], series: [{ name: 'Q', values: [0, 0] }] },
    );
    expect(zero.el.querySelectorAll('.eds-chart-slice')).toHaveLength(0);
  });
});

describe('combo', () => {
  const data: ChartData = {
    categories: cats,
    series: [
      { name: 'Realizado', values: [10, 20, -5, 30] },
      { name: 'Meta', kind: 'line', values: [15, 15, null, 25] },
    ],
  };
  it('barras e linha no mesmo eixo, com marcador só na linha', () => {
    const { el } = mount({ type: 'combo' }, data);
    expect(el.querySelectorAll('.eds-chart-bar')).toHaveLength(4);
    expect(el.querySelectorAll('svg.eds-chart-svg .eds-chart-line.eds-chart-s2')).toHaveLength(1);
    expect(el.querySelectorAll('svg.eds-chart-svg .eds-chart-marker.eds-chart-s2')).toHaveLength(3);
    expect(label(el)).toContain('Gráfico combinado: Teste');
  });
  it('legenda usa chave de linha para a série line e a tabela marca o tipo', () => {
    const { el } = mount({ type: 'combo' }, data);
    expect(
      el.querySelectorAll('.eds-chart-legend li')[1]!.querySelector('.eds-chart-line'),
    ).not.toBeNull();
    expect(el.querySelector('th[data-eds-kind="line"]')?.textContent).toBe('Meta');
    expect(el.querySelector('th[data-eds-kind="bar"]')?.textContent).toBe('Realizado');
  });
  it('teclado: setas trocam categoria e série; valor nulo vira traço', () => {
    const { el } = mount({ type: 'combo' }, data);
    key(el, 'ArrowRight');
    key(el, 'ArrowRight');
    key(el, 'ArrowRight');
    key(el, 'ArrowDown');
    expect(status(el)).toBe('Mar, Meta: —.');
  });
  it('linha de referência entra no resumo falado', () => {
    const { el } = mount({ type: 'combo', referenceLines: [{ value: 12, label: 'Piso' }] }, data);
    expect(label(el)).toContain('Referência: Piso, 12.');
    expect(el.querySelectorAll('.eds-chart-reference')).toHaveLength(1);
  });
});

describe('referenceLines e stacked percent', () => {
  it('bar, line e area desenham a linha tracejada e falam a referência', () => {
    for (const type of ['bar', 'line', 'area'] as const) {
      const { el } = mount({ type, referenceLines: [{ value: 100, label: 'Meta' }] });
      expect(el.querySelector('.eds-chart-reference-label')?.textContent).toBe('Meta: 100');
      expect(label(el)).toContain('Referência: Meta, 100.');
      document.body.innerHTML = '';
    }
  });
  it('bar horizontal também', () => {
    const { el } = mount({
      type: 'bar',
      orientation: 'horizontal',
      referenceLines: [{ value: 5, label: 'L' }],
    });
    expect(el.querySelectorAll('.eds-chart-reference')).toHaveLength(1);
  });
  it('referências inválidas são ignoradas', () => {
    const { el } = mount({
      type: 'line',
      referenceLines: [
        { value: Number.NaN, label: 'x' },
        { value: 3, label: 'ok' },
      ],
    });
    expect(el.querySelectorAll('.eds-chart-reference')).toHaveLength(1);
  });
  it("stacked: 'percent' vai a 100%, a dica mostra valor e participação e a fala também", () => {
    const { el } = mount({ type: 'bar', stacked: 'percent' });
    expect(el.textContent).toContain('100%');
    key(el, 'ArrowRight');
    expect(status(el)).toBe('Jan, A: 10 (66,7%).');
    expect(el.querySelector('.eds-chart-tooltip-rows')!.textContent).toContain('10 · 66,7%');
  });
  it('percent ignora referência e negativos contam zero; area também', () => {
    const { el } = mount(
      { type: 'area', stacked: 'percent', referenceLines: [{ value: 1, label: 'x' }] },
      {
        categories: ['a', 'b'],
        series: [
          { name: 'A', values: [1, -3] },
          { name: 'B', values: [1, 0] },
        ],
      },
    );
    expect(el.querySelectorAll('.eds-chart-reference')).toHaveLength(0);
    expect(el.querySelectorAll('.eds-chart-area-fill')).toHaveLength(2);
  });
});

describe('scatter', () => {
  const data: ChartData = {
    categories: [],
    series: [
      {
        name: 'A',
        values: [],
        points: [
          { x: 3, y: 5, label: 'Três' },
          { x: 1, y: 2 },
          { x: 2, y: 9 },
        ],
      },
      { name: 'B', values: [], points: [{ x: 4, y: 1 }] },
    ],
  };
  it('marcadores por série, resumo e tabela de pontos', () => {
    const { el } = mount({ type: 'scatter', xLabel: 'Horas', yLabel: 'Notas' }, data);
    expect(el.querySelectorAll('svg.eds-chart-svg .eds-chart-marker')).toHaveLength(4);
    expect(label(el)).toContain(
      'Gráfico de dispersão: Teste. 2 séries, 4 pontos. Horas: de 1 a 4. Notas: de 1 a 9.',
    );
    expect(rows(el)).toBe(4);
    expect(el.querySelectorAll('.eds-chart-table thead th')[2]!.textContent).toBe('Horas');
  });
  it('com size vira bolha e usa o tipo "bolhas"', () => {
    const { el } = mount(
      { type: 'scatter' },
      {
        categories: [],
        series: [
          {
            name: 'P',
            values: [],
            points: [
              { x: 1, y: 1, size: 5 },
              { x: 2, y: 2, size: 50 },
              { x: 3, y: 3 },
            ],
          },
        ],
      },
    );
    const r = [...el.querySelectorAll('.eds-chart-bubble')].map((c) => Number(c.getAttribute('r')));
    expect(r).toHaveLength(3);
    expect(Math.max(...r)).toBeGreaterThan(Math.min(...r));
    expect(label(el)).toContain('Gráfico de bolhas');
    expect(el.querySelectorAll('.eds-chart-table thead th')).toHaveLength(5);
  });
  it('setas seguem a ordem por x; Home e End vão às pontas', () => {
    const { el } = mount({ type: 'scatter' }, data);
    key(el, 'ArrowRight');
    expect(status(el)).toContain('Ponto 2');
    key(el, 'ArrowRight');
    expect(status(el)).toContain('Ponto 3');
    key(el, 'End');
    expect(status(el)).toContain('B, Ponto 1');
    key(el, 'Home');
    expect(status(el)).toContain('A, Ponto 2: X 1, Y 2.');
  });
  it('um ponto só, pontos inválidos descartados, sem pontos = sem dados', () => {
    const one = mount(
      { type: 'scatter' },
      { categories: [], series: [{ name: 'A', values: [], points: [{ x: 1, y: 1 }] }] },
    );
    expect(one.el.querySelectorAll('svg.eds-chart-svg .eds-chart-marker')).toHaveLength(1);
    const bad = normalizeData(
      { series: [{ name: 'A', points: [{ x: 'a', y: 1 }, { x: '2,5', y: '3' }, null] }] },
      'scatter',
    );
    expect(bad.series[0]!.points).toEqual([{ x: 2.5, y: 3 }]);
    const none = mount(
      { type: 'scatter' },
      { categories: [], series: [{ name: 'A', values: [], points: [] }] },
    );
    expect(none.el.querySelector('.eds-chart-empty')).not.toBeNull();
    expect(none.el.querySelector('.eds-chart-plot')!.hasAttribute('tabindex')).toBe(false);
  });
});

describe('radar', () => {
  const data: ChartData = {
    categories: ['a', 'b', 'c', 'd'],
    series: [
      { name: 'S1', values: [3, 5, 2, 4] },
      { name: 'S2', values: [1, null, 4, 2] },
    ],
  };
  it('polígono por série, marcadores de formato próprio e resumo', () => {
    const { el } = mount({ type: 'radar' }, data);
    // A série com critério sem dado fica sem área e com o contorno interrompido (nada vai ao centro).
    expect(el.querySelectorAll('.eds-chart-area-fill')).toHaveLength(1);
    const lines = [...el.querySelectorAll('svg.eds-chart-svg .eds-chart-line')].map(
      (p) => p.getAttribute('d') ?? '',
    );
    expect(lines[0]).toMatch(/Z$/);
    expect(lines[1]).not.toMatch(/Z$/);
    expect(lines[1]?.match(/M/g)).toHaveLength(2);
    expect(el.querySelectorAll('svg.eds-chart-svg .eds-chart-marker')).toHaveLength(7);
    expect(label(el)).toContain('Gráfico de radar: Teste. 2 séries, 4 categorias.');
    expect(rows(el)).toBe(4);
  });
  it('mais de 3 séries e 8 critérios são cortados; menos de 3 critérios = aviso', () => {
    const big = normalizeData(
      {
        categories: Array.from({ length: 12 }, (_, i) => `c${i}`),
        series: Array.from({ length: 5 }, (_, i) => ({ name: `s${i}`, values: [1] })),
      },
      'radar',
    );
    expect(big.categories).toHaveLength(8);
    expect(big.series).toHaveLength(3);
    const { el } = mount(
      { type: 'radar' },
      { categories: ['a', 'b'], series: [{ name: 's', values: [1, 2] }] },
    );
    expect(el.querySelector('.eds-chart-empty')?.textContent).toBe(
      'O radar precisa de 3 a 8 critérios.',
    );
  });
  it('teclado: setas percorrem critérios e séries', () => {
    const { el } = mount({ type: 'radar' }, data);
    key(el, 'ArrowRight');
    key(el, 'ArrowDown');
    expect(status(el)).toBe('a, S2: 1.');
    key(el, 'End');
    expect(status(el)).toBe('d, S2: 2.');
  });
});

describe('gauge', () => {
  const bands = [
    { from: 0, to: 50, label: 'Crítico', tone: 'danger' as const },
    { from: 50, to: 80, label: 'Atenção', tone: 'warning' as const },
    { from: 80, to: 100, label: 'Meta', tone: 'success' as const },
  ];
  const data: ChartData = {
    categories: ['Execução'],
    series: [{ name: 'Execução', values: [62] }],
  };
  it('número em texto real, faixa atual por nome, meta e legenda de faixas', () => {
    const { el } = mount({ type: 'gauge', bands, target: 80 }, data);
    expect(el.querySelector('.eds-chart-center-value')?.textContent).toBe('62');
    expect(el.querySelector('.eds-chart-center-label')?.textContent).toBe('Atenção');
    expect(el.querySelectorAll('.eds-chart-band')).toHaveLength(3);
    expect(el.querySelector('.eds-chart-target')).not.toBeNull();
    expect(label(el)).toContain('62, em uma escala de 0 a 100. Faixa atual: Atenção. Meta: 80.');
    expect(
      [...el.querySelectorAll('.eds-chart-legend li > span:first-of-type')].map(
        (s) => s.textContent,
      ),
    ).toEqual(['Crítico', 'Atenção', 'Meta']);
    expect(el.querySelectorAll('.eds-chart-table th')[1]!.textContent).toBe('Valor');
  });
  it('sem faixas: arco preenchido, sem legenda; sem categoria', () => {
    const { el } = mount(
      { type: 'gauge', max: 50 },
      { categories: [], series: [{ name: 'X', values: [80] }] },
    );
    expect(el.querySelector('.eds-chart-slice')).not.toBeNull();
    expect(el.querySelector<HTMLElement>('.eds-chart-legend')!.hidden).toBe(true);
    expect(el.querySelector('.eds-chart-center-value')?.textContent).toBe('80');
  });
  it('valor zero e nulo', () => {
    const zero = mount(
      { type: 'gauge' },
      { categories: ['a'], series: [{ name: 'X', values: [0] }] },
    );
    expect(zero.el.querySelector('.eds-chart-center-value')?.textContent).toBe('0');
    const nul = mount(
      { type: 'gauge' },
      { categories: ['a'], series: [{ name: 'X', values: [null] }] },
    );
    expect(nul.el.querySelector('.eds-chart-empty')).not.toBeNull();
  });
  it('teclado fala valor, faixa e meta', () => {
    const { el } = mount({ type: 'gauge', bands, target: 80 }, data);
    key(el, 'ArrowRight');
    expect(status(el)).toBe('Execução: 62. Faixa atual: Atenção. Meta: 80.');
  });
});

describe('funnel', () => {
  const data: ChartData = {
    categories: ['Entrada', 'Triagem', 'Final'],
    series: [{ name: 'Qtd', values: [100, 60, 15] }],
  };
  it('uma faixa por etapa, resumo com maior perda e tabela com conversão', () => {
    const { el } = mount({ type: 'funnel' }, data);
    expect(el.querySelectorAll('.eds-chart-funnel-stage')).toHaveLength(3);
    expect(label(el)).toContain(
      '3 etapas, de 100 a 15 (15% do início). Maior perda: de Triagem para Final (75%).',
    );
    const cells = [
      ...el.querySelectorAll('.eds-chart-table tbody tr')[2]!.querySelectorAll('td'),
    ].map((t) => t.textContent);
    expect(cells).toEqual(['15', '15%', '25%']);
  });
  it('teclado (cima/baixo) fala o valor e a participação do início', () => {
    const { el } = mount({ type: 'funnel' }, data);
    key(el, 'ArrowDown');
    key(el, 'ArrowDown');
    expect(status(el)).toBe('Triagem: 60 (60%).');
  });
  it('zero, uma etapa e estreito', () => {
    const z = mount(
      { type: 'funnel', width: 300 },
      { categories: ['a', 'b'], series: [{ name: 'Q', values: [10, 0] }] },
    );
    expect(z.el.querySelectorAll('.eds-chart-funnel-stage')).toHaveLength(2);
    const one = mount(
      { type: 'funnel', width: 300 },
      { categories: ['a'], series: [{ name: 'Q', values: [5] }] },
    );
    expect(one.el.querySelectorAll('.eds-chart-funnel-stage')).toHaveLength(1);
  });
});

describe('waterfall', () => {
  const data: ChartData = {
    categories: ['Inicial', 'Receita', 'Custo', 'Final'],
    series: [{ name: 'Caixa', values: [100, 50, -30, null] }],
  };
  it('saldo, entrada e saída com sinal escrito e legenda de três tipos', () => {
    const { el } = mount({ type: 'waterfall', totals: [0, 3], width: 600 }, data);
    expect(el.querySelectorAll('.eds-chart-bar')).toHaveLength(4);
    const labels = [...el.querySelectorAll('.eds-chart-value-label')].map((t) => t.textContent);
    expect(labels).toEqual(['100', '+50', '−30', '120']);
    expect(el.querySelector('.eds-chart-bar.eds-chart-s3')).not.toBeNull();
    expect(el.querySelector('.eds-chart-bar.eds-chart-s2')).not.toBeNull();
    expect([...el.querySelectorAll('.eds-chart-legend li span')].map((s) => s.textContent)).toEqual(
      ['Entrada', 'Saída', 'Saldo'],
    );
    expect(label(el)).toContain('4 etapas, de 100 a 120. Entradas: 50. Saídas: 30.');
    expect(el.querySelectorAll('.eds-chart-table tr[data-eds-total]')).toHaveLength(2);
  });
  it('waterfallSteps acumula e saldo sem valor assume o acumulado', () => {
    const s = waterfallSteps([10, 5, -2, null], [0, 3]);
    expect(s.map((x) => x.balance)).toEqual([10, 15, 13, 13]);
    expect(s[3]!.kind).toBe('total');
  });
  it('teclado fala variação e saldo; só um item; estreito mostra só o sinal', () => {
    const { el } = mount({ type: 'waterfall', totals: [0] }, data);
    key(el, 'ArrowRight');
    key(el, 'ArrowRight');
    key(el, 'ArrowRight');
    expect(status(el)).toBe('Custo: −30. Saldo: 120.');
    const narrow = mount(
      { type: 'waterfall', width: 120, totals: [0] },
      { categories: cats, series: [{ name: 'C', values: [1000, 500, -300, 0] }] },
    );
    expect(
      [...narrow.el.querySelectorAll('.eds-chart-value-label')].map((t) => t.textContent),
    ).toEqual(['+', '−', '0']);
    const one = mount(
      { type: 'waterfall' },
      { categories: ['x'], series: [{ name: 's', values: [4] }] },
    );
    expect(one.el.querySelectorAll('.eds-chart-bar')).toHaveLength(1);
  });
});

describe('heatmap', () => {
  const data: ChartData = {
    categories: ['0', '1', '2'],
    series: [
      { name: 'Seg', values: [1, 5, 10] },
      { name: 'Ter', values: [null, 0, 3] },
    ],
  };
  it('células por linha e coluna, escala de 5 degraus, valor escrito e vazio tracejado', () => {
    const { el } = mount({ type: 'heatmap', width: 500 }, data);
    expect(el.querySelectorAll('.eds-chart-cell')).toHaveLength(6);
    expect(el.querySelectorAll('.eds-chart-cell-empty')).toHaveLength(1);
    expect(el.querySelector('.eds-chart-cell.eds-chart-q5')).not.toBeNull();
    expect(el.querySelector('.eds-chart-cell.eds-chart-q1')).not.toBeNull();
    expect(el.querySelectorAll('.eds-chart-cell-text')).toHaveLength(5);
    expect(el.querySelector('.eds-chart-legend-scale')).not.toBeNull();
  });
  it('mais de 8 linhas (sem o limite das séries)', () => {
    const many = normalizeData(
      {
        categories: ['a'],
        series: Array.from({ length: 20 }, (_, i) => ({ name: `r${i}`, values: [i] })),
      },
      'heatmap',
    );
    expect(many.series).toHaveLength(20);
    const { el } = mount({ type: 'heatmap' }, many);
    expect(el.querySelectorAll('.eds-chart-cell')).toHaveLength(20);
  });
  it('negativos usam a escala divergente (classes n)', () => {
    const { el } = mount(
      { type: 'heatmap' },
      { categories: ['a', 'b'], series: [{ name: 'r', values: [-4, 4] }] },
    );
    expect(el.querySelector('.eds-chart-n5')).not.toBeNull();
    expect(el.querySelector('.eds-chart-q5')).not.toBeNull();
  });
  it('quatro setas andam na matriz; Home e End na linha', () => {
    const { el } = mount({ type: 'heatmap' }, data);
    key(el, 'ArrowRight');
    key(el, 'ArrowRight');
    key(el, 'ArrowDown');
    expect(status(el)).toBe('1, Ter: 0.');
    key(el, 'ArrowUp');
    key(el, 'End');
    expect(status(el)).toBe('2, Seg: 10.');
    key(el, 'ArrowLeft');
    expect(status(el)).toBe('1, Seg: 5.');
    key(el, 'Home');
    expect(status(el)).toBe('0, Seg: 1.');
  });
  it('uma célula e largura estreita', () => {
    const { el } = mount(
      { type: 'heatmap', width: 200 },
      { categories: ['a'], series: [{ name: 'r', values: [3] }] },
    );
    expect(el.querySelectorAll('.eds-chart-cell')).toHaveLength(1);
  });
});

describe('treemap', () => {
  const data: ChartData = {
    categories: ['A', 'B', 'C', 'D'],
    series: [{ name: 'V', values: [10, 40, 0, 25] }],
  };
  it('ordena do maior para o menor, omite zero e escreve nome e valor quando cabe', () => {
    const { el } = mount({ type: 'treemap', width: 600 }, data);
    expect(el.querySelectorAll('.eds-chart-tile')).toHaveLength(3);
    const names = [...el.querySelectorAll('.eds-chart-cell-text')].map((t) => t.textContent);
    expect(names[0]).toBe('B');
    expect(label(el)).toContain('Mapa de árvore: Teste. 4 partes, total 75. Maior: B, 40 (53,3%).');
    expect(rows(el)).toBe(4);
  });
  it('acima de 30 itens agrupa em Outros (neutro)', () => {
    const big: ChartData = {
      categories: Array.from({ length: 35 }, (_, i) => `i${i}`),
      series: [{ name: 'V', values: Array.from({ length: 35 }, (_, i) => i + 1) }],
    };
    const folded = foldSlices(big, 'Outros', 30, true);
    expect(folded.data.categories).toHaveLength(30);
    expect(folded.other).toBe(29);
    const { el } = mount({ type: 'treemap' }, big);
    expect(el.querySelectorAll('.eds-chart-tile')).toHaveLength(30);
    expect(el.querySelectorAll('rect.eds-chart-tile-other')).toHaveLength(1);
  });
  it('teclado segue a ordem por valor', () => {
    const { el } = mount({ type: 'treemap' }, data);
    key(el, 'ArrowRight');
    expect(status(el)).toBe('B: 40 (53,3%).');
    key(el, 'ArrowRight');
    expect(status(el)).toBe('D: 25 (33,3%).');
    key(el, 'End');
    expect(status(el)).toBe('A: 10 (13,3%).');
  });
  it('squarify preenche o retângulo; uma parte só ocupa tudo; só zeros = sem dados', () => {
    const r = squarify([6, 3, 1], 0, 0, 100, 50);
    expect(r.reduce((a, q) => a + q!.w * q!.h, 0)).toBeCloseTo(5000, 3);
    expect(squarify([5], 0, 0, 10, 10)[0]).toEqual({ x: 0, y: 0, w: 10, h: 10 });
    const { el } = mount(
      { type: 'treemap' },
      { categories: ['a'], series: [{ name: 'V', values: [0] }] },
    );
    expect(el.querySelector('.eds-chart-empty')).not.toBeNull();
  });
});

describe('eds:chart-select', () => {
  it('Enter e Espaço na marca ativa emitem o detalhe; sem selectable não emitem; Esc limpa', () => {
    const { el } = mount({ type: 'bar', selectable: true });
    const got: ChartSelectDetail[] = [];
    el.addEventListener('eds:chart-select', (e) =>
      got.push((e as CustomEvent<ChartSelectDetail>).detail),
    );
    key(el, 'Enter');
    expect(got).toHaveLength(0);
    key(el, 'ArrowRight');
    key(el, 'ArrowRight');
    key(el, 'ArrowDown');
    key(el, 'Enter');
    key(el, ' ');
    expect(got).toHaveLength(2);
    expect(got[0]).toEqual({
      category: 'Fev',
      categoryIndex: 1,
      series: 'B',
      seriesIndex: 1,
      value: 8,
    });
    expect(el.hasAttribute('data-selectable')).toBe(true);
    key(el, 'Escape');
    key(el, 'Enter');
    expect(got).toHaveLength(2);
    const off = mount({ type: 'bar' });
    const none: unknown[] = [];
    off.el.addEventListener('eds:chart-select', (e) => none.push(e));
    key(off.el, 'ArrowRight');
    key(off.el, 'Enter');
    expect(none).toHaveLength(0);
    expect(off.el.hasAttribute('data-selectable')).toBe(false);
  });
  it('scatter leva o ponto; treemap leva a categoria', () => {
    const sc = mount(
      { type: 'scatter', selectable: true },
      {
        categories: [],
        series: [{ name: 'A', values: [], points: [{ x: 1, y: 2, label: 'P' }] }],
      },
    );
    const got: ChartSelectDetail[] = [];
    sc.el.addEventListener('eds:chart-select', (e) =>
      got.push((e as CustomEvent<ChartSelectDetail>).detail),
    );
    key(sc.el, 'ArrowRight');
    key(sc.el, 'Enter');
    expect(got[0]).toMatchObject({
      category: 'P',
      series: 'A',
      value: 2,
      point: { x: 1, y: 2, label: 'P' },
    });
    const tm = mount(
      { type: 'treemap', selectable: true },
      { categories: ['a', 'b'], series: [{ name: 'V', values: [1, 9] }] },
    );
    const t: ChartSelectDetail[] = [];
    tm.el.addEventListener('eds:chart-select', (e) =>
      t.push((e as CustomEvent<ChartSelectDetail>).detail),
    );
    key(tm.el, 'ArrowRight');
    key(tm.el, 'Enter');
    // A árvore ordena as partes, mas o índice é o dos dados recebidos.
    expect(t[0]).toMatchObject({ category: 'b', categoryIndex: 1, value: 9 });
  });

  it('"Outros" sai com índice -1 e fica fora da escala de cor; a dica diz que Enter seleciona', () => {
    const { el } = mount(
      { type: 'treemap', selectable: true },
      {
        categories: Array.from({ length: 40 }, (_, i) => `P${i}`),
        series: [{ name: 'V', values: Array.from({ length: 40 }, () => 10) }],
      },
    );
    const got: ChartSelectDetail[] = [];
    el.addEventListener('eds:chart-select', (e) =>
      got.push((e as CustomEvent<ChartSelectDetail>).detail),
    );
    key(el, 'End');
    key(el, 'Enter');
    expect(got[0]).toMatchObject({ category: 'Outros', categoryIndex: -1, value: 110 });
    expect(el.querySelector('.eds-chart-legend')).toHaveTextContent('Maior: 10');
    expect(el.querySelector('.eds-chart-plot')?.getAttribute('aria-label')).toContain(
      'Enter seleciona',
    );
    expect(
      mount({ type: 'bar' }).el.querySelector('.eds-chart-plot')?.getAttribute('aria-label'),
    ).not.toContain('Enter');
  });
});

describe('HTML e dados', () => {
  it('JSON com bands, target e referenceLines; atributos novos; totais pela tabela', () => {
    document.body.innerHTML = `<figure data-eds-chart="gauge" data-eds-chart-title="G" data-eds-chart-selectable data-eds-chart-width="400">
      <script type="application/json" data-eds-chart-data>{"categories":["x"],"series":[{"name":"x","values":[30]}],"bands":[{"from":0,"to":50,"label":"Baixo","tone":"danger"},{"from":50,"to":100,"label":"Alto","tone":"success"}],"target":70}</script></figure>
      <figure data-eds-chart="bar" data-eds-chart-stacked="percent" data-eds-chart-width="400"><script type="application/json" data-eds-chart-data>{"categories":["a"],"series":[{"name":"s","values":[1]}],"referenceLines":[{"value":2,"label":"R"}]}</script></figure>
      <figure data-eds-chart="scatter" data-eds-chart-x-label="Eixo" data-eds-chart-y-label="Y" data-eds-chart-width="400"><script type="application/json" data-eds-chart-data>{"series":[{"name":"s","points":[{"x":1,"y":2}]}]}</script></figure>
      <figure data-eds-chart="waterfall" data-eds-chart-width="400"><table><thead><tr><th>Etapa</th><th>Valor</th></tr></thead><tbody><tr data-eds-total><td>Ini</td><td data-value="10">10</td></tr><tr><td>Mais</td><td>+5</td></tr><tr data-eds-total><td>Fim</td><td data-value="15">15</td></tr></tbody></table></figure>`;
    const stop = initCharts(document);
    const [g, b, s, w] = [...document.querySelectorAll<HTMLElement>('figure')];
    expect(g!.dataset.type).toBe('gauge');
    expect(g!.hasAttribute('data-selectable')).toBe(true);
    expect(g!.querySelector('.eds-chart-center-label')?.textContent).toBe('Baixo');
    expect(g!.querySelector('.eds-chart-target')).not.toBeNull();
    expect(b!.querySelector('.eds-chart-svg')!.getAttribute('aria-label')).not.toContain(
      'Referência',
    );
    expect(s!.querySelector('.eds-chart-axis-label')?.textContent).toBe('Eixo');
    expect(w!.querySelectorAll('.eds-chart-bar')).toHaveLength(3);
    expect(w!.querySelectorAll('.eds-chart-table tr[data-eds-total]')).toHaveLength(2);
    stop();
  });
  it('readTable lê kind e totais; readJsonOptions limpa lixo', () => {
    const t = document.createElement('table');
    t.innerHTML =
      '<thead><tr><th>c</th><th data-eds-kind="line">m</th><th>r</th></tr></thead><tbody><tr data-eds-total><td>a</td><td>1</td><td>2</td></tr><tr><td>b</td><td>3</td><td>4</td></tr></tbody>';
    expect(readTable(t, 'combo')!.series.map((x) => x.kind)).toEqual(['line', undefined]);
    expect(readTableTotals(t)).toEqual([0]);
    const el = document.createElement('div');
    el.innerHTML =
      '<script data-eds-chart-data>{"referenceLines":[{"value":"x"},{"value":3,"label":"ok"}],"bands":[{"from":5,"to":1}],"totals":[0,2],"target":"7","min":"a"}</script>';
    expect(readJsonOptions(el)).toEqual({
      referenceLines: [{ value: 3, label: 'ok' }],
      bands: [],
      totals: [0, 2],
      target: 7,
    });
  });
  it('dados inválidos não quebram nenhum tipo', () => {
    for (const type of [
      'pie',
      'combo',
      'scatter',
      'radar',
      'gauge',
      'funnel',
      'waterfall',
      'heatmap',
      'treemap',
    ] as const) {
      const { el } = mount({ type }, null as unknown as ChartData);
      expect(el.querySelector('.eds-chart-empty')).not.toBeNull();
      document.body.innerHTML = '';
    }
  });
  it('update troca o tipo e destroy limpa os atributos', () => {
    const { c, el } = mount({ type: 'bar', selectable: true });
    c.update(base, { type: 'heatmap' });
    expect(el.dataset.type).toBe('heatmap');
    c.destroy();
    expect(el.hasAttribute('data-selectable')).toBe(false);
  });
});

describe('teclado e fala', () => {
  const data: ChartData = {
    categories: ['Recebidos', 'Triados', 'Concluídos'],
    series: [{ name: 'Pedidos', values: [100, 60, 30] }],
  };

  it('funil: as quatro setas percorrem as etapas', () => {
    const { el } = mount({ type: 'funnel' }, data);
    key(el, 'ArrowRight');
    key(el, 'ArrowRight');
    expect(status(el)).toContain('Triados');
    key(el, 'ArrowLeft');
    expect(status(el)).toContain('Recebidos');
    key(el, 'ArrowDown');
    expect(status(el)).toContain('Triados');
  });

  it('a mesma marca repetida muda o texto, para a região ser lida de novo', () => {
    const { el } = mount({ type: 'funnel' }, data);
    key(el, 'End');
    const first = status(el);
    key(el, 'End');
    expect(status(el)).not.toBe(first);
    expect(status(el)?.trim()).toBe(first);
  });

  it('cascata estreita: os nomes inclinam em vez de sumir', () => {
    const names = ['Saldo inicial', 'Repasses', 'Pessoal', 'Custeio', 'Saldo final'];
    const { el } = mount(
      { type: 'waterfall', totals: [0, 4], width: 250 },
      { categories: names, series: [{ name: 'R$', values: [500, 320, -410, -90, null] }] },
    );
    const ticks = Array.from(el.querySelectorAll('.eds-chart-tick')).map((t) => t.textContent);
    expect(ticks).toEqual(expect.arrayContaining(names));
  });
});

describe('seleção pelo ponteiro', () => {
  const svgOf = (el: HTMLElement) => el.querySelector('svg.eds-chart-svg') as SVGSVGElement;
  const fire = (target: Element, type: string, x: number, y: number) =>
    target.dispatchEvent(new MouseEvent(type, { clientX: x, clientY: y, bubbles: true }));
  const listen = (el: HTMLElement) => {
    const seen: ChartSelectDetail[] = [];
    el.addEventListener('eds:chart-select', (e) =>
      seen.push((e as CustomEvent<ChartSelectDetail>).detail),
    );
    return seen;
  };
  /** Centro do marcador: o ponto médio dos números do caminho. */
  const centre = (mark: Element) => {
    const n = (mark.getAttribute('d') ?? '').match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
    return { x: n[0] ?? 0, y: n[1] ?? 0 };
  };

  it('linha: clique fora do ponto informa a série mais próxima, não a primeira', () => {
    const { el } = mount({ type: 'line', selectable: true });
    const seen = listen(el);
    const mark = el.querySelector('.eds-chart-marker[data-i="1"][data-s="1"]') as Element;
    const { x, y } = centre(mark);
    fire(svgOf(el), 'click', x, y - 3);
    expect(seen[0]).toMatchObject({ category: 'Fev', series: 'B', seriesIndex: 1, value: 8 });
  });

  it('barras: acima de uma barra baixa vale a barra daquela coluna; categoria vazia não emite', () => {
    const data: ChartData = {
      categories: ['Jan', 'Fev'],
      series: [
        { name: 'A', values: [100, null] },
        { name: 'B', values: [5, null] },
      ],
    };
    const { el } = mount({ type: 'bar', selectable: true }, data);
    const seen = listen(el);
    const bar = el.querySelector('.eds-chart-bar[data-i="0"][data-s="1"]') as Element;
    const x = centre(bar).x + 4;
    fire(svgOf(el), 'click', x, 30);
    expect(seen).toHaveLength(1);
    expect(seen[0]).toMatchObject({ series: 'B', value: 5 });
    fire(svgOf(el), 'click', 340, 100);
    expect(seen).toHaveLength(1);
  });

  it.each(['heatmap', 'treemap'] as const)(
    '%s: mover o ponteiro dentro da célula não a retira do SVG (o clique se perderia)',
    async (type) => {
      const data =
        type === 'treemap'
          ? { categories: cats, series: [{ name: 'A', values: [10, 20, 15, 30] }] }
          : base;
      const { el } = mount({ type, selectable: true }, data);
      const cell = el.querySelector('[data-i="3"][data-s="0"]') as Element;
      const x = Number(cell.getAttribute('x')) + 5;
      const y = Number(cell.getAttribute('y')) + 5;
      fire(cell, 'pointermove', x, y);
      expect(cell).toHaveAttribute('data-active');
      const changes: MutationRecord[] = [];
      const watch = new MutationObserver((list) => changes.push(...list));
      watch.observe(cell.parentNode as Node, { childList: true });
      fire(cell, 'pointermove', x + 1, y + 1);
      fire(cell, 'pointerdown', x + 1, y + 1);
      await Promise.resolve();
      watch.disconnect();
      expect(changes).toHaveLength(0);
      expect(cell).toHaveAttribute('data-active');
    },
  );
});

describe('escala fixa', () => {
  it('linha de referência fora de min e max não é desenhada, mas segue no resumo', () => {
    const { el } = mount({
      type: 'bar',
      max: 40,
      referenceLines: [
        { value: 120, label: 'Teto' },
        { value: 25, label: 'Meta' },
      ],
    });
    expect(el.querySelectorAll('.eds-chart-reference')).toHaveLength(1);
    expect(el.querySelector('.eds-chart-reference-label')).toHaveTextContent('Meta');
    expect(label(el)).toContain('Teto');
  });

  it('cascata com min acima de zero: as barras param na borda do gráfico', () => {
    const { el } = mount(
      { type: 'waterfall', min: 900000, totals: [0, 3], height: 280 },
      {
        categories: ['Início', 'Entradas', 'Saídas', 'Fim'],
        series: [{ name: 'Saldo', values: [1000000, 20000, -20000, 1000000] }],
      },
    );
    for (const bar of el.querySelectorAll('.eds-chart-bar')) {
      const ys = [...(bar.getAttribute('d') ?? '').matchAll(/[ML]\S+ (-?[\d.]+)/g)].map((m) =>
        Number(m[1]),
      );
      expect(ys.length).toBeGreaterThan(0);
      expect(Math.max(...ys)).toBeLessThanOrEqual(280);
    }
  });

  it('cascata criada sem dados mantém os saldos depois do update', () => {
    const { el, c } = mount(
      { type: 'waterfall', totals: [0, 2] },
      { categories: [], series: [{ name: 'Saldo', values: [] }] },
    );
    c.update({
      categories: ['Início', 'Entradas', 'Fim'],
      series: [{ name: 'Saldo', values: [100, 20, 120] }],
    });
    expect(c.options.totals).toEqual([0, 2]);
    key(el, 'End');
    expect(status(el)).toContain('120');
    expect(status(el)).not.toContain('240');
  });
});
