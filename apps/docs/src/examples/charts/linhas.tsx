import { Stack } from '@efds-ui/react';
import { AreaChart, LineChart } from '@efds-ui/charts/react';

export default function Linhas() {
  return (
    <Stack gap={6}>
      <LineChart
        title="Acessos por dia ao portal"
        description="Primeira semana de março de 2026 (dados fictícios)."
        categoryFormat="date"
        categories={[
          '2026-03-02',
          '2026-03-03',
          '2026-03-04',
          '2026-03-05',
          '2026-03-06',
          '2026-03-07',
          '2026-03-08',
        ]}
        series={[
          { name: 'Computador', values: [1240, 1315, 1402, 1388, 1290, 410, 360] },
          { name: 'Celular', values: [880, 940, 1010, 1075, 1120, 760, 705] },
          { name: 'Tablet', values: [120, 135, null, 142, 150, 98, 90] },
        ]}
      />
      <AreaChart
        stacked
        title="Arrecadação por origem"
        description="Em milhares de reais (dados fictícios)."
        categoryFormat="month"
        categories={['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06']}
        series={[
          { name: 'Taxas', values: [120, 132, 128, 140, 151, 149] },
          { name: 'Multas', values: [44, 39, 52, 47, 41, 55] },
          { name: 'Serviços', values: [76, 81, 79, 90, 96, 102] },
        ]}
      />
    </Stack>
  );
}
