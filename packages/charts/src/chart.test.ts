import { afterEach, describe, expect, it } from 'vitest';
import { chart, configure, createChart, getChart, initCharts, resetMessages } from './index';
import type { ChartData, ChartOptions } from './types';

const data: ChartData = {
  categories: ['Jan', 'Fev', 'Mar'],
  series: [
    { name: 'Receita', values: [100, 200, 150] },
    { name: 'Despesa', values: [80, 120, null] },
  ],
};

function mount(options: Partial<ChartOptions> = {}, d: ChartData = data) {
  const el = document.createElement('figure');
  document.body.append(el);
  const c = createChart(el, { type: 'bar', data: d, title: 'Resultado', width: 400, ...options });
  return { el, c };
}

afterEach(() => {
  document.body.innerHTML = '';
  resetMessages();
});

describe('estrutura e acessibilidade', () => {
  it('monta figure com título, descrição, svg role=img com resumo e legenda', () => {
    const { el } = mount({ description: 'Valores em reais' });
    expect(el.classList.contains('eds-chart')).toBe(true);
    expect(el.dataset.type).toBe('bar');
    expect(el.querySelector('.eds-chart-title')?.textContent).toBe('Resultado');
    expect(el.querySelector('.eds-chart-description')?.textContent).toBe('Valores em reais');
    const svg = el.querySelector('svg.eds-chart-svg')!;
    expect(svg.getAttribute('role')).toBe('img');
    const label = svg.getAttribute('aria-label')!;
    expect(label).toContain('Gráfico de barras: Resultado');
    expect(label).toContain('2 séries, 3 categorias');
    expect(label).toContain('Maior valor: 200 (Fev, Receita)');
    expect(label).toContain('Menor valor: 80 (Jan, Despesa)');
    const items = [...el.querySelectorAll('.eds-chart-legend li')].map((li) => li.textContent);
    expect(items).toEqual(['Receita', 'Despesa']);
    expect(el.querySelector('.eds-chart-legend svg.eds-chart-key')).not.toBeNull();
  });

  it('uma série não tem legenda', () => {
    const { el } = mount({}, { categories: ['a'], series: [{ name: 'x', values: [1] }] });
    expect(el.querySelector<HTMLElement>('.eds-chart-legend')!.hidden).toBe(true);
  });

  it('o grupo focável tem nome e a cor da série vem só de classes de token', () => {
    const { el } = mount();
    const plot = el.querySelector<HTMLElement>('.eds-chart-plot')!;
    expect(plot.tabIndex).toBe(0);
    expect(plot.getAttribute('aria-label')).toContain('Resultado');
    expect(el.querySelector('.eds-chart-bar.eds-chart-s1')).not.toBeNull();
    expect(el.querySelector('.eds-chart-bar.eds-chart-s2')).not.toBeNull();
    expect(el.querySelector('svg [fill^="#"], svg [stroke^="#"], svg [style]')).toBeNull();
  });

  it('séries a partir da segunda ganham textura (ligada por CSS) e marcadores diferentes nas linhas', () => {
    const bar = mount();
    expect(bar.el.querySelectorAll('.eds-chart-texture').length).toBeGreaterThan(0);
    expect(bar.el.querySelector('pattern')).not.toBeNull();
    const line = mount({ type: 'line' });
    const shapes = new Set(
      [...line.el.querySelectorAll('svg.eds-chart-svg .eds-chart-marker')].map((m) =>
        m.getAttribute('d')?.slice(0, 3),
      ),
    );
    expect(shapes.size).toBeGreaterThan(1);
    const dashes = [...line.el.querySelectorAll('svg.eds-chart-svg .eds-chart-line')].map((l) =>
      l.getAttribute('data-dash'),
    );
    expect(dashes).toEqual(['0', '1']);
  });

  it('data-patterns acompanha a opção', () => {
    expect(mount({ patterns: true }).el.hasAttribute('data-patterns')).toBe(true);
    expect(mount().el.hasAttribute('data-patterns')).toBe(false);
  });

  it('sem dados mostra o texto de vazio', () => {
    const { el } = mount({}, { categories: [], series: [] });
    expect(el.querySelector('.eds-chart-empty')?.textContent).toBe('Sem dados para exibir.');
    expect(el.querySelector('svg.eds-chart-svg')).toBeNull();
  });
});

