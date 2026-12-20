/**
 * Posições de linhas de altura variável: uma árvore de Fenwick (BIT) com a altura de cada linha.
 * A posição de uma linha (soma das alturas anteriores) e a linha numa posição custam O(log n).
 * Sem DOM: a medida real vem do grid; aqui só a conta.
 */
export class Heights {
  private tree: Float64Array = new Float64Array(1);
  private values: Float64Array = new Float64Array(0);
  private n = 0;
  private sum = 0;

  /** Refaz a árvore com `n` linhas; `at(i)` dá a altura de cada uma. O(n). */
  reset(n: number, at: (index: number) => number): void {
    this.n = Math.max(0, n);
    this.values = new Float64Array(this.n);
    this.tree = new Float64Array(this.n + 1);
    this.sum = 0;
    for (let i = 0; i < this.n; i++) {
      const h = Math.max(0, at(i));
      this.values[i] = h;
      this.tree[i + 1] = h;
      this.sum += h;
    }
    for (let i = 1; i <= this.n; i++) {
      const parent = i + (i & -i);
      if (parent <= this.n) this.tree[parent] = (this.tree[parent] ?? 0) + (this.tree[i] ?? 0);
    }
  }

  get length(): number {
    return this.n;
  }

  get total(): number {
    return this.sum;
  }

  get(index: number): number {
    return this.values[index] ?? 0;
  }

  /** Troca a altura da linha e devolve a diferença. O(log n). */
  set(index: number, height: number): number {
    if (index < 0 || index >= this.n) return 0;
    const next = Math.max(0, height);
    const delta = next - (this.values[index] ?? 0);
    if (delta === 0) return 0;
    this.values[index] = next;
    this.sum += delta;
    for (let i = index + 1; i <= this.n; i += i & -i) this.tree[i] = (this.tree[i] ?? 0) + delta;
    return delta;
  }

  /** Soma das alturas das linhas `[0, index)`: o topo da linha `index`. O(log n). */
  top(index: number): number {
    let i = Math.min(Math.max(index, 0), this.n);
    let out = 0;
    for (; i > 0; i -= i & -i) out += this.tree[i] ?? 0;
    return out;
  }

  /** Linha que contém a posição `y` (a última, se passar do fim; -1 se não há linhas). O(log n). */
  indexAt(y: number): number {
    if (this.n === 0) return -1;
    if (y <= 0) return 0;
    if (y >= this.sum) return this.n - 1;
    let pos = 0;
    let rest = y;
    let step = 1;
    while (step * 2 <= this.n) step *= 2;
    for (; step > 0; step = Math.floor(step / 2)) {
      const next = pos + step;
      if (next <= this.n && (this.tree[next] ?? 0) <= rest) {
        pos = next;
        rest -= this.tree[next] ?? 0;
      }
    }
    return Math.min(pos, this.n - 1);
  }
}

export interface RowRange {
  first: number;
  last: number;
}

/** Janela de linhas (com sobra) para a rolagem e a altura visível, sobre alturas variáveis. */
export function variableWindow(
  heights: Heights,
  scrollTop: number,
  viewport: number,
  overscan: number,
): RowRange {
  const n = heights.length;
  if (n === 0) return { first: 0, last: -1 };
  const top = Math.max(0, scrollTop);
  const first = Math.max(0, heights.indexAt(top) - overscan);
  const last = Math.min(n - 1, heights.indexAt(top + Math.max(viewport, 0)) + overscan);
  return { first, last };
}

/** Rolagem mínima que deixa a linha inteira visível (`viewport` = área sem o cabeçalho). */
export function variableScrollForRow(
  heights: Heights,
  index: number,
  scrollTop: number,
  viewport: number,
): number {
  const top = heights.top(index);
  const bottom = top + heights.get(index);
  if (top < scrollTop) return top;
  if (bottom > scrollTop + viewport) return Math.max(0, bottom - viewport);
  return scrollTop;
}

/** Quantas linhas, a partir de `from`, cabem na altura visível (ao menos 1): para baixo ou, com `-1`, para cima. */
export function variablePage(
  heights: Heights,
  from: number,
  viewport: number,
  dir: 1 | -1 = 1,
): number {
  if (heights.length === 0) return 1;
  if (dir === -1) {
    return Math.max(
      1,
      from - heights.indexAt(Math.max(0, heights.top(Math.max(0, from)) - viewport)),
    );
  }
  const start = heights.top(Math.max(0, from));
  return Math.max(1, heights.indexAt(start + viewport) - Math.max(0, from));
}
