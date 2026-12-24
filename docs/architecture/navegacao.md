# Navegação: contrato (1.8.0)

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
- **Botão de recolher**: rótulo igual nos dois estados, com `aria-expanded`; `texts.expand` troca o rótulo quando recolhida, por opção do autor.
- `.eds-app-main` é posicionada: prende os `.eds-visually-hidden` do conteúdo, que esticavam o `.eds-app`.

## 3. Paleta de comandos

- **Carregando**: vale da primeira tecla até a resposta. Os resultados da busca anterior saem na hora, para Enter não escolher um item velho, e aparece `.eds-command-loading`.
- **Abaixo do mínimo** (`minChars`): itens locais e Recentes; sem nenhum, o texto diz quanto falta digitar.
- **Recentes**: no `localStorage`, só ids. O que foi escolhido desde que a página abriu fica em memória e aparece sem consultar a fonte. `rememberItems` / `data-eds-command-remember`, desligado por padrão, guarda também rótulo, descrição e destino. Não usar com dados pessoais; com a opção desligada, textos guardados antes são apagados.
- **Destino**: só http, https e endereço relativo (`safeUrl`), inclusive o que vem do `localStorage`.
