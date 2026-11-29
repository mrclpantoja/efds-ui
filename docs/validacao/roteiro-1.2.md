# Roteiro de validação manual dos componentes da 1.1 e da 1.2

Objetivo: conferir com **leitor de tela** e em **toque real** o que os testes automatizados (Playwright em Chromium, Firefox e WebKit, mais axe-core) não alcançam, nos componentes novos das versões 1.1 e 1.2. Tempo estimado: cerca de 2 h, em quatro sessões curtas.

Use **somente os dados fictícios** do site. Não digite dados reais em nenhum campo nem envie arquivos pessoais ao gerenciador.

## Como usar

- Marque `[x] ok` ou `[x] falhou` em cada item. Em falha, copie o modelo do fim da página e preencha.
- Na fala, o "esperado" é aproximado: importa a informação (nome, papel, estado), não a palavra exata.
- Anote também quando o anúncio sair duplicado, ausente ou atrasado, mesmo que o resultado pareça aceitável.
- Site: https://efds-ui.com.br (versão publicada) ou `pnpm docs:dev` (http://127.0.0.1:5199).

| Sessão | Tempo   | O que fazer                                                        | Precisa de                  |
| ------ | ------- | ------------------------------------------------------------------ | --------------------------- |
| 1      | ~15 min | Preparação do NVDA (seção 1)                                       | NVDA                        |
| 2      | ~45 min | Seções 2.1 a 2.3 com NVDA + Firefox (Dropdown, calendário, editor) | NVDA, Firefox               |
| 3      | ~30 min | Seções 2.4 e 2.5 com NVDA + Firefox (visualizador e gerenciador)   | NVDA, Firefox               |
| 4      | ~30 min | Seção 3: toque real no celular                                     | Celular na mesma rede Wi-Fi |

Depois, repita em Chrome ou Edge só o que falhou no Firefox. Se houver Mac ou iPhone, a seção 4 (VoiceOver) é opcional.

## 1. Preparação do NVDA

- [ ] Instale o NVDA pelo site oficial (nvaccess.org), versão estável. É gratuito.
- [ ] Atalhos que bastam: **Ctrl** cala a fala; **Insert+Espaço** alterna entre modo de navegação (ler a página) e modo de foco (digitar e usar setas no componente); **Insert+Q** fecha o NVDA.
- [ ] Nos componentes com setas (menu, calendário, editor, lista de arquivos), o NVDA entra no modo de foco sozinho ao chegar neles. Se as setas leem a página em vez de mover dentro do componente, aperte Insert+Espaço e anote.
- [ ] Em Preferências > Configurações > Fala, deixe a velocidade num ritmo confortável.

## 2. NVDA + Firefox

### 2.1 Dropdown em modo menu (`/componentes/dropdown`, exemplo "Modo menu")

- [ ] Tab até o gatilho: fala o nome, "botão", "menu" e "recolhido".
- [ ] Enter abre: o foco vai ao primeiro item; fala o item e a posição ("1 de 5").
- [ ] Seta para baixo no gatilho fechado abre no primeiro item; seta para cima, no último.
- [ ] Setas percorrem os itens e dão a volta no fim e no começo; Home e End vão às pontas.
- [ ] Digitar a primeira letra de um item leva até ele.
- [ ] Item desabilitado: é alcançado e falado como "indisponível".
- [ ] Item de marcar (checkbox ou rádio): Enter ou Espaço muda o estado, o menu **continua aberto** e a fala diz "marcado"/"desmarcado".
- [ ] Esc fecha e o foco volta ao gatilho ("recolhido"). Tab fecha e segue para o próximo elemento da página.
- [ ] No exemplo sem modo menu (disclosure), Tab percorre os itens como botões: nada de "menu".

### 2.2 DateRangePicker com dois meses (`/componentes/date-range-picker`, com a janela a 768 px ou mais)

- [ ] O botão do calendário fala o nome e o período atual.
- [ ] Ao abrir, fala "diálogo" e o mês; o foco está num dia.
- [ ] Setas atravessam do último dia do primeiro mês para o segundo mês (e de volta) sem sair da grade, e a fala acompanha a data.
- [ ] PageUp/PageDown avançam os dois meses juntos e a fala diz o novo mês.
- [ ] Enter no primeiro dia: fala "Início: …. Escolha a data final.". Enter no segundo: fecha e fala "Período: … a …".
- [ ] Dias do período falam "selecionado"; o início e o fim falam "início do período"/"fim do período".
- [ ] Tab dentro do diálogo segue a ordem visual: botões de mês, grade, ações. O foco não fica preso.
- [ ] Esc fecha e devolve o foco ao botão.
- [ ] Com a janela estreita (menos de 768 px), mostra um mês só e tudo acima continua valendo.

### 2.3 Editor completo (`/componentes/editor`, exemplo "Edição Completa")

