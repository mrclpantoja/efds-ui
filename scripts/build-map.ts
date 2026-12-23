/**
 * Gera o desenho de um mapa para `@efds-ui/charts` a partir de um shapefile (.zip) do Natural Earth (domínio público).
 *
 *   node scripts/build-map.ts <arquivo.zip>
 *
 * Fonte: ne_50m_admin_1_states_provinces (naturalearthdata.com, 1:50 milhões). O arquivo não fica no repositório; o
 * resultado (`packages/charts/src/maps/br-data.ts`) fica. As divisas são simplificadas por trecho comum entre dois
 * estados, então os dois lados recebem exatamente os mesmos pontos e o desenho não abre frestas.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { inflateRawSync } from 'node:zlib';

type P = readonly [number, number];
interface Region {
  id: string;
  rings: P[][];
}

/** Sigla → código do IBGE e nome. */
const STATES: Record<string, [code: string, name: string]> = {
  AC: ['12', 'Acre'],
  AL: ['27', 'Alagoas'],
  AP: ['16', 'Amapá'],
  AM: ['13', 'Amazonas'],
  BA: ['29', 'Bahia'],
  CE: ['23', 'Ceará'],
  DF: ['53', 'Distrito Federal'],
  ES: ['32', 'Espírito Santo'],
  GO: ['52', 'Goiás'],
  MA: ['21', 'Maranhão'],
  MT: ['51', 'Mato Grosso'],
  MS: ['50', 'Mato Grosso do Sul'],
  MG: ['31', 'Minas Gerais'],
  PA: ['15', 'Pará'],
  PB: ['25', 'Paraíba'],
  PR: ['41', 'Paraná'],
  PE: ['26', 'Pernambuco'],
  PI: ['22', 'Piauí'],
  RJ: ['33', 'Rio de Janeiro'],
  RN: ['24', 'Rio Grande do Norte'],
  RS: ['43', 'Rio Grande do Sul'],
  RO: ['11', 'Rondônia'],
  RR: ['14', 'Roraima'],
  SC: ['42', 'Santa Catarina'],
  SP: ['35', 'São Paulo'],
  SE: ['28', 'Sergipe'],
  TO: ['17', 'Tocantins'],
};

/** Largura do desenho, em unidades inteiras, e a folga à direita para as siglas que vão no mar. */
const WIDTH = 1000;
const SEA = 60;
/** Onde vai a sigla (no mar, ao lado) dos estados em que ela não cabe dentro. */
const OUTSIDE: Record<string, [number, number]> = {
  RN: [1010, 285],
  PB: [1010, 322],
  PE: [1010, 359],
  AL: [990, 397],
  SE: [962, 434],
  ES: [886, 640],
  RJ: [852, 736],
};
/** Área mínima (unidades²) do triângulo de um ponto para ele ficar. */
const MIN_AREA = 14;
/** Ilhas menores que isto (unidades²) não aparecem no tamanho de uso. */
const MIN_ISLAND = 40;

/** Lê uma entrada do zip pelo diretório central. */
function unzip(zip: Buffer, suffix: string): Buffer {
  const end = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (end < 0) throw new Error('O arquivo não é um .zip.');
  let at = zip.readUInt32LE(end + 16);
  for (let k = zip.readUInt16LE(end + 10); k > 0; k--) {
    const method = zip.readUInt16LE(at + 10);
    const size = zip.readUInt32LE(at + 20);
    const nameLen = zip.readUInt16LE(at + 28);
    const local = zip.readUInt32LE(at + 42);
    const name = zip.toString('utf8', at + 46, at + 46 + nameLen);
    if (name.endsWith(suffix)) {
      const from = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
      const body = zip.subarray(from, from + size);
      return method === 0 ? body : inflateRawSync(body);
    }
    at += 46 + nameLen + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32);
  }
  throw new Error(`Entrada ${suffix} não encontrada.`);
}

