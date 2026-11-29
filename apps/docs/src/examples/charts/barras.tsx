import { Stack } from '@efds-ui/react';
import { BarChart } from '@efds-ui/charts/react';

const categories = ['1º tri', '2º tri', '3º tri', '4º tri'];
const series = [
  { name: 'Receita', values: [182000, 205500, 231000, 248300] },
  { name: 'Despesa', values: [141200, 150800, 162400, 171900] },
];

export default function Barras() {
  return (
    <Stack gap={6}>
      <BarChart
        title="Receita e despesa por trimestre"
        description="Em reais, 2026 (dados fictícios)."
        categories={categories}
        series={series}
        format={{ style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }}
      />
      <BarChart
        title="Atendimentos por setor"
        description="Total no mês (dados fictícios)."
        orientation="horizontal"
        valueLabels
        categories={['Protocolo', 'Ouvidoria', 'Cadastro', 'Financeiro', 'Suporte']}
        series={[{ name: 'Atendimentos', values: [412, 268, 231, 154, 97] }]}
      />
    </Stack>
  );
}
