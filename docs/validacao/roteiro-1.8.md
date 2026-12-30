# Roteiro de leitor de tela e toque (1.8)

Objetivo: conferir com **leitor de tela** e **toque real** os 16 componentes que ainda têm o selo experimental, mais o que entrou na 1.8. Substitui o [`roteiro-1.2.md`](roteiro-1.2.md), que nunca teve resultado registrado.

São seis sessões independentes, de 20 a 25 minutos. Dá para fazer uma por dia e parar quando quiser. O texto entre aspas em "deve falar" foi obtido no Chrome, percorrendo o site pelo teclado: é o que o componente entrega ao leitor de tela. **Falta saber o que o leitor de tela faz com isso**, e só você consegue ouvir.

Use somente os dados fictícios do site. Não digite dados reais nem envie arquivos pessoais.

| Sessão | Tempo   | O que cobre                                             | Precisa de    |
| ------ | ------- | ------------------------------------------------------- | ------------- |
| 1      | ~25 min | Ligar o NVDA, menu lateral, paleta de comandos e lookup | NVDA, Firefox |
| 2      | ~25 min | DataGrid e Table avançada                               | NVDA, Firefox |
| 3      | ~20 min | Kanban, arrastar e soltar, árvore, gerenciador          | NVDA, Firefox |
| 4      | ~25 min | Editor, Dropdown em modo menu e período de datas        | NVDA, Firefox |
| 5      | ~20 min | Gráficos, agenda, imagens e visualizador de arquivos    | NVDA, Firefox |
| 6      | ~20 min | Toque no celular                                        | Celular       |

Depois, repita no Chrome só o que falhou no Firefox. Mac ou iPhone com VoiceOver é um extra: escolha qualquer sessão.

## Preparação (uma vez)

1. Instale o NVDA pelo site oficial (nvaccess.org). É gratuito.
2. Ligue com Ctrl+Alt+N. Desligue com Insert+Q.
3. Abra o **Visualizador de fala**: Insert+N > Ferramentas > Visualizador de fala. Ele mostra por escrito tudo o que é falado; dá para copiar daí.
4. Abra https://efds-ui.com.br no **Firefox**. É a 1.8.1 que está sendo testada: ela já corrige cinco defeitos encontrados ao preparar este roteiro.

| Tecla         | O que faz                                                                         |
| ------------- | --------------------------------------------------------------------------------- |
| Ctrl          | Cala a fala                                                                       |
| Insert+Espaço | Troca entre ler a página (setas leem) e usar o componente (setas vão ao controle) |
| Insert+Tab    | Repete o elemento em foco                                                         |
| H             | Vai ao próximo título (lendo a página): bom para achar o exemplo                  |

Ao chegar num componente que usa setas, o NVDA deve trocar de modo sozinho. Se as setas lerem a página em vez de andar no componente, **anote** e aperte Insert+Espaço para seguir.

## Como responder

Não precisa preencher este arquivo. Mande no chat só o que saiu diferente, com o número do item, por exemplo:

> 2.4: não falou nada ao ordenar. 3.1: falou duas vezes "Posição 2 de 2".

O que não for citado conta como certo. Vale como falha: silêncio, fala repetida, fala atrasada, nome errado, foco perdido ou seta que não obedece. Diferença de palavra não é falha.

Cada exemplo do site tem as abas HTML e React. Use a aba indicada; sem indicação, use HTML.

## Sessão 1: menu lateral, paleta e lookup

### Menu lateral: `/componentes/sidebar`, exemplo "Grupos e seletor de módulo"

- **1.1** Tab até o seletor. Deve falar "Módulo: Pessoal", botão, recolhido.
- **1.2** Enter e Tab. Deve entrar em "Pessoal, Folha e cadastro funcional", dizer que é o item atual e citar o grupo "Pessoas". No terceiro item, deve citar "Finanças".
- **1.3** Esc. A lista fecha e o foco volta ao seletor.
- **1.4** Tab até "Folha". Deve falar expandido; Enter recolhe e fala recolhido. Em "Avisos", deve falar "4 não lidos".

### Paleta de comandos: `/componentes/command`, exemplo "Com itens locais"

- **1.5** Ctrl+K. Deve falar "Buscar páginas e ações" e o primeiro item ("Pedidos").
- **1.6** Digite `re` e espere. Deve falar "1 resultado disponível.". Seta para baixo fala "Relatórios, Indicadores do mês".
- **1.7** Digite `zzz`. Deve falar que não há resultado. Esc fecha e volta ao botão.

