/** Roteamento por hash, sem biblioteca: #/, #/estado?uf=BA, #/comparar?ufs=BA,PR, #/dados, #/metodologia. */
import { useEffect } from 'react';

export const caminhos = {
  panorama: '#/',
  estado: '#/estado',
  comparar: '#/comparar',
  dados: '#/dados',
  metodologia: '#/metodologia',
} as const;

export type Rota = keyof typeof caminhos;

export function lerRota(hash: string): { rota: Rota | null; parametros: URLSearchParams } {
  const [caminho = '', busca = ''] = hash.split('?');
  const normal = caminho === '' || caminho === '#' ? '#/' : caminho;
  const rota = (Object.keys(caminhos) as Rota[]).find((r) => caminhos[r] === normal) ?? null;
  return { rota, parametros: new URLSearchParams(busca) };
}

/** O endereço acompanha os filtros: dá para copiar o link e abrir a mesma visão. */
export function useEndereco(rota: Rota, valores: Record<string, string>) {
  const endereco = `${caminhos[rota]}?${new URLSearchParams(valores).toString()}`;
  useEffect(() => {
    // replaceState não dispara hashchange: a tela não é montada de novo.
    history.replaceState(null, '', endereco);
  }, [endereco]);
}
