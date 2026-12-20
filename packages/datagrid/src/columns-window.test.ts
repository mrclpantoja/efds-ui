import { describe, expect, it } from 'vitest';
import { scrollLeftForColumn, visibleColumns } from './columns-window';

const sizes = Array.from({ length: 60 }, () => 160);

describe('visibleColumns', () => {
  it('desenha a janela com folga e as obrigatórias, em ordem', () => {
    const out = visibleColumns(sizes, 0, 1000, [0, 40], 100);
    expect(out).toEqual([0, 1, 2, 3, 4, 5, 6, 40]);
  });

  it('acompanha a rolagem horizontal', () => {
    const out = visibleColumns(sizes, 3200, 800, [], 0);
    expect(out[0]).toBe(20);
    expect(out.at(-1)).toBe(24);
    expect(out).not.toContain(0);
  });

  it('ignora obrigatórias fora do intervalo e não repete', () => {
    expect(visibleColumns(sizes, 0, 100, [0, 0, 99, -1], 0)).toEqual([0]);
  });
});

describe('scrollLeftForColumn', () => {
  it('rola o mínimo para deixar a coluna inteira à vista', () => {
    expect(scrollLeftForColumn(sizes, 3, 0, 1000, 0, 0)).toBe(0);
    expect(scrollLeftForColumn(sizes, 10, 0, 1000, 0, 0)).toBe(10 * 160 + 160 - 1000);
    expect(scrollLeftForColumn(sizes, 1, 800, 1000, 0, 0)).toBe(160);
  });

  it('respeita as colunas fixas dos dois lados', () => {
    expect(scrollLeftForColumn(sizes, 5, 800, 1000, 200, 0)).toBe(600);
    expect(scrollLeftForColumn(sizes, 10, 0, 1000, 0, 300)).toBe(10 * 160 + 160 + 300 - 1000);
  });
});
