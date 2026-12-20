import { TreemapChart } from '@efds-ui/charts/react';

export default function Arvore() {
  return (
    <TreemapChart
      title="Despesa por secretaria"
      description="Em milhões de reais (dados fictícios)."
      categories={['Saúde', 'Educação', 'Obras', 'Assistência', 'Cultura', 'Meio ambiente']}
      series={[{ name: 'Despesa', values: [420, 380, 190, 120, 45, 30] }]}
    />
  );
}
