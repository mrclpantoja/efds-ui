import { useState } from 'react';
import { Avatar, Button, Kanban, Tag } from '@efds-ui/react';
import { prioridades, quadroInicial, type ChamadoCartao, type ChamadoColuna } from '../data';
import { caminhos, Shell, type ShellBaseProps } from '../Shell';

const dataCurta = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  timeZone: 'UTC',
});

/** Rótulo do prazo: na coluna "Concluído" a data é a da conclusão. */
function rotuloData(chamado: ChamadoCartao, coluna: ChamadoColuna) {
  const dia = dataCurta.format(new Date(chamado.data));
  if (coluna.id === 'concluido') return `Concluído em ${dia}`;
  return chamado.vencido ? `Prazo ${dia}, vencido` : `Prazo ${dia}`;
}

/** Conteúdo do cartão: o pegador e o "Mover para…" vêm do Kanban. */
function Cartao({ chamado, coluna }: { chamado: ChamadoCartao; coluna: ChamadoColuna }) {
  const prioridade = prioridades[chamado.prioridade];
  return (
    <>
      <p className="eds-kanban-card-title">{chamado.label}</p>
      <p className="eds-kanban-card-text">
        {chamado.protocolo} · {chamado.unidade}
      </p>
      <div className="eds-kanban-card-meta">
        <Tag tone={prioridade.tone}>{prioridade.label}</Tag>
        <time className="eds-text-small pn-muted" dateTime={chamado.data}>
          {rotuloData(chamado, coluna)}
        </time>
        <Avatar name={chamado.responsavel} size="sm" decorative />
        <span className="eds-visually-hidden">Responsável: {chamado.responsavel}</span>
      </div>
    </>
  );
}

export function Quadro(props: ShellBaseProps) {
  const [colunas, setColunas] = useState(quadroInicial);
  const total = colunas.reduce((soma, c) => soma + c.cards.length, 0);

  return (
    <Shell
      {...props}
      rota="quadro"
      titulo="Quadro de chamados"
      descricao={`${total} chamados em 4 situações. Arraste pelo pegador, use Espaço e as setas ou o botão “Mover para…”. Dados fictícios.`}
      trilha={[{ label: 'Início', href: caminhos.inicio }, { label: 'Quadro de chamados' }]}
      acoes={<Button href={caminhos.relatorios}>Ver relatórios</Button>}
    >
      <Kanban<ChamadoCartao>
        aria-label="Quadro de chamados"
        headingLevel={2}
        columns={colunas}
        onChange={setColunas}
        renderCard={(chamado, coluna) => <Cartao chamado={chamado} coluna={coluna} />}
      />
    </Shell>
  );
}
