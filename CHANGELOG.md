# Changelog

Todas as mudanças relevantes do efDS.ui. Mantido à mão. Versão única para `@efds-ui/core`, `@efds-ui/themes`, `@efds-ui/react`, `@efds-ui/icons`, `@efds-ui/behavior`, `@efds-ui/editor`, `@efds-ui/charts`, `@efds-ui/datagrid` e `@efds-ui/vue`.

## 1.9.1 (31/12/2026)

Correções achadas ao montar cinco sistemas completos com a 1.9.0, sem quebra de API. Algumas mudam o que aparece na tela; estão marcadas.

### Correções

- **`hidden` vence o CSS da página**: o atributo esconde o elemento mesmo quando o CSS do sistema define `display` para a classe dele. **Muda**: quem mostrava de propósito um elemento `hidden` por CSS precisa tirar o atributo.
- **Tabela empilhada**: ordenação, filtro e "selecionar todos" do cabeçalho aparecem numa barra, em vez de receber foco sem serem vistos (**muda o visual** de tabelas empilhadas com esses controles). Colunas com `.eds-table-hide-narrow` somem também nos blocos, e as duas classes passam a poder ser combinadas.
- **Edição na célula em modo planilha**: sair sem alterar não abre a célula seguinte duas vezes, e Esc devolve o foco à célula.
- **NumberInput**: o passo por setas e botões dispara `input` e `change`; o aviso de alterações não salvas passa a percebê-lo.
- **Diálogos rápidos**: a confirmação de tom `warning` começa com o foco em Cancelar, como a de `danger` (**muda**: antes começava em Confirmar). Aberta por um item de menu que se fecha, devolve o foco ao botão do menu.
- **Formulários com editor**: os controles internos do editor não contam como alteração não salva, e a confirmação (`data-eds-confirm`, `ConfirmButton`) só aparece depois de o campo obrigatório do editor estar preenchido.
- **Sortable e Kanban**: o item arrastado some do lugar de origem mesmo que o sistema defina o `display` dele.
- **Kanban**: a posição anunciada é a que ficou depois de o sistema reordenar; os botões do cartão passam para a linha de baixo, com respiro, em coluna estreita.
- **Carrossel**: os itens da lista não recebem mais `role="group"`; o nome "N de M" continua.
- **Visualizador de arquivos**: cabeçalho e rodapé não criam marcos na página; PDF que não carrega ou vem com o tipo errado mostra a mensagem com "Abrir" e "Baixar", em vez de ficar carregando. Para arquivo da mesma origem, o visualizador faz uma requisição a mais, só para ler o tipo.
- **Calendário**: com o mês atual todo bloqueado e sem data escolhida, abre no primeiro mês com dia disponível.
- **Exportação de tabela**: o título da coluna não leva o texto do filtro nem de botões do cabeçalho.
- **Tabelas só para leitor de tela** (como as dos gráficos) deixam de entrar na ordem do Tab.
- **Stat**: o minigráfico acompanha a largura do cartão (**muda**: fica mais alto em cartões largos).
- **Linha do tempo**: data e autor legíveis sobre fundos de status no modo escuro.
- **Controle segmentado**: quebra em linhas quando não cabe, e a opção selecionada fica legível no alto contraste do sistema.
- **Banner**: ícone, texto e botão de fechar ficam na mesma linha em telas estreitas.
- **Ações do cabeçalho de página** quebram linha em telas estreitas; `.eds-table-wrap-text` vale também na tabela e na linha.
- **Templates**: o bloqueio de licença não é vencido pelo CSS da página.

### Novidades

- **Sidebar: página filha**. `aria-current="true"` no item da seção recebe o mesmo destaque da página atual, e o menu móvel leva o foco a ele. No React, `SidebarItem` aceita `current="true"`.
- **Abas no endereço**: `data-eds-tabs-hash` (React `hashSync`) faz a aba acompanhar o `#` do endereço. Desligado por padrão.
- **Agenda**: relê os eventos quando eles mudam, ganha `EDS.agenda(el).setEvents()` e `refresh()`, e nome acessível por evento.
- **Tabela empilhada**: `--eds-table-stack-at` muda a largura em que a tabela empilha.
- **Kanban**: `--eds-kanban-column-min` muda a largura mínima da coluna.
- **Impressão com a cor da marca**: `.eds-print-color` mantém a cor de ação no papel, para documentos como propostas; `--eds-print-action` define a cor quando a marca não vem do tema.
- **`createMemoryAdapter` no arquivo único** (`EDS.createMemoryAdapter`), como já existia no ESM.

## 1.9.0 (30/12/2026)

Versão menor, sem quebra de API.

### Novidades

- **Sidebar entre 768 e 1023px**: o botão de recolher, antes escondido nessa faixa, abre o menu inteiro por cima do conteúdo, que não se mexe. Fecha com Esc, clique fora, no mesmo botão ou ao escolher um item. A escolha guardada para telas largas não muda. No HTML a `nav` precisa do atributo `popover`.
- **Sidebar: rótulo cortado**. Com o menu expandido, o texto inteiro aparece num balão, com o ponteiro ou com o foco do teclado. No celular, o rótulo quebra linha.
- **Sidebar: página atual no trilho**. O item atual ganha uma barra na cor de ação, e o grupo que contém a página passa a ter o mesmo destaque.
- **Sidebar: barra de rolagem fina**, na cor do tema.
- **React: `onCompactChange` na `Sidebar`**, para saber fora dela quando o menu ficou só com ícones.
- **Paleta de comandos: itens fora dos Recentes**. `remember: false` no item (`data-remember="false"` no HTML) ou `shouldRemember(item)` no React: o item não é guardado, nem pelo id.
- **Paleta de comandos sobre Modal ou Drawer**: `openOverDialogs` (`data-eds-command-over-dialogs`) deixa o atalho funcionar com um deles aberto. Desligado por padrão; confirmações e o carregamento da página continuam na frente.
- **`shadcn.css`: `--success`, `--warning`, `--info`** e os respectivos `-foreground`, com 4,5:1 nos cinco temas e nos dois modos.
- **Documentação**: raio e altura iguais aos do shadcn/ui no guia do Tailwind, e o que falta para Paleta de comandos, Table avançada e Lookup deixarem de ser experimentais, nas Políticas.

### Correções

- **Esc em cima de painel de outra biblioteca**: fechar a paleta, o Modal, o Drawer, os diálogos rápidos, a galeria ou o visualizador com Esc não fecha mais junto o painel que está por baixo. Para bibliotecas que ouvem o teclado na fase de captura (como o Radix), isso vale só para a paleta.
- **Foco depois de navegar pelo menu**: quando o roteador troca a página inteira logo após o clique, o foco vai para o conteúdo novo. Antes se perdia no `body`.
- **Botão de recolher da Sidebar**: `aria-expanded` passa a dizer se os rótulos estão à vista, também quando é a largura que compacta o menu.

## 1.8.1 (24/12/2026)

Versão de correções, sem quebra de API.

### Correções

- **Kanban (HTML)**: ao mover pelo teclado, o leitor de tela ouvia o cartão inteiro, com etiquetas e o menu "Mover para…". Agora ouve só o título. O React já estava certo.
- **Árvore editável (HTML)**: o nome do item incluía o botão ("Produtos Ações de Produtos"). Agora é só o rótulo, e acompanha a troca de nome. Um `aria-label` escrito por você é respeitado.
- **Gerenciador de arquivos (HTML e React)**:
  - Mensagens como "Movido para a lixeira" eram faladas duas vezes. Agora, uma.
  - Ctrl+A fala quantos itens ficaram selecionados, e Esc fala "Nenhum selecionado" (texto novo `filesBulkCountNone`).
  - Depois de excluir ou mover, o foco vai para o item que ficou no lugar. No React ele se perdia.

## 1.8.0 (24/12/2026)

Versão menor, sem quebra de API.

### Novidades

- **React: links pelo roteador**. Com `<LinkProvider component={Link} navigate={…}>` em volta da aplicação, Sidebar, Navbar, Breadcrumb, Pagination, Button, Dropdown, Card, Stepper, Agenda, notificações e a paleta de comandos deixam de recarregar a página. Há código pronto para Inertia, React Router e Next.js em "Uso com React". Outra origem, âncora, `target`, `download` e `rel="external"` continuam como link comum.
- **Sidebar: grupos recolhíveis** (`details.eds-sidebar-group`; React e Vue `SidebarGroup`). Com o menu compacto, os itens abrem num painel ao lado do trilho.
- **Sidebar: seletor de módulo, organização ou unidade** (`.eds-sidebar-switcher`; React `SidebarSwitcher` na prop `switcher`), com as opções separadas por área quando precisar (`group`).
- **Sidebar: marca e rodapé sempre à vista**. Só a lista do meio rola (`.eds-sidebar-body`). React e Vue já montam assim; no HTML, ponha a `div` em volta das seções. Sem ela, nada muda.
- **Sidebar: saber se está compacta**, à mão ou pela largura. React `useSidebar()`; no HTML, o atributo `data-compact` e o evento `eds:sidebar-compact-change`. `texts.expand` dá um rótulo próprio ao botão quando o menu está recolhido.
- **Paleta de comandos: "Buscando…"** enquanto a fonte remota responde. Os resultados da busca anterior saem na hora, e abaixo do mínimo de caracteres a lista diz quanto falta digitar.
- **Paleta de comandos: Recentes com fonte remota**. O que foi escolhido desde que a página abriu aparece sem consultar o servidor. `rememberItems` (`data-eds-command-remember`) guarda também os textos para outra visita; não ligue se a busca devolve dados pessoais.
- **Dropdown**: item de duas linhas (`.eds-dropdown-item-text` e `-description`) e marca no item com `aria-current="true"`.
- **Editor Completo: anexar arquivo**. Inserir > Anexar arquivo envia ao seu sistema e insere o link com nome, tipo e tamanho. Só aparece com o envio configurado (`attachments`, `data-eds-editor-file-upload-url`). **Quem filtra o HTML no servidor** precisa liberar a classe `eds-prose-file` no `a` (`allowed-html.json` já traz).
- **Tabela larga no conteúdo**: só a tabela rola, e não o texto inteiro, no editor e no conteúdo exibido (com `@efds-ui/behavior` ou o componente novo `<Prose>`). O HTML salvo não muda.
- **Editor em tela cheia**: fica acima de cabeçalhos fixos, com o texto numa coluna de leitura. Token novo `--eds-z-fullscreen`.
- **React: `Prose`**, para exibir o conteúdo salvo do editor. O HTML precisa vir sanitizado do servidor.
- **Temas: folhas opcionais** no `@efds-ui/themes`: `mode-dark-class.css` (classes `.dark` e `.light`), `mode-system.css` (preferência do sistema, sem JavaScript) e `shadcn.css` (variáveis do shadcn/ui apontando para os tokens do efDS.ui).
- **Tokens novos para conviver com outro CSS**: `--eds-font-size-base` e `--eds-line-height-base` (só o texto do `body`; padrão 14px e 20px) e `--eds-layout-app-height` (altura do `.eds-app`; padrão `100dvh`).
- **Documentação**: páginas Uso com Tailwind e shadcn/ui, Importação seletiva e Novidades; tabela de cores por tema e modo com o contraste calculado; Políticas reescritas para a série 1.x; aviso sobre a fonte Inter na Instalação.
- **Releases no GitHub**: cada publicação passa a criar a Release com o texto deste arquivo.

### Mudou

- **`data-theme` sozinho numa subárvore** agora troca a cor de ação e o foco, no modo herdado; antes exigia `data-mode` junto. Quem contava com a cor herdada nesse caso verá a cor do tema.
- Agenda, filtro, barra da tabela, upload, cortador, item arrastável, Kanban e lista de etiquetas têm tamanho de texto próprio e não acompanham mais o do `body`.
- **Paleta de comandos (React)**: o `href` de um item só navega se for http, https ou relativo, como já era no HTML.

### Corrigido

- **App shell**: textos só para leitor de tela no conteúdo esticavam o shell, que podia rolar por dentro e esconder o cabeçalho.
- **Gráficos em área escura dentro de página clara** (e o contrário): cores das séries, grade e eixos seguem o modo da área.
- **Impressão**: áreas com `data-theme` próprio também saem em preto.

