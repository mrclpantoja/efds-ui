import { PieChart } from '@efds-ui/charts/react';

export default function Pizza() {
  return (
    <PieChart
      title="Origem das solicitações"
      description="Último mês (dados fictícios)."
      categories={['Balcão', 'Portal', 'Telefone', 'Aplicativo']}
      series={[{ name: 'Solicitações', values: [320, 540, 180, 260] }]}
    />
  );
}
