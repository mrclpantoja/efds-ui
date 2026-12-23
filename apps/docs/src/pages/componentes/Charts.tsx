import { Alert } from '@efds-ui/react';
import { ClassTable } from '../../components/ClassTable';
import { CodeBlock } from '../../components/CodeBlock';
import { Example } from '../../components/Example';
import { PropsTable } from '../../components/PropsTable';
import { Section } from '../../components/Section';
import { UseCases } from '../../components/UseCases';
import Pizza from '../../examples/charts/pizza';
import pizzaHtml from '../../examples/charts/pizza.html?raw';
import pizzaSource from '../../examples/charts/pizza.tsx?raw';
import Combo from '../../examples/charts/combo';
import comboHtml from '../../examples/charts/combo.html?raw';
import comboSource from '../../examples/charts/combo.tsx?raw';
import Dispersao from '../../examples/charts/dispersao';
import dispersaoHtml from '../../examples/charts/dispersao.html?raw';
import dispersaoSource from '../../examples/charts/dispersao.tsx?raw';
import Radar from '../../examples/charts/radar';
import radarHtml from '../../examples/charts/radar.html?raw';
import radarSource from '../../examples/charts/radar.tsx?raw';
import Indicador from '../../examples/charts/indicador';
import indicadorHtml from '../../examples/charts/indicador.html?raw';
import indicadorSource from '../../examples/charts/indicador.tsx?raw';
import Funil from '../../examples/charts/funil';
import funilHtml from '../../examples/charts/funil.html?raw';
import funilSource from '../../examples/charts/funil.tsx?raw';
import Cascata from '../../examples/charts/cascata';
import cascataHtml from '../../examples/charts/cascata.html?raw';
import cascataSource from '../../examples/charts/cascata.tsx?raw';
import Calor from '../../examples/charts/calor';
import calorHtml from '../../examples/charts/calor.html?raw';
import calorSource from '../../examples/charts/calor.tsx?raw';
import Arvore from '../../examples/charts/arvore';
import arvoreHtml from '../../examples/charts/arvore.html?raw';
import arvoreSource from '../../examples/charts/arvore.tsx?raw';
import Mapa from '../../examples/charts/mapa';
import mapaHtml from '../../examples/charts/mapa.html?raw';
import mapaSource from '../../examples/charts/mapa.tsx?raw';
import Percentual from '../../examples/charts/percentual';
import percentualHtml from '../../examples/charts/percentual.html?raw';
import percentualSource from '../../examples/charts/percentual.tsx?raw';
import Barras from '../../examples/charts/barras';
import barrasHtml from '../../examples/charts/barras.html?raw';
import barrasSource from '../../examples/charts/barras.tsx?raw';
import Empilhadas from '../../examples/charts/empilhadas';
import empilhadasHtml from '../../examples/charts/empilhadas.html?raw';
import empilhadasSource from '../../examples/charts/empilhadas.tsx?raw';
import Linhas from '../../examples/charts/linhas';
import linhasHtml from '../../examples/charts/linhas.html?raw';
import linhasSource from '../../examples/charts/linhas.tsx?raw';
import Rosca from '../../examples/charts/rosca';
import roscaHtml from '../../examples/charts/rosca.html?raw';
import roscaSource from '../../examples/charts/rosca.tsx?raw';
import SparklineExemplo from '../../examples/charts/sparkline';
import sparklineHtml from '../../examples/charts/sparkline.html?raw';
import sparklineSource from '../../examples/charts/sparkline.tsx?raw';
import { cdn as assets, cssTag, scriptTag } from '../../cdn';
import DeTabela from '../../examples/charts/tabela';
import tabelaHtml from '../../examples/charts/tabela.html?raw';
import tabelaSource from '../../examples/charts/tabela.tsx?raw';

const cdn = `${cssTag(assets.coreCss)}
${scriptTag(assets.charts)}`;

const jsApi = `import { createChart } from '@efds-ui/charts';

const chart = createChart(document.querySelector('#grafico'), {
  type: 'line',
  title: 'Acessos por dia',
  data: { categories: ['Seg', 'Ter'], series: [{ name: 'Portal', values: [120, 150] }] },
  format: { maximumFractionDigits: 0 },
});

chart.update({ categories: ['Seg', 'Ter', 'Qua'], series: [{ name: 'Portal', values: [120, 150, 98] }] });
chart.destroy(); // devolve o conteúdo original (a tabela, se havia)

// Com o script do CDN: EDS.chart(el) liga (ou devolve) o gráfico a partir dos atributos data-eds-chart*.`;

