import { useState } from 'react';
import { Kanban, Tag, type KanbanColumnData } from '@efds-ui/react';

const inicial: KanbanColumnData[] = [
  {
    id: 'afazer',
    title: 'A fazer',
    cards: [
      {
        id: 'c1',
        label: 'Revisar contrato',
        description: 'Cláusulas 3 e 4',
        meta: <Tag tone="info">Jurídico</Tag>,
      },
      { id: 'c2', label: 'Enviar proposta', meta: <Tag tone="accent">Comercial</Tag> },
    ],
  },
  {
    id: 'fazendo',
    title: 'Em andamento',
    limit: 2,
    cards: [
      {
        id: 'c3',
        label: 'Montar relatório',
        description: 'Fechamento de abril',
        meta: <Tag tone="warning">Financeiro</Tag>,
      },
      { id: 'c4', label: 'Conciliar extrato', meta: <Tag tone="warning">Financeiro</Tag> },
    ],
  },
  { id: 'feito', title: 'Feito', cards: [] },
];

export default function Basico() {
  const [colunas, setColunas] = useState(inicial);
  return <Kanban columns={colunas} onChange={setColunas} />;
}
