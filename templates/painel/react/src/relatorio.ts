import type { DataGridColumn, DataGridRow } from '@efds-ui/datagrid/react';

/**
 * Registros de acesso fictícios do relatório. Gerados por código determinístico (semente fixa):
 * a mesma lista, na mesma ordem, em toda execução e na versão HTML (assets/relatorios.js).
 * Nenhum dado real: nomes inventados e endereços de documentação (192.0.2.0/24, RFC 5737).
 */
export const TOTAL_REGISTROS = 10000;

const nomes = [
  'Ana',
  'Bruno',
  'Carla',
  'Diego',
  'Elisa',
  'Fábio',
  'Gabriela',
  'Hugo',
  'Iara',
  'João',
  'Lia',
  'Marcos',
];
const sobrenomes = [
  'Exemplo',
  'Modelo',
  'Teste',
  'Amostra',
  'Ficção',
  'Demonstração',
  'Simulado',
  'Fictício',
];
const unidades = [
  'Departamento de Tecnologia',
  'Financeiro',
  'Recursos Humanos',
  'Compras',
  'Planejamento',
];
const modulos = [
  'Protocolo',
  'Compras',
  'Financeiro',
  'Cadastro de unidades',
  'Relatórios',
  'Usuários e perfis',
];
const acoes = ['Entrada', 'Consulta', 'Edição', 'Exportação', 'Saída'];

/** Gerador pseudoaleatório com semente (mulberry32). */
function semente(inicial: number): () => number {
  let a = inicial;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const dois = (n: number) => (n < 10 ? '0' + n : String(n));

/** Registros de acesso dos 83 dias até 22/11/2026, do mais recente ao mais antigo. */
export function gerarAcessos(quantidade: number = TOTAL_REGISTROS): DataGridRow[] {
  const aleatorio = semente(2026);
  const fim = Date.UTC(2026, 10, 22);
  const linhas: DataGridRow[] = [];
  for (let i = 0; i < quantidade; i += 1) {
    const dia = Math.floor((i * 83) / quantidade);
    const data = new Date(fim - dia * 86400000).toISOString().slice(0, 10);
    const hora = dois(7 + Math.floor(aleatorio() * 12)) + ':' + dois(Math.floor(aleatorio() * 60));
    const usuario =
      nomes[Math.floor(aleatorio() * nomes.length)] +
      ' ' +
      sobrenomes[Math.floor(aleatorio() * sobrenomes.length)];
    const unidade = unidades[Math.floor(aleatorio() * unidades.length)];
    const modulo = modulos[Math.floor(aleatorio() * modulos.length)];
    const acao = acoes[Math.floor(aleatorio() * acoes.length)];
    const sorteio = aleatorio();
    const resultado = sorteio < 0.92 ? 'Sucesso' : sorteio < 0.97 ? 'Falha' : 'Bloqueado';
    const x = aleatorio();
    const duracao = 1 + Math.floor(x * x * 180);
    const ip = '192.0.2.' + (1 + Math.floor(aleatorio() * 254));
    linhas.push({
      id: 'ACS-' + String(i + 1).padStart(5, '0'),
      data,
      hora,
      usuario,
      unidade,
      modulo,
      acao,
      resultado,
      duracao,
      ip,
    });
  }
  return linhas;
}

/** Colunas do relatório: a primeira fica fixa ao rolar na horizontal. */
export const colunasAcessos: DataGridColumn[] = [
  { key: 'id', label: 'Registro', width: 130, pin: 'start' },
  { key: 'data', label: 'Data', type: 'date', width: 120 },
  { key: 'hora', label: 'Hora', width: 110 },
  { key: 'usuario', label: 'Usuário', width: 180 },
  { key: 'unidade', label: 'Unidade', width: 230 },
  { key: 'modulo', label: 'Módulo', width: 180 },
  { key: 'acao', label: 'Ação', width: 120 },
  { key: 'resultado', label: 'Resultado', width: 120 },
  { key: 'duracao', label: 'Duração (s)', type: 'number', width: 120 },
  { key: 'ip', label: 'Endereço IP', width: 130 },
];
