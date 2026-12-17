# DataGrid: agrupamento, totais e filtros com operadores

Contrato da primeira leva do DataGrid empresarial (1.6.0). Vale para o núcleo vanilla
(`@efds-ui/datagrid`), o IIFE (`EDSDataGrid`) e o wrapper React (`@efds-ui/datagrid/react`). O CSS fica
em `packages/core/src/components/datagrid.css`, como o resto da grade.

Princípios: nada muda para quem não usa os recursos novos (as formas de filtro atuais continuam
válidas e serializam como antes); regras sem DOM em funções puras testáveis; o modo remoto não
inventa dado que não recebeu.

## 1. Filtros com operadores

### Modelo (em `@efds-ui/behavior`, `core/data.ts`, reexportado por `/export`)

```ts
type FilterOperator =
  // texto
  | 'contains'
  | 'notContains'
  | 'equals'
  | 'notEquals'
  | 'startsWith'
  | 'endsWith'
  // número e data
  | 'eq'
  | 'ne'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'between'
  // lista de valores
  | 'in'
  | 'notIn'
  // qualquer tipo
  | 'empty'
  | 'notEmpty';

interface FilterCondition {
  op: FilterOperator;
  value?: string; // ausente em empty/notEmpty
  value2?: string; // só em between (limite superior, inclusivo)
  values?: string[]; // só em in/notIn
}

interface FilterConditions {
  logic: 'and' | 'or';
  conditions: FilterCondition[]; // 1 ou 2 na interface; o motor aceita N
}

type FilterValue =
  | string // forma atual: contains
  | string[] // forma atual: in
  | { gte?: string; lte?: string } // forma atual: faixa
  | FilterCondition // novo: uma condição
  | FilterConditions; // novo: condições ligadas por E/OU
```

- `matchColumnFilter(value, filter)` passa a aceitar as formas novas. Comparação de texto sem acento e
  sem caixa (como hoje); número e data pelo mesmo `comparable` de hoje; `lte`/`between` com data sem
  hora incluem o dia inteiro (regra atual da faixa).
- `isEmptyFilter`: condição sem valor (exceto `empty`/`notEmpty`) é vazia; grupo sem condições
  não vazias é vazio. Condições vazias dentro de um grupo são ignoradas.
- `notContains`, `notEquals`, `ne` e `notIn` deixam passar célula vazia? **Sim** (comportamento das
  planilhas). `empty` casa com `null`, `undefined`, `''` e só espaços.
- Entre colunas a ligação é sempre **E** (como AG Grid e planilhas). OU entre colunas fica fora.
- Operadores oferecidos por tipo de coluna: texto → contains, notContains, equals, notEquals,
  startsWith, endsWith, empty, notEmpty; `number`/`currency`/`percent`/`date` → eq, ne, gt, gte, lt,
  lte, between, empty, notEmpty; coluna com `options` → in, notIn, empty, notEmpty. Coluna pode
  restringir com `filterOperators?: FilterOperator[]`.
- Função auxiliar exportada `describeFilter(column, filter, texts)` → texto legível **sem o nome da
  coluna** ("maior que 100 ou vazio"; `between` = "entre 10 e 50"; `in` = "é um de AP, PA", com mais
  de 3 valores "AP, PA, MG e mais 2"), usada no anúncio, no chip e no nome acessível do botão de filtro
  ativo (o nome da coluna vem do chamador, evitando "Valor Valor maior que...").

### Serialização (consulta remota e URL, `core/table-query.ts`)

As formas atuais não mudam (`filter[x]=a`, `filter[x]=a&filter[x]=b`, `filter[x][gte]=1`). As novas:

```
uma condição:   filter[preco][gt]=100
between:        filter[preco][between]=10,50      (vírgula; valores com vírgula decimal usam ponto)
in/notIn:       filter[uf][in]=AP,PA               (vírgula; valor com vírgula é escapado como %2C antes)
empty:          filter[obs][empty]=1
duas ou mais:   filter[nome][logic]=or&filter[nome][0][startsWith]=Jo&filter[nome][1][contains]=ana
```

`parseTableQuery` lê de volta para o mesmo modelo (ida e volta testada). `arrayFormat: 'brackets'`
continua valendo para a forma de lista. Os guias de servidor (Laravel, Spring, ASP.NET) e a página da
Table avançada ganham a tabela de operadores.

