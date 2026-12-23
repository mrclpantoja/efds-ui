# Gráficos: novos tipos (1.6.0)

Estende `@efds-ui/charts` (SVG próprio, sem dependência). Valem as regras da primeira versão: paleta de 8 passos sem
ciclar, textura ou traço além da cor, tabela alternativa com os mesmos dados, grupo focável com setas e fala, dica que
fecha com Esc, `forced-colors`, `prefers-reduced-motion` e nenhum valor literal de cor. O que já existe não muda.

## 1. Tipos

| `type`      | Uso                                             | Dados                                                                   |
| ----------- | ----------------------------------------------- | ----------------------------------------------------------------------- |
| `pie`       | Partes de um todo, poucas fatias                | Como `donut` (mesmo código, sem o furo)                                 |
| `combo`     | Realizado em barras com meta ou índice em linha | Série com `kind: 'bar' \| 'line'` (padrão `bar`); um só eixo de valores |
| `scatter`   | Relação entre duas medidas; com `size`, bolhas  | `points` na série                                                       |
| `radar`     | Perfil em 3 a 8 critérios, até 3 séries         | `categories` + `series`                                                 |
| `gauge`     | Um valor contra a meta ou faixas                | 1 série, 1 valor; `min`, `max`, `target`, `bands`                       |
| `funnel`    | Perda entre etapas                              | 1 série, categorias na ordem                                            |
| `waterfall` | Saldo inicial, entradas, saídas e saldo final   | 1 série; `totals: number[]` com os índices que são saldo                |
| `heatmap`   | Intensidade em duas dimensões (dia × hora)      | `categories` = colunas, `series` = linhas (sem o limite de 8)           |
| `treemap`   | Composição com muitas partes (orçamento)        | Como `donut`, até 30 itens; acima disso agrupa em "Outros"              |

```ts
interface ChartPoint {
  x: number;
  y: number;
  size?: number;
  label?: string;
}
interface ChartSeries {
  name: string;
  values?: (number | null)[];
  kind?: 'bar' | 'line';
  points?: ChartPoint[];
}
interface ChartBand {
  from: number;
  to: number;
  label: string;
  tone: 'success' | 'warning' | 'danger' | 'neutral';
}
```

`values` segue obrigatório em todo tipo que não seja `scatter` (na prática: o tipo público continua aceitando o que
aceitava; a validação é em `normalizeData`).

- **Dois eixos de valor ficam fora** de propósito: a escala dupla induz a erro de leitura. O `combo` usa um eixo só.
- **Heatmap e treemap** usam escala sequencial de um matiz, com 5 degraus derivados por `color-mix` de um token
  `--eds-chart-seq` sobre a superfície; o valor é escrito na célula quando cabe, com texto de contraste AA. Valor negativo no
  heatmap usa a escala divergente, com `--eds-chart-seq-neg`.
- **Waterfall**: entrada, saída e saldo diferem por cor **e** por sinal escrito no rótulo (`+` e `−`).
- **Gauge**: o número é texto real; a faixa atual é dita por nome ("Atenção"), nunca só pela cor.
- **Radar**: tabela sempre disponível; área com preenchimento fraco, contorno e marcador por série.

## 2. Opções novas

| Opção                                | Vale em                | Efeito                                                            |
| ------------------------------------ | ---------------------- | ----------------------------------------------------------------- |
| `stacked: 'percent'`                 | bar, area              | Empilha até 100%; a dica mostra valor e participação              |
| `referenceLines: { value, label }[]` | bar, line, area, combo | Linha tracejada com rótulo (meta, limite). Entra no resumo falado |
| `xFormat`, `xLabel`, `yLabel`        | scatter                | Formato e nomes dos eixos                                         |
| `target`, `bands`                    | gauge                  | Meta e faixas                                                     |
| `totals`                             | waterfall              | Índices que são saldo                                             |
| `selectable: true`                   | todos menos sparkline  | Clique, Enter ou Espaço na marca ativa emite `eds:chart-select`   |

