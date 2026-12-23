/**
 * Entrada para `<script src=".../eds-charts-map-br.js" defer>`: registra o mapa do Brasil no `eds-charts.js`, em
 * qualquer ordem de carga.
 */
import type { ChartMap } from '../types';
import { brazilMap } from './br';

const w = window as unknown as {
  EDSCharts?: { registerMap?: (map: ChartMap) => void };
  EDSChartsMaps?: Record<string, ChartMap>;
};
(w.EDSChartsMaps ??= {})[brazilMap.id] = brazilMap;
w.EDSCharts?.registerMap?.(brazilMap);

export { brazilMap };