### Lookup: `/componentes/lookup`, exemplo "Cliente, com autocompletar e busca em modal"

- **1.8** No campo Cliente, digite `an` e espere. Deve falar "2 resultados disponíveis.". Seta para baixo fala "11, Boreal Serviços".
- **1.9** Enter. Deve falar "Boreal Serviços", uma vez só.
- **1.10** Tab até "Buscar cliente" e Enter. Deve falar o título do diálogo, o campo "Buscar" e "5 resultados disponíveis.". Esc volta ao botão.

### Menu só com ícones: `/componentes/sidebar`, mesmo exemplo

- **1.11** Tab até "Menu lateral" e Enter. O menu fica só com ícones; deve falar recolhido.
- **1.12** Shift+Tab até "Folha". Deve falar "Folha", recolhido, mesmo sem o texto na tela.
- **1.13** Enter. O painel abre ao lado e deve falar expandido. Tab entra em "Cálculo mensal", dizendo que é a página atual.
- **1.14** Esc. O painel fecha e o foco volta a "Folha".

### Paleta com busca no servidor: `/componentes/command`, exemplo "Fonte remota", aba **React**

- **1.15** Abra "Busca global" e digite `p`. Deve falar "Digite pelo menos 2 caracteres para buscar.".
- **1.16** Complete `pedido`. Deve falar "Buscando…" e depois "2 resultados disponíveis.". Seta para baixo fala "Pedido PED-0002".
- **1.17** Acrescente `zzz`. Deve falar "Nenhum resultado.".

### Menu por cima do conteúdo (só depois de publicada a versão com esse recurso)

- **1.18** Abra `/demos/painel/html/` numa janela estreita, com o menu só em ícones. Tab até "Menu lateral" e Enter: deve falar expandido, e o foco fica no botão.
- **1.19** Shift+Tab percorre os itens do menu sem sair para a página. Esc fecha, fala recolhido e o foco continua no botão.

## Sessão 2: DataGrid e Table avançada

### DataGrid: `/componentes/datagrid`, aba **React**

- **2.1** "10.000 linhas": Tab até a grade. Deve falar o nome "Pedidos (10.000 linhas)", tabela ou grade, e a linha e a coluna.
- **2.2** Setas para os lados e para baixo. Deve falar o valor da célula e o nome da coluna, sem ler a linha toda.
- **2.3** Seta para cima até o cabeçalho e para o lado até "Cliente".
- **2.4** Enter. Deve falar "Ordenado por Cliente, crescente.".
- **2.5** Alt+seta para baixo. O filtro abre em "Operador". Esc volta ao cabeçalho.
- **2.6** Numa célula, Shift+Espaço e depois Shift+seta para baixo duas vezes. Deve falar "1 selecionada.", "2 selecionadas.", "3 selecionadas.".
- **2.7** Ctrl+C. Deve falar "3 linhas copiadas.".
- **2.8** "Agrupamento e totais": na primeira linha, Enter. Deve falar "Grupo Situação: Aberto, fechado.". Enter de novo fala "aberto. 500 linhas.".
- **2.9** "Edição por linha": vá à coluna Cliente e aperte F2. Deve falar "Editar Cliente" e "Enter salva, Esc cancela.". Enter fala "Salvando…" e "PED-00001 atualizado.".
- **2.10** "Linha nova": ative "Nova linha" e aperte Enter sem preencher. Deve falar "Informe o cliente." e continuar no campo. Esc fala "Inclusão cancelada.".

### Table avançada: `/componentes/table-avancada`

- **2.11** "Ordenar por mais de uma coluna": Enter em "Código" e Shift+Enter em "Cliente". Deve falar "Ordenado por Código, crescente, depois Cliente, crescente.".
- **2.12** "Colunas fixas, largura, ordem e visibilidade": botão "Colunas", Enter, Tab e Espaço em "Contrato". Deve falar "Coluna Contrato oculta. 6 de 7 colunas visíveis.".
- **2.13** "Editar na célula": Enter num valor de Total. Deve falar "Total de PED-0001" e "Enter confirma, Esc cancela.".
- **2.14** "Juntar valores iguais": Ctrl+Alt+setas dentro da tabela. Deve repetir o valor do grupo em cada linha que ele cobre, sem parar em célula vazia.