## 1.7.1 (23/12/2026)

Sem quebra de API. As novidades ficam no editor, que é experimental. Quem filtra no servidor o HTML dele precisa liberar as classes novas da figura (veja abaixo).

### Novidades

- **Editor Completo: tamanho e posição da imagem**. O diálogo oferece largura total, média (metade) ou pequena (um terço) e, nas duas menores, ao centro ou ao lado do texto, à esquerda ou à direita. Sai como classe no `figure` (`eds-prose-figure-md`, `-sm`, `-left`, `-right`), sem `style`; onde o texto é estreito, a imagem volta sozinha à largura total. **Quem filtra o HTML no servidor** precisa liberar essas classes (`allowed-html.json` já traz); sem isso, a imagem sai na largura total.
- **Editor: esconder controles da barra**. `hide` (`data-eds-editor-hide="font,codeBlock,markdown,source"`) tira botões, itens de menu ou menus inteiros. Só esconde: o formato continua valendo no texto já escrito, ao colar e nos atalhos.
- **Editor: recuperar texto não salvo**, desligado por padrão. Com uma chave em `draft` (`data-eds-editor-draft="u7-materia-12"`), o editor guarda uma cópia no navegador e, ao reabrir, pergunta se a pessoa quer recuperar ou descartar. A cópia vence em 7 dias, ou 1 hora depois do envio do formulário; `clearDraft()` a apaga na hora. Nada sai do navegador.
- **Core**: `.eds-prose` estiliza a figura com tamanho e posição, e `.eds-editor-draft` é o aviso do texto não salvo.

### Templates

- **Observatório regional**, o 4º template gratuito (MIT), em HTML e React: mapa do Brasil por indicador e ano, perfil do estado, comparação de até 4 estados, tabela por região com download e metodologia. Todos os números são fictícios.
- Os templates HTML passam a receber também o desenho do mapa (`vendor/efds-ui/charts/eds-charts-map-br.js`).
- Corrigido: o pacote de download falhava nos templates que usam gráficos ou DataGrid.

## 1.7.0 (23/12/2026)

Versão menor, sem quebra de API. Quem filtra no servidor o HTML do editor precisa liberar as marcações novas (veja as entradas do editor).

### Novidades

- **Table: células mescladas** (experimental), com busca, ordenação e exportação corretas. `data-eds-table-merge` respeita os `rowspan` e `colspan` do HTML; `data-eds-table-merge="regiao uf"` também junta as linhas vizinhas de valor igual nessas colunas. A busca acha a linha pelo valor mesclado, e a célula encolhe para as linhas à mostra. React: `mergeTableData`. Só no script completo.
- **Exportação: células mescladas** no Excel e no PDF (`ExportData.merges`). O CSV e o JSON repetem o valor em cada linha.
- **Diagnóstico**: avisa da tabela com `rowspan` no corpo e busca, ordenação ou exportação sem `data-eds-table-merge`.
- **Editor: citação** (`<blockquote>`, com autor opcional em `<cite>`), **linha divisória** (`<hr>`), **sobrescrito e subscrito** (`<sup>`, `<sub>`) e **início da lista numerada** (`<ol start>`), nas duas edições. Entram por botões da barra, pelo menu Inserir (que passa a existir também na Básica), por atalhos (Ctrl+Shift+9, Ctrl+. e Ctrl+,) e pela digitação (`> `, `---`, `3. `).
- **Editor Completo: nota em letra menor** (`<p><small>`, no estilo do bloco) e **lista de termos** (`<dl>`, com mais de uma descrição por termo).
- **Editor: lista oficial do HTML gerado**. `@efds-ui/editor/allowed-html.json` traz as tags, os atributos, os valores e as classes que cada edição grava, para montar o filtro do servidor. **Quem já filtra o HTML no servidor** precisa liberar `blockquote`, `cite`, `hr`, `sup`, `sub` e o atributo `start` do `ol` (e `small`, `dl`, `dt` e `dd` na Completa); sem isso, o filtro remove os formatos novos.
- **Editor: Markdown e Word**. O Markdown lê e escreve citação, divisória, início da numeração e lista de termos. Do Word, a lista interrompida mantém a numeração e os estilos Citação viram citação.
- **Editor: barra compacta**. Em editor estreito (menos de 30rem, como no celular), a barra fica numa linha com estilo, negrito, itálico, lista, link e Inserir; o botão "Mais opções" abre o resto. Antes ela ocupava seis ou sete linhas.
- **Editor: tamanho da tabela**. "Inserir tabela…" pergunta as linhas e as colunas. O texto `tableInsert` mudou de "Inserir tabela 3×3" para "Inserir tabela…".
- **Editor: "Abrir em nova aba"** no diálogo de link (grava `target="_blank"` e `rel="noopener noreferrer"`).
- **Editor Completo: coluna de cabeçalho**, no menu Tabela. O cabeçalho da linha sai com `scope="row"`; **libere esse valor no filtro do servidor** (`allowed-html.json` já traz).
- **Editor Completo: envio de imagem**. O diálogo mostra o motivo da recusa que o servidor mandar (`{ "error": "…" }`, e nas respostas 4xx também `errors`, `detail` e `message`), sempre como texto puro. O token de `<meta name="csrf-token">` vai sozinho para a mesma origem, e `data-eds-editor-upload-headers` acrescenta cabeçalhos. No envio próprio, `ImageUploadError` leva o motivo até a pessoa.
- **Gráficos: mapa do Brasil por estado** (`type: 'map'`, `data-eds-chart="map"`; React `MapChart`), experimental. Colore os estados pelo valor e traz a lista do maior ao menor, ligada ao desenho nos dois sentidos (ponteiro, toque e teclado). Aceita sigla, código do IBGE ou nome; `scale="quantile"` separa em grupos com o mesmo número de estados. O desenho fica num arquivo à parte, `@efds-ui/charts/maps/br` ou `eds-charts-map-br.js` (3,7 kB comprimido), e não há chamada externa.
- **Ícones: 99 novos** (de 26 para 125): ações e controles, sistema e acesso, situação, arquivos, comunicação, financeiro e comércio, dados e setor público. Todos desenhados pelo projeto, no mesmo traço; o app só carrega os que importar.
- **Ícones para HTML**: `@efds-ui/icons/sprite.svg` reúne todos num arquivo só, para usar com `<use>`. O catálogo da documentação passa a aceitar busca em português ("imprimir", "contas a pagar").
- **Core**: `.eds-prose` estiliza os elementos novos.

### Corrigido

- **Table**: com cabeçalho em grupos (`thead` de duas linhas), a ordenação, o filtro por coluna, a edição e a exportação liam a coluna errada.
- **Editor**: HTML com `<small>`, `<dl>`, `<blockquote>`, `<sup>`, `<sub>`, `<hr>` ou `<ol start>` aberto e regravado no editor perdia a marcação (e "m²" feito com `<sup>` virava "m2").
- **Editor**: trocar o endereço de um link que abria em nova aba apagava essa opção, e o `scope="row"` de uma tabela se perdia ao regravar.
- **Editor**: o campo de arquivo dos diálogos usa o estilo de arquivo do efDS.ui, não o de campo de texto.
- **Editor**: um parágrafo de Markdown começado por número ("3. texto") voltava com uma barra invertida.

## 1.6.0 (20/12/2026)

Versão menor, sem quebra de API.

### Novidades

- **DataGrid: filtros com operadores**. Cada coluna oferece os operadores do seu tipo: texto (contém, não contém, é igual a, é diferente de, começa com, termina com), número e data (igual, diferente, maior, maior ou igual, menor, menor ou igual, entre), lista (é um de, não é nenhum de) e, em todos, está vazio e não está vazio. O popover aceita até duas condições por coluna, ligadas por "Todas (E)" ou "Qualquer (OU)", e mostra o erro no próprio campo. Os filtros ativos aparecem como etiquetas abaixo da barra, com "Limpar filtros" (`filterChips`). A restrição de operadores por coluna é `filterOperators`.
- **Behavior: modelo de filtro ampliado**. `FilterValue` ganhou `FilterCondition` e `FilterConditions`, válidos em `matchColumnFilter`, `parseTableQuery` e `toTableSearchParams` (`filter[x][gt]=`, `[between]=a,b`, `[in]=a,b`, `[empty]=1`, `[logic]=or` com `[0][op]`). As formas antigas não mudam e serializam como antes. Também ganhou `describeFilter`. O chip de filtro da Table descreve esses operadores em português ("maior que 100", "começa com Jo ou contém ana"), com textos novos `filterOp*` e `filterJoinAnd`/`filterJoinOr` em `configure({ messages })`. Na lista da URL, `%` e vírgula do próprio valor saem escapados (`%25`, `%2C`).
- **DataGrid: agrupamento** até 3 níveis, só no modo local. Configura-se por `groupBy`, pelo botão "Agrupar" ou por `data-eds-group-by`, com `groupsExpanded`. Com grupos, a grade vira `treegrid`; Enter e Espaço abrem e fecham o grupo. API: `setGroupBy`, `expandAll`, `collapseAll`. Eventos: `eds:datagrid-group` e `eds:datagrid-group-toggle`.
- **DataGrid: totais**. A coluna ganhou `aggregate`: `sum`, `avg`, `min`, `max`, `count` ou uma função própria. Os subtotais aparecem na linha de cada grupo e o total geral numa linha fixa no rodapé (`totals`), calculados sobre a vista filtrada. No modo remoto, o total vem do servidor em `totals`. O CSV, o XLSX e o PDF exportados levam a linha de total (`exportTotals`; no remoto, só quando todas as linhas estão carregadas). O texto do total vem de `aggregateFormat` ou do `type` da coluna, nunca do `format` (que recebe a linha inteira).
- **DataGrid: seleção entre páginas e por grupo**. Na fonte remota, "Selecionar todas as N" vale para a consulta inteira, com exceções (`scope: 'all'`, `excluded`, `query`); mudar filtro ou busca limpa essa seleção. A linha de grupo ganhou caixa de três estados. Novos `getSelectionState()`, `clearSelection()`, `selectAllResults()` e, no React, `onSelectionChange`.
- **DataGrid: ações em lote**. `bulkActions` mostra uma barra no rodapé da grade; o evento `eds:datagrid-bulk-action` (React `onBulkAction`) aceita `respondWith(promise)`, que trava a barra até a resposta.
- **DataGrid: edição por linha e gravação no servidor**. `editMode="row"` (`data-eds-edit-mode="row"`) abre todos os campos da linha, com Salvar e Cancelar, `validateRow` e o evento `eds:datagrid-row-edit`. Ele e o `eds:datagrid-edit` aceitam `respondWith(promise)`: a falha mantém o que foi digitado e os erros 422 aparecem por campo. No toque, tocar na célula já ativa abre a edição. O erro de validação da célula, antes só falado, agora é visível.
- **DataGrid: linha nova**. `addRow` (`data-eds-add-row`) põe o botão "Nova linha"; a linha abre no topo, com Salvar e Cancelar. `defaultValue` e `editableOnAdd` na coluna, `startAddRow(valores)`, `createRowId` e o evento cancelável `eds:datagrid-row-add`, com `respondWith(promise)` e erros 422 por campo.
- **DataGrid: seleção por intervalo**. Shift+clique, Shift+Espaço e Shift+↑/↓ marcam o intervalo, com um só evento e uma só fala.
- **DataGrid: altura de linha variável**. `rowHeight: 'auto'` (`data-eds-row-height="auto"`) com `wrap: true` na coluna deixa o texto quebrar e mede as linhas ao desenhar, sem perder a virtualização nem a posição da rolagem.
- **DataGrid: colunas virtuais**. Acima de 30 colunas visíveis, só as colunas à vista ficam no DOM; `virtualColumns` (`data-eds-virtual-columns`) liga ou desliga.
- **DataGrid e Table: visões salvas**. Um painel guarda com nome os filtros, a ordem, as colunas e o agrupamento; o sistema pode oferecer visões fixas. Só funciona com `storageKey` (fica no navegador da pessoa) ou com a lista entregue pelo sistema. Uma visão guarda os valores filtrados: se forem dados pessoais, prefira a lista no servidor. DataGrid: `views`, evento `eds:datagrid-view-change`. Table: `data-eds-table-views` e `[data-eds-views-for]`, evento `eds:table-view-change`; React: `useTableViews` e `TableViews`.
- **Gráficos: nove tipos novos**. Pizza (`pie`), combinado de barras e linhas (`combo`), dispersão e bolhas (`scatter`), radar, indicador com faixas e meta (`gauge`), funil (`funnel`), cascata (`waterfall`), mapa de calor (`heatmap`) e árvore (`treemap`), todos com teclado, resumo falado e tabela. Barras e áreas aceitam `stacked: 'percent'`; barras, linhas, áreas e combinado, linhas de referência. Com `selectable`, o clique ou Enter numa marca emite `eds:chart-select` (React: `onSelect`). Tokens novos `--eds-chart-seq` e `--eds-chart-seq-neg`.
- **Carrossel** (`.eds-carousel`, `data-eds-carousel`; React `Carousel` e `CarouselSlide`), experimental: um ou mais itens por vista, pontos ou contagem, e avanço automático desligado por padrão, com botão Pausar. Sem JavaScript, a faixa rola.
- **Comparação de imagens** (`.eds-image-compare`, `data-eds-image-compare`; React `ImageCompare`), experimental: antes e depois com um controle deslizante nativo.
- **Galeria**: mosaico (`.eds-gallery-mosaic`), tamanhos, legenda visível e limite com "+N" (`data-eds-gallery-limit`). O visualizador ganhou zoom (com a imagem ampliada, clicar num ponto o traz para o centro, sem precisar arrastar), tira de miniaturas (`data-eds-gallery-thumbs`) e botão Baixar (`data-eds-gallery-download`).
- **Imagem ampliável**: `data-eds-image-zoom` (React `zoomable`) abre uma imagem sozinha no visualizador.
- **Documentação**: guias "HTML sem build", "TanStack Query" e "Angular", e a página "Personalização", com o que é API pública e o que pode mudar.

