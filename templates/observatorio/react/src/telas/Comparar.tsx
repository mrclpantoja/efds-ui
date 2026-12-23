import { useState } from 'react';
import {
  CardBody,
  EmptyState,
  Field,
  Grid,
  MultiSelect,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@efds-ui/react';
import { ChartLineIcon } from '@efds-ui/icons';
import { LineChart } from '@efds-ui/charts/react';
import {
  escrever,
  estadoPor,
  falar,
  formatoDe,
  indicadorPor,
  posicao,
  serieDaMedia,
  serieDoEstado,
  valor,
  variacao,
} from '../calculos';
import { anos, categoriasDeAno, estados, estadosPorNome, ULTIMO } from '../dados';
import { EscolhaDeIndicador, Painel } from '../partes';
import { caminhos, useEndereco } from '../rotas';
import { Shell } from '../Shell';

const opcoes = estadosPorNome.map((e) => ({ value: e.uf, label: e.nome }));

function lerSiglas(texto: string | null): string[] {
  const pedidas = (texto ?? 'BA,GO,PR').toUpperCase().split(',').slice(0, 4);
  return opcoes.map((o) => o.value).filter((uf) => pedidas.includes(uf));
}

export function Comparar({ parametros }: { parametros: URLSearchParams }) {
  const [ufs, setUfs] = useState(() => lerSiglas(parametros.get('ufs')));
  const [ind, setInd] = useState(() => indicadorPor(parametros.get('indicador')));
  useEndereco('comparar', { indicador: ind.id, ufs: ufs.join(',') });
  const escolhidos = ufs.flatMap((uf) => estadoPor(uf) ?? []);

  return (
    <Shell
      rota="comparar"
      titulo="Comparar estados"
      descricao="Escolha até 4 estados e veja a evolução deles lado a lado."
    >
      <Grid>
        <Field label="Estados (até 4)" className="eds-col-span-md-7">
          <MultiSelect
            options={opcoes}
            value={ufs}
            onValueChange={setUfs}
            maxSelected={4}
            texts={{ tags: 'Estados escolhidos' }}
          />
        </Field>
        <div className="eds-col-span-md-5">
          <EscolhaDeIndicador valor={ind.id} onEscolher={(id) => setInd(indicadorPor(id))} />
        </div>
      </Grid>
      {escolhidos.length === 0 ? (
        <EmptyState
          headingLevel={2}
          icon={<ChartLineIcon />}
          title="Nenhum estado escolhido"
          description="Escolha pelo menos um estado para ver a comparação."
        />
      ) : (
        <>
          <Painel id="ob-evolucao-t" titulo="Evolução">
            <CardBody>
              <LineChart
                className="ob-grafico"
                title={`${ind.nome}, ${anos[0]} a ${anos[ULTIMO]}`}
                description={`Em ${ind.unidade}. A linha do Brasil é a média ponderada pela população.`}
                format={formatoDe(ind)}
                categories={categoriasDeAno}
                series={[
                  ...escolhidos.map((e) => ({ name: e.nome, values: serieDoEstado(ind, e.uf) })),
                  { name: 'Brasil', values: serieDaMedia(ind, estados) },
                ]}
              />
            </CardBody>
          </Painel>
          <Painel id="ob-periodo-t" titulo="Do começo ao fim da série">
            <Table caption="Primeiro e último ano de cada estado escolhido">
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Estado</TableHeaderCell>
                  <TableHeaderCell>Região</TableHeaderCell>
                  <TableHeaderCell numeric>{anos[0]}</TableHeaderCell>
                  <TableHeaderCell numeric>{anos[ULTIMO]}</TableHeaderCell>
                  <TableHeaderCell>Mudança no período</TableHeaderCell>
                  <TableHeaderCell numeric>Posição em {anos[ULTIMO]}</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {escolhidos.map((e) => {
                  const antes = valor(ind, e.uf, 0);
                  const depois = valor(ind, e.uf, ULTIMO);
                  return (
                    <TableRow key={e.uf}>
                      <TableHeaderCell scope="row">
                        <a href={`${caminhos.estado}?uf=${e.uf}`}>{e.nome}</a>
                      </TableHeaderCell>
                      <TableCell>{e.regiao}</TableCell>
                      <TableCell numeric>{escrever(ind, antes)}</TableCell>
                      <TableCell numeric>{escrever(ind, depois)}</TableCell>
                      <TableCell>{falar(variacao(ind, antes, depois))}</TableCell>
                      <TableCell numeric>{posicao(ind, e.uf, ULTIMO)}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Painel>
        </>
      )}
    </Shell>
  );
}
