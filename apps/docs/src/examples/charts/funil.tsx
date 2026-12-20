import { FunnelChart } from '@efds-ui/charts/react';

export default function Funil() {
  return (
    <FunnelChart
      title="Funil de atendimento"
      description="Protocolos do semestre (dados fictícios)."
      categories={['Recebidos', 'Triados', 'Analisados', 'Concluídos']}
      series={[{ name: 'Protocolos', values: [1200, 900, 540, 410] }]}
    />
  );
}
