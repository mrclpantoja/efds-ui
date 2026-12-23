import { afterEach, describe, expect, it, vi } from 'vitest';
import { createChart, getMap, initCharts, registerMap } from './index';
import { mapItems, mapScale } from './draw-map';
import { brazilMap } from './maps/br';
import type { ChartMap, ChartOptions, ChartSelectDetail } from './types';

const data = (categories: string[], values: (number | null)[], name = 'Pedidos') => ({
  categories,
  series: [{ name, values }],
});
const make = (options: Partial<ChartOptions> = {}) => {
  const el = document.createElement('figure');
  document.body.append(el);
  const chart = createChart(el, {
    type: 'map',
    title: 'Pedidos por estado',
    map: brazilMap,
    width: 900,
    data: data(['SP', 'RJ', 'AC'], [100, 40, 5]),
    ...options,
  });
  return {
    el,
    chart,
    plot: el.querySelector<HTMLElement>('.eds-chart-plot')!,
    regions: () => [...el.querySelectorAll('.eds-chart-region')],
    items: () => [...el.querySelectorAll<HTMLElement>('.eds-chart-list > li')],
    status: () => el.querySelector('.eds-chart-status')!.textContent,
    region: (i: number) => el.querySelector(`.eds-chart-region[data-i="${i}"]`)!,
  };
};
const key = (el: HTMLElement, k: string) =>
  el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));

afterEach(() => {
  document.body.innerHTML = '';
});

describe('desenho do Brasil', () => {
  it('tem os 27 estados, com siglas e códigos únicos e contornos fechados', () => {
    expect(brazilMap.regions).toHaveLength(27);
    expect(new Set(brazilMap.regions.map((r) => r.id)).size).toBe(27);
    expect(new Set(brazilMap.regions.map((r) => r.code)).size).toBe(27);
    for (const r of brazilMap.regions) {
      expect(r.d).toMatch(/^(M\d+ \d+l[-\d ]+z)+$/);
      expect(r.r).toBeGreaterThan(0);
    }
  });
});

describe('dados e áreas', () => {
  it('aceita sigla, código do IBGE, nome sem acento e BR-UF', () => {
    const items = mapItems(data(['sp', '33', 'para', 'BR-AC'], [4, 3, 2, 1]), brazilMap);
    expect(items.slice(0, 4).map((o) => o.region?.id)).toEqual(['SP', 'RJ', 'PA', 'AC']);
    expect(items.slice(0, 2).map((o) => o.name)).toEqual(['São Paulo', 'Rio de Janeiro']);
  });

  it('ordena do maior para o menor e deixa as áreas sem dado no fim, por nome', () => {
    const items = mapItems(data(['AC', 'SP', 'RJ'], [5, 100, null]), brazilMap);
    expect(items).toHaveLength(27);
    expect(items.slice(0, 3).map((o) => o.name)).toEqual(['São Paulo', 'Acre', 'Alagoas']);
    expect(items.find((o) => o.name === 'Rio de Janeiro')?.at).toBe(2);
  });

  it('categoria fora do mapa fica na lista; área repetida pinta uma vez só', () => {
    const items = mapItems(data(['Exterior', 'SP', '35'], [9, 5, 7]), brazilMap);
    expect(items[0]!.name).toBe('Exterior');
    expect(items[0]!.region).toBeUndefined();
    expect(items.filter((o) => o.name === 'São Paulo').map((o) => !!o.region)).toEqual([
      false,
      true,
    ]);
    expect(items.filter((o) => o.region)).toHaveLength(27);
  });
});

describe('escala de cor', () => {
  const items = (values: (number | null)[]) =>
    values.map((value, at) => ({ name: String(at), value, at }));
  it('linear divide o intervalo em faixas iguais', () => {
    const sc = mapScale(items([0, 10, 50, 100]), 'linear');
    expect([0, 10, 50, 100].map((v) => sc.stepOf(v).step)).toEqual([0, 0, 2, 4]);
    expect(sc.ranges).toBeUndefined();
  });
  it('quantile separa em grupos do mesmo tamanho, com as faixas reais', () => {
    const values = [1, 2, 3, 4, 5, 6, 7, 8, 9, 1000];
    const sc = mapScale(items(values), 'quantile');
    expect(values.map((v) => sc.stepOf(v).step)).toEqual([0, 0, 1, 1, 2, 2, 3, 3, 4, 4]);
    expect(sc.ranges?.[4]).toEqual({ step: 4, from: 9, to: 1000 });
  });
  it('quantile com valores iguais nunca separa empates', () => {
    const sc = mapScale(items([0, 0, 0, 0, 0, 0, 1, 2, 3, 4, 5]), 'quantile');
    expect(sc.ranges?.map((r) => [r.from, r.to])).toEqual([
      [0, 0],
      [1, 1],
      [2, 3],
      [4, 5],
    ]);
    expect(sc.ranges?.map((r) => r.step)).toEqual([0, 1, 3, 4]);
  });
  it('um valor só usa o degrau do meio; negativo volta à escala divergente', () => {
    expect(mapScale(items([5, null]), 'quantile').ranges).toEqual([{ step: 2, from: 5, to: 5 }]);
    const sc = mapScale(items([-10, 5]), 'quantile');
    expect(sc.ranges).toBeUndefined();
    expect(sc.stepOf(-10)).toEqual({ step: 4, negative: true });
  });
});

