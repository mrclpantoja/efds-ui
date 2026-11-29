const NS = 'http://www.w3.org/2000/svg';

type Attrs = Record<string, string | number | boolean | undefined | null>;

/** Cria um elemento SVG com atributos e filhos (texto ou nós). */
export function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  ...children: (Node | string)[]
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (value === undefined || value === null || value === false) continue;
    el.setAttribute(name, value === true ? '' : String(value));
  }
  for (const child of children) el.append(child);
  return el;
}

export function num(n: number): string {
  return String(Math.round(n * 100) / 100);
}

/** Largura estimada de um texto (sem layout; o jsdom também não tem). */
export function estimateWidth(text: string, size = 12): number {
  return text.length * size * 0.62;
}

export type Corners = [tl: boolean, tr: boolean, br: boolean, bl: boolean];

/** Retângulo com cantos arredondados só onde pedido (a ponta do dado). */
export function rectPath(
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  c: Corners,
): string {
  const k = Math.max(0, Math.min(r, w / 2, h / 2));
  const [tl, tr, br, bl] = c.map((on) => (on ? k : 0)) as [number, number, number, number];
  const arc = (rad: number, dx: number, dy: number) =>
    rad ? `a${num(rad)} ${num(rad)} 0 0 1 ${num(dx)} ${num(dy)}` : '';
  return [
    `M${num(x + tl)} ${num(y)}`,
    `h${num(w - tl - tr)}`,
    arc(tr, tr, tr),
    `v${num(h - tr - br)}`,
    arc(br, -br, br),
    `h${num(-(w - br - bl))}`,
    arc(bl, -bl, -bl),
    `v${num(-(h - bl - tl))}`,
    arc(tl, tl, -tl),
    'Z',
  ].join('');
}

/** Formatos dos marcadores por série (identidade sem cor): círculo, quadrado, triângulo, losango… */
export function shapePath(kind: number, cx: number, cy: number, r: number): string {
  switch (kind % 8) {
    case 0:
      return `M${num(cx - r)} ${num(cy)}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
    case 1:
      return `M${num(cx - r)} ${num(cy - r)}h${r * 2}v${r * 2}h${-r * 2}Z`;
    case 2:
      return `M${num(cx)} ${num(cy - r)}L${num(cx + r)} ${num(cy + r)}H${num(cx - r)}Z`;
    case 3:
      return `M${num(cx)} ${num(cy - r * 1.3)}L${num(cx + r * 1.3)} ${num(cy)}L${num(cx)} ${num(cy + r * 1.3)}L${num(cx - r * 1.3)} ${num(cy)}Z`;
    case 4:
      return `M${num(cx)} ${num(cy + r)}L${num(cx + r)} ${num(cy - r)}H${num(cx - r)}Z`;
    case 5: {
      const a = r * 0.45;
      return `M${num(cx - a)} ${num(cy - r)}h${a * 2}v${r - a}h${r - a}v${a * 2}h${-(r - a)}v${r - a}h${-a * 2}v${-(r - a)}h${-(r - a)}v${-a * 2}h${r - a}Z`;
    }
    case 6:
      return `M${num(cx - r)} ${num(cy - r * 0.6)}h${r * 2}v${r * 1.2}h${-r * 2}Z`;
    default:
      return `M${num(cx - r * 0.6)} ${num(cy - r)}h${r * 1.2}v${r * 2}h${-r * 1.2}Z`;
  }
}

/** Padrões de textura por série (a 1ª é lisa): listras, pontos, grade… */
export function patternDefs(uid: string, count: number): SVGDefsElement {
  const defs = svg('defs');
  const line = (d: string) => svg('path', { class: 'eds-chart-pattern-line', d });
  const dot = (cx: number, cy: number) =>
    svg('circle', { class: 'eds-chart-pattern-dot', cx, cy, r: 1.4 });
  const makers: ((p: SVGPatternElement) => void)[] = [
    (p) => {
      p.setAttribute('patternTransform', 'rotate(45)');
      p.append(line('M0 3H8'));
    },
    (p) => {
      p.setAttribute('patternTransform', 'rotate(-45)');
      p.append(line('M0 3H8'));
    },
    (p) => p.append(dot(2, 2), dot(6, 6)),
    (p) => p.append(line('M0 3H8')),
    (p) => p.append(line('M3 0V8')),
    (p) => {
      p.setAttribute('patternTransform', 'rotate(45)');
      p.append(line('M0 3H8'), line('M3 0V8'));
    },
    (p) => p.append(dot(1.5, 1.5), dot(4.5, 1.5), dot(1.5, 4.5), dot(4.5, 4.5)),
  ];
  for (let s = 1; s < count; s++) {
    const p = svg('pattern', {
      id: `${uid}-p${s}`,
      patternUnits: 'userSpaceOnUse',
      width: 8,
      height: 8,
    });
    makers[(s - 1) % makers.length]!(p);
    defs.append(p);
  }
  return defs;
}

export function textureFor(uid: string, s: number): string | null {
  return s > 0 ? `url(#${uid}-p${s})` : null;
}