## Sessão 3: arrastar pelo teclado, árvore e arquivos

### Kanban: `/componentes/kanban`, exemplo "Quadro com limite que só avisa"

- **3.1** Tab até "Mover Revisar contrato" e Espaço. Deve falar "Revisar contrato pego. Posição 1 de 2 em A fazer." e a instrução das setas.
- **3.2** Seta para a direita. Deve falar "Movido para Em andamento, posição 1 de 3.".
- **3.3** Espaço. Deve falar "solto em Em andamento" e "limite excedido, 3 de 2 cartões.".
- **3.4** Na aba **React**, repita 3.1 a 3.3. As duas frases do 3.3 saem de lugares diferentes: confira se as **duas** são faladas.
- **3.5** Botão "Mover para…" de um cartão: escolha uma coluna. O cartão muda e o foco não se perde.

### Arrastar e soltar: `/componentes/sortable`, exemplo "Com pegador (handle)"

- **3.6** Espaço, seta para baixo e Esc. Deve falar "pego", "Posição 2 de 4." e "Movimento cancelado.".

### Árvore: `/componentes/tree`, exemplo "Árvore editável"

- **3.7** Tab até a árvore. Deve falar "Produtos", expandido, nível 1. Só o nome, sem "Ações de Produtos".
- **3.8** Seta para a direita entra em "Papelaria", nível 2.
- **3.9** Em "Canetas", F2, apague o texto e Enter. Deve falar "O nome não pode ficar vazio. Mantido: Canetas.".
- **3.10** Alt+seta para baixo. Deve falar "Canetas: nível 3, posição 2 de 2, dentro de Papelaria.".
- **3.11** Delete e, em seguida, Ctrl+Z. Deve falar "Item excluído: Canetas." e "Item restaurado: Canetas.".

### Gerenciador de arquivos: `/componentes/files`, exemplo "Gerenciador completo"

- **3.12** Setas na lista e Enter em "Contratos". O foco vai ao título "Contratos" e deve falar "Pasta Contratos: 3 itens.". Backspace volta.
- **3.13** Ctrl+A num arquivo. Deve falar "6 selecionados". Esc fala "Nenhum selecionado".
- **3.14** Delete num arquivo. Deve falar "Movido para a lixeira", **uma vez só**, e o foco vai para o item vizinho. Ctrl+Z fala "1 item restaurado.".
- **3.15** Shift+F10 num arquivo. Abre o menu em "Abrir"; Esc volta ao arquivo.

## Sessão 4: editor, menu e datas

### Editor: `/componentes/editor`, exemplo "Editor completo"

- **4.1** Tab até o texto. Deve falar "Conteúdo da página", edição, várias linhas. Setas leem o texto; ao entrar na tabela, deve falar a linha e a coluna.
- **4.2** Alt+F10. Vai à barra em "Desfazer"; setas andam entre os botões; Esc volta ao texto.
- **4.3** Selecione uma palavra e aperte Ctrl+B. Anote se você percebe, pela fala, que ficou em negrito. Na barra, o botão deve falar pressionado.
- **4.4** Botão "Inserir", Enter e setas. Deve falar menu e cada item ("Imagem…", "Mídia incorporada…").
- **4.5** Ctrl+F, digite `trimestre` e Enter. Deve falar "1 resultado." e "Resultado 1 de 1.".
- **4.6** Botão "Tela cheia". Deve falar "Tela cheia. Esc para sair.". Tab não pode chegar ao menu do site por trás. Esc sai.
- **4.7** Copie um texto do Word com título, lista e tabela e cole. O NVDA deve ler os três como título, lista e tabela.

### Dropdown: `/componentes/dropdown`, exemplo "Modo menu"

- **4.8** Enter no botão. Deve falar menu e o primeiro item com a posição. Setas dão a volta; a primeira letra leva ao item; Esc volta ao botão.
- **4.9** Item de marcar: Espaço fala marcado ou não marcado e o menu continua aberto.

### Período de datas: `/componentes/date-range-picker`, exemplo "Básico"

- **4.10** Abra o calendário. Deve falar diálogo, o mês e um dia. Setas falam a data e passam de um mês para o outro.
- **4.11** Enter em dois dias. Deve falar o início, pedir a data final e, no segundo, falar o período.

## Sessão 5: gráficos, agenda, imagens e visualizador