### Corrigido

- **DataGrid**: quando a grade é mais larga que a tela, as setas, Home e End passam a rolar até a coluna que recebe o foco; antes, o foco podia ficar numa célula fora da vista.
- **DataGrid**: `setData` durante a edição de uma célula não apaga mais o que a pessoa está digitando; o editor continua aberto, com o texto e o foco. Na fonte remota, `refresh()` espera o fim da edição.
- **Visualizador de arquivos no React**: um arquivo aberto por mais de 20 segundos era trocado pelo erro de tempo esgotado, mesmo já carregado, e o leitor de tela ouvia "Carregando" depois de o arquivo aparecer.
- **Galeria no React**: redesenhar o componente pai não repete mais o anúncio da imagem aberta.
- **Galeria no React**: com `<StrictMode>` em desenvolvimento, o visualizador fechava assim que abria.
- **Gráficos**: repetir a mesma marca pelo teclado volta a ser falado pelo leitor de tela.
- **Gráfico de rosca**: em contêiner largo, a legenda passa a ficar ao lado do gráfico, como a documentação dizia.
- **Diagnóstico**: `data-eds-cropper-preview` apontado para quem contém a `<img>` (ou para um elemento sem imagem, que o cortador cria) deixou de ser acusado como erro.

### Interno

- O CI passa o diagnóstico em todos os exemplos HTML da documentação e nas páginas dos templates, testa vetores de injeção (XSS) no behavior, no editor, nos gráficos e no DataGrid e confere as licenças das dependências de produção (`pnpm licenses:check`).
- Benchmark do DataGrid sob demanda (`pnpm bench:datagrid`), com as medidas publicadas na página do componente.

## 1.5.1 (17/12/2026)

Correções, sem quebra de API.

### Corrigido

- **Tokens de opacidade**: o core deixa de usar opacidades intermediárias literais. Seis tokens semânticos novos: `--eds-opacity-disabled` (0,5), `--eds-opacity-subtle` (0,4), `--eds-opacity-dim` (0,6), `--eds-opacity-floating` (0,95), `--eds-opacity-faint` (0,2) e `--eds-opacity-area-strong` (0,85). Valores próximos foram unificados, com diferença visual mínima: linha recortada do Gerenciador de arquivos e Table carregando de 0,55 para 0,6; campo da célula durante a gravação de 0,7 para 0,6; chevron inativo de ordenação de 0,25 para 0,2. Com `prefers-contrast: more`, `--eds-opacity-subtle` sobe para 0,7 (alça de coluna e item arrastado mais visíveis).

### Interno

- Orçamento de tamanho: o diagnóstico (`@efds-ui/behavior/debug` e `eds-behavior-debug.js`), que não vai para produção, sai do total do behavior e ganha limite próprio; limites regerados com 10% de folga.

## 1.5.0 (29/11/2026)

Versão menor, sem quebra de API. Reúne o que saiu de uma auditoria do conjunto: refino visual, ferramentas para quem desenvolve, melhorias de uso e correções, uma delas de segurança.

### Segurança

- **Endereços vindos de dados**: a URL de um arquivo (listagem do servidor, atributo, API) só vira `src` ou `href` se for `http:`, `https:`, `blob:`, relativa ou, onde cabe, imagem `data:` que não seja SVG. Vale para o Visualizador, a Galeria, o Gerenciador de arquivos, a Agenda e a Paleta de comandos. Uma URL recusada cai em "sem pré-visualização". **Mudança de comportamento**: quem servia arquivos por `data:` de outro tipo (PDF, SVG, texto) deve passar a usar `blob:` ou um endereço do servidor.
- **Upload imediato**: envia o token de `<meta name="csrf-token">` (`X-CSRF-TOKEN`) e os cabeçalhos de `data-eds-upload-headers` ou de `configure({ upload: { headers } })`, só para endereços da mesma origem. React: prop `headers` no `FileUpload`.

### Novidades

- **Diagnóstico para desenvolvimento**: `@efds-ui/behavior/debug` (`debug`, `watchDebug`) e `eds-behavior-debug.js` para HTML puro avisam atributo `data-eds-*` desconhecido (com sugestão), id inexistente, valor fora do conjunto aceito, número ou JSON inválido e três erros de markup. Não entra nos arquivos de produção.
- **Eventos tipados**: `import '@efds-ui/behavior'` (ou `/events`) dá o `detail` tipado em `addEventListener('eds:…')`; `EdsEventMap` exportado.
- **Autocomplete no VS Code**: `dist/ide/html.customData.json` com os atributos `data-eds-*` e `dist/ide/eds-classes.json` com as classes.
- **`"use client"`** nos módulos de `@efds-ui/react` e nas entradas `/react` de editor, datagrid e charts: dá para importar direto num Server Component do Next.js.
- **Table, edição na célula**: modo planilha opcional (`data-eds-edit-advance="down"`, React `editAdvance="down"`): Enter desce, Shift+Enter sobe, Tab e Shift+Tab vão à célula editável vizinha.
- **Tabela remota**: `arrayFormat: 'brackets'` (`data-eds-table-array-format`, `configure`, `useTableQuery`) envia `filter[campo][]`, para servidores PHP. O padrão não muda.
- **Envio por `fetch`**: uma resposta 422 ou 400 com erros por campo (formatos Laravel, ProblemDetails e Spring) é aplicada aos campos e ao Resumo de erros. React: `useFormValidation().setServerErrors`.
- **Kanban**: `eds:kanban-beforechange` ganhou `detail.respondWith(promise)`; o cartão fica ocupado enquanto o servidor responde e volta sozinho se for recusado. React: `onBeforeChange` pode devolver uma Promise.
- **Sessão por inatividade**: diálogo "Sessão expirada" quando não há `logoutUrl` nem `onExpire`, indicador de tempo restante (`[data-eds-session-remaining]`) e botão de estender (`[data-eds-session-extend]`). O aviso tem piso de 20 segundos.
- **Gerenciador de arquivos**: Ctrl/Cmd+Z desfaz o envio à lixeira enquanto o aviso está na tela.
- **DataGrid**: Ctrl/Cmd+C copia como TSV, com o evento cancelável `eds:datagrid-copy` (dá para mascarar dado pessoal antes de copiar); indicador "Linha X de N" (`position`); `rowLabel` para o nome da caixa de seleção.
- **Visual**: modo escuro com mais profundidade (fundo de página mais escuro, superfícies um pouco mais claras, sombras mais densas com filete superior); indicador da aba selecionada desliza entre abas; botão com leve escala ao pressionar; Accordion anima a abertura; títulos com `text-wrap: balance`. Tudo com fallback para o visual anterior onde o navegador não oferece o recurso.
- **Documentação**: página "Ferramentas de desenvolvimento", guia "Vindo do Bootstrap", `llms.txt` e `llms-full.txt` para assistentes de IA, o que o `@efds-ui/vue` cobre hoje e uma vitrine ao vivo na Introdução.

### Corrigido

- **Table**: quando o servidor recusa a edição de uma célula depois que o usuário já saiu dela, o foco não é mais puxado de volta; o erro fica na célula e é anunciado.
- **Kanban**: uma jogada recusada não anuncia mais "movido" antes de "recusado"; o foco não se perde no "Mover para…".
- **Sessão**: a expiração não fica mais presa no aviso de alterações não salvas.
- **DataGrid**: os ouvintes do redimensionamento de coluna são removidos no `destroy()`; a falha de carga remota é anunciada; o foco não se perde quando um bloco remoto chega.
- **Gráficos**: no toque, a dica não some ao levantar o dedo e fecha com Esc ou toque fora; a tabela alternativa oculta deixou de ser uma região rolável sem acesso por teclado.
- **Gerenciador de arquivos**: `outline-offset` e `z-index` passam a usar os tokens (acompanham o modo de alto contraste).

## 1.4.1 (29/11/2026)

Versão de correção, sem quebra de API. Traz também pequenos acréscimos compatíveis e os templates gratuitos enriquecidos.

### Novidades

- **Stat: gráfico opcional** (`.eds-stat-chart`, React `chart`) numa 4ª linha; na grade, os cards seguem alinhados mesmo quando só alguns têm gráfico.
- **SegmentedControl (React)**: `required` e `invalid`, participando do `useFormValidation` e do resumo de erros.
- **Ícones**: `CalendarIcon` e `ChartIcon`.
- **DataGrid**: `eds:datagrid-select-change` ganhou `count` (selecionadas visíveis).

### Corrigido

- **Gráficos**: rótulos dos eixos de categorias e de valores não se sobrepõem mais (densidade pela largura do rótulo), inclusive com datas e unidades.
- **DataGrid**: o "selecionar tudo" e a contagem acompanham a busca e os filtros; a exportação volta a carregar sob demanda no ESM (só o formato escolhido).
- **Wizard**: o erro de um grupo de rádios some ao escolher outra opção.
- **DatePicker**: o campo obrigatório vazio usa `data-eds-error-message`, como no React.

### Templates

- Painel: gráficos no início, quadro de chamados em Kanban e relatório em DataGrid.
- Cadastro: gráfico e anexos no visualizador no detalhe; categorias em árvore editável.
- Portal: transparência com gráficos, agendamento de atendimento e documentos do protocolo no visualizador.

## 1.4.0 (28/11/2026)

Versão menor, sem quebra de API pública. Três pacotes novos e dois recursos novos, todos **experimentais** (a API pode mudar numa versão menor; ver a página Políticas).

### Novidades

