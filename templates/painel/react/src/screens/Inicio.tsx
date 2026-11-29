import { BarChart, DonutChart, LineChart, Sparkline } from '@efds-ui/charts/react';
import {
  Badge,
  Banner,
  Button,
  Card,
  CardActions,
  CardBody,
  CardHeader,
  CardTitle,
  Grid,
  Stat,
  Progress,
  Stack,
  StatGrid,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  Timeline,
} from '@efds-ui/react';
import {
  acessos,
  atividades,
  chamados,
  chamadosPorCategoria,
  chamadosPorDia,
  indicadores,
  mesesTendencia,
  metas,
  situacoes,
  tendencias,
} from '../data';
import { AtencaoIcon, ConfereIcon, TracoIcon } from '../icones';
import { caminhos, Shell, type ShellBaseProps } from '../Shell';

export function Inicio(props: ShellBaseProps) {
  return (
    <Shell
      {...props}
      rota="inicio"
      titulo="Visão geral"
      descricao="Resumo de novembro de 2026. Dados fictícios."
      acoes={<Button href={caminhos.notificacoes}>Ver notificações</Button>}
      banner={
        <Banner
          aria-label="Novidades do painel"
          tone="info"
          dismissible
          rememberId="painel-novidades-2026-11"
          actions={
            <Button href={caminhos.configuracoes} variant="secondary" size="sm">
              Experimentar
            </Button>
          }
        >
          <strong>Novidade:</strong> agora você escolhe tema, modo escuro e densidade em
          Configurações.
        </Banner>
      }
    >
      <Stack as="section" gap={3} aria-labelledby="ini-indicadores-t">
        <h2 id="ini-indicadores-t" className="eds-visually-hidden">
          Indicadores do mês
        </h2>
        <StatGrid>
          {indicadores.map((i) => {
            const t = tendencias[i.label];
            return (
              <Stat
                key={i.label}
                label={i.label}
                value={i.value}
                delta={i.delta}
                trend={i.trend}
                tone={i.tone}
                meta={i.meta}
                icon={<TracoIcon d={i.icone} />}
                chart={
                  t && (
                    <Sparkline
                      title={t.titulo}
                      name={t.nome}
                      categories={mesesTendencia}
                      values={t.valores}
                      format={t.formato}
                    />
                  )
                }
              />
            );
          })}
        </StatGrid>
      </Stack>

      <Grid>
        <Card className="eds-col-span-lg-8" role="region" aria-labelledby="ini-dia-t">
          <CardHeader>
            <CardTitle level={2} id="ini-dia-t">
              Chamados por dia
            </CardTitle>
          </CardHeader>
          <CardBody>
            <LineChart
              title="Abertos e concluídos"
              description="Últimos 30 dias, de 24/10 a 22/11/2026 (dados fictícios)."
              categories={chamadosPorDia.categorias}
              series={chamadosPorDia.series}
            />
          </CardBody>
        </Card>

        <Card className="eds-col-span-lg-4" role="region" aria-labelledby="ini-categoria-t">
          <CardHeader>
            <CardTitle level={2} id="ini-categoria-t">
              Chamados por categoria
            </CardTitle>
          </CardHeader>
          <CardBody>
            <DonutChart
              title="Chamados abertos"
              description="Últimos 30 dias (dados fictícios)."
              categories={chamadosPorCategoria.categorias}
              series={[{ name: 'Chamados', values: chamadosPorCategoria.valores }]}
            />
          </CardBody>
        </Card>

        <Card className="eds-col-span-lg-8" role="region" aria-labelledby="ini-chamados-t">
          <CardHeader>
            <CardTitle level={2} id="ini-chamados-t">
              Chamados recentes
            </CardTitle>
          </CardHeader>
          <Table caption="Chamados recentes, do mais novo para o mais antigo">
            <TableHead>
              <TableRow>
                <TableHeaderCell>Protocolo</TableHeaderCell>
                <TableHeaderCell>Assunto</TableHeaderCell>
                <TableHeaderCell>Situação</TableHeaderCell>
                <TableHeaderCell>Unidade</TableHeaderCell>
                <TableHeaderCell>Abertura</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {chamados.map((c) => (
                <TableRow key={c.protocolo}>
                  <TableHeaderCell scope="row">{c.protocolo}</TableHeaderCell>
                  <TableCell>{c.assunto}</TableCell>
                  <TableCell>
                    <Badge tone={situacoes[c.situacao].badge}>{situacoes[c.situacao].label}</Badge>
                  </TableCell>
                  <TableCell>{c.unidade}</TableCell>
                  <TableCell>{c.abertura}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>

        <Card
          className="eds-col-span-lg-4 pn-self-start"
          role="region"
          aria-labelledby="ini-metas-t"
        >
          <CardHeader>
            <CardTitle level={2} id="ini-metas-t">
              Metas do mês
            </CardTitle>
          </CardHeader>
          <CardBody className="eds-stack eds-gap-4">
            {metas.map((m) => (
              <Progress key={m.id} label={m.label} value={m.value} tone={m.tone} />
            ))}
          </CardBody>
        </Card>

        <Card className="eds-col-span-lg-6" role="region" aria-labelledby="ini-acessos-t">
          <CardHeader>
            <CardTitle level={2} id="ini-acessos-t">
              Acessos por unidade
            </CardTitle>
            <CardActions>
              <Button variant="ghost" size="sm" href={caminhos.configuracoes}>
                Ajustar sessão
              </Button>
            </CardActions>
          </CardHeader>
          <CardBody>
            <BarChart
              title="Usuários e acessos de hoje"
              description="Por unidade (dados fictícios)."
              orientation="horizontal"
              categories={acessos.map((a) => a.unidade)}
              series={[
                { name: 'Usuários', values: acessos.map((a) => a.usuarios) },
                { name: 'Acessos hoje', values: acessos.map((a) => a.hoje) },
              ]}
              format={{ maximumFractionDigits: 0 }}
            />
          </CardBody>
        </Card>

        <Card className="eds-col-span-lg-6" role="region" aria-labelledby="ini-atividades-t">
          <CardHeader>
            <CardTitle level={2} id="ini-atividades-t">
              Atividades recentes
            </CardTitle>
          </CardHeader>
          <CardBody>
            <Timeline
              aria-labelledby="ini-atividades-t"
              items={atividades.map((a) => ({
                ...a,
                icon:
                  a.tone === 'success' ? (
                    <ConfereIcon />
                  ) : a.tone === 'warning' ? (
                    <AtencaoIcon />
                  ) : undefined,
              }))}
            />
          </CardBody>
        </Card>
      </Grid>
    </Shell>
  );
}
