import { WaterfallChart } from '@efds-ui/charts/react';

export default function Cascata() {
  return (
    <WaterfallChart
      title="Do saldo inicial ao final"
      description="Em milhares de reais (dados fictícios)."
      categories={['Saldo inicial', 'Repasses', 'Pessoal', 'Custeio', 'Saldo final']}
      series={[{ name: 'Caixa', values: [500, 320, -410, -150, null] }]}
      totals={[0, 4]}
    />
  );
}