### Interface (popover de filtro da coluna)

```
Filtrar "Valor"
[Operador ▾ maior que ]  [ 100        ]
( ) Todas (E)  ( ) Qualquer (OU)           ← só com 2 condições
[Operador ▾ ...       ]  [            ]  [Remover condição]
[Adicionar condição]                       ← some com 2 condições
[Aplicar] [Limpar]
```

- A ordem do DOM é a ordem visual: condição 1, ligação E/OU, condição 2, "Adicionar condição",
  Aplicar, Limpar. Cada condição é um `role="group"` com `aria-label` "Condição 1"/"Condição 2".
- Operador em `<select class="eds-select eds-select-sm">` com rótulo "Operador" (visível ou oculto,
  mas sempre `label` real; na condição 2 o nome inclui o grupo); valor em `input` do tipo da coluna
  (`date` em data, `inputmode="decimal"` em número, vírgula ou ponto aceitos); `between` mostra dois
  campos com rótulos visíveis "De" e "Até"; `empty`/`notEmpty` escondem o valor (`hidden`, o foco
  permanece no operador); coluna com `options` mostra `fieldset` com `legend` (nome da coluna) e caixas
  de seleção (`in`/`notIn`) mais o operador. Trocar o operador preserva o valor digitado quando o tipo
  de campo continua o mesmo.
- E/OU em rádios nativos (`fieldset` com `legend` oculta "Ligação entre as condições"), padrão E. Os
  rótulos visíveis dizem o efeito: "Todas (E)" e "Qualquer (OU)" (o nome acessível é o mesmo texto,
  WCAG 2.5.3).
- Máximo de 2 condições na interface. Enter em campo de texto/número/data aplica (em `select`, rádio
  e caixa de seleção não). Esc fecha sem aplicar e devolve o foco a quem abriu o popover (ao botão de filtro quando aberto por ele; à célula do cabeçalho quando aberto por F4 ou Alt+↓). Com erro e o foco já no campo inválido, o texto do erro também vai à região de status.
- Foco: ao abrir, no operador da condição 1; Aplicar e Limpar fecham o popover e devolvem o foco ao
  botão de filtro do cabeçalho (cujo nome acessível passa a citar o filtro ativo, ver `filterActive`).
- "Adicionar condição": cria a condição 2 e move o foco para o operador dela; o botão some (nunca
  fica focado e removido). Anúncio: "Condição 2 adicionada."
- "Remover condição" (nome acessível "Remover condição 1"/"Remover condição 2"; aparece nas duas quando
  há duas, nenhuma quando há uma): remove, anuncia "Condição removida." e move o foco — remoção da 2:
  "Adicionar condição" (que reaparece); remoção da 1: operador da condição que subiu para o lugar
  dela. A ligação E/OU some junto.