function readRegions(zip: Buffer): Region[] {
  const dbf = unzip(zip, '.dbf');
  const shp = unzip(zip, '.shp');
  const count = dbf.readUInt32LE(4);
  const headerLen = dbf.readUInt16LE(8);
  const recordLen = dbf.readUInt16LE(10);
  const fields: { name: string; at: number; len: number }[] = [];
  let pos = 1;
  for (let o = 32; dbf[o] !== 0x0d; o += 32) {
    const name = dbf.toString('latin1', o, o + 11).split('\0')[0]!;
    fields.push({ name, at: pos, len: dbf[o + 16]! });
    pos += dbf[o + 16]!;
  }
  const field = fields.find((f) => f.name === 'iso_3166_2');
  if (!field) throw new Error('Campo iso_3166_2 não encontrado.');
  const out: Region[] = [];
  let o = 100;
  for (let i = 0; i < count; i++) {
    const row = headerLen + i * recordLen + field.at;
    const iso = dbf.toString('utf8', row, row + field.len).replace(/[\s\0]+$/, '');
    const len = shp.readUInt32BE(o + 4) * 2;
    const c = shp.subarray(o + 8, o + 8 + len);
    o += 8 + len;
    if (!iso.startsWith('BR-') || !STATES[iso.slice(3)]) continue;
    const parts = c.readUInt32LE(36);
    const total = c.readUInt32LE(40);
    const starts = Array.from({ length: parts }, (_, k) => c.readUInt32LE(44 + k * 4));
    const base = 44 + parts * 4;
    const rings = starts.map((s, k) => {
      const e = starts[k + 1] ?? total;
      const ring: P[] = [];
      for (let p = s; p < e - 1; p++)
        ring.push([c.readDoubleLE(base + p * 16), c.readDoubleLE(base + p * 16 + 8)]);
      return ring;
    });
    out.push({ id: iso.slice(3), rings });
  }
  return out.sort((a, b) => a.id.localeCompare(b.id));
}

const key = (p: P) => `${p[0].toFixed(5)},${p[1].toFixed(5)}`;
const triangle = (a: P, b: P, c: P) =>
  Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;
const area = (r: P[]) =>
  Math.abs(
    r.reduce((sum, p, i) => {
      const q = r[(i + 1) % r.length]!;
      return sum + p[0] * q[1] - q[0] * p[1];
    }, 0),
  ) / 2;

/** Visvalingam–Whyatt com as pontas fixas. */
function simplify(points: P[], keep: number): P[] {
  const out = [...points];
  while (out.length > keep) {
    let worst = Infinity;
    let at = -1;
    for (let i = 1; i < out.length - 1; i++) {
      const a = triangle(out[i - 1]!, out[i]!, out[i + 1]!);
      if (a < worst) {
        worst = a;
        at = i;
      }
    }
    if (at < 0 || worst >= MIN_AREA) break;
    out.splice(at, 1);
  }
  return out;
}

const zipPath = process.argv[2];
if (!zipPath) throw new Error('Uso: node scripts/build-map.ts <arquivo.zip>');
const regions = readRegions(readFileSync(zipPath));
const missing = Object.keys(STATES).filter((id) => !regions.some((r) => r.id === id));
if (missing.length) throw new Error(`Faltam: ${missing.join(', ')}`);

// ---- Projeção: cilíndrica equidistante, com a longitude corrigida no meio do país ----
const all = regions.flatMap((r) => r.rings.flat());
const lon = [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0]))] as const;
const lat = [Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))] as const;
const squeeze = Math.cos((((lat[0] + lat[1]) / 2) * Math.PI) / 180);
const scale = WIDTH / ((lon[1] - lon[0]) * squeeze);
const project = (p: P): P => [(p[0] - lon[0]) * squeeze * scale, (lat[1] - p[1]) * scale];
const HEIGHT = Math.ceil((lat[1] - lat[0]) * scale);

// ---- Junções: pontos onde três linhas se encontram ----
const neighbours = new Map<string, Set<string>>();
for (const r of regions)
  for (const ring of r.rings)
    ring.forEach((p, i) => {
      const set = neighbours.get(key(p)) ?? new Set<string>();
      set.add(key(ring[(i + 1) % ring.length]!));
      set.add(key(ring[(i + ring.length - 1) % ring.length]!));
      neighbours.set(key(p), set);
    });
const isJunction = (p: P) => neighbours.get(key(p))!.size > 2;

