# Navegação: contrato

Links pelo roteador, grupos e seletor da Sidebar, estado compacto e estados da paleta de comandos. Vale para o core, o behavior, o React e o Vue.

## 1. Links e roteador (React)

`LinkProvider` recebe `component` (o link do roteador, com `href` e os atributos do `<a>`) e `navigate(href)` (navegação por código). Todo componente que gera link de navegação usa `AppLink` (`components/LinkProvider/AppLink.tsx`), nunca `<a>` direto.

| Situação                                                                                        | Resultado                                  |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------ |
| Sem provider                                                                                    | `<a>`                                      |
| Outra origem, `mailto:` etc., âncora `#…`, `target` ≠ `_self`, `download`, `rel` com `external` | `<a>`, sempre                              |
| `component` definido                                                                            | o componente do roteador                   |
| Só `navigate`                                                                                   | `<a>`; o clique comum chama `navigate`     |
| `CommandPalette`, item com `href`                                                               | `navigate`, se houver; senão muda a página |

- `onClick` do autor roda antes; `preventDefault()` impede a navegação. Ctrl, Shift, Alt, Cmd e botão do meio ficam com o navegador.
- Ficam como `<a>` de propósito: skip link, resumo de erros, galeria, visualizador e gerenciador de arquivos (âncoras e arquivos).
- Num Server Component, `component` não é serializável: o provider vai num arquivo de cliente.

## 2. Sidebar

Ordem dos filhos: `.eds-sidebar-header`, `.eds-sidebar-switcher` (opcional), `.eds-sidebar-body`, `.eds-sidebar-footer`.

- **`.eds-sidebar-body`** é a única parte que rola. Sem ela (marcação anterior à 1.8) a sidebar inteira rola. Com menos de 30rem de altura a sidebar inteira volta a rolar. Não usar `position: sticky` no rodapé: ele viraria bloco de contenção e recortaria o tooltip da compacta.
- **Grupo**: `<details class="eds-sidebar-group">` com `<summary class="eds-sidebar-item">` e `<div class="eds-sidebar-group-items">`. Funciona sem JS.
- **Compacta** (à mão ou pela largura): só o CSS sabe; o JS lê `--_sidebar-text` e escreve `data-compact`. Behavior: evento `eds:sidebar-compact-change` (`detail.compact`). React: `useSidebar()`.
- **Grupo na compacta**: os grupos se recolhem ao entrar e reabrem ao sair. Acionar o título abre os itens num painel (`data-flyout`, `popover="manual"`, posição em `--_sidebar-fly-x/-y`), um por vez. Fecha com Esc (foco no título), clique ou foco fora e ao escolher. O painel não chama `onOpenChange`: não é a escolha guardada da pessoa.
- **Seletor**: `.eds-sidebar-switcher` com um `button.eds-sidebar-item[popovertarget]` e o seu `.eds-dropdown` (disclosure). O atual leva `aria-current="true"`. O nome do botão é "O que se escolhe: atual". Opções por área: `div[role="group"]` nomeado por `.eds-dropdown-label` (React: `group` no item; os sem grupo vêm primeiro, os grupos na ordem em que aparecem).
- **Botão de recolher**: rótulo igual nos dois estados, com `aria-expanded` = rótulos à vista (não a escolha da pessoa); `texts.expand` troca o rótulo quando recolhida, por opção do autor.
- **Por cima do conteúdo**: o CSS escreve `--_sidebar-over: 1` nas faixas em que a sidebar com `[popover]` abre no top layer (abaixo de 768px e, sem `.eds-sidebar-full`, de 768 a 1023px). Na faixa intermediária o botão de recolher chama `toggleSidebarOverlay`: não mexe em `data-collapsed`, não emite `eds:sidebar-toggle` nem chama `onCollapsedChange`. Aberta, a sidebar sai da grade e a margem do cabeçalho e do conteúdo guarda o lugar do trilho. O foco fica no botão. Se a janela alarga, ela volta ao lugar.
- **Estado compacto no React**: `useSidebar().compact` é `false` com a sidebar aberta por cima; `onCompactChange` é chamado ao montar e só quando o valor muda.
- **Rótulo cortado**: `watchSidebarLabels` mostra um `.eds-tooltip` com `aria-hidden`, só quando `scrollWidth > clientWidth` e os rótulos estão à vista; não vale para toque. No off-canvas o rótulo quebra linha.
- **Página atual no trilho**: `--_sidebar-mark` é a largura da barra, 0 com os rótulos à vista. O grupo com a página atual recebe fundo e barra, também com o painel dele aberto.
- **Foco depois de navegar**: `focusMainAfterNavigation` começa no clique, porque o roteador pode desmontar o shell antes do `toggle`. Por até 10 s, ou até a primeira tecla ou clique, se o foco cair no `<body>` ele vai para o `<main>` que estiver na tela. Foco posto pela aplicação (no título, por exemplo) é respeitado.
- `.eds-app-main` é posicionada: prende os `.eds-visually-hidden` do conteúdo, que esticavam o `.eds-app`.

## 3. Paleta de comandos

- **Carregando**: vale da primeira tecla até a resposta. Os resultados da busca anterior saem na hora, para Enter não escolher um item velho, e aparece `.eds-command-loading`.
- **Abaixo do mínimo** (`minChars`): itens locais e Recentes; sem nenhum, o texto diz quanto falta digitar.
- **Recentes**: no `localStorage`, só ids. O que foi escolhido desde que a página abriu fica em memória e aparece sem consultar a fonte. `rememberItems` / `data-eds-command-remember`, desligado por padrão, guarda também rótulo, descrição e destino. Não usar com dados pessoais; com a opção desligada, textos guardados antes são apagados.
- **Item que não se guarda**: `remember: false`, `data-remember="false"` ou `shouldRemember` tiram o item dos Recentes por completo, inclusive o id. O que já estava guardado some da lista e sai do `localStorage` na próxima escolha.
- **Sobre outros diálogos**: por padrão o atalho não faz nada com um `<dialog>` aberto. `openOverDialogs` / `data-eds-command-over-dialogs` libera, menos sobre `alertdialog`, `.eds-alert-dialog` e `.eds-page-loader`.
- **Destino**: só http, https e endereço relativo (`safeUrl`), inclusive o que vem do `localStorage`.

## 4. Esc e painéis de outras bibliotecas

O `<dialog>` fecha com Esc por ação padrão do navegador, que `stopPropagation()` não impede. Por isso o Esc não sobe:

| Quem                                                                         | Como segura                                                                                               |
| ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Paleta de comandos                                                           | `holdEscape`: captura na `window`, antes de qualquer ouvinte do documento (cobre também quem usa captura) |
| Modal, Drawer, diálogos rápidos, sessão, carregamento, galeria, visualizador | `containEscape` no HTML e `useContainEscape` no React: para no diálogo, depois dos controles de dentro    |

- No React o ouvinte é o `onKeyDown` do React, não um nativo no `<dialog>`: o nativo tiraria o Esc dos componentes de dentro, porque o React escuta na raiz.
- Com o foco no `<body>` (o elemento focado saiu da tela), a tecla para no `<html>`, na subida: o balão e o arraste, que ouvem na captura, agem antes e podem cancelar o fechamento.
- **Limite**: um popup de outra biblioteca **dentro** do Modal ou do Drawer, que feche por `keydown` na subida até o `document`, não recebe o Esc, e a tecla fecha o diálogo. O popup precisa tratar o Esc nele mesmo, com `preventDefault()`.
