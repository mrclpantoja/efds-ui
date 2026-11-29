import { DonutChart } from '@efds-ui/charts/react';

export default function Rosca() {
  return (
    <DonutChart
      title="Manifestações por tipo"
      description="Último trimestre (dados fictícios)."
      categories={['Reclamação', 'Solicitação', 'Elogio', 'Sugestão', 'Denúncia']}
      series={[{ name: 'Manifestações', values: [186, 142, 64, 38, 21] }]}
    />
  );
}