describe('barras', () => {
  it('uma barra por valor não nulo (agrupada)', () => {
    const { el } = mount();
    expect(el.querySelectorAll('.eds-chart-bar')).toHaveLength(5);
  });

  it('empilhada: uma marca por valor e o eixo cobre a soma', () => {
    const { el } = mount({ stacked: true });
    expect(el.querySelectorAll('.eds-chart-bar')).toHaveLength(5);
    const ticks = [...el.querySelectorAll('.eds-chart-tick')].map((t) => t.textContent);
    expect(ticks).toContain('300');
  });

  it('horizontal: rótulos de categoria à esquerda e altura cresce com as categorias', () => {
    const { el } = mount({ orientation: 'horizontal' });
    const svg = el.querySelector('svg.eds-chart-svg')!;
    expect(Number(svg.getAttribute('height'))).toBeGreaterThan(100);
    expect([...el.querySelectorAll('.eds-chart-tick')].some((t) => t.textContent === 'Jan')).toBe(
      true,
    );
  });

  it('rótulos de valor só quando pedidos', () => {
    expect(mount().el.querySelector('.eds-chart-value-label')).toBeNull();
    expect(mount({ valueLabels: true }).el.querySelectorAll('.eds-chart-value-label')).toHaveLength(
      5,
    );
  });
});

describe('linha, área, rosca e sparkline', () => {
  it('linha: um caminho por série e rótulos diretos com 2 a 4 séries', () => {
    const { el } = mount({ type: 'line', width: 600 });
    expect(el.querySelectorAll('svg.eds-chart-svg .eds-chart-line')).toHaveLength(2);
    expect([...el.querySelectorAll('.eds-chart-direct-label')].map((t) => t.textContent)).toEqual([
      'Receita',
      'Despesa',
    ]);
  });

  it('linha interrompe o traço no valor nulo', () => {
    const { el } = mount(
      { type: 'line' },
      { categories: ['a', 'b', 'c', 'd'], series: [{ name: 's', values: [1, null, 3, 4] }] },
    );
    const d = el.querySelector('svg.eds-chart-svg .eds-chart-line')!.getAttribute('d')!;
    expect(d.match(/M/g)).toHaveLength(2);
  });

  it('área empilhada tem preenchimentos marcados', () => {
    const { el } = mount({ type: 'area', stacked: true });
    expect(el.querySelectorAll('.eds-chart-area-fill[data-stacked]')).toHaveLength(2);
  });

  it('rosca: fatias, total no centro e legenda com valor e percentual', () => {
    const { el } = mount(
      { type: 'donut', format: { style: 'currency', currency: 'BRL' } },
      { categories: ['A', 'B'], series: [{ name: 'v', values: [75, 25] }] },
    );
    expect(el.querySelectorAll('.eds-chart-slice')).toHaveLength(2);
    expect(el.querySelector('.eds-chart-center-value')?.textContent).toMatch(/100,00/);
    expect(el.querySelector('.eds-chart-legend li')?.textContent).toMatch(/75%/);
    expect(el.querySelector('svg.eds-chart-svg')!.getAttribute('aria-label')).toContain('Maior: A');
  });

  it('rosca com mais de 8 partes usa "Outros" neutro', () => {
    const cats = Array.from({ length: 10 }, (_, i) => `P${i}`);
    const { el } = mount(
      { type: 'donut' },
      { categories: cats, series: [{ name: 'v', values: cats.map(() => 1) }] },
    );
    expect(el.querySelectorAll('.eds-chart-slice')).toHaveLength(8);
    expect(el.querySelector('.eds-chart-slice.eds-chart-s-other')).not.toBeNull();
  });

  it('sparkline: sem legenda, sem foco e com resumo', () => {
    const { el } = mount(
      { type: 'sparkline', width: undefined },
      { categories: ['1', '2', '3'], series: [{ name: 'v', values: [3, 9, 5] }] },
    );
    const svg = el.querySelector('svg.eds-chart-svg')!;
    expect(svg.getAttribute('width')).toBe('120');
    expect(svg.getAttribute('aria-label')).toContain('De 3 a 5; mínimo 3, máximo 9');
    expect(el.querySelector<HTMLElement>('.eds-chart-plot')!.hasAttribute('tabindex')).toBe(false);
    expect(el.querySelector('.eds-chart-actions button')).toBeNull();
  });
});