- **`@efds-ui/charts`** (pacote novo, MIT, sem dependência): gráficos em SVG próprio — barras (verticais ou horizontais, agrupadas ou empilhadas), linhas, áreas, rosca e sparkline. Cores pelos tokens novos `--eds-chart-1` a `--eds-chart-8` (contraste mínimo de 3:1 no claro e no escuro), legenda com forma, marcadores por série e texturas opcionais; tabela de dados alternativa, teclado entre os pontos e formatação por `Intl`. HTML por `figure[data-eds-chart]` (uma `<table>` dentro vira gráfico e continua visível sem JavaScript), JS `createChart` e React `BarChart`, `LineChart`, `AreaChart`, `DonutChart`, `Sparkline`. Script `eds-charts.js`.
- **`@efds-ui/datagrid`** (pacote novo, MIT, motor próprio): grade de dados com virtualização de linhas, padrão APG Grid, cabeçalho e colunas fixos, ordenação múltipla, filtro por coluna e busca, redimensionar/reordenar/ocultar colunas com preferências opcionais, seleção, edição na célula, exportação e fonte remota no contrato de URL da Table avançada. HTML `[data-eds-datagrid]`, JS `createDataGrid` e React `DataGrid`. Script `eds-datagrid.js`.
- **`@efds-ui/vue`** (pacote novo, MIT): componentes Vue 3 que geram o markup do core e ligam o behavior — formulários, superfícies, navegação, Table, Combobox, DatePicker, FileUpload, `useToast` e `useDialog`, com `v-model` e eventos. Página "Uso com Vue".
- **Kanban** (core, behavior e React): quadro sobre o Sortable, com limite por coluna, menu "Mover para…" e eventos `eds:kanban-beforechange` (cancelável) e `eds:kanban-change`. Só no `eds-behavior.js` completo. Sortable (React) ganhou `itemClassName`.
- **Português europeu (pt-PT)**, com revisão nativa pendente: `@efds-ui/behavior/locale/pt-PT` (`messagesPtPT`, `LOCALE_PT_PT`) e, no React, `textsPtPT` pelo `LocaleProvider` (por ora em Sortable, Kanban e Gerenciador de arquivos). A moeda padrão segue o locale (euro em pt-PT); o pt-BR não muda.

### Corrigido

- **Alert**: links no texto usam a cor do alerta, sublinhados (no modo escuro, a cor de ação não passava AA sobre o fundo de aviso).

### Documentação

- Guias por stack: React e Next.js, Laravel, Spring Boot e ASP.NET Core.

## 1.3.0 (28/11/2026)

Versão menor. O `eds-behavior-core.js` deixa de incluir três componentes experimentais (ver "Alterado").

### Novidades

- **Wizard (React): `headingLevel`** escolhe o nível do título de cada painel (padrão 3, o de antes).

### Alterado

- **`eds-behavior-core.js` sem os componentes experimentais Tree, Sortable e Lookup** (de 74,5 kB para 61,6 kB com gzip). Eles seguem no `eds-behavior.js` completo, como agenda, paleta de comandos e galeria. Quem usa Tree, Sortable ou Lookup com o script core passa a carregar o completo. Componentes experimentais podem mudar numa versão menor (página Políticas). O módulo ESM (`import … from '@efds-ui/behavior'`) e o React não mudam.

### Interno

- Dependabot semanal (npm e Actions), `pnpm audit` e SBOM CycloneDX no CI e na publicação, teste de instalação limpa dos tarballs (`pnpm install:check`, só no CI) e verificação de links do site (`pnpm links:check`).
- Documentação: selo "Depreciado" em páginas de componente e nas tabelas de API.
- Templates gratuitos: o HTML do Painel e do Cadastro carrega a Inter local, como o Portal.

## 1.2.0 (28/11/2026)

Versão menor, sem quebra de API pública. Duas mudanças de comportamento padrão estão em "Alterado".

### Novidades

- **Editor: edição Completa** (`preset="full"` no código e no React, `data-eds-editor="full"` no HTML), gratuita e MIT, no mesmo `@efds-ui/editor`. A Básica continua o padrão e não mudou.
  - Imagens por URL ou enviadas ao endereço do próprio sistema (só se configurado: `images.uploadUrl` ou `images.upload`), com legenda (`figure`/`figcaption`), texto alternativo obrigatório ou marcação de decorativa, `srcset`/`sizes`, redução acima de 1920 px no navegador e corte com o cortador de imagem existente. SVG nunca é aceito; `src` só http(s) ou relativo.
  - Mídia incorporada com lista de provedores permitidos **vazia por padrão** (YouTube e Vimeo prontos, provedores próprios aceitos): `iframe` com `sandbox`, `title` obrigatório, `loading="lazy"` e `referrerpolicy`; YouTube pelo domínio `youtube-nocookie` e Vimeo com `dnt=1`. No editor aparece só um espaço reservado, sem chamar o provedor.
  - Tabela avançada (mesclar e dividir células, alinhar célula, alternar cabeçalho, legenda), bloco de código e edição do código-fonte (o HTML volta pelo esquema), busca e troca (Ctrl+F e Ctrl+H, contagem anunciada, "Substituir tudo" em um passo do desfazer), modelos fornecidos pelo autor, colunas (2 e 3, empilham sozinhas), caracteres especiais (grade navegável por setas), tela cheia sem a Fullscreen API, Markdown (importar e exportar, sem dependência), contador de palavras e caracteres e colar do Word com limpeza.
  - API: opções `images`, `embeds`, `templates` e `counter` (React e atributos `data-eds-editor-*`); `sanitizeHtml(html, { preset, embeds })`, `createFullSchema`, `docToMarkdown`, `markdownToHtml`, `getMarkdown()` e `setMarkdown()`.
  - Core: `.eds-prose-columns-2|3`, `.eds-prose-embed` e estilos de `figure`, `figcaption`, `pre` e `caption` no conteúdo.
  - O servidor continua responsável por sanitizar o HTML salvo: inclua `figure`, `figcaption`, `img`, `pre`, `code`, `caption`, `div.eds-prose-*` e `iframe` só dos hosts permitidos.
  - `@efds-ui/editor` passa a depender de `@efds-ui/behavior` (cortador de imagem). O `eds-editor.js` cresce cerca de 22 kB gzip (de 89 kB para 108 kB).
- **Dropdown em modo menu (opcional).** Padrão APG Menu Button, sem mudar o padrão disclosure: `role="menu"` com `menuitem`, `menuitemcheckbox` e `menuitemradio`, setas com volta, Home/End, digitar para achar o item (sem acento nem caixa), Tab e Esc fecham, foco no primeiro item ao abrir e de volta ao gatilho ao fechar. Itens `aria-disabled` seguem focáveis por seta e não agem. HTML: `data-eds-menu` no `.eds-dropdown` (só no `eds-behavior.js` completo e no ESM; no `eds-behavior-core.js` o atributo fica inerte e o menu funciona como disclosure). React: `<Dropdown menu>`, `DropdownItem kind="checkbox|radio" checked onCheckedChange` e o novo `DropdownGroup label`. Evento `eds:dropdown-select` (`detail.item`, `detail.checked`). CSS: `.eds-dropdown-label` e marca nos itens `[aria-checked="true"]`.
- **Calendário com dois meses lado a lado.** O DateRangePicker mostra dois meses a partir de 768 px de largura da janela e um só em tela estreita; o DatePicker continua com um mês e liga dois por opção. HTML: `data-eds-months="1|2"` no `.eds-datepicker`; React: `months={1|2}`. Cada mês tem cabeçalho e grade próprios, nomeados pelo título; as setas atravessam de um mês para o outro, PageUp/PageDown movem os dois painéis juntos, o foco é único e a faixa do período continua entre os meses. Core: `.eds-calendar-months > .eds-calendar-month`, `data-months` no `.eds-calendar`.

### Alterado

- O DateRangePicker abre com dois meses por padrão em janelas de 768 px ou mais. Para manter um mês: `data-eds-months="1"` ou `months={1}`. O markup do calendário ganhou os contêineres `.eds-calendar-months > .eds-calendar-month` (com um mês, a aparência é a mesma).
- `eds-behavior-core.js` não inclui mais o filtro por coluna da Table (`form[data-eds-column-filter]` e os chips `ul[data-eds-table-chips]`): ele fica só no `eds-behavior.js` completo e no ESM. O core cai de cerca de 78,0 kB para 75,8 kB (gzip). Quem usa o core com filtro por coluna deve passar ao completo.

- Editor: o grupo de inserção da barra passa a se chamar "Inserção" (`texts.groupInsert`; antes "Inserir", que repetia o nome do botão e do menu). Quem fixou o texto na configuração não é afetado.
- Calendário de dois meses: os botões `.eds-calendar-nav` ("Mês anterior" e "Próximo mês") são os dois primeiros filhos de `.eds-calendar-months`, antes das grades, para a ordem de Tab seguir a visual; só o primeiro título tem `aria-live`. Com um mês, o markup não mudou.

### Acessibilidade

- Editor Completo: em tela cheia, o resto da página fica `inert` (o Tab não escapa para o conteúdo escondido) e o Esc também sai a partir da barra de ferramentas; o botão Tela cheia tem rótulo fixo com `aria-pressed`; os menus da barra (Inserir, Tabela, Modelos) seguem o padrão APG Menu Button (`role="menu"`, `menuitem`, `aria-haspopup="menu"`); o painel de busca é um grupo nomeado "Buscar e substituir" (e não um ponto de referência de busca do site); os botões de mover do cortador têm nome por extenso.
- Dropdown em modo menu: o ponto do item de rádio marcado aparece no alto contraste do Windows; o item de perigo mantém a cor com foco; no React, link desabilitado segue `menuitem` fora da ordem de Tab.

### Interno

- O autocompletar do Lookup, o Combobox e o MultiSelect passam a compartilhar o núcleo de lista e popup (behavior e React). Sem mudança de API, classes ou atributos.

## 1.1.0 (28/11/2026)

Versão menor: só acréscimos e correções, sem quebra de API. O visualizador e o gerenciador de arquivos entram como **experimentais**.

### Novidades

- **Visualizador de arquivos (`FileViewer`).** Diálogo modal que mostra PDF (leitor do próprio navegador, com aviso e links onde não há leitor ou em toque), imagem (zoom, tamanho real, giro de 90 graus e arrasto, por teclado, roda com Ctrl e ponteiro), vídeo e áudio (controles nativos, legendas por `tracks`) e texto (sempre como texto, nunca como HTML, com limite configurável), mais "Sem pré-visualização" com Baixar e Abrir em nova aba para os demais tipos, inclusive SVG e HTML. Navega entre os arquivos de um grupo (setas, PageUp/PageDown, Home, End, sem laço) e anuncia cada troca; erro e tempo limite mostram "Tentar de novo". Ligação por `data-eds-viewer` / `data-eds-viewer-group` ou `EDS.viewer.open(items, index, options)` (só na compilação completa do `@efds-ui/behavior`, com `configure({ viewer })` e os eventos `eds:viewer-open|change|close|error`), e no React por `<FileViewer>` e `useFileViewer()`. Espaço livre no rodapé para as ações do sistema. Nenhum visualizador externo, nenhuma dependência nova e nenhuma chamada a terceiros.
- **Gerenciador de arquivos (`FileManager`).** Em HTML (`[data-eds-files]`, só no `eds-behavior.js` completo) e React (`<FileManager api|adapter>`): trilha, árvore de pastas (vira o painel "Pastas" em contêiner estreito), lista ou grade, busca, ordenação, seleção com barra de lote e menu por item, envio com progresso, cancelar e tentar de novo, com limites conferidos antes de enviar. Mover e copiar por arrastar (Ctrl copia), recortar/copiar/colar e "Mover para…", com diálogo de conflito de nome ("Substituir", "Manter os dois", "Pular", "Aplicar a todos"). Exclusão vai para a lixeira com "Desfazer"; visão da lixeira (restaurar, excluir definitivamente, esvaziar) e versões em um Drawer. Fala só com a API HTTP do sistema ou com um adaptador próprio, e nada é requisitado sem `api` configurada. Nova subentrada `@efds-ui/behavior/files` com `createHttpAdapter`, `createMemoryAdapter` (dados fictícios, para testes e demos) e os tipos do contrato. Eventos `eds:files-*`, `EDS.files(el)` e `configure({ files: { headers, credentials, adapter } })`. Abre os arquivos no visualizador.
- **Servidor de arquivos.** Contrato HTTP documentado (página "Servidor de arquivos" e `docs/architecture/arquivos.md`), com a segurança exigida do servidor, e implementações de referência em `examples/servidor-arquivos/` para Laravel (Flysystem, disco local ou S3) e Node (drivers de disco e S3), sob MIT.
- **Ícone no Stat e nos itens de notificação.** O `Stat` ganhou um disco de ícone decorativo no canto do card (`<span class="eds-icon-disc eds-stat-icon">` no HTML; `icon` e `iconTone` no React), com o rótulo reservando o espaço e sem desalinhar a grade. Cada item do `NotificationBell` aceita um disco pequeno antes do texto (`.eds-notification-icon`; `icon` e `iconTone` no React). Os ícones são `aria-hidden`; o significado continua no texto.
- **Wizard com resumo de erros.** Ao recusar o avanço ou o envio final, os campos inválidos do painel alimentam o resumo de erros (`[data-eds-error-summary]` no HTML, prop `errorSummary` no React), que recebe o foco e perde itens ao corrigir.
- `describeColumnFilter` em `@efds-ui/behavior/export` e `@efds-ui/react`, para chips próprios do filtro por coluna; `kindOf(mime, nome)` em `@efds-ui/behavior/internal`.
- Templates gratuitos (Painel, Cadastro, Portal) com os recursos da 1.0.0 e desta versão.

