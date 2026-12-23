/** Peças repetidas nas telas: cartão com título, cartão de indicador e listas de escolha. */
import type { ReactNode } from 'react';
import { Card, CardHeader, CardTitle, Field, Select, Stat } from '@efds-ui/react';
import { Sparkline } from '@efds-ui/charts/react';
import { formatoDe, type Variacao } from './calculos';
import { anos, categoriasDeAno, indicadores, ULTIMO, type Indicador } from './dados';

interface PainelProps {
  id: string;
  titulo: string;
  className?: string;
  children: ReactNode;
}

export function Painel({ id, titulo, className, children }: PainelProps) {
  return (
    <Card className={className} role="region" aria-labelledby={id}>
      <CardHeader>
        <CardTitle level={2} id={id}>
          {titulo}
        </CardTitle>
      </CardHeader>
      {children}
    </Card>
  );
}

interface CartaoProps {
  rotulo: string;
  valor: string;
  delta?: Variacao | null;
  meta?: string;
  indicador?: Indicador;
  serie?: (number | null)[];
}

export function Cartao({ rotulo, valor, delta, meta, indicador, serie }: CartaoProps) {
  return (
    <Stat
      label={rotulo}
      value={valor}
      {...(delta && { delta: delta.texto, trend: delta.sentido, tone: delta.tom, meta })}
      chart={
        indicador && serie?.some((v) => v !== null) ? (
          <Sparkline
            title={`${rotulo}, ${anos[0]} a ${anos[ULTIMO]}`}
            name={rotulo}
            categories={categoriasDeAno}
            values={serie}
            format={formatoDe(indicador)}
          />
        ) : undefined
      }
    />
  );
}

interface EscolhaProps {
  valor: string;
  onEscolher: (valor: string) => void;
}

export function EscolhaDeIndicador({
  valor,
  onEscolher,
  descritoPor,
}: EscolhaProps & { descritoPor?: string }) {
  return (
    <Field label="Indicador">
      <Select
        value={valor}
        aria-describedby={descritoPor}
        onChange={(e) => onEscolher(e.target.value)}
      >
        {indicadores.map((ind) => (
          <option key={ind.id} value={ind.id}>
            {ind.nome}
          </option>
        ))}
      </Select>
    </Field>
  );
}

export function EscolhaDeAno({ valor, onEscolher }: EscolhaProps) {
  return (
    <Field label="Ano">
      <Select value={valor} onChange={(e) => onEscolher(e.target.value)}>
        {[...anos].reverse().map((ano) => (
          <option key={ano} value={ano}>
            {ano}
          </option>
        ))}
      </Select>
    </Field>
  );
}

/** Posição do ano na série; ano ausente ou inválido vale o último. */
export function indiceDoAno(ano: string | null): number {
  const i = anos.indexOf(Number(ano));
  return i === -1 ? ULTIMO : i;
}