describe('gráfico', () => {
  it('desenha as áreas, a lista e o resumo falado', () => {
    const m = make();
    expect(m.regions()).toHaveLength(27);
    expect(m.el.querySelectorAll('.eds-chart-region-empty[data-i]')).toHaveLength(24);
    expect(m.items()).toHaveLength(27);
    expect(m.items()[0]!.textContent).toBe('São Paulo 100');
    expect(m.items()[26]!.textContent).toBe('Tocantins Sem dado');
    expect(m.el.querySelector('svg.eds-chart-svg')!.getAttribute('aria-label')).toBe(
      'Mapa: Pedidos por estado. 3 de 27 estados com dado. Maior valor: 100 (São Paulo). Menor valor: 5 (Acre).',
    );
    expect(m.el.querySelector('.eds-chart-legend')!.textContent).toContain('Sem dado');
  });

  it('a área com zero tem dado; só o vazio fica hachurado', () => {
    const m = make({ data: data(['SP', 'RJ'], [0, null]) });
    expect(m.region(0).getAttribute('class')).not.toContain('empty');
    expect(m.items()[0]!.textContent).toBe('São Paulo 0');
    expect(m.region(1).getAttribute('fill')).toMatch(/^url\(#eds-chart-\d+-void\)$/);
  });

  it('passar pela área destaca o item da lista, e pelo item, a área', () => {
    const m = make();
    m.region(1).dispatchEvent(new MouseEvent('pointermove', { bubbles: true }));
    expect(m.items()[1]!.hasAttribute('data-active')).toBe(true);
    expect(m.region(1).hasAttribute('data-active')).toBe(true);
    m.items()[0]!.firstElementChild!.dispatchEvent(
      new MouseEvent('pointermove', { bubbles: true }),
    );
    expect(m.region(0).hasAttribute('data-active')).toBe(true);
    expect(m.region(1).hasAttribute('data-active')).toBe(false);
    expect(m.items().filter((li) => li.hasAttribute('data-active'))).toEqual([m.items()[0]]);
    expect(m.el.querySelector('.eds-chart-tooltip')!.textContent).toBe('São PauloPedidos100');
  });

  it('fora das áreas, a dica some', () => {
    const m = make();
    m.region(0).dispatchEvent(new MouseEvent('pointermove', { bubbles: true }));
    m.plot.dispatchEvent(new MouseEvent('pointermove', { bubbles: true }));
    expect(m.el.querySelector<HTMLElement>('.eds-chart-tooltip')!.hidden).toBe(true);
    expect(m.el.querySelector('[data-active]')).toBeNull();
  });

  it('teclado percorre na ordem da lista e fala nome e valor', () => {
    const m = make();
    key(m.plot, 'ArrowDown');
    expect(m.status()).toBe('São Paulo: 100.');
    key(m.plot, 'ArrowRight');
    expect(m.status()).toBe('Rio de Janeiro: 40.');
    expect(m.items()[1]!.hasAttribute('data-active')).toBe(true);
    key(m.plot, 'End');
    expect(m.status()).toBe('Tocantins: Sem dado.');
    key(m.plot, 'Escape');
    expect(m.el.querySelector('[data-active]')).toBeNull();
  });

  it('as outras séries entram na dica, na fala e na tabela, sem mudar a cor', () => {
    const m = make({
      data: {
        categories: ['RJ', 'SP'],
        series: [
          { name: 'Por 100 mil', values: [9.5, 3] },
          { name: 'Total', values: [100, 900] },
        ],
      },
    });
    key(m.plot, 'Home');
    expect(m.status()).toBe('Rio de Janeiro: 9,5, Total 100.');
    const head = [...m.el.querySelectorAll('thead th')].map((c) => c.textContent);
    expect(head).toEqual(['Estado', 'Por 100 mil', 'Total']);
    expect(m.el.querySelector('tbody tr')!.textContent).toBe('Rio de Janeiro9,5100');
    expect(m.el.querySelectorAll('tbody tr')).toHaveLength(27);
  });

  it('selectable: clique na área e na lista, e Enter, emitem a categoria recebida', () => {
    const m = make({ selectable: true, data: data(['33', 'SP'], [40, 100]) });
    const seen: ChartSelectDetail[] = [];
    m.el.addEventListener('eds:chart-select', (e) =>
      seen.push((e as CustomEvent<ChartSelectDetail>).detail),
    );
    m.region(1).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    m.items()[0]!.querySelector('button')!.click();
    key(m.plot, 'End');
    key(m.plot, 'Enter');
    expect(seen.map((d) => [d.category, d.categoryIndex, d.value])).toEqual([
      ['33', 0, 40],
      ['SP', 1, 100],
      ['TO', -1, null],
    ]);
    expect(m.items()[0]!.querySelector('button')!.tabIndex).toBe(-1);
  });

  it('sem selectable a lista não tem botões nem emite evento', () => {
    const m = make();
    const spy = vi.fn();
    m.el.addEventListener('eds:chart-select', spy);
    m.items()[0]!.firstElementChild!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(m.el.querySelector('.eds-chart-list button')).toBeNull();
    expect(spy).not.toHaveBeenCalled();
  });

  it('list: false tira a lista, e trocar de tipo também', () => {
    const m = make({ list: false });
    const list = m.el.querySelector<HTMLElement>('.eds-chart-list')!;
    expect(list.hidden).toBe(true);
    m.chart.update(data(['SP'], [1]), { list: true });
    expect(list.hidden).toBe(false);
    m.chart.update(data(['SP'], [1]), { type: 'bar' });
    expect(list.hidden).toBe(true);
    expect(list.childElementCount).toBe(0);
  });

  it('quantile mostra as faixas na legenda', () => {
    const m = make({ scale: 'quantile', data: data(['SP', 'RJ', 'AC', 'MG'], [100, 40, 5, 40]) });
    const legend = [...m.el.querySelectorAll('.eds-chart-legend > li')].map((c) => c.textContent);
    expect(legend).toEqual(['5', '40', '100', 'Sem dado']);
  });

  it('a sigla vai dentro quando cabe, ao lado quando não, e some no mapa pequeno', () => {
    const texts = (m: ReturnType<typeof make>) =>
      [...m.el.querySelectorAll('svg.eds-chart-svg text')].map((t) => t.textContent);
    expect(texts(make())).toEqual(expect.arrayContaining(['AM', 'SP', 'RN', 'SE']));
    const small = texts(make({ width: 260 }));
    expect(small).toContain('AM');
    expect(small).not.toContain('SE');
  });

  it('destroy devolve o conteúdo e para de ouvir', () => {
    const m = make();
    m.chart.destroy();
    expect(m.el.innerHTML).toBe('');
    expect(m.el.getAttributeNames()).toEqual(expect.not.arrayContaining(['data-type']));
  });
});

describe('desenho carregado à parte', () => {
  const mini: ChartMap = {
    id: 'mini',
    width: 10,
    height: 10,
    label: 'Zona',
    labelMany: 'zonas',
    regions: [{ id: 'N', name: 'Norte', d: 'M0 0l10 0 0 10z', x: 7, y: 3, r: 3 }],
  };

  it('sem o desenho avisa, mantém lista e tabela, e desenha quando ele chega', () => {
    const m = make({ map: 'mini', data: data(['N'], [3]) });
    expect(m.el.querySelector('.eds-chart-empty')!.textContent).toBe(
      'O desenho do mapa não foi carregado.',
    );
    expect(m.plot.hasAttribute('tabindex')).toBe(false);
    expect(m.items()[0]!.textContent).toBe('N 3');
    registerMap(mini);
    expect(getMap('mini')).toBe(mini);
    expect(m.el.querySelector('.eds-chart-empty')).toBeNull();
    expect(m.regions()).toHaveLength(1);
    expect(m.items()[0]!.textContent).toBe('Norte 3');
  });

  it('HTML: atributos, tabela e arquivo do desenho antes ou depois', async () => {
    document.body.innerHTML = `
      <figure data-eds-chart="map" data-eds-chart-title="Unidades" data-eds-chart-scale="quantile"
              data-eds-chart-list="false" data-eds-chart-selectable>
        <table><thead><tr><th>UF</th><th>Unidades</th></tr></thead>
        <tbody><tr><td>SP</td><td>1.200</td></tr><tr><td>BA</td><td>300</td></tr></tbody></table>
      </figure>`;
    const stop = initCharts(document.body);
    const el = document.querySelector('figure')!;
    expect(el.querySelector('.eds-chart-region')).toBeNull();
    (window as unknown as { EDSCharts: object }).EDSCharts = { registerMap };
    await import('./maps/br-iife');
    expect(el.querySelectorAll('.eds-chart-region')).toHaveLength(27);
    expect(el.querySelector<HTMLElement>('.eds-chart-list')!.hidden).toBe(true);
    expect(el.hasAttribute('data-selectable')).toBe(true);
    expect(el.querySelector('.eds-chart-legend')!.textContent).toBe('3001.200Sem dado');
    stop();
    delete (window as unknown as { EDSCharts?: object }).EDSCharts;
  });
});
