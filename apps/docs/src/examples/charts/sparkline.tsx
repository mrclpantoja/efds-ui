import { Sparkline } from '@efds-ui/charts/react';

const days = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

/** O Stat do React não recebe filhos: o indicador é montado com as classes do core. */
export default function SparklineExemplo() {
  return (
    <div className="eds-stat-grid">
      <div className="eds-card eds-stat">
        <p className="eds-stat-label">Pedidos na semana</p>
        <p className="eds-stat-value">1.284</p>
        <Sparkline
          title="Pedidos por dia"
          name="Pedidos"
          categories={days}
          values={[160, 182, 175, 210, 238, 196, 123]}
        />
      </div>
      <div className="eds-card eds-stat">
        <p className="eds-stat-label">Tempo médio de resposta</p>
        <p className="eds-stat-value">4,2 h</p>
        <Sparkline
          title="Tempo de resposta por dia"
          name="Horas"
          categories={days}
          values={[5.8, 5.1, 4.9, 4.6, 4.4, 4.3, 4.2]}
          format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }}
        />
      </div>
    </div>
  );
}
