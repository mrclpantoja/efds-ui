import { ComboChart } from '@efds-ui/charts/react';

export default function Combo() {
  return (
    <ComboChart
      title="Arrecadação e meta"
      description="Em milhares de reais (dados fictícios)."
      categories={['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun']}
      series={[
        { name: 'Arrecadado', values: [82, 91, 77, 105, 98, 112] },
        { name: 'Meta', kind: 'line', values: [90, 90, 95, 95, 100, 100] },
      ]}
      referenceLines={[{ value: 80, label: 'Piso' }]}
    />
  );
}
