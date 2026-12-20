import { RadarChart } from '@efds-ui/charts/react';

export default function Radar() {
  return (
    <RadarChart
      title="Avaliação do atendimento"
      description="Notas de 0 a 10 (dados fictícios)."
      categories={['Cordialidade', 'Rapidez', 'Clareza', 'Resolução', 'Estrutura']}
      series={[
        { name: 'Unidade Centro', values: [8, 6, 7, 9, 5] },
        { name: 'Unidade Norte', values: [7, 8, 6, 6, 8] },
      ]}
      min={0}
      max={10}
    />
  );
}