`eds:chart-select`: `detail = { category, categoryIndex, series, seriesIndex, value, point? }`, para abrir a lista filtrada.
`categoryIndex` é a posição nos dados recebidos, mesmo quando a árvore ou a rosca reordenam ou somam partes (-1 em "Outros"). O
gráfico não guarda estado de seleção. React: `onSelect(detail)` liga `selectable`. Clique fora de uma marca vale para a série
mais próxima na mesma categoria; categoria sem dado não emite.

**Escala fixa** (`min`, `max`): linha de referência fora da faixa não é desenhada e continua no resumo falado; as barras da cascata
param na borda. **Sem dado** (`null`) no radar interrompe o contorno e deixa a série sem área.

## 3. HTML e React

- HTML: `data-eds-chart="combo"` e os demais; JSON no `<script data-eds-chart-data>` aceita as chaves novas, inclusive `referenceLines`,
  `bands`, `totals` e `target` no mesmo objeto. Pela `<table>`: `th[data-eds-kind="line"]` (combo) e
  `tr[data-eds-total]` (waterfall). Atributos: `data-eds-chart-stacked="percent"`, `-target`, `-x-label`, `-y-label`,
  `-selectable`.
- React: `PieChart`, `ComboChart`, `ScatterChart`, `RadarChart`, `GaugeChart`, `FunnelChart`, `WaterfallChart`, `Heatmap`, `TreemapChart`.

## 4. Teclado

Uma parada de Tab por gráfico. Setas percorrem as marcas, Home e End vão às pontas, Esc limpa. No heatmap, as quatro setas andam na
matriz. Em scatter e treemap, ←/→ seguem a ordem (por x; por valor). Enter ou Espaço só agem com `selectable`.

## 5. Mapa (1.7.0)

`type: 'map'`: áreas coloridas pelo valor da 1ª série, com a lista das áreas ao lado. As demais séries entram na dica, na fala e
na tabela (o par comum é taxa e total).

- **Desenho à parte.** `ChartMap` (`id`, medidas, `label`, `labelMany`, `regions`) vem de `@efds-ui/charts/maps/br` (`brazilMap`) ou de
  `dist/eds-charts-map-br.js`. A opção `map` aceita o objeto ou o nome registrado por `registerMap`; padrão `br`. O arquivo pode chegar
  antes ou depois do `eds-charts.js`: o gráfico que esperava redesenha. Sem o desenho, a área avisa e a lista e a tabela continuam.
- **Gerador.** `node scripts/build-map.ts <arquivo.zip>` lê o shapefile do Natural Earth (domínio público, 1:50 milhões; o arquivo não
  fica no repositório) e grava `src/maps/br-data.ts`. A divisa entre dois estados é simplificada uma vez só, então o desenho não abre
  frestas. O IBGE foi descartado por falta de licença confirmada.
- **Dados.** Sigla, código do IBGE, nome (sem acento ou caixa) ou `BR-SP`. Categoria fora do desenho fica só na lista e na tabela. Área
  repetida: a primeira pinta; nada é somado, porque o valor pode ser uma taxa. `null` ou ausente = sem dado (hachura, nunca um degrau).
- **Cor.** `scale: 'linear'` (padrão) usa a escala do mapa de calor. `'quantile'` forma até 5 grupos com o mesmo número de áreas, empates
  sempre juntos, e a legenda mostra o menor e o maior valor de cada grupo. Com negativos vale a divergente.
- **Lista** (`list`, padrão `true`): do maior ao menor, sem dado no fim. É a ordem das setas. Destaque nos dois sentidos. Com `selectable`,
  cada linha é um `<button tabindex="-1">`: alcançável por toque e leitor de tela, sem criar 27 paradas de Tab.
- **Siglas**: dentro da área quando cabem, no mar quando a área é pequena, e só na lista com o mapa pequeno (menos de ~420 px).
- `eds:chart-select`: `category` como veio nos dados; área fora dos dados sai com a sigla, `categoryIndex: -1` e `value: null`.
- Fora por ora: regiões, municípios, outros países, zoom.

## 6. Fora

Eixo de tempo contínuo, zoom e arrasto no gráfico, animação de entrada, exportar como imagem.