- Erros em `p.eds-error` ligado ao campo por `aria-describedby`, com `aria-invalid="true"` no campo e
  o texto prefixado pela condição quando há duas ("Condição 2: Informe um número."). Ao aplicar com
  erro, nada é aplicado e o foco vai ao primeiro campo inválido. Valida-se ao aplicar, não a cada
  tecla. Casos: número ilegível, data incompleta, `between` com um limite faltando ("Informe os dois
  limites.") ou invertido ("O limite inicial deve ser menor ou igual ao final."), e condição com
  operador que exige valor mas sem valor quando há **duas** condições ("Informe um valor ou remova a
  condição."). Com uma única condição sem valor, Aplicar equivale a Limpar.
- Abre com o operador padrão do tipo (`contains` em texto, `eq` em número/data, `in` em lista).
- Anúncio ao aplicar: "Filtro em {coluna}: {descrição}. {N} linhas." (usa `describeFilter`; N com
  singular e zero: "1 linha", "Nenhuma linha").
- Classes novas: `.eds-datagrid-pop-condition` (linha operador+valor), `.eds-datagrid-pop-logic`
  (fieldset E/OU), `.eds-datagrid-pop-add` (botão ghost). Em 320 px a linha da condição quebra
  (operador sobre valor) e o popover não passa da largura da janela.

### Chips de filtros ativos

Abaixo da barra, quando há filtro: `.eds-datagrid-filters` (`<ul>` dentro de `role="group"` com
`aria-label` "Filtros ativos") com um `<li>` e um `.eds-chip` por coluna filtrada ("Valor: maior que
100" + botão remover com nome acessível "Remover filtro de Valor", o ícone `aria-hidden`) e "Limpar
filtros" ao fim. Ligado por padrão quando a barra existe; `filterChips: false` desliga. O chip é só
texto (não abre o popover); o botão de remover mede ao menos 24×24 px (2.5.8), inclusive em densidade
compacta, e a faixa quebra linha em vez de rolar.

- Foco depois de remover um chip: vai ao botão remover do chip seguinte (ou do anterior, se era o
  último). Se era o único, ou após "Limpar filtros", vai ao botão de filtro do cabeçalho da coluna
  removida (a primeira, no caso de limpar tudo); se a coluna estiver oculta, à célula ativa da grade.
  Nunca ao `body`.
- Anúncio (região de status da grade): "Filtro de Valor removido. {N} linhas." / "Filtros removidos.
  {N} linhas." O surgimento do chip, por si só, não é anunciado (o anúncio do filtro aplicado já
  cobre).

## 2. Agrupamento

### Opções e API

```ts
interface DataGridOptions {
  groupBy?: string[]; // chaves de colunas, até 3 níveis (excedente ignorado com aviso no console)
  groupsExpanded?: boolean; // estado inicial dos grupos; padrão true
  groupable?: boolean; // botão "Agrupar" na barra; padrão true se alguma coluna não tiver groupable:false
}
interface DataGridColumn {
  groupable?: boolean; // padrão true
  groupFormat?: (value: unknown) => string; // rótulo do grupo; padrão = format/formatCell
}
interface DataGrid {
  setGroupBy(keys: string[]): void;
  expandAll(): void;
  collapseAll(): void;
}
interface DataGridState {
  groupBy: string[];
  collapsed: string[]; /* caminhos dos grupos fechados */
}
```

- **Só no modo local** nesta leva. Com `source` remoto, `groupBy` é ignorado com aviso no console e o
  botão "Agrupar" não aparece (agrupamento no servidor fica para depois).
- Ordem: as linhas são agrupadas depois de filtro e busca; grupos ordenados pelo valor da chave
  (crescente, ou pela direção da ordenação se a coluna agrupada também estiver ordenada); dentro do
  grupo, a ordenação da grade. Valor vazio vira o grupo "(vazio)" (`texts.groupEmpty`), sempre por
  último.
- Data agrupa pelo dia; número pelo valor exato (faixas ficam para depois).
- Caminho do grupo: valores normalizados (sem acento e sem caixa, como o filtro) unidos por `\u001f`
  (estável entre recomputações; o estado aberto/fechado sobrevive a filtro e ordenação). "Pago" e
  "pago" caem no mesmo grupo, com o rótulo do primeiro valor visto.
- Edição que leva a linha a um grupo fechado: o foco vai à linha desse grupo.
- Seleção: a caixa do grupo **não existe** nesta leva (seleção por grupo fica com a seleção entre
  páginas, na leva 2). "Selecionar todas" segue marcando as linhas da vista.

### Modelo sem DOM (`model.ts`)

`buildGroupedView(rows, columns, groupBy, collapsed, aggregates) → ViewItem[]`, lista plana para a
virtualização:

```ts
type ViewItem =
  | {
      kind: 'group';
      path: string;
      level: number /* 1..3 */;
      key: string;
      value: unknown;
      label: string;
      count: number;
      expanded: boolean;
      totals: Record<string, unknown>;
      posinset: number;
      setsize: number;
    }
  | { kind: 'row'; row: DataGridRow; index: number /* na vista sem grupos */; level: number };
```

A altura continua única (linha de grupo tem a mesma altura da linha de dados), então a
virtualização não muda.

### Markup e acessibilidade

Com grupos, a grade troca `role="grid"` por **`role="treegrid"`** (APG Treegrid; `aria-level` e
`aria-expanded` em `row` só são válidos nele); sem grupos, nada muda e continua `grid`. O elemento é o
mesmo (só o atributo muda, sem recriar o nó), então o foco não se perde na troca.

- Linha de grupo: `div.eds-datagrid-row.eds-datagrid-group[role=row]` com `aria-level`,
  `aria-expanded` **na linha** (é onde o `treegrid` o exige; a célula não leva), `aria-posinset`,
  `aria-setsize` (entre os grupos irmãos do mesmo pai), `aria-rowindex`, `data-level="1..3"`.
  Sem `aria-selected` (grupo não é selecionável nesta leva). Mantém uma célula `role="gridcell"` por
  coluna exibida, para alinhar os subtotais (preferida a uma célula com `aria-colspan`: o leitor de
  tela segue anunciando "coluna Valor" na célula do subtotal e a navegação por célula funciona igual
  à das linhas de dados). A primeira célula de dados (`.eds-datagrid-group-label`) leva o ícone de
  abrir/fechar (`aria-hidden`; não é focável, só decorativo e alvo de clique de ao menos 24×24 px), o
  rótulo "{coluna}: {valor}" e a contagem "({N})". Ao focar essa célula o leitor anuncia o texto dela
  mais o estado da linha ("expandido"/"recolhido", nível); por isso cada mudança de estado também vai
  à região de status (os leitores nem sempre repetem `aria-expanded` com o foco parado na célula).
  As células das colunas com `aggregate` mostram o subtotal (`.eds-datagrid-num` quando numérico) com
  prefixo oculto `.eds-visually-hidden` do nome da agregação ("Soma", "Média", "Mínimo", "Máximo",
  "Contagem"; função própria usa `aggregateLabel` da coluna, senão sem prefixo): sem ele o subtotal
  seria lido como um valor de linha. As demais ficam vazias (`gridcell` sem conteúdo). Clicar em
  qualquer célula da linha de grupo alterna (conveniência de ponteiro; o teclado é o do item abaixo).
- Linhas de dados dentro de grupos: `aria-level` = nível do grupo + 1, `aria-posinset`/`aria-setsize`
  entre as linhas do mesmo grupo (necessários porque a virtualização remove irmãs do DOM).
- `aria-rowindex` conta todas as linhas da vista (grupos, dados e total); `aria-rowcount` = cabeçalho
  - itens da vista + linha de total, quando houver.
- Recuo: `--_dg-level` (0–3) na linha, usado pelo CSS no `padding-inline-start` da primeira célula
  de dados (token de espaço × nível; sem literal). A hierarquia não depende só do recuo nem da cor:
  linha de grupo em peso de fonte maior, com ícone de seta cuja forma (não a cor) muda, e borda
  inferior; em `forced-colors` a borda e o peso são mantidos. Rotação do ícone sem transição sob
  `prefers-reduced-motion`.
- Modelo de foco: continua **em células** (roving tabindex do APG Grid atual; `treegrid` em modo
  célula). Nunca na linha. Por isso as setas não podem ser reaproveitadas para abrir/fechar.
- Teclado: **←/→ sempre movem entre células**, inclusive na linha de grupo (senão as células de
  subtotal ficariam inalcançáveis e → numa linha aberta tiraria o usuário da linha). Na linha de
  grupo, em qualquer célula, **Enter** e **Espaço** alternam abrir/fechar (Espaço não tem outro uso
  ali; em linha de dados segue sendo seleção). Ir ao grupo pai: ↑ chega ao grupo (a linha de grupo é
  a anterior à primeira filha). Sem Alt+←/→ (o navegador usa para voltar/avançar), sem
  Ctrl+←/→ para "tudo" (conflito com navegação): "Expandir tudo"/"Recolher tudo" ficam no popover
  "Agrupar". O foco permanece na mesma célula após alternar; se as linhas filhas fecharem enquanto o
  foco estava nelas (via popover ou clique), o foco vai à linha do grupo pai, mesma coluna.
- Depois de qualquer recomputação (filtro, busca, ordenação, mudança de agrupamento) em que a célula
  ativa deixe de existir, o foco vai à mesma coluna da linha sobrevivente mais próxima (grupo ou
  dado); nunca ao `body`.
- Anúncios (região de status): "Agrupado por Situação e Cidade. 12 grupos." (1 grupo: "1 grupo.";
  lista com "e" pela `Intl.ListFormat` do locale) / "Agrupamento removido." / "Grupo Situação: Pago,
  aberto. 34 linhas." / "Grupo Situação: Pago, fechado." (singular "1 linha") / "Grupos abertos." /
  "Grupos fechados." Mudança de papel `grid`↔`treegrid` ao agrupar/remover é seguida do anúncio de
  agrupamento, que dá o contexto (o leitor pode não anunciar a troca de papel).
- Popover "Agrupar" (botão na barra, ao lado de "Colunas", `aria-haspopup="dialog"` e `aria-expanded`
  como os demais): até 3 `<select>` "Nível 1/2/3" com as colunas agrupáveis + "Nenhum"; o nível 2 só
  fica habilitado com o 1 escolhido (e o 3 com o 2), e uma coluna já escolhida não aparece nos níveis
  seguintes. Botões "Expandir tudo", "Recolher tudo" (agem na hora, o popover continua aberto, anunciam
  e não ficam `disabled` — sem agrupamento ativo usam `aria-disabled="true"`, para o foco não se perder),
  "Aplicar" e "Remover agrupamento" (os dois fecham o popover e devolvem o foco ao botão "Agrupar").
  Foco ao abrir: no seletor "Nível 1". Esc fecha sem aplicar e devolve o foco ao botão. Classe do
  botão `.eds-datagrid-group-btn`.
- Cópia (Ctrl+C) e exportação: só as linhas de dados da vista (grupos fechados também entram),
  sem as linhas de grupo. `position` ("Linha X de N") conta só as linhas de dados; em linha de grupo
  mostra "Grupo {rótulo}".

## 3. Totais

```ts
type DataGridAggregate =
  'sum' | 'avg' | 'min' | 'max' | 'count' | ((values: unknown[], rows: DataGridRow[]) => unknown);
interface DataGridColumn {
  aggregate?: DataGridAggregate;
  aggregateLabel?: string; // nome da agregação em função própria (prefixo oculto); padrão = nome da pré-definida
  aggregateFormat?: (value: unknown) => string; // texto do total e dos subtotais, também na exportação
}
interface DataGridOptions {
  totals?: boolean; // linha de total geral; padrão true se alguma coluna tiver aggregate
}
interface DataGridPage {
  totals?: Record<string, unknown>;
} // remoto: o servidor manda os totais
```

- Local: calculados sobre a vista filtrada (busca + filtros), não só sobre as linhas visíveis.
  `sum`/`avg`/`min`/`max` ignoram vazios e não numéricos (data: `min`/`max` por timestamp);
  `count` conta não vazios. `avg` de nada = vazio.
- Formatação pelo `type`/`format` da coluna (o `format` recebe o total e uma linha sintética
  `{ [key]: total }`). Coluna `count` em coluna de texto formata como número.
- Remoto: só mostra `page.totals` quando o servidor manda; sem isso, nenhuma linha de total (nada é
  somado a partir dos blocos carregados). Formato da resposta: `{ rows, total, totals: { valor: 1234.5 } }`.
- Linha de total geral: `div.eds-datagrid-foot[role=rowgroup]` fixa no fim (sticky, como o
  cabeçalho), com `div.eds-datagrid-row.eds-datagrid-total[role=row]` e `aria-rowindex` = última.
  Primeira célula de dados sem aggregate leva "Total" (`texts.total`); se a primeira já tiver
  aggregate, o "Total" vai como prefixo oculto visualmente (`.eds-visually-hidden`) na célula.
  Cada célula agregada leva prefixo oculto "Total, {agregação}:" (ex.: "Total, soma:"), para que quem
  chega direto na célula saiba que não é um valor de linha. Células focáveis pela navegação (↓ da
  última linha chega nela, Ctrl+End também: é a última linha), somente leitura (`aria-readonly="true"`
  nas células quando a grade é editável; Enter/F2 não editam). A linha de total é distinguida por peso
  de fonte e borda superior, não só por cor (também em `forced-colors`). Como é fixa, o contêiner de
  rolagem ganha `scroll-padding-block-end` igual à altura dela (e `scroll-padding-block-start` à do
  cabeçalho), para o foco nunca ficar encoberto (2.4.11). Sem linhas na vista (filtro sem resultado,
  vazio), a linha de total não é exibida; some junto da mensagem de vazio. Linha de total entra em
  `aria-rowcount`. Em tela estreita, a linha de total rola na horizontal com a grade.
- Totais de grupo (subtotais) aparecem nas linhas de grupo (seção 2), com o mesmo cálculo.
- Exportação: opção `exportTotals?: boolean` (padrão true) acrescenta a linha de total ao fim no
  CSV/XLSX/PDF (JSON não); subtotais não entram nesta leva.

## 4. Eventos

- `eds:datagrid-group` (`{ groupBy }`) ao mudar o agrupamento; `eds:datagrid-group-toggle`
  (`{ path, expanded }`).
- `eds:datagrid-filter` já existente passa a levar o modelo novo em `detail.filters`.

## 5. React

`<DataGrid groupBy onGroupByChange groupsExpanded totals filterChips … />`; `groupBy` controlado
quando vier com `onGroupByChange`, como `sort`. Colunas aceitam `aggregate`, `groupable`,
`groupFormat`, `filterOperators`. Textos novos em `texts`.

## 6. Textos novos (`DataGridTexts`, pt-BR)

Mensagens com contagem seguem a convenção `<base>One/Many/None` do projeto (ex.: `rowsCountOne`
"1 linha", `rowsCountMany` "{count} linhas", `rowsCountNone` "Nenhuma linha"; `groupsCountOne`
"1 grupo", `groupsCountMany` "{count} grupos"). Falas em forma neutra: o estado vem depois do nome do
grupo, separado por vírgula, sem concordar com gênero de substantivo da coluna.

`group` "Agrupar", `groupTitle` "Agrupar linhas", `groupLevel` "Nível {level}", `groupNone`
"Nenhum", `groupRemove` "Remover agrupamento", `expandAll` "Expandir tudo", `collapseAll`
"Recolher tudo", `groupEmpty` "(vazio)", `groupLabel` "{column}: {value}", `groupedBy` "Agrupado
por {columns}. {groups}.", `ungrouped` "Agrupamento removido.", `groupOpened` "Grupo {label}, aberto.
{rows}.", `groupClosed` "Grupo {label}, fechado.", `allOpened` "Grupos abertos.", `allClosed` "Grupos
fechados.", `groupPosition` "Grupo {label}",
nomes de agregação (`agg_sum` "Soma", `agg_avg` "Média", `agg_min` "Mínimo", `agg_max` "Máximo",
`agg_count` "Contagem"), `total` "Total", `totalAggregate` "Total, {aggregate}:" (prefixo oculto),
`operator` "Operador", `condition` "Condição {n}", `conditionAdded` "Condição {n} adicionada.",
`conditionRemoved` "Condição removida.", `addCondition` "Adicionar condição", `removeCondition`
"Remover condição {n}", `logic` "Ligação entre as condições", `and` "Todas (E)", `or` "Qualquer (OU)",
`valueFrom` "De", `valueTo` "Até", `activeFilters` "Filtros ativos", `filterRemoved` "Filtro de
{column} removido. {rows}.", `filtersCleared` "Filtros removidos. {rows}.", `filterApplied` "Filtro em
{column}: {description}. {rows}.", `needValue` "Informe um valor ou remova a condição.",
`needBothLimits` "Informe os dois limites.", `limitsInverted` "O limite inicial deve ser menor ou igual
ao final.", `conditionError` "Condição {n}: {message}" (usado só com duas condições), `value` "Valor",
nomes dos operadores (`op_contains` "contém", `op_notContains` "não contém", `op_equals` "é igual
a", `op_notEquals` "é diferente de", `op_startsWith` "começa com", `op_endsWith` "termina com",
`op_eq` "igual a", `op_ne` "diferente de", `op_gt` "maior que", `op_gte` "maior ou igual a",
`op_lt` "menor que", `op_lte` "menor ou igual a", `op_between` "entre", `op_in` "é um de",
`op_notIn` "não é nenhum de", `op_empty` "está vazio", `op_notEmpty` "não está vazio"),
`filterChip` "{column}: {description}", `removeFilter` "Remover filtro de {column}", `clearFilters`
"Limpar filtros", `filterActive` (já existente) passa a "Filtrar {column}. Ativo: {description}"
(o nome acessível do botão, nunca só `title`), `invalidNumber` "Informe um número.", `invalidDate` "Informe uma data válida.".

## 7. Fora desta leva

Agrupamento e totais no servidor; OU entre colunas e construtor de filtro com grupos aninhados;
seleção por grupo e entre páginas (leva 2); subtotais na exportação; faixas numéricas e de data no
agrupamento (mês, ano); arrastar coluna para a área de agrupamento.

## 8. Classes de apresentação (acrescentadas pelo CSS do core)

Contrato de markup que o JS deve gerar para o `datagrid.css`:

- Chips: `div.eds-datagrid-filters[role=group]` > `ul > li > span.eds-chip` (texto + `button.eds-datagrid-chip-remove`
  com `svg[aria-hidden]` dentro) e, ao fim do grupo (fora do `ul`), `button.eds-button.eds-button-ghost.eds-button-sm`
  "Limpar filtros". O remover mede 24×24 px por CSS.
- Linha de grupo: `.eds-datagrid-row.eds-datagrid-group` com `data-level` e `aria-expanded` na linha e
  `--_dg-level` = nível − 1 (0 a 2). Linha de dados: `--_dg-level` = nível do grupo pai (0 a 3), isto é,
  `aria-level` − 1. A primeira célula de dados (não a de seleção) recebe o recuo por CSS.
- Primeira célula do grupo: `.eds-datagrid-cell.eds-datagrid-group-label` com, nesta ordem,
  `span.eds-datagrid-group-icon > svg` (chevron apontando para o fim; o CSS gira 90° quando
  `aria-expanded="true"` e espelha em RTL), `span.eds-datagrid-group-name` e `span.eds-datagrid-group-count`.
- Total: `.eds-datagrid-foot` (irmão de `.eds-datagrid-body`, dentro de `.eds-datagrid-grid`) com
  `.eds-datagrid-row.eds-datagrid-total`. O CSS reserva `scroll-padding-block-end` por `:has(.eds-datagrid-foot)`.
- Popover de filtro: cada condição é `.eds-datagrid-pop-condition` (filhos: `.eds-datagrid-pop-field` do operador,
  do valor — ou De/Até —, e o botão "Remover condição" `.eds-button-ghost.eds-button-sm`); ligação E/OU em
  `fieldset.eds-datagrid-pop-logic`; "Adicionar condição" com `.eds-datagrid-pop-add`; erros em `p.eds-error`
  dentro do `.eds-datagrid-pop-field` do campo. `fieldset` no popup perde a moldura nativa.
- Botão "Agrupar": `.eds-datagrid-group-btn` (aparência de `.eds-button`; sem estilo próprio).

## 9. Acréscimos da implementação

- Textos extras em `DataGridTexts`: `describeBetween` ("entre {min} e {max}"), `joinAnd` ("e"), `joinOr`
  ("ou") e `andMore` ("e mais {count}"), usados por `describeFilter`. Contagens sem ponto final
  (`rowsCountOne/Many/None`) convivem com as antigas `rowsOne/Many/None` (com ponto), que seguem na
  contagem da barra.
- `buildGroupedView(rows, columns, groupBy, collapsed, options)`: o 5º parâmetro é
  `{ locale, currency, sort?, texts }` (os totais saem das colunas com `aggregate`). Itens de dado ganham
  `posinset` e `setsize` (entre as linhas do mesmo grupo). Também exportados: `allGroupPaths`, `aggregate`,
  `aggregateAll`, `operatorsFor`, `toConditions`.
- `eds:datagrid-group` só é emitido por ação do usuário (popover "Agrupar"); `setGroupBy` pela API fica
  quieto, como `setSort`/`setFilters`, para o React controlado não repetir o aviso.
- Um filtro de uma condição sai no formato antigo quando existe (`contains` -> texto, `in` -> lista,
  `between`/`gte`/`lte` -> faixa), para servidores que só conhecem esses formatos. Na URL, `gte`/`lte`
  soltos voltam como faixa (forma equivalente).
- Se a primeira coluna exibida também tem `aggregate`, a linha de grupo mostra o rótulo ali e não o subtotal
  dela; a linha de total geral mostra o total normalmente (com o prefixo "Total, soma:").
- Remover o último chip foca o botão de filtro do cabeçalho; `rebuildRows` só devolve o foco quando ele
  estava dentro da grade (antes bastava estar em qualquer parte do componente, o que puxava o foco da busca).
