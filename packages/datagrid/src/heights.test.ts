import { describe, expect, it } from 'vitest';
import { Heights, variablePage, variableScrollForRow, variableWindow } from './heights';

const make = (list: number[]): Heights => {
  const h = new Heights();
  h.reset(list.length, (i) => list[i] as number);
  return h;
};

describe('Heights (árvore de Fenwick)', () => {
  it('soma as alturas anteriores e acha a linha numa posição', () => {
    const h = make([40, 80, 40, 120, 40]);
    expect(h.total).toBe(320);
    expect([0, 1, 2, 3, 4, 5].map((i) => h.top(i))).toEqual([0, 40, 120, 160, 280, 320]);
    expect(h.indexAt(0)).toBe(0);
    expect(h.indexAt(39)).toBe(0);
    expect(h.indexAt(40)).toBe(1);
    expect(h.indexAt(159)).toBe(2);
    expect(h.indexAt(160)).toBe(3);
    expect(h.indexAt(319)).toBe(4);
    expect(h.indexAt(9999)).toBe(4);
    expect(h.indexAt(-5)).toBe(0);
  });

  it('atualiza uma linha e devolve a diferença', () => {
    const h = make([40, 40, 40, 40]);
    expect(h.set(1, 100)).toBe(60);
    expect(h.total).toBe(220);
    expect(h.top(2)).toBe(140);
    expect(h.indexAt(139)).toBe(1);
    expect(h.indexAt(140)).toBe(2);
    expect(h.set(1, 100)).toBe(0);
    expect(h.set(9, 5)).toBe(0);
  });

  it('bate com a soma simples em 5 mil linhas e muda depois de várias trocas', () => {
    const list = Array.from({ length: 5000 }, (_, i) => 30 + ((i * 37) % 50));
    const h = make(list);
    for (let k = 0; k < 200; k++) {
      const i = (k * 131) % 5000;
      const next = 20 + ((k * 17) % 90);
      h.set(i, next);
      list[i] = next;
    }
    let acc = 0;
    for (let i = 0; i < 5000; i += 97) {
      for (let j = i - 97 < 0 ? 0 : i - 97; j < i; j++) acc += 0;
      const expected = list.slice(0, i).reduce((a, b) => a + b, 0);
      expect(h.top(i)).toBe(expected);
      if (i < 5000) expect(h.indexAt(expected)).toBe(i);
    }
    expect(acc).toBe(0);
  });

  it('vazio: sem linhas', () => {
    const h = new Heights();
    h.reset(0, () => 40);
    expect(h.indexAt(10)).toBe(-1);
    expect(variableWindow(h, 0, 400, 3)).toEqual({ first: 0, last: -1 });
    expect(variablePage(h, 0, 400)).toBe(1);
  });

  it('janela, rolagem até a linha e página usam as alturas reais', () => {
    const h = make(Array.from({ length: 100 }, (_, i) => (i % 2 === 0 ? 40 : 80)));
    expect(variableWindow(h, 0, 240, 0)).toEqual({ first: 0, last: 4 });
    expect(variableWindow(h, 600, 240, 2)).toEqual({ first: 8, last: 16 });
    // Linha 10 (topo 600, altura 40) já visível: não rola.
    expect(variableScrollForRow(h, 10, 600, 240)).toBe(600);
    // Linha 20 abaixo da janela: alinha o fim dela com o fim da janela.
    expect(variableScrollForRow(h, 20, 0, 240)).toBe(h.top(20) + 40 - 240);
    expect(variableScrollForRow(h, 0, 600, 240)).toBe(0);
    // De 0, cabem as linhas 0..3 inteiras e a 4 começa no limite.
    expect(variablePage(h, 0, 240)).toBe(4);
    expect(variablePage(h, 0, 1)).toBe(1);
    // Para cima, a conta vale até na última linha.
    const even = new Heights();
    even.reset(100, () => 40);
    expect(variablePage(even, 99, 400, -1)).toBe(10);
    expect(variablePage(even, 2, 400, -1)).toBe(2);
  });
});
