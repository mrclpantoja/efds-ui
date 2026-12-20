import { GaugeChart } from '@efds-ui/charts/react';

export default function Indicador() {
  return (
    <GaugeChart
      title="Execução do orçamento"
      description="Percentual executado no ano (dados fictícios)."
      value={62}
      name="Execução"
      target={80}
      bands={[
        { from: 0, to: 50, label: 'Crítico', tone: 'danger' },
        { from: 50, to: 80, label: 'Atenção', tone: 'warning' },
        { from: 80, to: 100, label: 'Dentro da meta', tone: 'success' },
      ]}
    />
  );
}