const mapScript = `<!-- Os dois arquivos vêm do pacote @efds-ui/charts (pasta dist); a ordem não importa. -->
<script src="/efds/eds-charts.js" defer></script>
<script src="/efds/eds-charts-map-br.js" defer></script>`;

const mapJs = `import { createChart } from '@efds-ui/charts';
import { brazilMap } from '@efds-ui/charts/maps/br';

createChart(document.querySelector('#mapa'), {
  type: 'map',
  map: brazilMap,
  title: 'Unidades por estado',
  data: { categories: ['SP', 'BA', '33'], series: [{ name: 'Unidades', values: [120, 45, 60] }] },
});

// HTML com data-eds-chart="map" e empacotador: registre o desenho uma vez, antes ou depois do initCharts().
// registerMap(brazilMap);`;

export default function ChartsPage() {
  return (
    <>
      <p className="eds-text-body-lg docs-muted">
        Gráficos em SVG próprio, sem dependência: barras (verticais e horizontais, agrupadas,
        empilhadas ou a 100%), linhas, áreas, rosca, sparkline e, desde a 1.6.0, pizza, combinado,
        dispersão e bolhas, radar, indicador, funil, cascata, mapa de calor e mapa de árvore. O mapa
        do Brasil por estado é o tipo mais novo. As cores vêm só dos tokens{' '}
        <code>--eds-chart-*</code>; toda marca tem alternativa que não depende de cor, e todo
        gráfico traz a tabela dos seus dados.
      </p>

      <Alert tone="info" title="Pacote à parte">
        <p>
          Os gráficos vivem em <code>@efds-ui/charts</code> (MIT, sem dependência de runtime): o
          núcleo vanilla, o subcaminho <code>/react</code> e o script <code>eds-charts.js</code>{' '}
          para quem usa só HTML. O CSS (<code>chart.css</code>) é do core.
        </p>
      </Alert>

      <UseCases
        use={[
          'Para comparar magnitudes (barras), acompanhar uma série no tempo (linha e área) e mostrar a composição de um todo com poucas partes (rosca).',
          'Para uma tendência discreta dentro de um indicador (sparkline).',
          'Pizza: 2 a 5 partes de um todo. Combinado: realizado contra meta no mesmo eixo. Dispersão: relação entre duas medidas (bolhas, uma terceira).',
          'Radar: perfil de 3 a 8 critérios na mesma escala. Indicador: um valor contra faixas e meta. Funil: etapas em sequência com perda. Cascata: do saldo inicial ao final.',
          'Mapa de calor: intensidade em duas dimensões (dia por período). Mapa de árvore: partes de um todo com muitos itens, pela área.',
          'Mapa do Brasil: onde um valor se concentra, por estado. Prefira uma taxa (por 100 mil habitantes) a um total, que quase sempre só repete onde mora mais gente.',
        ]}
        avoid={[
          'Para o número exato de poucos valores: uma tabela ou o Stat leem melhor.',
          'Rosca com muitas fatias parecidas: use barras horizontais ordenadas.',
          'Dois eixos de valor no mesmo gráfico: use dois gráficos.',
          'Radar com muitas séries ou critérios (corta em 3 séries e 8 critérios), pizza com muitas partes e mapa de árvore para ordenar valores próximos: barras ordenadas leem melhor.',
          'Mapa para comparar valores próximos ou poucos estados: barras horizontais ordenadas leem melhor.',
          'Mais de 8 séries: a paleta tem 8 passos fixos e não cicla; agrupe o resto em "Outros".',
        ]}
      />

      <Section title="Exemplos">
        <Example
          title="Barras"
          description="Agrupada (moeda via Intl) e horizontal com o valor sobre cada barra. Passe o ponteiro ou use as setas (Esc fecha a dica); o botão abre a tabela dos dados."
          html={barrasHtml}
          react={{ Component: Barras, source: barrasSource }}
        />
        <Example
          title="Barras empilhadas"
          description="Positivos sobem e negativos descem; a ponta arredondada fica só no último segmento e há 2 px de folga entre segmentos."
          html={empilhadasHtml}
          react={{ Component: Empilhadas, source: empilhadasSource }}
        />
        <Example
          title="Linha e área"
          description="Valor nulo interrompe o traço. Cada série tem marcador de formato próprio e nome direto no fim da linha (2 a 4 séries). Datas ISO são formatadas por Intl."
          html={linhasHtml}
          react={{ Component: Linhas, source: linhasSource }}
        />
        <Example
          title="Rosca"
          description="Total no centro; a legenda traz valor e participação. Mais de 8 partes viram 7 + Outros (neutro)."
          html={roscaHtml}
          react={{ Component: Rosca, source: roscaSource }}
        />
        <Example
          title="Sparkline"
          description="Linha sem eixos, para dentro de indicadores. O resumo vai no texto alternativo."
          html={sparklineHtml}
          react={{ Component: SparklineExemplo, source: sparklineSource }}
        />
        <Example
          title="Pizza"
          description="A fatia vai até o centro e não há total. A fala e a legenda trazem valor e participação."
          html={pizzaHtml}
          react={{ Component: Pizza, source: pizzaSource }}
        />
        <Example
          title="Barras e linha (combinado)"
          description='Barras e linhas no mesmo eixo, escolhidas por série (kind: "line"). Linha de referência para um limite fixo, com rótulo.'
          html={comboHtml}
          react={{ Component: Combo, source: comboSource }}
        />
        <Example
          title="Dispersão e bolhas"
          description="Pontos {x, y}; com size em cada ponto viram bolhas. Setas seguem a ordem por x. Eixos nomeados por xLabel e yLabel."
          html={dispersaoHtml}
          react={{ Component: Dispersao, source: dispersaoSource }}
        />
        <Example
          title="Radar"
          description="De 3 a 8 critérios e até 3 séries, todos na mesma escala. Cada série tem marcador de forma própria."
          html={radarHtml}
          react={{ Component: Radar, source: radarSource }}
        />
        <Example
          title="Indicador"
          description="Valor em texto real, nome da faixa atual e meta marcada. Sem faixas, vira um arco preenchido."
          html={indicadorHtml}
          react={{ Component: Indicador, source: indicadorSource }}
        />
        <Example
          title="Funil"
          description="A largura é proporcional ao valor; a tabela traz a conversão do início e da etapa anterior, e o resumo cita a maior perda."
          html={funilHtml}
          react={{ Component: Funil, source: funilSource }}
        />
        <Example
          title="Cascata"
          description="Saldos partem do zero e as variações flutuam, com sinal (+ e −) escrito. totals marca os índices dos saldos."
          html={cascataHtml}
          react={{ Component: Cascata, source: cascataSource }}
        />
        <Example
          title="Mapa de calor"
          description="Linhas são séries; escala de cinco degraus de uma cor só (divergente se houver negativos). Valor escrito na célula quando cabe; vazio é tracejado."
          html={calorHtml}
          react={{ Component: Calor, source: calorSource }}
        />
        <Example
          title="Mapa de árvore"
          description='Área proporcional ao valor, do maior ao menor. Acima de 30 itens o resto vira "Outros" (neutro).'
          html={arvoreHtml}
          react={{ Component: Arvore, source: arvoreSource }}
        />
        <Example
          title="Mapa do Brasil"
          description="Estados pela sigla, pelo código do IBGE ou pelo nome. Passar pelo estado destaca a linha da lista, e pela linha, o estado; as setas percorrem do maior ao menor valor. A 1ª série dá a cor; as demais vão na dica e na tabela."
          html={mapaHtml}
          react={{ Component: Mapa, source: mapaSource }}
        />
        <Example
          title="Empilhado a 100% e seleção"
          description='stacked="percent" em barra e área; a dica mostra valor e participação. onSelect (ou data-eds-chart-selectable) emite eds:chart-select no clique, Enter ou Espaço.'
          html={percentualHtml}
          react={{ Component: Percentual, source: percentualSource }}
        />
        <Example
          title="A partir de uma tabela"
          description="Melhoria progressiva: sem JavaScript fica a tabela; com ele a tabela vira o gráfico e passa a ser a alternativa de dados."
          html={tabelaHtml}
          react={{ Component: DeTabela, source: tabelaSource }}
        />
      </Section>

      <Section title="Instalação e HTML puro">
        <CodeBlock code={cdn} label="Código HTML: instalação dos gráficos" />
        <p>
          O gráfico nasce de um elemento com <code>data-eds-chart</code> (bar, line, area, donut,
          sparkline, pie, combo, scatter, radar, gauge, funnel, waterfall, heatmap, treemap ou map).
          Os dados vêm de um{' '}
          <code>&lt;script type=&quot;application/json&quot; data-eds-chart-data&gt;</code> no
          formato <code>{'{ categories, series: [{ name, values }] }'}</code> ou de uma{' '}
          <code>&lt;table&gt;</code> dentro do elemento (1ª coluna = categorias, demais = séries;{' '}
          <code>td[data-value]</code> vence o texto).
        </p>
        <ClassTable
          caption="Atributos HTML dos gráficos"
          headers={['Atributo', 'Efeito']}
          rows={[
            {
              name: 'data-eds-chart="bar|line|area|donut|sparkline|pie|combo|scatter|radar|gauge|funnel|waterfall|heatmap|treemap|map"',
              effect: 'Tipo; liga o gráfico.',
            },
            {
              name: 'data-eds-chart-title / -description',
              effect:
                'Título e descrição. Sem título, vale o <figcaption> ou a <caption> da tabela.',
            },
            {
              name: 'data-eds-chart-orientation="horizontal"',
              effect: 'Barra com as categorias no eixo vertical.',
            },
            {
              name: 'data-eds-chart-stacked / ="percent"',
              effect:
                'Barra e área empilhadas; "percent" empilha até 100% (a dica mostra valor e participação).',
            },
            {
              name: 'data-eds-chart-target',
              effect: 'Indicador: a meta (também aceita no JSON, junto com "bands").',
            },
            {
              name: 'data-eds-chart-x-label / -y-label',
              effect:
                'Dispersão: nome dos eixos. Formato do eixo x: -x-currency, -x-percent, -x-unit, -x-decimals.',
            },
            {
              name: 'data-eds-chart-scale="linear|quantile"',
              effect:
                'Mapa: "linear" (padrão) divide o intervalo em faixas iguais; "quantile" forma cinco grupos com o mesmo número de estados, melhor quando um deles é muito maior que os outros. Com valor negativo vale sempre a linear.',
            },
            {
              name: 'data-eds-chart-list="false"',
              effect:
                'Mapa: tira a lista ao lado. Ela é o alvo de toque dos estados pequenos (DF, SE, AL).',
            },
            {
              name: 'data-eds-chart-map="br"',
              effect: 'Mapa: nome do desenho registrado (padrão "br").',
            },
            {
              name: 'data-eds-chart-selectable',
              effect: 'Clique, Enter ou Espaço numa marca emitem eds:chart-select.',
            },
            {
              name: 'th[data-eds-kind="bar|line"]',
              effect: 'Combinado, na tabela de origem: como a série é desenhada.',
            },
            {
              name: 'tr[data-eds-total]',
              effect: 'Cascata, na tabela de origem: a linha é saldo, não variação.',
            },
            {
              name: '<script data-eds-chart-data> extras',
              effect:
                'Além de categories e series: referenceLines [{ value, label }], bands [{ from, to, label, tone }], totals [índices], target, min e max. Dispersão: series [{ name, points: [{ x, y, size?, label? }] }].',
            },
            {
              name: 'data-eds-chart-currency="BRL" / -percent / -unit="kilogram" / -decimals="2"',
              effect: 'Formato dos valores (Intl.NumberFormat).',
            },
            {
              name: 'data-eds-chart-category="date|month"',
              effect: 'Categorias ISO (aaaa-mm-dd ou aaaa-mm) formatadas com Intl.DateTimeFormat.',
            },
            { name: 'data-eds-chart-locale', effect: 'Locale do gráfico (padrão pt-BR).' },
            {
              name: 'data-eds-chart-height / -width',
              effect:
                'Altura em px; largura fixa (sem ela o gráfico segue o contêiner; sparkline: 120).',
            },
            {
              name: 'data-eds-chart-table="button|hidden|none"',
              effect: 'Tabela atrás do botão (padrão), só para leitor de tela ou sem tabela.',
            },
            { name: 'data-eds-chart-labels', effect: 'Escreve o valor sobre cada barra.' },
            {
              name: 'data-eds-chart-patterns',
              effect: 'Texturas e tracejados por série o tempo todo.',
            },
            { name: 'data-eds-chart-min / -max', effect: 'Limites do eixo de valores.' },
          ]}
        />
        <CodeBlock code={jsApi} label="Código TypeScript: API dos gráficos" />
        <p>
          <code>data-eds-manual</code> na tag do script desliga a ligação automática; chame{' '}
          <code>EDS.charts.initCharts(raiz)</code>. O script mescla <code>EDS.charts</code> e{' '}
          <code>EDS.chart(el)</code> sem apagar o <code>EDS</code> do behavior, em qualquer ordem.
        </p>
        <h3 className="eds-text-h4">Mapa do Brasil</h3>
        <p>
          O desenho fica num arquivo próprio (3,7 kB comprimido), que só baixa quem usa o mapa.
          Nenhuma chamada externa: ele vem junto com o pacote. O contorno é do Natural Earth, de
          domínio público, simplificado para gráficos; não serve para medir área nem para questões
          de limite territorial.
        </p>
        <CodeBlock code={mapScript} label="Código HTML: arquivos do mapa" />
        <CodeBlock code={mapJs} label="Código TypeScript: mapa do Brasil" />
        <p>
          Uma categoria que não é um estado (&quot;Exterior&quot;) aparece na lista e na tabela, sem
          cor no desenho. Estado sem valor, ou fora dos dados, fica hachurado e vai para o fim da
          lista como &quot;Sem dado&quot;; zero é um valor como outro qualquer. Se o arquivo do
          desenho não carregar, a lista e a tabela continuam na tela.
        </p>
      </Section>

      <Section title="API React">
        <PropsTable
          caption="Props comuns de BarChart, LineChart, AreaChart, DonutChart, PieChart, ComboChart, ScatterChart, RadarChart, GaugeChart, FunnelChart, WaterfallChart, Heatmap, TreemapChart e MapChart"
          rows={[
            {
              name: 'title',
              type: 'string',
              required: true,
              description:
                'Nome do gráfico: nomeia a figura e entra no resumo lido pelo leitor de tela.',
            },
            {
              name: 'description',
              type: 'string',
              description: 'Linha de apoio (unidade, período, fonte).',
            },
            {
              name: 'categories / series',
              type: 'string[] / { name, values: (number | null)[] }[]',
              description: 'Dados. Alternativa: data={{ categories, series }}. Até 8 séries.',
            },
            {
              name: 'format',
              type: 'Intl.NumberFormatOptions',
              description: 'Formato dos valores (moeda, percentual, casas).',
            },
            {
              name: 'locale',
              type: 'string',
              default: "'pt-BR'",
              description: 'Locale de números e datas.',
            },
            {
              name: 'categoryFormat',
              type: "'text' | 'date' | 'month'",
              default: "'text'",
              description: 'Categorias ISO formatadas como data.',
            },
            {
              name: 'table',
              type: "'button' | 'hidden' | 'none'",
              default: "'button'",
              description: 'Tabela de dados: atrás do botão, só para leitor de tela ou ausente.',
            },
            {
              name: 'height / width',
              type: 'number',
              description: 'Altura (px) e largura fixa; sem width segue o contêiner.',
            },
            { name: 'min / max', type: 'number', description: 'Limites do eixo de valores.' },
            {
              name: 'patterns',
              type: 'boolean',
              default: 'false',
              description: 'Texturas e tracejados sempre ligados.',
            },
            {
              name: 'texts',
              type: 'Partial<ChartTexts>',
              description: 'Textos internos (botão da tabela, resumo, anúncios, “Outros”).',
            },
            {
              name: 'orientation',
              type: "'vertical' | 'horizontal'",
              default: "'vertical'",
              description: 'Só BarChart.',
            },
            {
              name: 'stacked',
              type: "boolean | 'percent'",
              default: 'false',
              description: 'Só BarChart e AreaChart; "percent" empilha até 100%.',
            },
            {
              name: 'referenceLines',
              type: '{ value: number; label: string }[]',
              description:
                'BarChart, LineChart, AreaChart e ComboChart: linhas de limite com rótulo. Com min ou max fixos, a linha fora da faixa não é desenhada, só falada no resumo.',
            },
            {
              name: 'onSelect',
              type: '(detail: ChartSelectDetail) => void',
              description:
                'Liga a seleção de marcas. detail: { category, categoryIndex, series, seriesIndex, value, point? }.',
            },
            {
              name: 'xLabel / yLabel / xFormat',
              type: 'string / string / Intl.NumberFormatOptions',
              description:
                'Só ScatterChart: nome e formato dos eixos. series[].points = [{ x, y, size?, label? }].',
            },
            {
              name: 'value / name / target / bands',
              type: 'number / string / number / { from, to, label, tone }[]',
              description:
                'Só GaugeChart: valor, nome, meta e faixas (tone: success, warning, danger ou neutral).',
            },
            {
              name: 'map / scale / list',
              type: "ChartMap / 'linear' | 'quantile' / boolean",
              description:
                'Só MapChart: o desenho (obrigatório; brazilMap, de @efds-ui/charts/maps/br), como o valor vira cor (padrão linear) e a lista ao lado (padrão true).',
            },
            {
              name: 'totals',
              type: 'number[]',
              description: 'Só WaterfallChart: índices das categorias que são saldo.',
            },
            {
              name: 'series[].kind',
              type: "'bar' | 'line'",
              description: 'Só ComboChart: como cada série é desenhada.',
            },
            {
              name: 'valueLabels',
              type: 'boolean',
              default: 'false',
              description: 'Só BarChart: valor sobre cada barra.',
            },
          ]}
        />
        <PropsTable
          caption="Props de Sparkline"
          rows={[
            {
              name: 'values',
              type: '(number | null)[]',
              required: true,
              description: 'Valores da série.',
            },
            {
              name: 'title',
              type: 'string',
              required: true,
              description: 'Nome (entra no texto alternativo).',
            },
            {
              name: 'name / categories',
              type: 'string / string[]',
              description: 'Nome da série e rótulos de cada ponto (resumo e tabela).',
            },
            {
              name: 'width / height',
              type: 'number',
              default: '120 / 32',
              description: 'Dimensões em px.',
            },
          ]}
        />
      </Section>

      <Section title="Classes CSS e tokens">
        <ClassTable
          caption="Classes do core (chart.css)"
          rows={[
            {
              name: '.eds-chart',
              effect:
                'O <figure>: contêiner (container query) com cabeçalho, legenda, área, tabela e status.',
            },
            {
              name: '.eds-chart-s1 … .eds-chart-s8',
              effect: 'Cor da série pelos tokens --eds-chart-1 … --eds-chart-8 (ordem fixa).',
            },
            {
              name: '.eds-chart-s-other',
              effect: 'Fatia "Outros": cor neutra, nunca uma nona cor.',
            },
            {
              name: '.eds-chart-plot',
              effect: 'Área focável (setas percorrem os pontos) com a dica .eds-chart-tooltip.',
            },
            {
              name: '.eds-chart-legend',
              effect:
                'Legenda com chave de forma (marcador na linha, retângulo com textura nas áreas).',
            },
            {
              name: '.eds-chart-q1 … .eds-chart-q5 / .eds-chart-n1 … .eds-chart-n5',
              effect:
                'Degraus da escala sequencial (mapa de calor e de árvore) e da divergente, para valores negativos.',
            },
            {
              name: '.eds-chart-cell / .eds-chart-tile / .eds-chart-tile-other',
              effect: 'Célula do mapa de calor e retângulo do mapa de árvore ("Outros" neutro).',
            },
            {
              name: '.eds-chart-region / .eds-chart-region-empty / .eds-chart-list',
              effect: 'Área do mapa, área sem dado (hachurada) e a lista ligada ao desenho.',
            },
            {
              name: '.eds-chart-reference / .eds-chart-connector',
              effect: 'Linha de referência tracejada e conectores da cascata.',
            },
            {
              name: '.eds-chart-band-success|warning|danger|neutral / .eds-chart-needle / .eds-chart-target',
              effect: 'Faixas, ponteiro e marca da meta do indicador.',
            },
            {
              name: '[data-selectable]',
              effect: 'No .eds-chart: marcas clicáveis (cursor de ponteiro).',
            },
            {
              name: '[data-patterns]',
              effect:
                'No .eds-chart: ativa texturas e tracejados (já valem em forced-colors e prefers-contrast: more).',
            },
            {
              name: '[data-animate]',
              effect: 'Só na 1ª renderização; sem efeito com prefers-reduced-motion.',
            },
          ]}
        />
        <ClassTable
          caption="Tokens dos gráficos"
          headers={['Token', 'Uso']}
          rows={[
            {
              name: '--eds-chart-1 … --eds-chart-8',
              effect:
                'Paleta categórica: azul, laranja, verde-água, âmbar, magenta, verde, violeta e vermelho. Cada passo tem ≥ 3:1 contra o fundo em claro e em escuro e não muda com o tema de ação.',
            },
            {
              name: '--eds-chart-seq / --eds-chart-seq-neg',
              effect:
                'Cor única das escalas sequencial e divergente (mapa de calor e de árvore); os 5 degraus misturam esta cor com o anel da superfície. Texto sobre o degrau usa tokens de texto e passa AA em claro e em escuro.',
            },
            {
              name: '--eds-chart-grid / --eds-chart-axis / --eds-chart-ring',
              effect: 'Grade, eixo e anel de superfície que separa marcas (2 px entre segmentos).',
            },
          ]}
        />
      </Section>

      <Section title="Acessibilidade">
        <ul className="docs-list">
          <li>
            <strong>Estrutura:</strong> <code>&lt;figure&gt;</code> com título e descrição; o SVG
            tem <code>role=&quot;img&quot;</code> e um resumo (tipo, séries, maior e menor valor).
          </li>
          <li>
            <strong>Tabela de dados:</strong> todo gráfico gera uma <code>&lt;table&gt;</code> com{' '}
            <code>scope</code>, atrás do botão “Ver dados em tabela” (ou só para leitor de tela).
          </li>
          <li>
            <strong>Teclado:</strong> a área é focável; as setas percorrem categorias e séries (na
            barra horizontal, cima/baixo trocam de categoria), Home/End vão às pontas e Esc fecha a
            dica. O valor é anunciado em uma região <code>role=&quot;status&quot;</code>.
          </li>
          <li>
            <strong>Tipos novos:</strong> uma única parada de Tab. Setas, Home e End percorrem as
            marcas; o mapa de calor usa as quatro setas; dispersão e mapa de árvore seguem a ordem
            da esquerda para a direita (e do maior valor). O indicador fala valor, faixa e meta.
            Enter e Espaço só agem com <code>selectable</code> (evento <code>eds:chart-select</code>
            , com <code>detail</code>{' '}
            {'{ category, categoryIndex, series, seriesIndex, value, point? }'}); o gráfico não fala
            a escolha, então anuncie o resultado na sua tela (um filtro aplicado, por exemplo). Esc
            fecha a dica.
          </li>
          <li>
            <strong>Mapa:</strong> as setas seguem a ordem da lista, do maior ao menor valor, e
            destacam o estado e a linha juntos. Todo estado tem nome e valor escritos na lista, que
            também serve de alvo de toque para os pequenos. Com seleção, cada linha é um botão fora
            da sequência do Tab, alcançável pelo leitor de tela no celular.
          </li>
          <li>
            <strong>Dica no toque e dispensa</strong> (a partir da 1.5.0): tocar numa marca mostra a
            dica e ela fica depois de levantar o dedo, até o próximo toque fora, Esc ou o foco ir
            para outro lugar. A dica aberta pelo ponteiro também sai com Esc, sem o foco estar no
            gráfico (WCAG 1.4.13).
          </li>
          <li>
            <strong>Cor nunca sozinha:</strong> legenda com forma, marcadores de formato próprio nas
            linhas, nomes diretos, valores na legenda da rosca e, com contraste maior ou cores
            forçadas, texturas e tracejados por série. Texto usa sempre tokens de texto.
          </li>
          <li>
            <strong>Movimento e contraste:</strong> a animação de entrada some com{' '}
            <code>prefers-reduced-motion</code>; em <code>forced-colors</code> as marcas usam cores
            de sistema.
          </li>
          <li>
            <strong>O consumidor deve garantir:</strong> um <code>title</code> que diga o que o
            gráfico mostra e unidades na descrição ou no formato; não passe de 8 séries.
          </li>
        </ul>
      </Section>
    </>
  );
}
