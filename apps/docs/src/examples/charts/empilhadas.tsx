import { Stack } from '@efds-ui/react';
import { BarChart } from '@efds-ui/charts/react';

export default function Empilhadas() {
  return (
    <Stack gap={6}>
      <BarChart
        stacked
        title="Processos por situação"
        description="Abertos no semestre (dados fictícios)."
        categories={['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun']}
        series={[
          { name: 'Concluídos', values: [42, 51, 47, 60, 58, 66] },
          { name: 'Em análise', values: [18, 22, 25, 19, 24, 21] },
          { name: 'Pendentes', values: [9, 7, 11, 8, 6, 5] },
        ]}
      />
      <BarChart
        stacked
        orientation="horizontal"
        title="Chamados por canal e prioridade"
        description="Dados fictícios."
        categories={['Portal', 'Telefone', 'E-mail']}
        series={[
          { name: 'Alta', values: [14, 9, 6] },
          { name: 'Média', values: [31, 22, 17] },
          { name: 'Baixa', values: [48, 35, 29] },
        ]}
      />
    </Stack>
  );
}