### Correções

- Table avançada: linhas que o app redesenha depois de o usuário reordenar colunas são reordenadas a partir da ordem original (células e `hidden` na coluna certa); colunas fixas escritas no meio do HTML vão para a ponta ao ligar, e a ordem salva nas preferências é a mesma que aparece depois de recarregar; os chips do filtro por coluna mostram os limites no formato da coluna (número, moeda, percentual, data) em vez do valor cru.
- O aviso "Preencha este campo." de Lookup, Combobox, DatePicker, DateRangePicker e TimePicker obrigatórios sai assim que o campo fica válido (autocompletar, busca em diálogo ou `setValue`); no React, escolher no Lookup avisa o `useFormValidation`.
- `data-eds-confirm` em botão de envio ou formulário só pergunta depois da validação: com campo inválido, os erros aparecem e a confirmação não abre (`formnovalidate` pergunta sem validar). O mesmo vale para o `ConfirmButton` do React com `type="submit"`, com validação nativa ou `useFormValidation`. Antes, a pergunta vinha primeiro e, depois do "sim", o envio era recusado.
- `isVoterId` (`data-eds-validate="titulo"`) aceita títulos antigos sem os zeros à esquerda da sequência (5 a 11 dígitos). A regra dos verificadores foi conferida contra o brazilian-utils, sem mudança.

## 1.0.0 (27/11/2026)

Primeira versão estável: a API pública fica congelada e segue o SemVer descrito na página Políticas do site. Reúne tudo o que foi feito depois da 0.1.2 e uma revisão de consistência da API que **quebra contrato**. Antes de atualizar, leia o [guia de migração](docs/migracao-1.0.md), que traz cada nome antigo e o novo.

### Quebras (resumo; detalhe no guia de migração)

- **Eventos**: todos no formato `eds:<componente>-<ação>`. Por exemplo, `eds:copy` passa a `eds:copy-success`, `eds:alert-dismiss` a `eds:alert-close`, `eds:sidebar-collapse` a `eds:sidebar-toggle` e `eds:loader-show`/`-hide` a `-open`/`-close`. `eds:table-filtered` deixa de existir (vale `eds:table-filter`, na tabela) e `eds:dirty-reset` também (vale `markClean(form)`).
- **Atributos HTML**:
  - booleanos: presença liga e `="false"` desliga; `="off"` não vale mais, exceto `data-eds-loader="off"`;
  - `data-eds-close` em todo fechamento;
  - `data-eds-source` é sempre uma URL, e dados locais ficam em `<script type="application/json" data-eds-<comp>-items>`;
  - `data-eds-min`/`-max`/`-step` sem o nome do componente;
  - `data-eds-error-message`;
  - o estado escrito pelo JS perde o prefixo `eds` e booleanos de estado são por presença;
  - `data-eds-loader-mode` na tag `<script>`.
- **Tom**: uma regra só. No HTML é a classe `eds-<comp>-<tom>` (sai o `data-tone`/`data-variant`); no React é a prop `tone` (sai o `variant` de Alert, Badge, Toast e Dialog). No Stat, `positive`/`negative` passam a `success`/`danger`.
- **React**:
  - `onValueChange` em todo controle de formulário composto (sai o `onChange(valor)`);
  - abertura com `open` + `onClose` nos diálogos e `open`/`defaultOpen`/`onOpenChange` nos disclosures;
  - `orientation`, `round` e `result`;
  - Tree com `onSelectedChange`;
  - textos internos sempre em `texts`;
  - tipos renomeados com o prefixo do componente.
- **behavior**:
  - validadores em inglês (`isCpfCnpj`, `isDate`, `isPhone`…). Os valores das máscaras prontas (`telefone`, `moeda`…) continuam em português;
  - chaves de `Messages` com plural `<base>One`/`<base>Many` e prefixo do componente;
  - `EDS.submitState` passa a `EDS.submit`;
  - `toast.close`/`closeAll`;
  - helpers usados só pelo React vão para `@efds-ui/behavior/internal`, sem garantia de SemVer.
- **Removidos**: `.eds-table-sticky-col` (use `.eds-table-pin-start`), `data-state="complete"` (use `done`), o formato `mask-cpf`, o fallback `data-eds-month` da Agenda e as classes `-circle` (use `-round`).

### Confiança

- Testes E2E com Playwright em Chromium, Firefox e WebKit no CI, axe-core em todas as rotas da documentação (claro e escuro), regressão visual por tema, modo e densidade, e orçamento de tamanho dos pacotes (`size-limits.json`).
- Página Políticas (SemVer, depreciação, navegadores e React suportados), `SECURITY.md`, `CONTRIBUTING.md` e modelos de issue e PR; selo estável/experimental por componente na documentação.
- Fallbacks para navegadores sem anchor positioning (Dropdown, menu da Tree, tooltip da Sidebar); Modal e Drawer em telas de pouca altura; `TableExport` do React com a data no nome do arquivo.
- Templates gratuitos sem chave de licença.

### Formulários

- Validadores sem dependência em `@efds-ui/behavior/validate` (CPF, CNPJ alfanumérico, CEP, telefone, e-mail, PIS, título de eleitor, placa, data), validação declarativa `data-eds-validate` sobre a Constraint Validation API e o evento `eds:form-invalid`.
- Resumo de erros (`.eds-error-summary`, `[data-eds-error-summary]`; React `ErrorSummary` e `useFormValidation`).
- Estado de envio com bloqueio de duplo envio (`data-eds-submit`, `EDS.submit(form)`; React `useSubmit` e Button `result`).
- Receitas de formulário na documentação: React Hook Form, Zod e validação no servidor.

### Ajustes do core

- Botões no tom do Alert e do Banner, contador e "Fechar menu" na Sidebar, `fit`/`stack`/`hide-narrow` na Table, ícone no título de página, Lookup maior e balões a 8 px da borda.

### Table avançada

- Ordenação por mais de uma coluna (`data-eds-sort-multi`; no React, `multiSort`), filtro por coluna (popover com `<form method="get">`), colunas fixas no início e no fim, redimensionar, reordenar e ocultar (alça de teclado e painel "Colunas"), preferências salvas em `localStorage`, barra de ações em lote, consulta no servidor (`data-eds-table-remote`, `eds:table-query`, `useTableQuery`) e edição na célula (experimental). Colunas, preferências e edição só no `eds-behavior.js` completo.
- `@efds-ui/behavior`: `EDS.table(el)` (controlador), `parseTableQuery`, `toTableSearchParams`, `sortByCriteria`, `matchColumnFilter` em `@efds-ui/behavior/export`; ~70 mensagens novas em `Messages`.
- `@efds-ui/react`: `useTableColumns`, `TableColumnsMenu`, `TableColumnFilter`, `TableBulkBar`, `TableEditableCell`, `useTableQuery`; `sortTableData` aceita lista e `filterTableData` aceita `filters`.
- Migração (sem quebra obrigatória): o detalhe de `eds:table-sort` ganha `key`, `sort`, `multi` e `reason`; `eds:table-select-change` ganha `ids` e `scope`; o filtro local passa pelo coordenador de linhas (mesmos atributos e eventos); a exportação omite colunas ocultas pelo usuário; `data-eds-filter-columns` aceita ids.

### Padrões do template ERP

- `@efds-ui/core` (CSS): cartão de opção (`.eds-option-card`), disco de ícone (`.eds-icon-disc`), linha do tempo horizontal e `data-state` nos itens, Stepper como indicador de seções (`.eds-stepper-link`) e, no Combobox, `.eds-combobox-option-code` e `-create`.
- `@efds-ui/behavior`: Lookup com autocompletar por código ou nome (`data-eds-lookup-autocomplete="false"` desliga), opção "Cadastrar novo…" (`data-eds-lookup-create`, `eds:lookup-create`) e `EDS.lookup(el).setValue/clear/getValue`; indicador de seções `data-eds-stepper-sections` (`aria-current`, `data-state="done"`, anúncio, `eds:stepper-section-change`); mensagens `lookupCreate`, `stepperSectionDone`, `stepperDone` e `stepperSectionSummary`.
- `@efds-ui/react`: `OptionCard`, `OptionCardGroup`, `IconDisc`, `Timeline` com `orientation="horizontal"` e `state`, `Stepper` com `href` por etapa (indicador) e `useSectionProgress`, `Lookup` com `autocomplete`, `onCreate` e `createAlways`.
- Migração: com o autocompletar ligado por padrão, o campo do Lookup passa de `textbox` a `combobox` (ajuste testes que o buscam por papel) e a lista aparece ao digitar; use `data-eds-lookup-autocomplete="false"` (HTML) ou `autocomplete={false}` (React) para manter o comportamento antigo. O popup do Combobox e do Lookup passa a limitar a posição horizontal à janela.

## 0.1.2 (24/11/2026)

Primeira versão publicada pelo GitHub Actions, com proveniência (selo que liga cada pacote ao commit e ao build que o geraram). Sem mudança de API.

### @efds-ui/core

- Sidebar: título de seção em caixa alta pequena e espaçada (`--eds-font-size-overline`, `--eds-letter-spacing-caps`), com filete entre seções; na Sidebar expandida o título quebra linha em vez de ser cortado.
- Tokens novos: primitivos `--eds-font-size-11` e `--eds-letter-spacing-wide`; semânticos `--eds-font-size-overline` e `--eds-letter-spacing-caps`.

### Todos os pacotes

- Código-fonte público: campos `repository` e `bugs` no `package.json` e seção "Código-fonte" no README, com link para https://github.com/mrclpantoja/efds-ui.

## 0.1.1 (22/11/2026)

Só documentação dos pacotes; nenhuma mudança de código, CSS ou API.

- READMEs revistos para a página do npm: links para o site de documentação e para os pacotes no npm (os relativos ao repositório não funcionavam lá), instalação por `npm install` ou `pnpm add`, uso por CDN no core e no themes, endereço real do CDN no editor.

## 0.1.0 (22/11/2026)

Primeira versão publicada no npm (organização `efds-ui`) e no jsDelivr/unpkg. Licença: MIT. Documentação: https://efds-ui.com.br.

### @efds-ui/core

- Tokens em três níveis (Primitive, Semantic, Component), gerados de JSON (`pnpm tokens`).
- Eixos do Adaptive Surface por atributo: `data-theme`, `data-mode`, `data-density`, `data-shape`.
- Base (reset, tipografia por classes `.eds-text-*`, acessibilidade) e layout (Container, Grid por container queries, Stack, app shell).
- 25 componentes base, um CSS por componente: Foundation, Actions (Button), Forms, Surfaces (Card, Modal, Drawer), Navigation (Navbar, Sidebar, Tabs, Breadcrumb), Feedback (Alert, Toast, Badge, Spinner, Skeleton) e Data (Table com Pagination e Empty State).
- CSS completo (`index.css`) e importação seletiva por arquivo, cada um começando pela ordem de `@layer`.
- Fase 6e: `alert-dialog.css` (diálogos rápidos sobre `.eds-modal`: ícone por tipo, ações empilhadas abaixo de 400px, sem animação de entrada ou saída), `sortable.css` (item, pegador, placeholder, fantasma, alvo de soltar, quadro) e `tree.css` (linha, guias por nível, chevron, ações "⋯", indicadores de soltar, fantasma); `.eds-toast-action` no Toast.
- Máscara de entrada: `.eds-input[data-eds-mask='moeda'|'numero']` alinha o valor ao fim, com algarismos tabulares (seletor por atributo; só tokens semânticos).

### @efds-ui/themes