describe('tabela alternativa', () => {
  it('botão mostra e esconde a tabela com aria-expanded', () => {
    const { el } = mount();
    const btn = el.querySelector<HTMLButtonElement>('.eds-chart-actions button')!;
    const box = el.querySelector<HTMLElement>('.eds-chart-table')!;
    expect(btn.textContent).toBe('Ver dados em tabela');
    expect(btn.getAttribute('aria-expanded')).toBe('false');
    expect(box.hidden).toBe(true);
    btn.click();
    expect(box.hidden).toBe(false);
    expect(btn.getAttribute('aria-expanded')).toBe('true');
    expect(btn.textContent).toBe('Ocultar tabela');
    const rows = [...box.querySelectorAll('tbody tr')].map((r) =>
      [...r.children].map((c) => c.textContent),
    );
    expect(rows).toEqual([
      ['Jan', '100', '80'],
      ['Fev', '200', '120'],
      ['Mar', '150', '—'],
    ]);
    expect(box.querySelector('thead th')!.getAttribute('scope')).toBe('col');
    expect(box.querySelector('tbody th')!.getAttribute('scope')).toBe('row');
    expect(btn.getAttribute('aria-controls')).toBe(box.id);
  });

  it('table: hidden deixa a tabela só para leitor de tela; none remove', () => {
    const hidden = mount({ table: 'hidden' }).el;
    expect(
      hidden.querySelector('.eds-chart-table')!.classList.contains('eds-visually-hidden'),
    ).toBe(true);
    expect(hidden.querySelector('.eds-chart-actions button')).toBeNull();
    expect(mount({ table: 'none' }).el.querySelector('table')).toBeNull();
  });

  it('rosca: colunas de valor e participação', () => {
    const { el } = mount(
      { type: 'donut' },
      { categories: ['A', 'B'], series: [{ name: 'v', values: [3, 1] }] },
    );
    const heads = [...el.querySelectorAll('thead th')].map((t) => t.textContent);
    expect(heads).toEqual(['Categoria', 'Valor', 'Participação']);
    expect(el.querySelector('tbody tr')!.lastElementChild!.textContent).toMatch(/75/);
  });
});

