import { useState } from 'react';
import { Kanban, Tag, type KanbanColumnData } from '@efds-ui/react';

const inicial: KanbanColumnData[] = [
  {
    id: 'afazer',
    title: 'A fazer',
    cards: [
      { id: 'c1', label: 'Revisar contrato', meta: <Tag tone="info">Jurídico</Tag> },
      { id: 'c2', label: 'Enviar proposta', meta: <Tag tone="accent">Comercial</Tag> },
    ],
  },
  {
    id: 'fazendo',
    title: 'Em andamento',
    limit: 2,
    cards: [
      { id: 'c3', label: 'Montar relatório', meta: <Tag tone="warning">Financeiro</Tag> },
      { id: 'c4', label: 'Conciliar extrato', meta: <Tag tone="warning">Financeiro</Tag> },
    ],
  },
  { id: 'feito', title: 'Feito', cards: [] },
];

export default function Limite() {
  const [colunas, setColunas] = useState(inicial);
  return (
    <Kanban
      columns={colunas}
      onChange={setColunas}
      blockOverLimit
      // Outra regra: só o time financeiro conclui cartões financeiros (devolver false ou o motivo).
      onBeforeChange={(mudanca) =>
        mudanca.to === 'feito' && mudanca.id === 'c4' ? 'Falta aprovação do financeiro.' : undefined
      }
    />
  );
}