- Temas blue, green, purple, orange e neutral; modos light e dark; densidades compact, comfortable e spacious; formas sharp, soft e rounded. Cores com contraste WCAG 2.2 AA calculado.

### @efds-ui/react

- Wrappers `forwardRef` sobre as classes do core para todos os componentes (42 diretórios de componente), sem CSS próprio; peer React 18 ou 19.
- Exigências de acessibilidade no tipo (por exemplo `iconOnly` exige `aria-label`).
- Modal e Drawer sobre `<dialog>`; Dropdown como disclosure; Toast via `ToastProvider` e `useToast`.
- Fase 6e: `DialogProvider` e `useDialog()` (`alert`, `confirm`, `prompt` por Promise, textos configuráveis), `Sortable` e `SortableGroup` (arrastar e soltar com alternativa por teclado, quadro entre listas, `name` para formulário) e `Tree` (APG, edição, mover por teclado e arrasto, filhos sob demanda por `loadChildren`, desfazer exclusão); `ToastOptions.action` (botão no toast).
- Exportação de tabelas: `TableExport` (botão "Exportar" com menu em Dropdown, formatos `csv`, `xlsx`, `json`, `pdf`; a fonte é o estado, por `data` ou `getData`; `onBeforeExport` altera os dados (mascarar CPF, retirar colunas) ou cancela com `false`; `onExport`; textos e rótulos substituíveis; anúncio do resultado em `role="status"`) e as funções `exportData`, `toCsv`, `toJson`, `toXlsx` e `toPdf` com seus tipos. **Passa a depender de `@efds-ui/behavior`** (`workspace:*`), mas importa só o subcaminho `@efds-ui/behavior/export` (sem `init`, sem auto-init, sem os outros módulos).
- Máscara de entrada no `Input`: `mask` (`telefone`, `cpf`, `cnpj` com letras, `cpf-cnpj`, `cep`, `moeda`, `numero` ou um padrão como `"00.000-AAA"`), `maskOptions` (`decimals`, `prefix`, `negative`), `unmask` (hidden com o valor limpo quando há `name`) e `onValueChange(masked, raw)`. Controlado e não controlado; `onChange` recebe o valor já mascarado; emite `data-eds-mask`, `inputmode`, `autocomplete` (telefone e CEP) e `maxlength` sem sobrescrever os do autor. Usa o núcleo `@efds-ui/behavior/mask`.

### @efds-ui/icons

- 24 ícones próprios como componentes React (SVG, `currentColor`), com tree shaking; catálogo com busca e cópia (React ou SVG para HTML) na página Fundamentos › Ícones.

### Empacotamento

- Tarballs só com `dist/` (mais `package.json`, `README.md` e `LICENSE`); `pnpm pack:check` valida o conteúdo, exige o `LICENSE`, confere os alvos de `exports` e a ausência de `workspace:`.
- Licença MIT: `LICENSE` na raiz e em cada pacote publicável; `"license": "MIT"` em todos os `package.json`.
- A fonte Inter e o CSS do core ficam por conta do consumidor.

### @efds-ui/behavior

- Comportamento em JavaScript puro (zero dependências) para quem usa só HTML: Tabs, Modal/Drawer, Dropdown, Toast, Alert fechável, Table (ordenação e seleção), Sidebar e Combobox.
- `init(root, options)` devolve `destroy()`, observa o `root` (MutationObserver) e não liga nada fora dele. ESM tree-shakeable (`initTabs`, `initCombobox`...) e IIFE `dist/eds-behavior.js` com `window.EDS` e auto-init (`data-eds-manual` desliga).
- PageLoader automático (ligado por padrão): intercepta fetch, XHR, envio de form e navegação por link; `data-eds-loader="auto|manual|off"` na tag do script ou `loader` nas opções; exceções por atributo, opção de fetch, cabeçalho e lista `exclude`; `destroy` restaura `fetch` e XHR.
- Combobox (APG list autocomplete) com filtro local e fonte remota (`data-eds-source`).
- PageLoader: saída após demora (`slowAfter`, 20 s: "Continuar aguardando" / "Fechar"), `navigationTimeout` 10 s, navegação cancelada detectada por `beforeunload`, downloads ignorados, reabre se fechado por fora, `trigger: "all" | "user"`; Combobox com validação de escolha (`setCustomValidity`, `data-eds-free-text`), anúncios de carregando/seleção e destaque por ponteiro.
- Combobox múltiplo (`data-eds-multiple`, MultiSelect): etiquetas removíveis, Enter/clique alternam com a lista aberta, Backspace remove a última, hidden `name[]` por valor, `data-eds-max-selected`, obrigatório por `aria-required`, `eds:combobox-change` com `{ values, labels }`.
- FileUpload (`data-eds-upload`, `initUpload`): arrastar e soltar, acumula seleções, validação de `accept`/tamanho/quantidade, modo formulário (`input.files` via `DataTransfer`) e modo imediato por XHR (`data-eds-upload-url`: progresso, abortar ao remover, tentar de novo, hidden com o id, submit bloqueado durante o envio); eventos `eds:upload-*`.
- DatePicker (`data-eds-datepicker`) e DateRangePicker (`data-eds-daterange`, `initDatepicker`): calendário APG em diálogo montado pelo JS, máscara dd/mm/aaaa, colar ISO, validação nativa, min/max/datas bloqueadas/fins de semana, período com prévia e `data-eds-max-days`, `eds:date-change` e `eds:daterange-change`. Datas sem fuso.
- Table: filtro local de linhas por `data-eds-table-filter` (sem acento e sem caixa, `data-eds-filter-columns`, `data-eds-filter-ignore`, linha de vazio, status e evento `eds:table-filter`). Com filtro, "selecionar todos" e a contagem de selecionados olham só as linhas visíveis.
- Fase 6e, diálogos rápidos: `alert(texto, título?, tipo?)`, `confirm(...)` e `prompt(texto, padrão?, título?)` por Promise (também em `window.EDS`), cinco tipos, fila de um diálogo por vez, prompt com `required`/`validate` e erro visível, `options` (`okText`, `cancelText`, `placeholder`, `inputType`...). `window.alert` só é trocado por opt-in (`data-eds-native-alert` ou `init(root, { nativeAlert: true })`) e **não bloqueia**.
- Confirmação declarativa: `data-eds-confirm` (+ `-title`, `-variant`, `-ok`) em `button`, `a` e `form` (`initConfirm`): só prossegue confirmado; botão de envio usa `form.requestSubmit(submitter)`; não reentra no próprio interceptador.
- Fase 6e, Sortable (`data-eds-sortable`, `initSortable`): reordenar e trocar itens entre contêineres do mesmo `data-eds-group` por Pointer Events (toque sem pegador exige segurar 400 ms) e por teclado (WCAG 2.5.7), orientação vertical/horizontal/grade, `data-eds-name` (hidden por item), `data-eds-disabled`; evento `eds:sortable-change` com `order` (distinto do `eds:table-sort` da Table).
- Fase 6e, Tree (`data-eds-tree`, `initTree`): APG Tree View com type-ahead e multisseleção; edição (`data-eds-editable`: renomear, adicionar filho/irmão/pai, excluir com confirmação e "Desfazer" por 8 s, mover por Alt+setas ou arrastando por zonas, menu "⋯"); fonte por JSON (`data-eds-source`) e filhos sob demanda (`data-eds-children-url`); eventos `eds:tree-change`, `-beforechange` (cancelável), `-select`, `-activate`, `-toggle`.
- Toast: opção `action: { label, onClick }` (botão que executa e fecha).
- Exportação de tabelas, sem dependência: CSV (`;`, BOM, CRLF, proteção contra injeção de fórmula), JSON, XLSX (ZIP e OOXML escritos à mão: cabeçalho congelado em negrito, autofiltro, formatos de número, moeda, percentual e data) e PDF (A4, Helvetica padrão com larguras AFM, retrato ou paisagem, fonte reduzida a 7 pt quando as colunas não cabem, várias páginas com cabeçalho repetido e rodapé "Página N de M"). Ligação HTML por `data-eds-export` (+ `-target`, `-filename`, `-title`, `-subtitle`, `-scope`), `th[data-type]`, `td[data-value]` e `data-eds-export-ignore`; eventos `eds:table-beforeexport` (cancelável; `detail.data` pode ser alterado para mascarar) e `eds:table-export`. Datas anteriores a 01/03/1900 saem como texto no XLSX (o Excel desloca ou não representa essas séries).
- Subcaminho `@efds-ui/behavior/export` (só os geradores e os tipos, sem DOM além do download), usado pelo `@efds-ui/react`; `exports` com a condição `development` apontando ao código-fonte e `publishConfig.exports` para o `dist/`.
- Máscara de entrada (`input[data-eds-mask]`, `initMask`): máscaras prontas `telefone` (8 ou 9 dígitos), `cpf`, `cnpj` (alfanumérico: 12 primeiras posições aceitam A-Z e 0-9, letras viram maiúsculas), `cpf-cnpj` (alterna pelo tamanho), `cep`, `moeda` (centavos primeiro; `data-eds-mask-decimals`, `-prefix`, `-negative`) e `numero`; padrão personalizado (`0` dígito, `A` letra, `*` letra ou dígito, `\\` escapa). Cursor preservado ao digitar, apagar no meio e apagar literal (Backspace/Delete sobre o literal apagam o dígito vizinho); colar com ou sem máscara nunca é bloqueado (o `maxlength` não corta o texto colado; "+55" some do telefone; moeda lê o texto colado como número); `data-eds-mask-unmask` troca o `name` por um hidden com o valor limpo (moeda: `1234.56`); valor atribuído por script é refeito no blur, no `change` e no envio; evento `eds:mask-change`; sem anúncio por tecla e sem validação.
- Subcaminho `@efds-ui/behavior/mask` (só o núcleo da máscara, sem DOM), usado pelo `@efds-ui/react` para os dois se comportarem igual.

### Correções da Fase 7 (validação)

- PageLoader: o `keydown` Esc recebe `preventDefault`, então o segundo Esc seguido do Chrome (que não gera `cancel` cancelável) já não fecha o diálogo.
- Table: ao limpar o filtro, o anúncio inclui as linhas marcadas que continuam selecionadas ("Filtro removido. 8 linhas. 2 selecionados."). Em alto contraste (`forced-colors`), a linha selecionada usa `outline` (a barra inset em `box-shadow` é anulada).
- Button em carregamento (`aria-busy`): `initButtonBusy` ignora também Enter e Espaço (não só o clique do mouse) e mantém o foco no botão.
- Combobox, MultiSelect e DatePicker/DateRangePicker: o erro de validação nativa (`invalid`, envio com campo obrigatório vazio ou valor inválido) passa a aparecer na tela, em `p.eds-error` ligado por `aria-describedby` e `aria-invalid`, e não só no balão do navegador.
- Toast: com um Modal aberto a região vai para dentro do `dialog`; ao mudar de lugar com toasts dentro, fica com `aria-live="off"` por 60 ms para o leitor de tela não reler os que já estavam visíveis.
- Tabs: o `tabindex="0"` fica sempre na aba selecionada (a aba desabilitada focada por seta não vira parada de Tab), no behavior e no React.
- FileUpload: depois de "Tentar de novo" o foco vai ao botão Remover do mesmo item (o de reenviar some).
- Anunciador de status do React: o texto é enfileirado por microtask, como no behavior, em vez de `setTimeout` (abas em segundo plano atrasam timers e juntariam anúncios de ações diferentes).
- Breadcrumb: item mais largo que o contêiner quebra linha em vez de ganhar reticências (nada é cortado).

### Revisão de UX da Fase 6e

