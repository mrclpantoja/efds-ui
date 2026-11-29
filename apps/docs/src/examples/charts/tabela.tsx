import { BarChart } from '@efds-ui/charts/react';

/** No React os dados já são do componente: a tabela alternativa é gerada pelo próprio gráfico. */
export default function DeTabela() {
  return (
    <BarChart
      title="Execução do orçamento por área"
      description="Dados fictícios."
      format={{ style: 'percent', maximumFractionDigits: 0 }}
      max={1}
      categories={['Saúde', 'Educação', 'Obras', 'Cultura']}
      series={[
        { name: 'Empenhado', values: [0.92, 0.88, 0.64, 0.51] },
        { name: 'Pago', values: [0.81, 0.79, 0.47, 0.38] },
      ]}
    />
  );
}
