import {
  Breadcrumb,
  BreadcrumbItem,
  Card,
  CardBody,
  Container,
  Grid,
  GridItem,
  Page,
  PageBody,
  PageHeader,
  Stack,
} from '@efds-ui/react';
import { BarChart, DonutChart } from '@efds-ui/charts/react';
import { usePageTitle } from '../components/usePageTitle';
import { transparency } from '../data';
import { href } from '../router';

const { monthly, deadlines, satisfaction } = transparency;
const integer = new Intl.NumberFormat('pt-BR');

const monthlyTotal = monthly.values.reduce((sum, value) => sum + value, 0);
const monthlyPeak = Math.max(...monthly.values);
const monthlyPeakAt = monthly.categories[monthly.values.indexOf(monthlyPeak)] ?? '';
const answers = satisfaction.values.reduce((sum, value) => sum + value, 0);
const satisfiedShare = Math.round(
  (((satisfaction.values[0] ?? 0) + (satisfaction.values[1] ?? 0)) / answers) * 100,
);

/** Indicadores públicos: cada gráfico traz a tabela dos dados, o resumo em texto e o método. */
export function Transparencia() {
  usePageTitle('Transparência');
  return (
    <Container>
      <Page>
        <PageHeader
          title="Transparência"
          description="Indicadores públicos do atendimento da prefeitura, com os dados de cada gráfico e o modo como os números são calculados."
          breadcrumb={
            <Breadcrumb>
              <BreadcrumbItem href={href.home}>Início</BreadcrumbItem>
              <BreadcrumbItem current>Transparência</BreadcrumbItem>
            </Breadcrumb>
          }
        />
        <PageBody>
          <Stack gap={7}>
            <p className="portal-muted">
              Atualizado em <time dateTime={transparency.updated}>{transparency.updatedText}</time>.
              Dados fictícios, criados para demonstrar o efDS.ui.
            </p>

            <section aria-labelledby="t-atendimentos">
              <Stack gap={3}>
                <h2 className="eds-text-h3" id="t-atendimentos">
                  Atendimentos por mês
                </h2>
                <p>
                  Em resumo: foram {integer.format(monthlyTotal)} atendimentos nos últimos 12 meses,
                  com o maior movimento em {monthlyPeakAt} ({integer.format(monthlyPeak)}).
                </p>
                <Card>
                  <CardBody>
                    <BarChart
                      title="Atendimentos por mês, de dezembro de 2025 a novembro de 2026"
                      description="Protocolos abertos em cada mês, em todos os canais."
                      categories={monthly.categories}
                      series={[{ name: 'Atendimentos', values: monthly.values }]}
                      format={{ maximumFractionDigits: 0 }}
                    />
                  </CardBody>
                </Card>
              </Stack>
            </section>

            <Grid>
              <GridItem span={12} spanLg={7}>
                <section aria-labelledby="t-prazos">
                  <Stack gap={3}>
                    <h2 className="eds-text-h3" id="t-prazos">
                      Prazo médio por serviço
                    </h2>
                    <p>
                      Em resumo: o habite-se é o serviço mais demorado (25 dias úteis em média) e a
                      2ª via do IPTU sai em 1 dia útil.
                    </p>
                    <Card>
                      <CardBody>
                        <BarChart
                          title="Prazo médio de resposta por serviço, em dias úteis"
                          description="Dias úteis. Pedidos concluídos nos últimos 12 meses."
                          orientation="horizontal"
                          valueLabels
                          categories={deadlines.categories}
                          series={[{ name: 'Prazo médio', values: deadlines.values }]}
                          format={{ maximumFractionDigits: 0 }}
                        />
                      </CardBody>
                    </Card>
                  </Stack>
                </section>
              </GridItem>
              <GridItem span={12} spanLg={5}>
                <section aria-labelledby="t-satisfacao">
                  <Stack gap={3}>
                    <h2 className="eds-text-h3" id="t-satisfacao">
                      Satisfação com o atendimento
                    </h2>
                    <p>
                      Em resumo: {satisfiedShare}% das {integer.format(answers)} respostas foram
                      “muito satisfeito” ou “satisfeito”.
                    </p>
                    <Card>
                      <CardBody>
                        <DonutChart
                          title="Avaliação do atendimento, por nota"
                          description="Respostas da pesquisa enviada após a conclusão do pedido."
                          categories={satisfaction.categories}
                          series={[{ name: 'Respostas', values: satisfaction.values }]}
                        />
                      </CardBody>
                    </Card>
                  </Stack>
                </section>
              </GridItem>
            </Grid>

            <section aria-labelledby="t-metodo">
              <Stack gap={3}>
                <h2 className="eds-text-h3" id="t-metodo">
                  Como os números são calculados
                </h2>
                <ul className="portal-list">
                  <li>
                    <strong>Atendimentos:</strong> protocolos abertos no mês, por qualquer canal
                    (portal, balcão ou telefone). Cada protocolo conta uma vez.
                  </li>
                  <li>
                    <strong>Prazo médio:</strong> média de dias úteis entre a abertura e a resposta
                    final, só dos pedidos concluídos de 1º/12/2025 a 27/11/2026. Pedidos em
                    andamento não entram.
                  </li>
                  <li>
                    <strong>Satisfação:</strong> pesquisa de cinco opções, enviada por e-mail após a
                    conclusão. Responderam cerca de 18% dos pedidos concluídos.
                  </li>
                </ul>
                <p className="eds-text-small portal-muted">
                  Cada gráfico tem o botão “Ver dados em tabela”, com os mesmos números em texto.
                  Fonte: sistema de protocolos da prefeitura (fictício).
                </p>
              </Stack>
            </section>
          </Stack>
        </PageBody>
      </Page>
    </Container>
  );
}
