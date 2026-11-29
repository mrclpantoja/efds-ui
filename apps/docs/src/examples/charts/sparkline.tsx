import { Sparkline } from '@efds-ui/charts/react';
import { Stat, StatGrid } from '@efds-ui/react';

const days = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

/** O gráfico entra no slot `chart` do Stat (o Stat não depende do pacote de gráficos). */
export default function SparklineExemplo() {
  return (
    <StatGrid>
      <Stat
        label="Pedidos na semana"
        value="1.284"
        chart={
          <Sparkline
            title="Pedidos por dia"
            name="Pedidos"
            categories={days}
            values={[160, 182, 175, 210, 238, 196, 123]}
          />
        }
      />
      <Stat
        label="Tempo médio de resposta"
        value="4,2 h"
        chart={
          <Sparkline
            title="Tempo de resposta por dia"
            name="Horas"
            categories={days}
            values={[5.8, 5.1, 4.9, 4.6, 4.4, 4.3, 4.2]}
            format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }}
          />
        }
      />
    </StatGrid>
  );
}