- Sortable (behavior): o `destroy` remove `aria-describedby`, `tabindex`, `role` e `aria-disabled` que o JS adicionou; ao reinicializar, a instrução de teclado volta a ser referenciada.
- Tree (behavior e React): Ctrl/Cmd+Z desfaz a última exclusão enquanto o toast "Desfazer" estiver na tela, e a fala da exclusão cita o atalho. Falha ao carregar filhos aparece no nó (`.eds-tree-error`, `data-error`) e é anunciada com o nome do nó. Falas neutras: "Item excluído/adicionado/renomeado/restaurado: X", com a contagem de subitens na exclusão; o primeiro nome de um item novo fala "adicionado". Mensagens novas no behavior: `treeDeletedOneChild`, `treeDeletedChildren`, `treeUndoHint`, `treeAddedNamed`, `treeNodeLoadError`, `treeNodeLoadErrorInline`.
- React: `TreeTexts.deleted(label, descendants)`, `undoHint`, `addedNamed`, `loadErrorInline`; `loadError` passa a ser `(label) => string`. `ToastOptions.onClose` novo.
- Diálogos: `confirm` e `prompt` do tipo `danger` usam o prefixo oculto "Atenção:" ("Erro:" só no `alert`); o rótulo oculto do prompt é o título (ou o texto, sem título) e o campo usa `aria-required`, no behavior e no React.
- Core: `.eds-error[hidden]`/`.eds-success[hidden]` ficam ocultos (o `display:flex` vencia o atributo); linhas da Tree sem seleção de texto ao arrastar; menu "⋯" da Tree ancorado ao botão com folga das bordas (sem anchor positioning, cai no centro); diálogos rápidos com título h3 e texto body-lg; lista vazia do Sortable tracejada (texto opcional `data-eds-empty`); item "pego" com fundo, sombra e elevação; destino proibido da Tree com contorno tracejado e ícone.

### Lista de melhorias, onda A (contrato e correções)

**@efds-ui/core e @efds-ui/themes**

- Densidade varia toda a escala de controles: sm/md/lg = 28/32/36 px (compacto), 32/38/44 (confortável), 38/44/52 (espaçoso); `inset-sm/md/lg` semânticos no lugar de `space-4` variável; degraus de espaço de 2 e 20 px.
- Tokens novos: `z-*` (camadas), `motion-duration-slow`, `border-width` e `border-width-strong`, `icon-size-sm..xl`, `target-min` (2,75 rem, alvo de toque), `layout-dialog-*`, `layout-table-min`, `layout-breakpoint-*`; `radius-xl` varia com `data-shape`. Literais de z-index, duração, borda e ícone saíram dos componentes.
- Tipografia: primitivo `font-size-18` disponível; `h4` segue 16 px (Especificação Visual).
- Estilos de impressão (`base/print.css`, `.eds-no-print`): sem navegação, toasts nem colunas de seleção e ações; app shell sem rolagem interna; cores legíveis em papel também a partir do modo escuro; tabelas com cabeçalho repetido e linhas inteiras; links externos com o endereço.
- Toque: campos com 16 px em `pointer: coarse` (evita o zoom do iOS) e alvo mínimo em checkbox, radio, switch e seleção da Table.
- Modal `.eds-modal-full`: tela cheia sem margem nem raio abaixo de 768 px, cabeçalho e rodapé fixos e corpo rolável; a partir de 768 px volta a margem e o raio do diálogo.
- Select, Combobox e MultiSelect em somente leitura (`aria-readonly="true"`): fundo do Input readonly, sem hover, seta atenuada.
- Seleção da Table: o checkbox dentro de `<label class="eds-check">` faz da célula inteira o alvo (mínimo `--eds-target-min` em ponteiro grosso), sem mudar a largura da coluna; o checkbox direto continua aceito.
- Estado `:active` discreto (só tokens) em Navbar, Breadcrumb, opção do Combobox, dia do calendário, linha da Tree e ordenação da Table; tamanhos `-sm`/`-lg` de Textarea, Radio, Switch e Badge documentados.

**@efds-ui/behavior**

- Eventos no padrão `eds:<componente>-<ação>`: `eds:table-sort`, `eds:table-select-change` e `eds:alert-dismiss` (antes sem o prefixo do componente, sem camada de compatibilidade); novos `eds:modal-close`, `eds:drawer-open`, `eds:drawer-close`, `eds:dropdown-open` e `eds:dropdown-close`. `eds:modal-open` sai também quando o diálogo é aberto por `showModal()` no código (`detail.trigger = null`); os de fechamento saem por qualquer caminho, com `detail.returnValue`.
- `configure({ locale })` (padrão `pt-BR`) e `resetLocale()`: collator da Table, nomes de mês e dia do calendário e exportador (ordem da data, separadores, formato de data do XLSX e `/Lang` do PDF); `ExportOptions.locale`. `Messages.dateLocale` removida.
- `readonly` em Combobox, MultiSelect, DatePicker e DateRangePicker: não abrem a lista nem mudam o valor (também por colagem); `aria-readonly`.
- Desempenho: auto-init com um seletor combinado por nó adicionado, e na remoção só os elementos ligados dentro dos nós removidos; Table com texto normalizado por linha em cache no filtro, cada valor interpretado uma vez e reinserção numa só operação na ordenação; Combobox com rótulos normalizados em cache, espera de 80 ms acima de 200 opções e reposicionamento no máximo uma vez por quadro; Tree com renumeração e JSON uma vez por lote e itens visíveis em cache; PageLoader sem criar objetos em chamadas excluídas. Tetos práticos documentados (Table ~1.000 linhas, Tree ~2.000 nós, Combobox local ~500 opções).
- Novo `dist/eds-behavior-core.js`: o mesmo `window.EDS` sem o exportador e sem a máscara (~41 kB com gzip, contra ~54 kB do `eds-behavior.js` completo, medidos após a onda B).
- Subentradas `@efds-ui/behavior/export/{csv,json,xlsx,pdf}` (`exportFile(dados, opções)`) para carregar um formato sob demanda; `@efds-ui/behavior/export` continua igual.

**@efds-ui/react**

- Textos internos: todos os componentes usam a prop `texts` (objeto parcial, padrões em pt-BR); saem `severityLabel(s)`, `closeLabel`, `labels`, `messages`, `formatLabels`, `skipLinkLabel`, `collapseLabel` e as props soltas de mensagem do Combobox, MultiSelect e PageLoaderProvider.
- `LocaleProvider` / `useLocale()` definem o idioma do `Intl` (DatePicker, DateRangePicker, TableExport); a prop `locale` do componente vence o provider.
- Table: ordenação controlada (`sort`, `onSortChange`, `TableHeaderCell sortKey`, anúncio no status), utilitários `sortTableData` e `filterTableData` e o hook `useTableFilter`, com as mesmas regras do behavior (`core/data.ts`). Coluna de seleção com `<label class="eds-check">` ampliando o alvo.
- `ConfirmButton` (equivalente do `data-eds-confirm`, exige `DialogProvider`); `readOnly` em Select, Combobox, MultiSelect e DateRangePicker; `size` em Textarea, Checkbox, Radio, Switch e Badge; Modal `size="full"`.
- Publicado com um arquivo por módulo (`preserveModules`) para tree-shaking real; `dist/index.js` só reexporta.
- `TableExport` carrega o gerador de cada formato sob demanda (`import()` no clique; hover e foco pré-carregam).

**Revisão de UX da onda A**

- `<select aria-readonly="true">` em HTML puro passa a ser de fato somente leitura (`initSelectReadonly` no behavior: a lista não abre e a escolha não muda; o campo segue focável e vai no envio).
- Impressão: botões sólidos, caixas marcadas, chaves ligadas e o dia escolhido do calendário imprimem o fundo (`print-color-adjust: exact`), sem rótulo branco sobre papel branco.
- Documentação: página Ícones com nome acessível nos botões de copiar ("React: copiar importação de X") e duas colunas a 320 px.

### Lista de melhorias, onda B (componentes de tela)

**@efds-ui/core**

- Accordion (`<details>` nativo, grupo exclusivo por `name`, variante `-flush`, item desabilitado por `aria-disabled`).
- Tooltip e Popover (`popover` nativo, posicionados pelo JS via `--_tooltip-x/-y` e `--_popover-x/-y` com `data-placement`; ponte para o ponteiro passar ao tooltip).
- Stepper (marcadores numerados por CSS counter, check e "!" por estado, vertical, etapa clicável, resumo "Etapa N de M" em contêiner estreito).
- Stat e StatGrid (indicadores com tendência e tom independentes, estado carregando com Skeleton; usar com `.eds-card`).
- Barra de filtros com `.eds-chip` (contêiner, "Mais filtros" em `<details>` que fica sempre aberto em contêiner largo onde há `::details-content`).
- Page, PageHeader, toolbar, body e footer (`.eds-page`, ações descem abaixo de 40rem, cabeçalho opcionalmente fixo).
- Table carregando (`aria-busy`, `.eds-table-loading`, `.eds-table-overlay`).
- O `:active` do item de Dropdown e da ordenação da Table não usa mais ícone muted sobre o fundo pressionado (ficava abaixo de 3:1 no escuro). Sem tokens novos.
- `[hidden]` passa a vencer o `display` dos componentes (regra na camada `eds.utilities`); antes um `<button class="eds-button" hidden>` continuava visível.

**@efds-ui/behavior**

- Novos comportamentos no `init` e nos dois IIFE: Tooltip (`data-eds-tooltip`, WCAG 1.4.13: hover com atraso de 300 ms, foco, Esc dispensa sem fechar o diálogo em volta, pairável), Popover (`data-eds-popover`: posição, `aria-expanded`, foco de volta ao gatilho, `eds:popover-open` e `eds:popover-close`), Wizard (`form[data-eds-wizard]`: validação por painel, foco no título da etapa, anúncio "Etapa 2 de 4: Endereço.", atualiza o `.eds-stepper`, `eds:wizard-beforechange` cancelável e `eds:wizard-change`), Barra de filtros (`form[data-eds-filter-bar]`: chips dos campos aplicados, remover, limpar de verdade, contador de "Mais filtros", `eds:filter-change`) e Accordion (item `aria-disabled` não alterna).
- Select somente leitura no toque também bloqueia `pointerdown` e `touchend`.
- Subcaminho `@efds-ui/behavior/balloon` (posicionamento de Tooltip e Popover, usado pelo React). Textos novos em `configure({ messages })`: `wizard*` e `filter*`.

**@efds-ui/react**

- Novos componentes: `Accordion` e `AccordionItem`, `Tooltip`, `Popover`, `Stepper`, `Wizard`, `Stat` e `StatGrid`, `FilterBar`, `Page`, `PageHeader`, `PageToolbar`, `PageBody`, `PageFooter`. Tooltip e Popover usam o mesmo código do behavior.
- `Table` ganha `loading` (`aria-busy` e anúncio `texts.loading`), `loadingOverlay` e `TableLoadingRows`.

**Documentação e playground**

- Páginas Accordion, Tooltip, Popover, Stepper e Wizard, Indicador (Stat), Barra de filtros, Cabeçalho de página, Máscara de entrada, Exportação de tabelas, Referência de eventos e Acessibilidade; Table com exemplos de carregamento e "Excluir linha + Desfazer" (Toast `action`).
- Telas de referência: Listagem com `FilterBar`, Dashboard com `StatGrid`, as três com `PageHeader`.

**Revisão de UX da onda B**

- Tooltip: só aparece com foco visível (clique e toque não o prendem) e fica dentro da viewport no eixo transversal (`--_tooltip-dx/-dy`).
- Stepper em contêiner estreito: o marcador da etapa atual mostra o número certo (os itens ocultos seguem contando, fora do foco e da árvore).
- Popover com `role="dialog"` (não modal), para o `aria-labelledby` valer.
- Wizard alinha Avançar e Concluir ao fim com o utilitário novo `.eds-push-end`.
- Página Acessibilidade: cabeçalho fixo exige `scroll-padding-block-start` do app (o core só reserva espaço para toasts).
- Wizard (behavior e React): campos inválidos ao avançar ou concluir mostram erro persistente e associado (`aria-invalid`, `p.eds-error` por `aria-describedby`, mensagem nativa ou `data-eds-error`); foco no primeiro inválido; o erro some ao corrigir; sem balão nativo (WCAG 3.3.1/3.3.3).
- `StatGrid` anuncia o carregamento num único `role="status"` (`texts.loading`, `texts.loaded`); o `Stat` isolado mantém o próprio.
- Table `loadingOverlay`: a sobreposição cobre toda a área rolável, a tabela fica `inert` enquanto carrega e o foco volta ao sair; classe nova `.eds-table-overlay-box` (centraliza o Spinner na área visível). No HTML puro, ponha `inert` na `<table>`.
- Playground: o filtro de Situação da Listagem volta a ser de seleção múltipla, com um chip por valor.

