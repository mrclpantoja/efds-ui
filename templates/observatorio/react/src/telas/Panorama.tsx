import { useState } from 'react';
import {
  Button,
  CardBody,
  CardFooter,
  DescriptionList,
  Field,
  Grid,
  SegmentedControl,
  Select,
  Stack,
  StatGrid,
} from '@efds-ui/react';
import { TableIcon } from '@efds-ui/icons';
import { BarChart, LineChart, MapChart } from '@efds-ui/charts/react';
import { brazilMap } from '@efds-ui/charts/maps/br';
import {
  classificar,
  daRegiao,
  escrever,
  estadoPor,
  falar,
  formatoDe,
  indicadorPor,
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
  regioes,
  ULTIMO,
  type Estado,
} from '../dados';
import { Cartao, EscolhaDeAno, EscolhaDeIndicador, indiceDoAno, Painel } from '../partes';
import { caminhos, useEndereco } from '../rotas';
import { Shell } from '../Shell';

const siglas = estados.map((e) => e.uf);

export function Panorama({ parametros }: { parametros: URLSearchParams }) {
  const [ind, setInd] = useState(() => indicadorPor(parametros.get('indicador')));
  const [i, setI] = useState(() => indiceDoAno(parametros.get('ano')));
  const [cores, setCores] = useState(parametros.get('cores') === 'grupos' ? 'grupos' : 'faixas');
  const [estado, setEstado] = useState(
    () => estadoPor(parametros.get('uf')) ?? (estadoPor('BA') as Estado),
  );
  const [aviso, setAviso] = useState('');
  const ano = String(anos[i]);
  useEndereco('panorama', { indicador: ind.id, ano, cores, uf: estado.uf });

  const formato = formatoDe(ind);
  const brasil = media(ind, estados, i);
  const lista = classificar(ind, i);
  const primeiro = lista[0];
  const ultimo = lista.at(-1);
  const melhores = lista.filter((l) =>
    ind.melhor === 'maior' ? l.valor > (brasil ?? 0) : l.valor < (brasil ?? 0),
  ).length;
  const v = valor(ind, estado.uf, i);

  const escolherNoMapa = (uf: string) => {
    const novo = estadoPor(uf);
    if (!novo) return;
    setEstado(novo);
    // O mapa não diz o que o clique causou: quem anuncia é a página.
    setAviso(
      `Em destaque: ${novo.nome}, ${escrever(ind, valor(ind, novo.uf, i))}, ${posicao(ind, novo.uf, i)}.`,
    );
  };

  return (
    <Shell
      rota="panorama"
      titulo="Panorama dos estados"
      descricao="Compare os 26 estados e o Distrito Federal, de 2020 a 2026."
      acoes={
        <Button href={caminhos.dados}>
          <TableIcon />
          Ver os dados
        </Button>
      }
    >
      <form
        className="eds-filter-bar"
        aria-label="Escolher o que o mapa mostra"
        onSubmit={(e) => e.preventDefault()}
      >
        <div className="eds-filter-bar-fields">
          <EscolhaDeIndicador
            valor={ind.id}
            descritoPor="ob-sobre"
            onEscolher={(id) => setInd(indicadorPor(id))}
          />
          <EscolhaDeAno valor={ano} onEscolher={(a) => setI(indiceDoAno(a))} />
          <SegmentedControl
            legend="Cores do mapa"
            value={cores}
            onValueChange={setCores}
            options={[
              { value: 'faixas', label: 'Faixas iguais' },
              { value: 'grupos', label: 'Grupos iguais' },
            ]}
          />
        </div>
      </form>
      <p className="ob-muted ob-texto" id="ob-sobre">
        {ind.descricao}
        {ind.melhor === 'menor' && ' Neste indicador, o menor valor é o melhor resultado.'}
      </p>

      <Stack as="section" gap={3} aria-labelledby="ob-indicadores-t">
        <h2 id="ob-indicadores-t" className="eds-visually-hidden">
          Resumo do indicador
        </h2>
        <StatGrid>
          <Cartao
            rotulo="Média do Brasil"
            valor={escrever(ind, brasil)}
            delta={i > 0 ? variacao(ind, media(ind, estados, i - 1), brasil) : null}
            meta={`vs. ${anos[i - 1]}`}
            indicador={ind}
            serie={serieDaMedia(ind, estados)}
          />
          {primeiro && (
            <Cartao
              rotulo={`Melhor resultado: ${primeiro.estado.nome}`}
              valor={escrever(ind, primeiro.valor)}
              indicador={ind}
              serie={serieDoEstado(ind, primeiro.estado.uf)}
            />
          )}
          {ultimo && (
            <Cartao
              rotulo={`Pior resultado: ${ultimo.estado.nome}`}
              valor={escrever(ind, ultimo.valor)}
              indicador={ind}
              serie={serieDoEstado(ind, ultimo.estado.uf)}
            />
          )}
          <Cartao rotulo="Estados melhores que a média" valor={`${melhores} de ${lista.length}`} />
        </StatGrid>
      </Stack>

      <Grid>
        <Painel id="ob-mapa-t" titulo="Mapa" className="eds-col-span-md-8">
          <CardBody>
            <MapChart
              className="ob-grafico"
              map={brazilMap}
              title={`${ind.nome} por estado, ${ano}`}
              description={`Em ${ind.unidade}. Quanto mais forte a cor, maior o valor.`}
              scale={cores === 'grupos' ? 'quantile' : 'linear'}
              format={formato}
              categories={siglas}
              series={[{ name: ind.nome, values: siglas.map((uf) => valor(ind, uf, i)) }]}
              onSelect={(detalhe) => escolherNoMapa(detalhe.category)}
            />
          </CardBody>
        </Painel>
        <Painel id="ob-destaque-t" titulo={estado.nome} className="eds-col-span-md-4 ob-self-start">
          <CardBody className="eds-stack eds-gap-4">
            <Field label="Estado em destaque" helper="Ou escolha no mapa ou na lista.">
              <Select
                value={estado.uf}
                onChange={(e) => setEstado(estadoPor(e.target.value) ?? estado)}
              >
                {estadosPorNome.map((e) => (
                  <option key={e.uf} value={e.uf}>
                    {e.nome}
                  </option>
                ))}
              </Select>
            </Field>
            <DescriptionList
              items={[
                { label: 'Localização', value: `Região ${estado.regiao}` },
                { label: `${ind.nome}, ${ano}`, value: escrever(ind, v) },
                { label: 'Posição', value: posicao(ind, estado.uf, i) },
                {
                  label: 'Em um ano',
                  value:
                    i === 0
                      ? 'Primeiro ano da série'
                      : falar(variacao(ind, valor(ind, estado.uf, i - 1), v)),
                },
                {
                  label: 'Média da região',
                  value: escrever(ind, media(ind, daRegiao(estado.regiao), i)),
                },
                { label: 'Média do Brasil', value: escrever(ind, brasil) },
              ]}
            />
            <p className="eds-visually-hidden" role="status">
              {aviso}
            </p>
          </CardBody>
          <CardFooter>
            <Button variant="primary" href={`${caminhos.estado}?uf=${estado.uf}`}>
              Ver perfil completo
            </Button>
          </CardFooter>
        </Painel>
        <Painel id="ob-regioes-t" titulo="Por região" className="eds-col-span-md-6">
          <CardBody>
            <BarChart
              className="ob-grafico"
              orientation="horizontal"
              valueLabels
              title={`${ind.nome} por região, ${ano}`}
              description={`Em ${ind.unidade}. Média ponderada pela população.`}
              format={formato}
              categories={[...regioes, 'Brasil']}
              series={[
                {
                  name: ind.nome,
                  values: [...regioes.map((r) => media(ind, daRegiao(r), i)), brasil],
                },
              ]}
            />
          </CardBody>
        </Painel>
        <Painel id="ob-evolucao-t" titulo="Evolução" className="eds-col-span-md-6">
          <CardBody>
            <LineChart
              className="ob-grafico"
              title={`${ind.nome} por região, ${anos[0]} a ${anos[ULTIMO]}`}
              description={`Em ${ind.unidade}.`}
              format={formato}
              categories={categoriasDeAno}
              series={regioes.map((r) => ({ name: r, values: serieDaMedia(ind, daRegiao(r)) }))}
            />
          </CardBody>
        </Painel>
      </Grid>
    </Shell>
  );
}
