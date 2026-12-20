import { ScatterChart } from '@efds-ui/charts/react';

export default function Dispersao() {
  return (
    <ScatterChart
      title="Horas de treinamento e produtividade"
      description="Cada ponto é uma equipe (dados fictícios)."
      xLabel="Horas de treinamento"
      yLabel="Processos por semana"
      series={[
        {
          name: 'Equipes',
          values: [],
          points: [
            { x: 4, y: 22, label: 'Equipe A' },
            { x: 8, y: 31, label: 'Equipe B' },
            { x: 12, y: 36, label: 'Equipe C' },
            { x: 16, y: 41, label: 'Equipe D' },
            { x: 20, y: 39, label: 'Equipe E' },
          ],
        },
      ]}
    />
  );
}