### Lista de melhorias, onda C (campos, feedback e comportamentos de página)

**@efds-ui/core**

- InputGroup (prefixo/sufixo de texto e botões encaixados, foco e erro no grupo, carregando com Spinner), NumberInput (`.eds-number`, botões − e +), medidor de força e regras de senha (`.eds-password-strength`, `.eds-password-rules`), OTP (`.eds-otp` com células ou `.eds-otp-single`), Lookup (código + busca + descrição).
- Progress (`progress.eds-progress` nativo estilizado, indeterminado com listras fixas em reduced-motion, sm/md e `data-tone`), ErrorState (`.eds-empty-error`), Copy (`data-copied`) e Secret, Timeline (marcador com tom, compacta e agrupada por dia), Notificações (sino com contagem e lista no Popover, não lida por texto + ponto) e `.eds-session-countdown`.
- Utilitários de texto `.eds-text-mono` e `.eds-text-tabular`.

**@efds-ui/behavior (página e feedback)**

- Copiar: `data-eds-copy` / `data-eds-copy-text` (Clipboard API com reserva `execCommand`), rótulo "Copiado" por 2 s, anúncio, eventos `eds:copy` e `eds:copy-fail`; `EDS.copyText`.
- Notificações (sino sobre o Popover): leitura individual e "Marcar todas como lidas", contagem no nome do botão, eventos `eds:notifications-read` e `eds:notifications-read-all`.
- Alterações não salvas: `form[data-eds-dirty-guard]` com `beforeunload`, confirmação ao sair por link (inclui rotas por hash), `eds:dirty-change`, `eds:dirty-reset` e `EDS.markClean`.
- Sessão por inatividade: `EDS.session()` ou `data-eds-session-timeout`; aviso em `alertdialog` com contagem acessível (anúncio por minuto e aos 10 s; WCAG 2.2.1 e 2.2.6), sincronização entre abas, sem rede salvo `keepAliveUrl`; eventos `eds:session-extend` e `eds:session-expire`.
- Campos condicionais: `data-eds-show-if` / `data-eds-require-if` (`=`, `!=`, presença, `!campo`, `a|b`), oculto com `hidden` e campos `disabled`, compatível com CSP; `eds:conditional-change`.
- Tema por cor da organização: `@efds-ui/behavior/theme` (`createTheme`, `applyTheme`, `contrastRatio`) gera a escala de acento em OKLCH com contraste AA garantido nos dois modos; `data-eds-theme-color` para demonstração (só no pacote completo).

**@efds-ui/react (página e feedback)**

- `Progress`, `ErrorState`, `CopyButton` (e `copyToClipboard`), `SecretField`, `Timeline` (com `groups`), `NotificationBell`, `SessionTimeout` / `useSessionTimeout` e `useUnsavedChanges`; campos condicionais por estado (padrão documentado, sem API nova).

**@efds-ui/behavior (campos)**

- Senha (`data-eds-password`): mostrar/ocultar com `aria-pressed`, força 0–4 por heurística local, regras atendidas/pendentes em texto, anúncio no blur ou após pausa; evento `eds:password-strength`.
- Código de verificação (`data-eds-otp`): células com colar e preenchimento por SMS, campo único como reserva sem JS; eventos `eds:otp-change` e `eds:otp-complete`.
- NumberInput (`data-eds-number`): padrão spinbutton (setas, PageUp/PageDown, Home/End, repetição ao segurar), máscara `numero` nas casas decimais; `eds:number-change`.
- Lookup (`data-eds-lookup`): código + descrição + busca em modal, fonte remota ou local; `eds:lookup-change`.
- Máscaras `hora`, `competencia` e `processo` (CNJ), com `data-eds-mask-validate` opcional (faixa e dígito verificador).
- Formatadores (`@efds-ui/behavior/format`, `data-eds-format`): moeda, número, data, data e hora, relativo, CPF, CNPJ, telefone, CEP e `maskCpf` (LGPD).
- CEP (`data-eds-cep`, `data-eds-cep-fill`): `cepUrl` vazio por padrão, sem chamada externa até o autor configurar; estados carregando, não encontrado e falha com tentar de novo; `eds:cep-result`.
- Subentrada `@efds-ui/behavior/fields` (regras puras compartilhadas com o React). Tamanhos do IIFE após a onda C: `eds-behavior.js` ~221 kB (72 kB gzip), `eds-behavior-core.js` ~177 kB (56 kB gzip; sem CEP, formatadores, exportação e tema).

**@efds-ui/react (campos)**

- `PasswordInput`, `OtpInput`, `InputGroup`, `NumberInput`, `Lookup` (nunca chama a rede sozinho) e `useCep`.
- `Input`: máscaras `hora`, `competencia` e `processo`; `maskValidate` e `maskInvalidMessage`.
- Formatadores reexportados (`formatCurrency`, `formatDate`, `formatRelative`, `formatCpf`, `maskCpf`, `parseNumber`, …).

**Revisão de UX da onda C**

- Alterações não salvas: funcionava mal com máscara no formulário (o estado inicial era lido antes de a máscara reformatar); a confirmação de saída passa a `danger`, com foco inicial em "Continuar editando".
- Lookup: resultados cabem a 320 px (`.eds-lookup-results`) e o travessão do estado vazio não é mais lido.
- NumberInput e campos condicionais devolvem o foco quando um botão se desabilita ou um bloco some.
- `.eds-input-group` recorta os cantos (`overflow: clip`); o "Tentar de novo" do CEP fica junto da mensagem; o OTP de exemplo liga a ajuda ao grupo.
- Tema por cor: relatório segue o modo claro/escuro, deixa de ser região viva, diz "ajustada" (não "escurecida") e checa o acento sobre o cinza 800 do escuro.
- Documentação: o botão Copiar dos exemplos voltou a achar o alvo; tamanhos do IIFE atualizados (`eds-behavior.js` ~222 kB / 72 kB gzip, `eds-behavior-core.js` ~178 kB / 56 kB gzip).

### Lista de melhorias, onda D (complementos)

**@efds-ui/core**

- Avatar e AvatarGroup (tons `.eds-avatar-tone-1..6` com contraste AA nos 5 temas e 2 modos, mínimo 4,79:1; status com forma além da cor), Tag (`.eds-tag` com `data-tone` e remoção), Divider (horizontal, vertical e com rótulo).
- Paleta de comandos (`.eds-command` sobre o Modal), Agenda mensal (grade que vira lista por dia em contêiner estreito), TimePicker (lista de horários no padrão combobox; `type=time` nativo estilizado), SegmentedControl (rádios nativos), DescriptionList (colunas por contêiner, horizontal, divided, striped) e Banner de sistema (área própria no app shell).
- `.eds-copy` reserva largura mínima para o botão não se deslocar ao virar "Copiado".
- `prefers-contrast: more`: Badge, Tag, Avatar e Banner ganham borda legível (o ajuste de tokens já existia em `base/accessibility.css`).
- Correção: controles dentro de `.eds-card` não perdem mais o `position` próprio (o botão do DatePicker num Card ficava fora do lugar).

**@efds-ui/behavior**

- Paleta de comandos (`data-eds-command`): Ctrl/Cmd+K configurável (`data-eds-command-shortcut`, `off` desliga), padrão APG combobox/listbox, grupos, itens da marcação, JSON ou fonte remota, "Recentes" opcional (só ids em localStorage), `eds:command-select` cancelável. Só no IIFE completo.
- Agenda mensal (`data-eds-agenda`): navegação por mês, "+N mais" com Popover, eventos por JSON ou fonte remota (`{from}`/`{to}`), `eds:agenda-month-change` e `eds:agenda-event-click`. Só no IIFE completo.
- TimePicker (`data-eds-timepicker`): máscara hh:mm própria, lista de horários (`data-eds-time-step`, `-min`, `-max`), valor `HH:MM` em hidden, `eds:time-change`.
- Banner (`data-eds-banner`): fechar com lembrança por id em localStorage (desligável por `data-eds-banner-remember="off"`), `eds:banner-close`.
- Avatar: tom pelo hash do nome quando o autor não define; iniciais por `data-name`; `avatarTone` e `avatarInitials` exportados.
- Notificações: "Marcar todas como lidas" fica `disabled` sem não lidas.
- Idiomas: `defaultMessages` exportado como modelo de tradução; página "Idiomas e textos" lista as chaves. Sem pacotes de idioma prontos (dependem de revisão de falante nativo).
- Tamanhos após a onda D: `eds-behavior.js` ~251 kB (81 kB gzip), `eds-behavior-core.js` ~189 kB (59 kB gzip).

**@efds-ui/react**

- `Avatar`, `AvatarGroup` (`aria-label` obrigatório), `Tag`, `Divider`, `SegmentedControl`, `DescriptionList`, `Banner`, `TimePicker`, `CommandPalette` e `Agenda`; `AppShell` ganha o slot `banner`; `NotificationBell` com "Marcar todas" desabilitado sem não lidas.

**Documentação e playground**

- Páginas dos 9 componentes novos, "Idiomas e textos" e a seção "Contraste aumentado" em Temas e eixos; Badge × Tag × Chip na página Tag.
- Playground: Avatar no cabeçalho, Banner de homologação no topo das três telas e DescriptionList no resumo do formulário.

**Revisão de UX da onda D**

- Agenda: o nome acessível do "+N mais" contém o texto visível (WCAG 2.5.3); o hover dos eventos sublinha o título em vez de escurecer o fundo (contraste ≥ 4,5:1); o "+N mais" da grade escrita pelo servidor passa a ser posicionado; exemplo novo "Grade montada pelo JS".
- TimePicker (behavior e React): o cursor fica no fim ao digitar "9" (vira "09").
- Paleta de comandos anuncia "Carregando…" na busca remota.
- Banner: o foco, ao fechar, pula candidatos que não aceitam foco. NotificationBell (React) só move o foco se "Marcar todas" ficou desabilitado.
- Documentação: filtro de Idiomas anuncia a contagem e tem estado vazio; exemplo de Tag removível devolve o foco; correções de exemplos (link em `li`/`td` pintado pelo site, `name` de rádio repetido no Segmented, lembrança do Banner escondendo o exemplo, ajuda do TimePicker sem `aria-describedby`).

### Imagem

- `@efds-ui/core`: `image.css` (Image com proporções `-1x1 -4x3 -3x2 -16x9 -21x9 -3x4 -4x5`, `-contain`, `-circle`, estados de carregamento e erro com fallback; Figure com legenda e crédito), `gallery.css` (grade de miniaturas e Lightbox) e `cropper.css` (corte de foto).
- `@efds-ui/behavior`: subcaminho `@efds-ui/behavior/image` (`loadImage`, `resizeImage`, `cropImage`, `buildSrcset`, `isImageFile`, `createCropperController`); estado do Image automático; galeria com Lightbox (setas, Home/End, deslizar, foco de volta à miniatura); corte de foto em `input[type=file][data-eds-cropper]` que entrega o arquivo recortado e comprimido no próprio campo (WebP, com JPEG de reserva), com botões de mover como alternativa ao arraste (WCAG 2.5.7).
- `@efds-ui/react`: `Image`, `Figure`, `Gallery`, `ImageCropper`, `ImageCropperDialog` e `AvatarUpload`.

### @efds-ui/editor (novo, edição Básica)

- Editor de conteúdo sobre ProseMirror: parágrafo, títulos 2 a 4, negrito, itálico, sublinhado, tachado, listas, alinhamento, link, desfazer/refazer, limpar formatação, três fontes (sem serifa, com serifa, monoespaçada) e tabela simples; colar do Word com limpeza.
- HTML por `textarea[data-eds-editor]` (script `eds-editor.js`, que convive com o `window.EDS` do behavior em qualquer ordem) e React em `@efds-ui/editor/react`. Saída sem `style=`; `sanitizeHtml` no navegador (o servidor deve sanitizar também).
- `@efds-ui/core`: `editor.css`, `prose.css` (tipografia do conteúdo dentro e fora do editor) e o token `--eds-font-family-serif`.
- Barra no padrão APG Toolbar (Alt+F10, Esc), `required` com erro visível, somente leitura focável, cabeçalho de tabela com `scope="col"`.
