import { Heatmap } from '@efds-ui/charts/react';

export default function Calor() {
  return (
    <Heatmap
      title="Atendimentos por dia e período"
      description="Quantidade média (dados fictícios)."
      categories={['Manhã', 'Tarde', 'Noite']}
      series={[
        { name: 'Segunda', values: [42, 38, 9] },
        { name: 'Terça', values: [35, 41, 12] },
        { name: 'Quarta', values: [28, 30, null] },
        { name: 'Quinta', values: [44, 47, 15] },
      ]}
    />
  );
}
