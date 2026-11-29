# @efds-ui/charts

Gráficos do efDS.ui em **SVG próprio**, sem dependência de runtime: barras (verticais ou horizontais, agrupadas ou empilhadas), linhas, áreas, rosca e sparkline. As cores vêm dos tokens `--eds-chart-*` do `@efds-ui/core` (contraste mínimo de 3:1 no claro e no escuro, em todos os temas) e nenhuma informação depende só de cor: legenda com forma, marcadores diferentes por série, rótulos diretos e texturas opcionais.

> Licença MIT. Documentação: https://efds-ui.com.br/componentes/graficos. **Componente experimental:** a API pode mudar numa versão menor (veja as [Políticas](https://efds-ui.com.br/comecar/politicas)).

## Acessibilidade

Cada gráfico é um `<figure>` com título e descrição, SVG `role="img"` com resumo, tabela de dados alternativa (botão "Ver dados em tabela"), navegação por teclado entre os pontos com o valor anunciado, `prefers-reduced-motion` e `forced-colors`. Números e datas são formatados por `Intl` no locale configurado (pt-BR por padrão).

## HTML (PHP, Java, .NET...)

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@efds-ui/core/dist/index.css" />
<figure data-eds-chart="bar" data-eds-chart-title="Atendimentos por mês">
  <table>
    <thead>
      <tr>
        <th>Mês</th>
        <th>Atendimentos</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Jan</td>
        <td>120</td>
      </tr>
      <tr>
        <td>Fev</td>
        <td>98</td>
      </tr>
    </tbody>
  </table>
</figure>
<script src="https://cdn.jsdelivr.net/npm/@efds-ui/charts/dist/eds-charts.js" defer></script>
```

Sem JavaScript, a tabela continua visível. Os dados também podem vir de `<script type="application/json" data-eds-chart-data>`. O script mescla a API em `window.EDS.charts` (e `EDS.chart(el)`) sem apagar o `@efds-ui/behavior`, em qualquer ordem; `data-eds-manual` desliga a ligação automática.

## JavaScript e React

```ts
import { createChart } from '@efds-ui/charts';
const grafico = createChart(elemento, { type: 'line', title: 'Receita', data });
grafico.update(novosDados);
```

```tsx
import { BarChart } from '@efds-ui/charts/react';
<BarChart title="Atendimentos por mês" data={dados} />;
```

O CSS (`.eds-chart`) vem do `@efds-ui/core`; importe-o uma vez na aplicação.