describe('teclado e dica de valor', () => {
  const key = (el: Element, k: string, init: KeyboardEventInit = {}) => {
    const ev = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init });
    el.dispatchEvent(ev);
    return ev;
  };

  it('setas percorrem categorias e séries, anunciam o valor e mostram a dica', () => {
    const { el } = mount();
    const plot = el.querySelector('.eds-chart-plot')!;
    const status = el.querySelector('[role="status"]')!;
    const tip = el.querySelector<HTMLElement>('.eds-chart-tooltip')!;
    expect(tip.hidden).toBe(true);
    key(plot, 'ArrowRight');
    expect(tip.hidden).toBe(false);
    expect(status.textContent).toBe('Jan, Receita: 100.');
    key(plot, 'ArrowRight');
    expect(status.textContent).toBe('Fev, Receita: 200.');
    key(plot, 'ArrowDown');
    expect(status.textContent).toBe('Fev, Despesa: 120.');
    expect(el.querySelectorAll('[data-active]').length).toBeGreaterThan(0);
    expect(tip.querySelector('li[data-active]')!.textContent).toContain('Despesa');
    key(plot, 'End');
    expect(status.textContent).toBe('Mar, Despesa: —.');
    key(plot, 'Home');
    expect(status.textContent).toContain('Jan');
    key(plot, 'Escape');
    expect(tip.hidden).toBe(true);
    expect(el.querySelector('svg [data-active]')).toBeNull();
  });

  it('barra horizontal troca os papéis das setas', () => {
    const { el } = mount({ orientation: 'horizontal' });
    const plot = el.querySelector('.eds-chart-plot')!;
    const status = el.querySelector('[role="status"]')!;
    key(plot, 'ArrowDown');
    key(plot, 'ArrowDown');
    expect(status.textContent).toBe('Fev, Receita: 200.');
    key(plot, 'ArrowRight');
    expect(status.textContent).toBe('Fev, Despesa: 120.');
  });

  it('rosca anuncia o percentual e pula fatias vazias', () => {
    const { el } = mount(
      { type: 'donut' },
      { categories: ['A', 'B', 'C'], series: [{ name: 'v', values: [1, 0, 3] }] },
    );
    const plot = el.querySelector('.eds-chart-plot')!;
    const status = el.querySelector('[role="status"]')!;
    key(plot, 'ArrowRight');
    expect(status.textContent).toBe('A: 1 (25%).');
    key(plot, 'ArrowRight');
    expect(status.textContent).toBe('C: 3 (75%).');
  });

  it('teclas com Ctrl não são capturadas', () => {
    const { el } = mount();
    const ev = key(el.querySelector('.eds-chart-plot')!, 'ArrowRight', { ctrlKey: true });
    expect(ev.defaultPrevented).toBe(false);
  });

  it('perder o foco esconde a dica', () => {
    const { el } = mount();
    const plot = el.querySelector<HTMLElement>('.eds-chart-plot')!;
    key(plot, 'ArrowRight');
    plot.dispatchEvent(new Event('blur'));
    expect(el.querySelector<HTMLElement>('.eds-chart-tooltip')!.hidden).toBe(true);
  });
});

describe('dica no toque e dispensa (WCAG 1.4.13)', () => {
  const pointer = (
    target: Element,
    type: string,
    pointerType: string,
    init: MouseEventInit = {},
  ) => {
    const ev = new MouseEvent(type, {
      bubbles: true,
      cancelable: true,
      clientX: 150,
      clientY: 100,
      ...init,
    });
    Object.defineProperty(ev, 'pointerType', { value: pointerType });
    target.dispatchEvent(ev);
    return ev;
  };
  const tipOf = (el: Element) => el.querySelector<HTMLElement>('.eds-chart-tooltip')!;

  it('toque mostra a dica e levantar o dedo (pointerleave) não a esconde', () => {
    const { el } = mount();
    const plot = el.querySelector('.eds-chart-plot')!;
    pointer(plot, 'pointerdown', 'touch');
    expect(tipOf(el).hidden).toBe(false);
    pointer(plot, 'pointerleave', 'touch', { bubbles: false });
    expect(tipOf(el).hidden).toBe(false);
  });

  it('no mouse, sair da área esconde a dica', () => {
    const { el } = mount();
    const plot = el.querySelector('.eds-chart-plot')!;
    pointer(plot, 'pointermove', 'mouse');
    expect(tipOf(el).hidden).toBe(false);
    pointer(plot, 'pointerleave', 'mouse', { bubbles: false });
    expect(tipOf(el).hidden).toBe(true);
  });

  it('a dica do toque fecha com um toque fora, com Esc e quando o foco vai a outro lugar', () => {
    const { el } = mount();
    const outside = document.createElement('button');
    document.body.append(outside);
    const plot = el.querySelector('.eds-chart-plot')!;

    pointer(plot, 'pointerdown', 'touch');
    pointer(outside, 'pointerdown', 'touch');
    expect(tipOf(el).hidden).toBe(true);

    pointer(plot, 'pointerdown', 'touch');
    expect(tipOf(el).hidden).toBe(false);
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(tipOf(el).hidden).toBe(true);

    pointer(plot, 'pointerdown', 'touch');
    outside.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    expect(tipOf(el).hidden).toBe(true);
  });

  it('a dica aberta pelo mouse também sai com Esc, sem foco no gráfico', () => {
    const { el } = mount();
    const plot = el.querySelector('.eds-chart-plot')!;
    pointer(plot, 'pointermove', 'mouse');
    expect(tipOf(el).hidden).toBe(false);
    expect(document.activeElement).not.toBe(plot);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(tipOf(el).hidden).toBe(true);
  });

  it('toque dentro do gráfico mantém a dica; destroy solta os ouvintes do documento', () => {
    const { el, c } = mount();
    const plot = el.querySelector('.eds-chart-plot')!;
    pointer(plot, 'pointerdown', 'touch');
    pointer(plot, 'pointerdown', 'touch', { clientX: 250 });
    expect(tipOf(el).hidden).toBe(false);
    c.destroy();
    // Sem erro ao tocar fora depois de destruído.
    expect(() => pointer(document.body, 'pointerdown', 'touch')).not.toThrow();
  });
});

