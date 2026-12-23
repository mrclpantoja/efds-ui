import type { ChartMap } from '../types';
import { HEIGHT, REGIONS, WIDTH } from './br-data';

/**
 * Brasil por estado: 26 estados e o Distrito Federal, pela sigla (`SP`), pelo código do IBGE (`35`) ou pelo nome.
 * Contorno do Natural Earth (domínio público), simplificado para gráficos; não serve para limite territorial.
 */
export const brazilMap: ChartMap = {
  id: 'br',
  width: WIDTH,
  height: HEIGHT,
  label: 'Estado',
  labelMany: 'estados',
  regions: REGIONS,
};
