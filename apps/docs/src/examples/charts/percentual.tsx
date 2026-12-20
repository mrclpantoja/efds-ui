import { BarChart } from '@efds-ui/charts/react';

export default function Percentual() {
  return (
    <BarChart
      title="Composição por canal"
      description="Participação mensal; clique numa barra (dados fictícios)."
      categories={['Jan', 'Fev', 'Mar']}
      series={[
        { name: 'Portal', values: [120, 140, 180] },
        { name: 'Balcão', values: [200, 150, 90] },
        { name: 'Telefone', values: [80, 60, 50] },
      ]}
      stacked="percent"
      onSelect={(d) => console.log(d.category, d.series, d.value)}
    />
  );
}
