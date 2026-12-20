import { nearestIndex, seriesClass, type DrawContext, type Plot } from './draw';
import { niceScale } from './scale';
import { num, shapePath, svg } from './svg';

const MARKER_R = 4;

/** Radar: 3 a 8 critérios nos eixos, até 3 séries; área com preenchimento fraco, contorno e marcador. */
export function drawRadar(ctx: DrawContext): Plot {
  const { svg: root, width, data, fmt } = ctx;
  const n = data.categories.length;
  const maxHeight = ctx.height ?? Math.round(Math.max(260, Math.min(width * 0.85, 380)));
  const labels = data.categories.map((c) => fmt.category(c, true));
  const cx = width / 2;
  const LABEL_GAP = 16;
  /** Largura média real de um caractere do rótulo (12 px); a estimativa do eixo é folgada de propósito. */
  const CHAR_WIDTH = 6.2;
  /** Espaço para o nome do critério `i` com raio `r`: do ponto até a borda (ou a largura toda, no eixo vertical). */
  const roomFor = (i: number, r: number) => {
    const c = Math.abs(Math.cos(-Math.PI / 2 + (i * Math.PI * 2) / n));
    return c > 0.25 ? width / 2 - c * (r + LABEL_GAP) : width;
  };
  // O maior raio em que todos os nomes cabem inteiros; nunca menor que 22% da largura.
  const fitting = labels.map((label, i) => {
    const c = Math.abs(Math.cos(-Math.PI / 2 + (i * Math.PI * 2) / n));
    return c > 0.25 ? (width / 2 - label.length * CHAR_WIDTH - 4) / c - LABEL_GAP : Infinity;
  });
  const R = Math.max(
    40,
    Math.min(maxHeight / 2 - 26, Math.max(width * 0.22, Math.min(...fitting))),
  );
  // Raio limitado pela largura (tela estreita): a altura acompanha, sem sobra.
  const height = ctx.height ?? Math.min(maxHeight, Math.round(R * 2 + 76));
  const cy = height / 2;
  root.setAttribute('viewBox', `0 0 ${num(width)} ${num(height)}`);
  root.setAttribute('height', num(height));

  const all = data.series.flatMap((s) => s.values).filter((v): v is number => v !== null);
  const scale = niceScale(ctx.min ?? Math.min(0, ...all), ctx.max ?? Math.max(...all, 0), 4);
  const angle = (i: number) => -Math.PI / 2 + (i * Math.PI * 2) / n;
  const rad = (v: number) =>
    Math.max(0, Math.min(1, (v - scale.min) / (scale.max - scale.min || 1))) * R;
  const at = (i: number, r: number) => ({
    x: cx + r * Math.cos(angle(i)),
    y: cy + r * Math.sin(angle(i)),
  });

  const cursor = svg('line', { class: 'eds-chart-cursor', 'data-kind': 'line' });
  root.append(cursor);
  // Anéis (grade) e eixos.
  scale.ticks.forEach((t) => {
    const r = rad(t);
    if (r <= 0) return;
    const d = Array.from({ length: n }, (_, i) => {
      const p = at(i, r);
      return `${i ? 'L' : 'M'}${num(p.x)} ${num(p.y)}`;
    }).join('');
    root.append(svg('path', { class: 'eds-chart-grid eds-chart-ring-line', d: `${d}Z` }));
    root.append(
      svg(
        'text',
        {
          class: 'eds-chart-tick',
          x: num(cx + 4),
          y: num(cy - r - 2),
          'text-anchor': 'start',
        },
        fmt.axis(t, scale.max),
      ),
    );
  });
  for (let i = 0; i < n; i++) {
    const p = at(i, R);
    root.append(
      svg('line', {
        class: 'eds-chart-grid',
        x1: num(cx),
        y1: num(cy),
        x2: num(p.x),
        y2: num(p.y),
      }),
    );
  }
  labels.forEach((label, i) => {
    const p = at(i, R + LABEL_GAP);
    const c = Math.cos(angle(i));
    const s = Math.sin(angle(i));
    const maxChars = Math.max(4, Math.floor(roomFor(i, R) / CHAR_WIDTH));
    const text = label.length > maxChars ? `${label.slice(0, maxChars - 1)}…` : label;
    const el = svg(
      'text',
      {
        class: 'eds-chart-tick',
        x: num(p.x),
        y: num(p.y + (s > 0.3 ? 8 : s < -0.3 ? -6 : 4)),
        'text-anchor': c > 0.25 ? 'start' : c < -0.25 ? 'end' : 'middle',
      },
      text,
    );
    if (text !== label) el.append(svg('title', {}, label));
    root.append(el);
  });

  const layer = svg('g');
  root.append(layer);
  const marks: (SVGElement | undefined)[][] = data.categories.map(() =>
    data.series.map(() => undefined),
  );
  const pts: ({ x: number; y: number } | undefined)[][] = data.categories.map(() => []);
  data.series.forEach((ser, s) => {
    const coords = data.categories.map((_, i) => {
      const v = ser.values[i] ?? null;
      const p = v === null ? undefined : at(i, rad(v));
      pts[i]![s] = p;
      return p;
    });
    const seg = (p: { x: number; y: number }, move: boolean) =>
      `${move ? 'M' : 'L'}${num(p.x)} ${num(p.y)}`;
    let d = '';
    if (coords.every((p) => p !== undefined)) {
      d = `${coords.map((p, i) => seg(p!, i === 0)).join('')}Z`;
      layer.append(svg('path', { class: `eds-chart-area-fill ${seriesClass(s)}`, d }));
    } else {
      // Critério sem dado interrompe o contorno e deixa a série sem área: ligar ao centro leria como nota mínima.
      for (let i = 0; i < n; i++) {
        const from = coords[i];
        const to = coords[(i + 1) % n];
        if (from && to) d += seg(from, true) + seg(to, false);
      }
    }
    if (d)
      layer.append(
        svg('path', {
          class: `eds-chart-line ${seriesClass(s)}`,
          d,
          'data-dash': s % 4,
          'data-s': s,
        }),
      );
  });
  data.series.forEach((ser, s) => {
    ser.values.forEach((v, i) => {
      if (v === null || v === undefined) return;
      const p = pts[i]![s]!;
      const mk = svg('path', {
        class: `eds-chart-marker ${seriesClass(s)}`,
        d: shapePath(s, p.x, p.y, MARKER_R),
        'data-i': i,
        'data-s': s,
      });
      marks[i]![s] = mk;
      layer.append(mk);
    });
  });

  let active: SVGElement | null = null;
  return {
    height,
    axis: 'x',
    catAt(x, y) {
      const dx = x - cx;
      const dy = y - cy;
      if (Math.hypot(dx, dy) > R + LABEL_GAP + 24) return -1;
      let a = Math.atan2(dy, dx) + Math.PI / 2;
      a = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      return Math.round(a / ((Math.PI * 2) / n)) % n;
    },
    seriesNear: (i, x, y) =>
      nearestIndex(
        data.series.map((_, s) => {
          const p = pts[i]?.[s];
          return p ? Math.hypot(x - p.x, y - p.y) : null;
        }),
      ),
    anchor(i, s) {
      const p = pts[i]?.[s] ?? at(i, R);
      return { x: p.x, y: p.y };
    },
    setActive(i, s) {
      active?.removeAttribute('data-active');
      active = null;
      if (i === null) {
        cursor.removeAttribute('data-visible');
        return;
      }
      const p = at(i, R);
      cursor.setAttribute('x1', num(cx));
      cursor.setAttribute('y1', num(cy));
      cursor.setAttribute('x2', num(p.x));
      cursor.setAttribute('y2', num(p.y));
      cursor.setAttribute('data-visible', '');
      const mark = s === null ? undefined : marks[i]![s];
      if (mark) {
        mark.setAttribute('data-active', '');
        active = mark;
      }
    },
  };
}
