import { brazilMap } from '@efds-ui/charts/maps/br';
import { MapChart } from '@efds-ui/charts/react';

// Fictício. A 1ª série dá a cor; as demais aparecem na dica e na tabela. RR e AP ficaram sem dado.
const atendimentos: [uf: string, taxa: number, total: number][] = [
  ['SP', 86.4, 38400],
  ['RJ', 74.1, 11900],
  ['MG', 63.8, 13100],
  ['ES', 58.2, 2230],
  ['PR', 71.5, 8180],
  ['SC', 79.3, 6030],
  ['RS', 68.7, 7470],
  ['MS', 49.6, 1370],
  ['MT', 44.2, 1620],
  ['GO', 55.9, 3940],
  ['DF', 92.7, 2610],
  ['TO', 31.4, 475],
  ['BA', 39.8, 5630],
  ['SE', 36.5, 807],
  ['AL', 28.3, 885],
  ['PE', 47.6, 4310],
  ['PB', 34.9, 1390],
  ['RN', 41.2, 1360],
  ['CE', 45.3, 3990],
  ['PI', 24.7, 808],
  ['MA', 19.8, 1340],
  ['PA', 22.6, 1840],
  ['AM', 26.1, 1030],
  ['AC', 17.4, 144],
  ['RO', 29.5, 467],
];

export default function Mapa() {
  return (
    <MapChart
      title="Atendimentos por estado"
      description="Por 100 mil habitantes, 2026 (dados fictícios)."
      map={brazilMap}
      scale="quantile"
      categories={atendimentos.map(([uf]) => uf)}
      series={[
        { name: 'Por 100 mil', values: atendimentos.map(([, taxa]) => taxa) },
        { name: 'Total', values: atendimentos.map(([, , total]) => total) },
      ]}
      onSelect={({ category }) => console.log('Abrir a lista de', category)}
    />
  );
}