describe('ciclo de vida', () => {
  it('update troca dados e opções; destroy devolve o conteúdo original', () => {
    const el = document.createElement('figure');
    el.innerHTML = '<p>original</p>';
    document.body.append(el);
    const c = createChart(el, { type: 'bar', data, title: 'T', width: 400 });
    expect(getChart(el)).toBe(c);
    c.update({ categories: ['x'], series: [{ name: 's', values: [7] }] }, { type: 'line' });
    expect(el.dataset.type).toBe('line');
    expect(el.querySelector('svg.eds-chart-svg')!.getAttribute('aria-label')).toContain(
      'Gráfico de linhas',
    );
    c.destroy();
    expect(el.innerHTML).toBe('<p>original</p>');
    expect(el.classList.contains('eds-chart')).toBe(false);
    expect(getChart(el)).toBeUndefined();
  });

  it('textos e locale configuráveis', () => {
    configure({ texts: { showTable: 'Show table' }, locale: 'en-US' });
    const { el } = mount({}, { categories: ['a'], series: [{ name: 's', values: [1234.5] }] });
    expect(el.querySelector('.eds-chart-actions button')!.textContent).toBe('Show table');
    expect(el.querySelector('svg.eds-chart-svg')!.getAttribute('aria-label')).toContain('1,234.5');
    const own = mount({ texts: { showTable: 'Ver' } });
    expect(own.el.querySelector('.eds-chart-actions button')!.textContent).toBe('Ver');
  });

  it('não pinta nada com cor literal nem style', () => {
    const { el } = mount({ type: 'area', stacked: true, valueLabels: true });
    expect(el.querySelector('svg [style]')).toBeNull();
    expect(el.outerHTML).not.toMatch(/#[0-9a-f]{3,6}\b/i);
  });
});

describe('HTML declarativo', () => {
  it('lê dados do JSON e opções dos atributos', () => {
    document.body.innerHTML = `<figure id="g" data-eds-chart="bar" data-eds-chart-title="Vendas" data-eds-chart-currency="BRL"
      data-eds-chart-stacked data-eds-chart-orientation="horizontal" data-eds-chart-width="420">
      <script type="application/json" data-eds-chart-data>{"categories":["A","B"],"series":[{"name":"X","values":[10,20]}]}</script></figure>`;
    const el = document.getElementById('g')!;
    const c = chart(el)!;
    expect(c.options.stacked).toBe(true);
    expect(c.options.orientation).toBe('horizontal');
    expect(el.querySelector('script')).toBeNull();
    expect(el.querySelector('.eds-chart-title')!.textContent).toBe('Vendas');
    expect(el.querySelector('svg.eds-chart-svg')!.getAttribute('aria-label')).toMatch(/R\$/);
  });

  it('uma <table> existente vira gráfico (título pela caption) e volta ao destruir', () => {
    document.body.innerHTML = `<figure id="g" data-eds-chart="line" data-eds-chart-width="400"><table>
      <caption>Pedidos</caption><thead><tr><th>Dia</th><th>Total</th></tr></thead>
      <tbody><tr><th>Seg</th><td>5</td></tr><tr><th>Ter</th><td>9</td></tr></tbody></table></figure>`;
    const el = document.getElementById('g')!;
    const before = el.innerHTML;
    const stop = initCharts(document);
    expect(el.querySelector('.eds-chart-title')!.textContent).toBe('Pedidos');
    expect(el.querySelectorAll('svg.eds-chart-svg .eds-chart-line')).toHaveLength(1);
    stop();
    expect(el.innerHTML).toBe(before);
  });

  it('liga elementos que entram depois e ignora tipo inválido', async () => {
    const stop = initCharts(document);
    document.body.insertAdjacentHTML(
      'beforeend',
      `<div id="n" data-eds-chart="donut"><script type="application/json" data-eds-chart-data>{"categories":["A"],"series":[{"name":"v","values":[1]}]}</script></div>
       <div id="bad" data-eds-chart="pizza"></div>`,
    );
    await new Promise((r) => setTimeout(r, 0));
    expect(getChart(document.getElementById('n')!)).toBeDefined();
    expect(getChart(document.getElementById('bad')!)).toBeUndefined();
    expect(document.getElementById('n')!.getAttribute('role')).toBe('figure');
    stop();
  });
});

describe('densidade dos rótulos dos eixos', () => {
  const dias = Array.from({ length: 30 }, (_, i) => `2026-11-${String(i + 1).padStart(2, '0')}`);
  const dados: ChartData = {
    categories: dias,
    series: [{ name: 'Chamados', values: dias.map((_, i) => 10 + ((i * 7) % 23)) }],
  };

  /** Intervalos horizontais [início, fim] estimados dos rótulos do eixo de categorias. */
  function intervalos(el: Element): [number, number][] {
    return [...el.querySelectorAll('text.eds-chart-tick')]
      .filter((t) => t.getAttribute('text-anchor') !== 'end')
      .map((t) => {
        const w = (t.textContent ?? '').length * 12 * 0.58;
        const x = Number(t.getAttribute('x'));
        const a = t.getAttribute('text-anchor');
        return a === 'start' ? [x, x + w] : [x - w / 2, x + w / 2];
      });
  }

  function semSobrepor(list: [number, number][]) {
    const ord = [...list].sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < ord.length; i++) expect(ord[i]![0]).toBeGreaterThan(ord[i - 1]![1]);
  }

  it.each([320, 480, 1280])('linha com 30 datas não sobrepõe rótulos a %i px', (width) => {
    const { el } = mount({ type: 'line', width, categoryFormat: 'date' }, dados);
    const xs = intervalos(el);
    expect(xs.length).toBeGreaterThan(1);
    semSobrepor(xs);
  });

  it.each([320, 1280])('barras com 30 categorias não sobrepõem a %i px', (width) => {
    const { el } = mount({ type: 'bar', width }, dados);
    semSobrepor(intervalos(el));
  });

  it('barras horizontais com unidade reduzem as marcas do eixo de valores a 320 px', () => {
    const d: ChartData = {
      categories: ['Limpeza urbana', 'Iluminação'],
      series: [{ name: 'Prazo', values: [10, 45] }],
    };
    const { el } = mount(
      {
        type: 'bar',
        orientation: 'horizontal',
        width: 320,
        format: { style: 'unit', unit: 'day', unitDisplay: 'long' },
      },
      d,
    );
    const ticks = [...el.querySelectorAll('text.eds-chart-tick')].filter(
      (t) => t.getAttribute('text-anchor') === 'middle',
    );
    expect(ticks.length).toBeGreaterThanOrEqual(2);
    const iv = ticks.map((t): [number, number] => {
      const w = (t.textContent ?? '').length * 12 * 0.58;
      const x = Number(t.getAttribute('x'));
      return [x - w / 2, x + w / 2];
    });
    semSobrepor(iv);
  });
});
