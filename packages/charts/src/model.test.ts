import { describe, expect, it } from 'vitest';
import { foldSlices, MAX_SERIES, normalizeData, parseNumber, readTable } from './model';
import { createFormatter } from './format';

describe('parseNumber', () => {
  it('lê pt-BR e inglês', () => {
    expect(parseNumber('R$ 1.234,50')).toBe(1234.5);
    expect(parseNumber('1,234.5')).toBe(1234.5);
    expect(parseNumber('12,5%')).toBe(12.5);
    expect(parseNumber('1.234')).toBe(1234);
    expect(parseNumber('-3,2')).toBe(-3.2);
    expect(parseNumber('—')).toBeNull();
  });
});

describe('normalizeData', () => {
  it('limita a 8 séries e completa valores faltantes com null', () => {
    const data = normalizeData({
      categories: ['a', 'b'],
      series: Array.from({ length: 10 }, (_, i) => ({ name: `S${i}`, values: [1] })),
    });
    expect(data.series).toHaveLength(MAX_SERIES);
    expect(data.series[0]!.values).toEqual([1, null]);
  });
});

describe('foldSlices', () => {
  it('mais de 8 partes viram 7 + Outros', () => {
    const data = {
      categories: Array.from({ length: 10 }, (_, i) => `P${i}`),
      series: [{ name: 'v', values: Array.from({ length: 10 }, () => 1) }],
    };
    const { data: out, other } = foldSlices(data, 'Outros');
    expect(out.categories).toHaveLength(8);
    expect(out.categories[7]).toBe('Outros');
    expect(out.series[0]!.values[7]).toBe(3);
    expect(other).toBe(7);
  });
});

describe('readTable', () => {
  it('lê categorias, séries e data-value', () => {
    document.body.innerHTML = `<table><thead><tr><th>Mês</th><th>A</th><th>B</th></tr></thead>
      <tbody><tr><th>Jan</th><td>1.200</td><td data-value="5">cinco</td></tr>
      <tr><th>Fev</th><td>2,5</td><td>—</td></tr></tbody></table>`;
    const data = readTable(document.querySelector('table')!);
    expect(data).toEqual({
      categories: ['Jan', 'Fev'],
      series: [
        { name: 'A', values: [1200, 2.5] },
        { name: 'B', values: [5, null] },
      ],
    });
  });
});

describe('createFormatter', () => {
  it('formata com Intl no locale pedido', () => {
    const f = createFormatter('pt-BR', { style: 'currency', currency: 'BRL' }, 'text');
    expect(f.value(1234.5)).toMatch(/R\$\s?1\.234,50/);
    expect(f.percent(0.256)).toMatch(/25,6/);
  });

  it('formata datas ISO sem deslocar o dia', () => {
    const f = createFormatter('pt-BR', undefined, 'date');
    expect(f.category('2026-03-01', false)).toContain('1 de março de 2026');
    expect(f.category('texto', true)).toBe('texto');
    const m = createFormatter('pt-BR', undefined, 'month');
    expect(m.category('2026-03', false)).toContain('março');
  });

  it('eixo compacto só para escalas grandes', () => {
    const f = createFormatter('pt-BR', undefined, 'text');
    expect(f.axis(2000, 5000)).toBe('2.000');
    expect(f.axis(20000, 50000)).toMatch(/mil/);
  });
});