- [ ] Tab até o editor: fala o rótulo e "edição, várias linhas".
- [ ] Alt+F10 leva à barra; fala "barra de ferramentas". Setas andam entre os controles, Esc volta ao texto.
- [ ] Negrito e itálico: depois de Ctrl+B, o botão da barra fala "pressionado".
- [ ] Menu **Inserir**: abre como menu; setas, Home, End e Esc funcionam como no 2.1.
- [ ] Inserir > Imagem: o diálogo fala o título; o texto alternativo é obrigatório (sem ele, o erro aparece e é falado) ou se marca "decorativa".
- [ ] Ctrl+F abre a busca: fala o campo; o número de resultados é anunciado ("3 de 7" ou parecido).
- [ ] Ctrl+H abre busca e troca; "Trocar todos" anuncia quantos trocou.
- [ ] Tabela: Inserir pelo menu Tabela anuncia "tabela inserida"; Tab anda entre as células; na última, sai do editor.
- [ ] Tela cheia: o botão fala "pressionado"; com o NVDA, **não** dá para chegar ao menu do site por trás (o resto da página fica inerte). Esc sai e o foco volta ao botão.
- [ ] Contador de palavras: fica legível na barra de status sem ser falado a cada tecla.
- [ ] Código-fonte (HTML) e Markdown: a troca de modo é anunciada e o texto pode ser lido.

### 2.4 Visualizador de arquivos (`/componentes/file-viewer`)

- [ ] Abrir um arquivo: fala "diálogo", o nome do arquivo e a posição ("2 de 5").
- [ ] O foco inicial está no botão Fechar.
- [ ] ← e → trocam de arquivo e a fala diz o novo nome; nas pontas não volta ao início.
- [ ] Imagem: + e − ampliam e reduzem; 0 ajusta; R gira; a mudança de zoom é anunciada.
- [ ] PDF: aparece dentro do visualizador (leitor do próprio navegador). Com o NVDA, dá para entrar no PDF e ler o texto. **Anote se o PDF não aparecer** (pendência da 1.1: política `frame-ancestors 'self'`).
- [ ] Vídeo ou áudio: as setas controlam o player, não trocam de arquivo; Anterior/Próximo ficam nos botões.
- [ ] Esc fecha e o foco volta ao link que abriu.

### 2.5 Gerenciador de arquivos (`/componentes/files`)

- [ ] A lista é lida como tabela, com cabeçalhos (Nome, Tamanho, Modificado…).
- [ ] Setas movem entre os itens; Enter abre a pasta e o foco vai ao título dela, que é falado.
- [ ] Na árvore de pastas: → expande, ← recolhe, e a fala diz "expandido"/"recolhido".
- [ ] Espaço marca o item; Ctrl+A seleciona todos; a quantidade selecionada é anunciada.
- [ ] Ctrl+X numa seleção, entrar em outra pasta, Ctrl+V: fala "N itens movidos para …".
- [ ] Menu do item (Shift+F10 ou botão "⋯") > "Mover para…": a árvore do diálogo funciona com setas e o foco volta ao item no fim.
- [ ] F2 renomeia: o campo recebe o foco, Enter confirma, Esc cancela.
- [ ] Delete com lixeira: fala que foi para a lixeira; o "Desfazer" do aviso funciona por 8 s.
- [ ] Conflito de nome ao colar: o diálogo oferece Substituir, Manter os dois ou Pular, e todas as opções são faladas.
- [ ] Backspace ou Alt+↑ sobe uma pasta; a trilha fala a pasta atual.

## 3. Toque real (celular ou tablet)

Para abrir o site local no celular, o servidor precisa aceitar a rede local: `pnpm --filter @efds-ui/docs dev --host 0.0.0.0`, abra no celular o endereço "Network" mostrado no terminal e **pare o servidor ao terminar** (Ctrl+C). Ou use o site publicado.

- [ ] Dropdown em modo menu: tocar abre; tocar num item executa; tocar fora fecha.
- [ ] DateRangePicker: no celular aparece um mês só; tocar em dois dias marca o período; o diálogo cabe na tela sem rolagem lateral.
- [ ] Editor: a barra fica utilizável a 320–390 px (rola ou quebra, sem cortar botões); o teclado do celular não cobre o texto que se digita.
- [ ] Editor: tocar em Inserir > Imagem abre a escolha de arquivo do celular (câmera ou galeria).
- [ ] Visualizador: deslizar não troca de arquivo sem querer; pinça para ampliar a imagem funciona ou, se não, os botões + e − bastam.
- [ ] Visualizador com PDF: no celular aparecem "Abrir" e "Baixar" (sem PDF embutido), e os dois funcionam.
- [ ] Gerenciador: tocar no nome abre; o menu "⋯" faz tudo que o arrasto faria (mover, copiar, renomear, excluir). Arrastar com o dedo não é suportado, e isso está documentado.
- [ ] Gerenciador em tela estreita: a árvore vira o painel "Pastas" e ele abre e fecha.
- [ ] Alvos de toque: nenhum botão pequeno demais para acertar com o dedo (mínimo de cerca de 44 px).

## 4. VoiceOver (opcional, Mac ou iPhone)

- [ ] Repita 2.1, 2.2 e 2.4 no Safari com o VoiceOver (Cmd+F5 no Mac; Ajustes > Acessibilidade no iPhone).
- [ ] No iPhone, gestos de deslizar com um dedo percorrem os itens do menu e os dias do calendário.

## Modelo para falha

```
Item: (número, ex.: 2.3, "Ctrl+F")
Navegador e leitor: (ex.: Firefox 135 + NVDA 2026.1)
O que fiz: (teclas ou toques, na ordem)
O que aconteceu: (o que viu e o que ouviu)
O que esperava:
```
