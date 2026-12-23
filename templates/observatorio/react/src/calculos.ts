/** Cálculos dos indicadores. As mesmas regras estão na versão HTML, em html/assets/app.js. */
import type { StatTone, StatTrend } from '@efds-ui/react';
import { anos, estados, indicadores, valores, type Estado, type Indicador } from './dados';

type Valor = number | null;

const FORMATOS: Record<Indicador['tipo'], Intl.NumberFormatOptions> = {
  percentual: { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 },
  decimal: { minimumFractionDigits: 1, maximumFractionDigits: 1 },
  moeda: { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 },
};
const umaCasa = new Intl.NumberFormat('pt-BR', FORMATOS.decimal);

export const formatoDe = (ind: Indicador) => FORMATOS[ind.tipo];
export const escrever = (ind: Indicador, v: Valor) =>
  v === null ? 'Sem dado' : new Intl.NumberFormat('pt-BR', FORMATOS[ind.tipo]).format(v);

export const daRegiao = (regiao: string) => estados.filter((e) => e.regiao === regiao);
export const serieDoEstado = (ind: Indicador, uf: string): Valor[] => valores[ind.id]?.[uf] ?? [];
export const valor = (ind: Indicador, uf: string, i: number): Valor =>
  serieDoEstado(ind, uf)[i] ?? null;

/** Média ponderada pela população; estados sem dado ficam fora da conta. */
export function media(ind: Indicador, lista: readonly Estado[], i: number): Valor {
  let soma = 0;
  let pesos = 0;
  for (const e of lista) {
    const v = valor(ind, e.uf, i);
    if (v === null) continue;
    soma += v * e.peso;
    pesos += e.peso;
  }
  return pesos === 0 ? null : soma / pesos;
}

export const serieDaMedia = (ind: Indicador, lista: readonly Estado[]) =>
  anos.map((_, i) => media(ind, lista, i));

export interface Colocado {
  estado: Estado;
  valor: number;
  posicao: number;
}

/** Estados com dado, do melhor para o pior resultado; empate divide a mesma posição. */
export function classificar(ind: Indicador, i: number): Colocado[] {
  const sinal = ind.melhor === 'maior' ? -1 : 1;
  const lista = estados
    .flatMap((estado) => {
      const v = valor(ind, estado.uf, i);
      return v === null ? [] : [{ estado, valor: v }];
    })
    .sort((a, b) => sinal * (a.valor - b.valor));
  return lista.map((l) => ({ ...l, posicao: lista.findIndex((o) => o.valor === l.valor) + 1 }));
}

export function posicao(ind: Indicador, uf: string, i: number): string {
  const lista = classificar(ind, i);
  const achado = lista.find((l) => l.estado.uf === uf);
  return achado ? `${achado.posicao}º de ${lista.length}` : 'Sem dado';
}

export interface Variacao {
  texto: string;
  sentido: StatTrend;
  tom: StatTone;
}

/** Diferença entre dois valores: pontos percentuais nos percentuais, variação relativa nos demais. */
export function variacao(
  ind: Indicador,
  antes: Valor | undefined,
  depois: Valor | undefined,
): Variacao | null {
  if (antes == null || depois == null) return null;
  const percentual = ind.tipo === 'percentual';
  const bruto = percentual ? (depois - antes) * 100 : (depois / antes - 1) * 100;
  const n = Math.round(bruto * 10) / 10;
  const bom = ind.melhor === 'maior' ? n > 0 : n < 0;
  return {
    texto: umaCasa.format(Math.abs(n)) + (percentual ? ' p.p.' : '%'),
    sentido: n === 0 ? 'flat' : n > 0 ? 'up' : 'down',
    tom: n === 0 ? 'neutral' : bom ? 'success' : 'danger',
  };
}

export function falar(v: Variacao | null): string {
  if (v === null) return 'Sem dado';
  if (v.sentido === 'flat') return 'Sem variação';
  return `${v.sentido === 'up' ? 'Aumento' : 'Queda'} de ${v.texto}`;
}

/** 0 = pior resultado entre os estados, 100 = melhor. Põe unidades diferentes na mesma régua. */
export function indice(ind: Indicador, v: Valor, i: number): Valor {
  const lista = classificar(ind, i);
  const melhor = lista[0]?.valor;
  const pior = lista.at(-1)?.valor;
  if (v === null || melhor === undefined || pior === undefined) return null;
  return melhor === pior ? 100 : Math.round(((v - pior) / (melhor - pior)) * 100);
}

export const indicadorPor = (id: string | null): Indicador =>
  indicadores.find((ind) => ind.id === id) ?? (indicadores[0] as Indicador);
export const estadoPor = (uf: string | null) => estados.find((e) => e.uf === uf?.toUpperCase());
