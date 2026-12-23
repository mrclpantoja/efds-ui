import type { ChartMap } from './types';

const maps = new Map<string, ChartMap>();
const waiting = new Set<() => void>();

/** Fila do arquivo `eds-charts-map-*.js` quando ele carrega antes do `eds-charts.js`. */
type Queue = { EDSChartsMaps?: Record<string, ChartMap> };

/** Registra um desenho pelo `id`, para usar só o nome (`map: 'br'`, `data-eds-chart-map="br"`). */
export function registerMap(map: ChartMap): void {
  maps.set(map.id, map);
  for (const redraw of [...waiting]) redraw();
}

export function getMap(id: string): ChartMap | undefined {
  return maps.get(id) ?? (globalThis as Queue).EDSChartsMaps?.[id];
}

export function resolveMap(map: ChartMap | string | undefined): ChartMap | undefined {
  return typeof map === 'object' ? map : getMap(map ?? 'br');
}

export function onMap(redraw: () => void): () => void {
  waiting.add(redraw);
  return () => waiting.delete(redraw);
}