const cache = new Map<string, P[]>();
let shared = 0;
/** Trecho entre duas junções: simplificado uma vez só, qualquer que seja o sentido em que o estado o percorre. */
function arc(points: P[]): P[] {
  const ks = points.map(key);
  const forward = ks.join(' ');
  const backward = [...ks].reverse().join(' ');
  const flip = backward < forward;
  const id = flip ? backward : forward;
  let done = cache.get(id);
  if (done) shared++;
  else {
    const line = (flip ? [...points].reverse() : points).map(project);
    done = simplify(line, 2).map((p): P => [Math.round(p[0]), Math.round(p[1])]);
    cache.set(id, done);
  }
  return flip ? [...done].reverse() : done;
}

function outline(ring: P[]): P[] {
  const start = ring.findIndex(isJunction);
  if (start < 0) {
    const closed = [...ring, ring[0]!].map(project);
    return simplify(closed, 5)
      .slice(0, -1)
      .map((p): P => [Math.round(p[0]), Math.round(p[1])]);
  }
  const turned = [...ring.slice(start), ...ring.slice(0, start), ring[start]!];
  const out: P[] = [];
  let from = 0;
  for (let i = 1; i < turned.length; i++) {
    if (i < turned.length - 1 && !isJunction(turned[i]!)) continue;
    out.push(...arc(turned.slice(from, i + 1)).slice(0, -1));
    from = i;
  }
  return out;
}

const path = (rings: P[][]) =>
  rings
    .map((r) => {
      let d = `M${r[0]![0]} ${r[0]![1]}l`;
      let last = r[0]!;
      const steps: string[] = [];
      for (const p of r.slice(1)) {
        const dx = p[0] - last[0];
        const dy = p[1] - last[1];
        if (dx || dy) steps.push(`${dx}${dy < 0 ? '' : ' '}${dy}`);
        last = p;
      }
      d += steps.reduce((s, t) => s + (s && !t.startsWith('-') ? ' ' : '') + t, '');
      return `${d}z`;
    })
    .join('');

/** Ponto mais "de dentro" do contorno e a folga até a borda: onde a sigla cabe. */
function centre(ring: P[]): [number, number, number] {
  const xs = ring.map((p) => p[0]);
  const ys = ring.map((p) => p[1]);
  let best: [number, number, number] = [0, 0, -1];
  for (let x = Math.min(...xs); x <= Math.max(...xs); x += 2)
    for (let y = Math.min(...ys); y <= Math.max(...ys); y += 2) {
      let inside = false;
      let dist = Infinity;
      ring.forEach((a, i) => {
        const b = ring[(i + 1) % ring.length]!;
        if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0])
          inside = !inside;
        const l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
        const t = l
          ? Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / l))
          : 0;
        dist = Math.min(
          dist,
          Math.hypot(x - a[0] - t * (b[0] - a[0]), y - a[1] - t * (b[1] - a[1])),
        );
      });
      if (inside && dist > best[2]) best = [x, y, dist];
    }
  return [best[0], best[1], Math.floor(best[2])];
}

let points = 0;
const lines = regions.map((r) => {
  const rings = r.rings.map(outline).sort((a, b) => area(b) - area(a));
  const kept = rings.filter((ring, i) => i === 0 || area(ring) >= MIN_ISLAND);
  points += kept.reduce((n, ring) => n + ring.length, 0);
  const [x, y, room] = centre(kept[0]!);
  const [code, name] = STATES[r.id]!;
  const out = OUTSIDE[r.id];
  const side = out ? `, out: [${out.join(', ')}]` : '';
  return `  { id: '${r.id}', code: '${code}', name: '${name}', x: ${x}, y: ${y}, r: ${room}${side}, d: '${path(kept)}' },`;
});

const target = join(import.meta.dirname, '../packages/charts/src/maps/br-data.ts');
writeFileSync(
  target,
  `// Gerado por scripts/build-map.ts; não editar à mão.
// Contorno: Natural Earth (naturalearthdata.com), 1:50 milhões, domínio público. Desenho simplificado para gráficos:
// não serve para medir distância, área nem para questões de limite territorial.
import type { ChartMapRegion } from '../types';

export const WIDTH = ${WIDTH + SEA};
export const HEIGHT = ${HEIGHT};

// prettier-ignore
export const REGIONS: ChartMapRegion[] = [
${lines.join('\n')}
];
`,
);
console.log(
  `${regions.length} estados, ${points} pontos, ${shared} trechos comuns de ${cache.size}, ${WIDTH}×${HEIGHT}`,
);
