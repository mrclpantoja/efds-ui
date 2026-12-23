import { useMemo, useState } from 'react';
import {
  CardBody,
  EmptyState,
  Input,
  mergeTableData,
  sortTableData,
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableExport,
  TableHead,
  TableHeaderCell,
  TableRow,
  TableToolbar,
  useTableFilter,
  type ExportData,
  type TableSortState,
} from '@efds-ui/react';
import { escrever, valor } from '../calculos';
import { anos, estados, indicadores, regioes, type Indicador } from '../dados';
import { EscolhaDeAno, indiceDoAno, Painel } from '../partes';
import { caminhos, useEndereco } from '../rotas';
import { Shell } from '../Shell';

type Linha = { regiao: string; estado: string } & Record<string, string | number | null>;

const colunasDeBusca = ['regiao', 'estado'];
const tiposDeExportacao = {
  percentual: 'percent',
  decimal: 'number',
  moeda: 'currency',
} as const satisfies Record<Indicador['tipo'], string>;

export function Dados({ parametros }: { parametros: URLSearchParams }) {
  const [i, setI] = useState(() => indiceDoAno(parametros.get('ano')));
  const [ordem, setOrdem] = useState<TableSortState | null>(null);
  const ano = String(anos[i]);
  useEndereco('dados', { ano });

  const todas = useMemo(
    () =>
      regioes.flatMap((regiao) =>
        estados
          .filter((e) => e.regiao === regiao)
          .map((e): Linha => {
            const linha: Linha = { regiao, estado: e.nome };
            for (const ind of indicadores) linha[ind.id] = valor(ind, e.uf, i);
            return linha;
          }),
      ),
    [i],
  );
  const { rows, status, inputProps } = useTableFilter(todas, { columns: colunasDeBusca });
  const linhas = sortTableData(rows, ordem);
  // Sempre por último, sobre as linhas que vão para a tela.
  const mescla = mergeTableData(linhas, ['regiao']);

  const dados = (): ExportData => ({
    columns: [
      { key: 'regiao', label: 'Região' },
      { key: 'estado', label: 'Estado' },
      ...indicadores.map((ind) => ({
        key: ind.id,
        label: ind.nome,
        type: tiposDeExportacao[ind.tipo],
      })),
    ],
    rows: linhas.map((linha) => {
      const saida: Record<string, string | number> = { regiao: linha.regiao, estado: linha.estado };
      for (const ind of indicadores) {
        const v = linha[ind.id];
        // A exportação recebe percentual em pontos: 0.724 vai como 72.4.
        if (typeof v !== 'number') saida[ind.id] = 'Sem dado';
        else saida[ind.id] = ind.tipo === 'percentual' ? Number((v * 100).toFixed(1)) : v;
      }
      return saida;
    }),
    merges: mescla.merges,
  });

  return (
    <Shell
      rota="dados"
      titulo="Tabela de dados"
      descricao="Todos os indicadores por estado, para buscar, ordenar e baixar."
      acoes={<EscolhaDeAno valor={ano} onEscolher={(a) => setI(indiceDoAno(a))} />}
    >
      <Painel id="ob-tabela-t" titulo="Indicadores por estado">
        <CardBody className="eds-stack eds-gap-4">
          <TableToolbar>
            <Input
              type="search"
              size="sm"
              className="ob-busca"
              placeholder="Buscar estado ou região"
              aria-label="Buscar estado ou região"
              {...inputProps}
            />
            <div>
              <TableExport
                size="sm"
                formats={['csv', 'xlsx', 'pdf']}
                getData={dados}
                filename={`indicadores-${ano}`}
                title={`Indicadores por estado, ${ano}`}
                subtitle="Dados fictícios, de demonstração."
                texts={{ label: 'Baixar' }}
              />
            </div>
          </TableToolbar>
          <Table
            caption={`Indicadores por estado em ${ano}, com os estados agrupados por região`}
            sort={ordem}
            onSortChange={setOrdem}
            status={status}
          >
            <TableHead>
              <TableRow>
                <TableHeaderCell sortKey="regiao">Região</TableHeaderCell>
                <TableHeaderCell sortKey="estado">Estado</TableHeaderCell>
                {indicadores.map((ind) => (
                  <TableHeaderCell key={ind.id} numeric sortKey={ind.id}>
                    {ind.nome}
                  </TableHeaderCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {linhas.length === 0 && (
                <TableEmpty colSpan={indicadores.length + 2}>
                  <EmptyState title="Nenhum resultado" />
                </TableEmpty>
              )}
              {linhas.map((linha, n) => (
                <TableRow key={linha.estado}>
                  <TableCell {...mescla.cellProps(n, 'regiao')}>{linha.regiao}</TableCell>
                  <TableHeaderCell scope="row">{linha.estado}</TableHeaderCell>
                  {indicadores.map((ind) => {
                    const v = linha[ind.id];
                    return (
                      <TableCell key={ind.id} numeric>
                        {escrever(ind, typeof v === 'number' ? v : null)}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <p className="ob-muted">
            As unidades e o cálculo de cada indicador estão na{' '}
            <a href={caminhos.metodologia}>Metodologia</a>.
          </p>
        </CardBody>
      </Painel>
    </Shell>
  );
}
