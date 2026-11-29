import type { DataGridRow } from '@efds-ui/datagrid';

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
];
const sobrenomes = ['Exemplo', 'Modelo', 'Teste', 'Amostra', 'Ficção'];
const cidades = ['Pelotas', 'Rio Grande', 'Bagé', 'Jaguarão', 'Camaquã'];
const situacoes = ['Aberto', 'Em análise', 'Pago', 'Cancelado'];

/** Pedidos fictícios, gerados de forma determinística (nenhum dado real). */
export function gerarPedidos(quantidade: number, inicio = 0): DataGridRow[] {
  return Array.from({ length: quantidade }, (_, k) => {
    const i = inicio + k;
    return {
      id: `PED-${String(i + 1).padStart(5, '0')}`,
      cliente: `${nomes[i % nomes.length]} ${sobrenomes[(i * 3) % sobrenomes.length]}`,
      cidade: cidades[(i * 7) % cidades.length],
      situacao: situacoes[(i * 5) % situacoes.length],
      total: Math.round((((i * 7919) % 100000) / 100 + 10) * 100) / 100,
      data: `2026-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 27) + 1).padStart(2, '0')}`,
    };
  });
}
