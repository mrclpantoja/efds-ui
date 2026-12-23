/**
 * Dados do observatório: TODOS FICTÍCIOS, gerados por sorteio. Não representam a situação real de
 * nenhum estado. O mesmo conteúdo está em html/assets/dados.js. Para usar os seus, troque o
 * dados.json (ou carregue da sua API) mantendo o formato descrito nos tipos abaixo.
 */
import dados from './dados.json';

export interface Estado {
  uf: string;
  nome: string;
  regiao: string;
  /** População aproximada, em milhões: só pondera as médias. */
  peso: number;
}

export interface Indicador {
  id: string;
  nome: string;
  tema: string;
  /** Percentuais vêm em fração: 0.724 = 72,4%. */
  tipo: 'percentual' | 'decimal' | 'moeda';
  /** Qual valor é o bom resultado: define a posição e o tom das variações. */
  melhor: 'maior' | 'menor';
  unidade: string;
  descricao: string;
}

interface Dados {
  anos: number[];
  regioes: string[];
  estados: Estado[];
  indicadores: Indicador[];
  /** valores[indicador][uf] = um valor por ano, na ordem de `anos`; `null` = sem dado. */
  valores: Record<string, Record<string, (number | null)[]>>;
}

export const { anos, regioes, estados, indicadores, valores } = dados as Dados;
export const ULTIMO = anos.length - 1;
export const categoriasDeAno = anos.map(String);
export const estadosPorNome = [...estados].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