### Gráficos: `/componentes/graficos`

- **5.1** "Barras": Tab até o gráfico. Deve falar "Receita e despesa por trimestre. Gráfico." e a instrução. Setas falam "1º tri, Receita: R$ 182.000.".
- **5.2** Tab e Enter em "Ver dados em tabela". Dá para ler a tabela com Ctrl+Alt+setas, com os cabeçalhos.
- **5.3** "Mapa do Brasil": seta para baixo. Deve falar "Distrito Federal: 92,7, Total 2.610." e depois "São Paulo".
- **5.4** Anote se a instrução ("Use as setas…") cansa por ser repetida em todo gráfico.

### Agenda: `/componentes/agenda`, exemplo "Grade montada pelo JS"

- **5.5** Enter em "Próximo mês". Deve falar "Abril de 2026".
- **5.6** No exemplo "Mês com eventos", Enter no botão de mais eventos do dia 18. Deve falar o dia e a lista; Esc volta ao botão.

### Galeria: `/componentes/gallery`, exemplo "Galeria com legendas"

- **5.7** Enter na primeira imagem. Deve falar "1 de 4. Fundação concluída". Seta para a direita fala "2 de 4. Estrutura em andamento".
- **5.8** Tecla +. Deve falar "Zoom de 150%". Esc fecha e o foco volta à segunda miniatura.

### Carrossel, comparação e corte

- **5.9** `/componentes/carousel`, "Carrossel básico": na faixa, seta para a direita. Deve falar "Slide 2 de 5" e dá para ler o conteúdo do item.
- **5.10** "Avanço automático": enquanto passa sozinho, **nada** é falado. "Pausar avanço automático" vira "Retomar".
- **5.11** `/componentes/image-compare`: setas no controle. Deve falar "Antes 51%, depois 49%".
- **5.12** `/componentes/image-cropper`: escolha uma imagem que não seja pessoal. Deve falar o diálogo e "Área de corte" com a instrução; + fala o zoom; R fala "Girada 90 graus".

### Visualizador: `/componentes/file-viewer`, exemplo "Anexos do processo"

- **5.13** Enter em "Relatório (PDF)". Deve falar "Arquivo 1 de 6: Relatório de vistoria.pdf.". Dá para entrar no PDF e ler?
- **5.14** Seta para a direita, com o foco em Fechar. Deve falar "Arquivo 2 de 6: Foto da obra.jpg.". Esc volta ao link.

## Sessão 6: toque no celular

Abra https://efds-ui.com.br no celular, sem leitor de tela (menos nos dois últimos itens).

- **6.1** Kanban: arraste um cartão pelo pegador até outra coluna. Depois faça o mesmo por "Mover para…".
- **6.2** Arrastar e soltar, "Lista simples (sem pegador)": role a página com o dedo sobre a lista sem pegar nada; segure um item por meio segundo e arraste.
- **6.3** DataGrid: role para os lados e para baixo; toque numa célula para marcá-la e de novo para editar.
- **6.4** Editor: a barra ocupa uma linha, "Mais opções" abre o resto e o teclado não cobre o que você digita.
- **6.5** Tabela larga ("Exibir o conteúdo salvo", no editor): só a tabela rola para os lados, a página não.
- **6.6** Gráficos: toque numa barra. A dica aparece e continua depois de tirar o dedo. No mapa, toque num estado da lista.
- **6.7** Galeria: deslize para trocar, pinça para ampliar, e use os botões para o mesmo.
- **6.8** Carrossel e comparação de imagens: deslize sem que a página role junto.
- **6.9** Visualizador com PDF: aparecem "Abrir" e "Baixar", e os dois funcionam.
- **6.10** Menu lateral: abre, a lista rola, e tocar fora fecha.
- **6.11** Com o leitor de tela do celular (TalkBack ou VoiceOver) ligado, em `/componentes/modal`: "Abrir navegação" abre o menu e o leitor vai para a página atual; deslizar não sai do menu; "Fechar menu" devolve ao botão.
- **6.12** Ainda com o leitor: escolha outra página no menu. A leitura deve começar no conteúdo da página nova, e não no topo do site.

## Depois das sessões

- As falhas viram correções com teste automatizado.
- Componente sem falha pode perder o selo experimental, se a API também estiver revisada.
- O resultado vai para a página Acessibilidade, numa tabela por componente com data, navegador, leitor de tela e versão testada.
