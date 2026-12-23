import { useState } from 'react';
import {
  Button,
  CardBody,
  EmptyState,
  Field,
  Grid,
  Select,
  Stack,
  StatGrid,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@efds-ui/react';
import { MapPinIcon } from '@efds-ui/icons';
import { LineChart, RadarChart } from '@efds-ui/charts/react';
import {
  daRegiao,
  escrever,
  estadoPor,
  formatoDe,
  indicadorPor,
  indice,
  media,
  posicao,
  serieDaMedia,
  serieDoEstado,
  valor,
  variacao,
} from '../calculos';
import {
  anos,
  categoriasDeAno,
  estados,
  estadosPorNome,
  indicadores,
  ULTIMO,
  type Estado,
} from '../dados';
import { Cartao, EscolhaDeIndicador, Painel } from '../partes';
import { caminhos, useEndereco } from '../rotas';
import { Shell } from '../Shell';

const semCasas = { maximumFractionDigits: 0 };

export function Perfil({ parametros }: { parametros: URLSearchParams }) {
  const [uf, setUf] = useState(() => (parametros.get('uf') ?? 'BA').toUpperCase());
  const estado = estadoPor(uf);
  useEndereco('estado', { uf });

  return (
    <Shell
      rota="estado"
      titulo={estado?.nome ?? 'Perfil do estado'}
      descricao={
        estado
          ? `Região ${estado.regiao}. Indicadores de ${anos[ULTIMO]}, dados fictícios.`
          : 'Todos os indicadores de um estado, comparados com a região e o país.'
      }
      trilha
      acoes={
        <Field label="Trocar de estado">
          <Select value={estado?.uf ?? ''} onChange={(e) => setUf(e.target.value)}>
            {!estado && <option value="">Escolha um estado</option>}
            {estadosPorNome.map((e) => (
              <option key={e.uf} value={e.uf}>
                {e.nome}
              </option>
            ))}
          </Select>
        </Field>
      }
    >
      {estado ? (
        <Ficha estado={estado} />
      ) : (
        <EmptyState
          headingLevel={2}
          icon={<MapPinIcon />}
          title="Estado não encontrado"
          description="O endereço traz uma sigla que não existe. Escolha um estado na lista acima ou volte ao mapa."
          actions={
            <Button variant="primary" href={caminhos.panorama}>
              Voltar ao panorama
            </Button>
          }
        />
      )}
    </Shell>
  );
}

function Ficha({ estado }: { estado: Estado }) {
  const [ind, setInd] = useState(() => indicadorPor(null));
  const regiao = daRegiao(estado.regiao);
  const nomeDaRegiao = `Região ${estado.regiao}`;

  return (
    <Stack gap={5}>
      <Stack as="section" gap={3} aria-labelledby="ob-indicadores-t">
        <h2 id="ob-indicadores-t" className="eds-visually-hidden">
          Indicadores do estado
        </h2>
        <StatGrid>
          {indicadores.map((item) => {
            const serie = serieDoEstado(item, estado.uf);
            return (
              <Cartao
                key={item.id}
                rotulo={item.nome}
                valor={escrever(item, serie[ULTIMO] ?? null)}
                delta={variacao(item, serie[ULTIMO - 1], serie[ULTIMO])}
                meta={`vs. ${anos[ULTIMO - 1]}`}
                indicador={item}
                serie={serie}
              />
            );
          })}
        </StatGrid>
      </Stack>

      <Grid>
        <Painel id="ob-evolucao-t" titulo="Evolução" className="eds-col-span-md-6">
          <CardBody className="eds-stack eds-gap-4">
            <EscolhaDeIndicador valor={ind.id} onEscolher={(id) => setInd(indicadorPor(id))} />
            <LineChart
              className="ob-grafico"
              title={`${ind.nome} em ${estado.nome}, ${anos[0]} a ${anos[ULTIMO]}`}
              description={`Em ${ind.unidade}.`}
              format={formatoDe(ind)}
              categories={categoriasDeAno}
              series={[
                { name: estado.nome, values: serieDoEstado(ind, estado.uf) },
                { name: nomeDaRegiao, values: serieDaMedia(ind, regiao) },
                { name: 'Brasil', values: serieDaMedia(ind, estados) },
              ]}
            />
          </CardBody>
        </Painel>
        <Painel id="ob-radar-t" titulo="Pontos fortes e fracos" className="eds-col-span-md-6">
          <CardBody>
            <RadarChart
              className="ob-grafico"
              title={`Situação de ${estado.nome} em cada indicador, ${anos[ULTIMO]}`}
              description="De 0 (pior resultado entre os estados) a 100 (melhor resultado)."
              min={0}
              max={100}
              format={semCasas}
              categories={indicadores.map((item) => item.nome)}
              series={[
                {
                  name: estado.nome,
                  values: indicadores.map((item) =>
                    indice(item, valor(item, estado.uf, ULTIMO), ULTIMO),
                  ),
                },
                {
                  name: nomeDaRegiao,
                  values: indicadores.map((item) =>
                    indice(item, media(item, regiao, ULTIMO), ULTIMO),
                  ),
                },
              ]}
            />
          </CardBody>
        </Painel>
        <Painel id="ob-comparacao-t" titulo="Comparação com a região e o Brasil">
          <Table caption="Indicadores de 2026 do estado, da região e do Brasil">
            <TableHead>
              <TableRow>
                <TableHeaderCell>Indicador</TableHeaderCell>
                <TableHeaderCell numeric>{estado.nome}</TableHeaderCell>
                <TableHeaderCell numeric>{nomeDaRegiao}</TableHeaderCell>
                <TableHeaderCell numeric>Brasil</TableHeaderCell>
                <TableHeaderCell numeric>Posição</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {indicadores.map((item) => (
                <TableRow key={item.id}>
                  <TableHeaderCell scope="row">{item.nome}</TableHeaderCell>
                  <TableCell numeric>{escrever(item, valor(item, estado.uf, ULTIMO))}</TableCell>
                  <TableCell numeric>{escrever(item, media(item, regiao, ULTIMO))}</TableCell>
                  <TableCell numeric>{escrever(item, media(item, estados, ULTIMO))}</TableCell>
                  <TableCell numeric>{posicao(item, estado.uf, ULTIMO)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Painel>
      </Grid>
    </Stack>
  );
}
