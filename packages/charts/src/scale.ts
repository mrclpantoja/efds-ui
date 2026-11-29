export interface NiceScale {
  min: number;
  max: number;
  step: number;
  ticks: number[];
}

function niceNum(range: number, round: boolean): number {
  const exp = Math.floor(Math.log10(range));
  const f = range / 10 ** exp;
  let nf: number;
  if (round) nf = f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10;
  else nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
  return nf * 10 ** exp;
}

/** Eixo de valores "bonito": limites e passo redondos (1, 2, 5 × 10ⁿ). */
export function niceScale(min: number, max: number, count = 5): NiceScale {
  let lo = Math.min(min, max);
  let hi = Math.max(min, max);
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) {
    lo = 0;
    hi = 1;
  }
  if (lo === hi) {
    if (lo === 0) hi = 1;
    else if (lo > 0) lo = 0;
    else hi = 0;
  }
  const range = niceNum(hi - lo, false);
  const step = niceNum(range / Math.max(1, count - 1), true);
  const nmin = Math.floor(lo / step + 1e-9) * step;
  const nmax = Math.ceil(hi / step - 1e-9) * step;
  const decimals = Math.max(0, -Math.floor(Math.log10(step)) + 1);
  const ticks: number[] = [];
  for (let v = nmin; v <= nmax + step / 2; v += step) {
    ticks.push(Number(v.toFixed(decimals)));
  }
  return { min: Number(nmin.toFixed(decimals)), max: Number(nmax.toFixed(decimals)), step, ticks };
}

/** Escala linear domínio → intervalo. */
export function linear(d0: number, d1: number, r0: number, r1: number): (value: number) => number {
  const span = d1 - d0 || 1;
  return (v) => r0 + ((v - d0) / span) * (r1 - r0);
}

export interface StackSegment {
  s: number;
  from: number;
  to: number;
  /** Último segmento do sinal: leva a ponta arredondada. */
  outer: boolean;
}

/** Empilha uma categoria: positivos sobem, negativos descem. */
export function stackCategory(values: (number | null)[]): StackSegment[] {
  const out: StackSegment[] = [];
  let pos = 0;
  let neg = 0;
  values.forEach((v, s) => {
    if (v === null || v === 0) return;
    if (v > 0) {
      out.push({ s, from: pos, to: pos + v, outer: false });
      pos += v;
    } else {
      out.push({ s, from: neg, to: neg + v, outer: false });
      neg += v;
    }
  });
  for (const sign of [1, -1]) {
    const same = out.filter((seg) => (seg.to > seg.from ? 1 : -1) === sign);
    if (same.length) same[same.length - 1]!.outer = true;
  }
  return out;
}

/** Extremos dos valores (inclui o zero quando `zero`); `stacked` soma por categoria. */
export function extent(
  rows: (number | null)[][],
  stacked: boolean,
  zero: boolean,
): [number, number] {
  let lo = Infinity;
  let hi = -Infinity;
  const cats = rows.reduce((n, r) => Math.max(n, r.length), 0);
  for (let i = 0; i < cats; i++) {
    const col = rows.map((row) => row[i] ?? null);
    if (stacked) {
      for (const seg of stackCategory(col)) {
        lo = Math.min(lo, seg.from, seg.to);
        hi = Math.max(hi, seg.from, seg.to);
      }
    } else {
      for (const v of col) {
        if (v === null) continue;
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
    }
  }
  if (!Number.isFinite(lo)) return [0, 1];
  if (zero) {
    lo = Math.min(lo, 0);
    hi = Math.max(hi, 0);
  }
  return [lo, hi];
}
