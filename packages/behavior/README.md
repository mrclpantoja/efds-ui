# @efds-ui/behavior

Comportamento interativo do efDS.ui em JavaScript puro, **sem nenhuma dependência**, para quem usa só HTML: PHP, Java, .NET, Vue, Angular, htmx. O visual vem do `@efds-ui/core` (CSS); este pacote liga o que o CSS e a plataforma não entregam, por atributos `data-*` e sem escrever JavaScript.

> **Versão 1.4.0.** Licença MIT. Documentação: https://efds-ui.com.br

## Primeiro botão

Com o CSS do core (**CSS único** `index.css`, ou o **CSS por componente**: veja o README do core) e o script, sem build:

```html
<link
  rel="stylesheet"
  href="https://cdn.jsdelivr.net/npm/@efds-ui/core@1.4.0/dist/index.css"
  integrity="sha384-QZpvnm/66EzxMZzUw0clyrRiPQTpiE1BbAm6i8J9GRbmXJv81utJ0DqUSeF9Qtk0"
  crossorigin="anonymous"
/>
<script
  src="https://cdn.jsdelivr.net/npm/@efds-ui/behavior@1.4.0/dist/eds-behavior.js"
  integrity="sha384-nq7rHO/sF9jnL+VWQitckuWpA4LAo0BivjwB3Mn8tJktho0DzOeKWblivyD5TEdo"
  crossorigin="anonymous"
  defer
></script>

<button type="button" class="eds-button eds-button-primary" data-eds-open="aviso">Abrir</button>
<dialog class="eds-modal" id="aviso" aria-labelledby="aviso-t">
  <header class="eds-modal-header"><h2 class="eds-modal-title" id="aviso-t">Aviso</h2></header>
  <div class="eds-modal-body">Pronto: o modal abre e fecha pelo próprio markup.</div>
  <footer class="eds-modal-footer">
    <form method="dialog"><button class="eds-button eds-button-secondary">Fechar</button></form>
  </footer>
</dialog>
```

Por npm: `pnpm add @efds-ui/behavior` e `import { init } from '@efds-ui/behavior'; init();`.

## Como se encaixa no conjunto

| Pacote                                                             | O que traz                                                           |
| ------------------------------------------------------------------ | -------------------------------------------------------------------- |
| [`@efds-ui/core`](https://www.npmjs.com/package/@efds-ui/core)     | CSS: tokens, base, layout e componentes                              |
| [`@efds-ui/themes`](https://www.npmjs.com/package/@efds-ui/themes) | Temas, modo, densidade e forma por atributos `data-*`                |
| **`@efds-ui/behavior`** (este)                                     | JavaScript puro para HTML: modal, abas, toast, tabela, datas, upload |
| [`@efds-ui/react`](https://www.npmjs.com/package/@efds-ui/react)   | Componentes React sobre as classes do core                           |
| [`@efds-ui/icons`](https://www.npmjs.com/package/@efds-ui/icons)   | Ícones SVG para React                                                |
| [`@efds-ui/editor`](https://www.npmjs.com/package/@efds-ui/editor) | Editor de conteúdo (HTML e React)                                    |

O `behavior` não depende de nenhum pacote. O `@efds-ui/react` usa só o subcaminho `@efds-ui/behavior/export` (exportação de tabelas) e a máscara; os demais comportamentos o React já traz por conta própria.

## O que liga

Tabs, Modal e Drawer (sobre `<dialog>`), Dropdown, Toast, Alert fechável, Button em carregamento (`aria-busy` não ativa por Enter/Espaço), Table (ordenação, seleção, filtro local e exportação para CSV, Excel, JSON e PDF), Sidebar, Combobox (simples e múltiplo), DatePicker e DateRangePicker (calendário próprio, máscara dd/mm/aaaa), FileUpload (arrastar e soltar), máscara de entrada (CPF, CNPJ, telefone, moeda), diálogos rápidos (`alert`, `confirm`, `prompt`), Sortable, Tree, PageLoader automático, alterações não salvas, sessão por inatividade, campos condicionais, paleta de comandos e agenda.

Tamanhos: `eds-behavior.js` completo (cerca de 88 kB comprimido com gzip) e `eds-behavior-core.js` (cerca de 60 kB com gzip), sem exportador, filtro por coluna da Table, CEP, formatadores, tema, paleta, agenda, galeria e cortador de imagem.

## Acessibilidade e testes

Os componentes seguem os padrões de teclado e ARIA da WAI-ARIA Authoring Practices (por exemplo Tabs com setas, Combobox no padrão list autocomplete, Date Picker Dialog) e a WCAG 2.2 AA. O pacote tem uma suíte de testes automatizados (Vitest e jsdom) por módulo, e a rodada de validação em Chrome, Edge e Firefox reais está registrada na documentação. Veja [Acessibilidade](https://efds-ui.com.br/comecar/acessibilidade).

## Instalação

```sh
npm install @efds-ui/behavior
# ou: pnpm add @efds-ui/behavior
```

## Uso por `<script>` (CDN, PHP, Java, .NET)

```html
<link
  rel="stylesheet"
  href="https://cdn.jsdelivr.net/npm/@efds-ui/core@1.4.0/dist/index.css"
  integrity="sha384-QZpvnm/66EzxMZzUw0clyrRiPQTpiE1BbAm6i8J9GRbmXJv81utJ0DqUSeF9Qtk0"
  crossorigin="anonymous"
/>
<script
  src="https://cdn.jsdelivr.net/npm/@efds-ui/behavior@1.4.0/dist/eds-behavior.js"
  defer
></script>
```

Em produção, prefira servir os mesmos arquivos do seu servidor (`pnpm add @efds-ui/behavior` e copie `dist/`): o CDN recebe o IP de quem acessa. Hashes de integridade (SRI) em https://efds-ui.com.br/comecar/instalacao.

Liga tudo sozinho quando o DOM está pronto e expõe `window.EDS`. Opções na própria tag:

| Atributo                                   | Efeito                                                                |
| ------------------------------------------ | --------------------------------------------------------------------- |
| `data-eds-manual`                          | Não liga sozinho: chame `EDS.init()`.                                 |
| `data-eds-loader-mode="auto\|manual\|off"` | PageLoader. `auto` (padrão), `manual` (só `start`/`track`), `off`.    |
| `data-eds-loader-title`, `-text`           | Textos padrão do loader.                                              |
| `data-eds-loader-slow-after`               | Ms até oferecer "Fechar" / "Continuar aguardando" (padrão 20000).     |
| `data-eds-loader-trigger="all\|user"`      | `all` (padrão): todo fetch/XHR; `user`: só os iniciados pelo usuário. |
| `data-eds-native-alert`                    | `window.alert` passa a abrir o `EDS.alert` (não bloqueia).            |

```js
EDS.toast({ tone: 'success', message: 'Pedido salvo.' });
const done = EDS.loader.start({ title: 'Gerando relatório…' });
fetch('/relatorio').finally(done);
```

## Diálogos rápidos (alert, confirm, prompt)

```js
await EDS.alert('Pedido salvo com sucesso.', 'Pedido', 'success'); // undefined
if (await EDS.confirm('Excluir o pedido PED-0001?', 'Excluir', 'danger')) {
  /* ... */
} // boolean
const nome = await EDS.prompt('Nome do arquivo', 'relatorio', 'Salvar como'); // string | null
```

Assinaturas: `alert(texto, título?, tipo?, opções?)`, `confirm(texto, título?, tipo?, opções?)`, `prompt(texto, valorPadrão?, título?, opções?)`. `tipo`: `info` (padrão do alert), `success`, `warning`, `danger`, `question` (padrão do confirm e do prompt). `opções`: `okText`, `cancelText`, `placeholder`, `required`, `inputType` (`text`, `email`, `number`, `password`, `textarea`), `validate(valor)` (devolve a mensagem de erro ou `''`) e `tone` (tom do diálogo; vale o tipo posicional quando houver). Chamadas simultâneas entram numa fila: um diálogo por vez. Enter confirma, Esc e o clique no fundo cancelam (`danger` não fecha no fundo). O texto vai como texto, nunca como HTML. Textos dos botões em `configure({ messages })`: `dialogOk`, `dialogCancel`, `dialogConfirm`, `dialogRequired`.

`window.alert` só é trocado se você pedir (`data-eds-native-alert` na tag ou `init(document, { nativeAlert: true })`; com `data-eds-manual`, use a opção do `init`). Atenção: o `alert` do navegador **bloqueia** e o do efDS.ui não: o código depois do `alert(...)` roda sem esperar o usuário fechar. `confirm` e `prompt` nativos nunca são trocados (são síncronos): use `await EDS.confirm(...)`.

### Confirmação declarativa

Sem JavaScript seu: `data-eds-confirm` em `button`, `a` ou `form` pergunta antes de agir e só prossegue se o usuário confirmar (o link navega, o botão de envio envia o form com ele como `submitter`, o form é enviado).

```html
<form
  method="post"
  action="/pedidos/1/excluir"
  data-eds-confirm="Excluir o pedido PED-0001?"
  data-eds-confirm-title="Excluir pedido"
  data-eds-confirm-tone="danger"
  data-eds-confirm-ok="Excluir"
>
  <button type="submit" class="eds-button eds-button-danger">Excluir</button>
</form>
```

Opcionais: `data-eds-confirm-title`, `data-eds-confirm-tone` (`info | success | warning | danger | question`) e `data-eds-confirm-ok`.

## Arrastar e soltar (Sortable)

```html
<div
  class="eds-sortable"
  data-eds-sortable
  data-eds-group="quadro"
  data-eds-name="afazer[]"
  aria-label="A fazer"
>
  <div class="eds-sortable-item" data-id="t1">
    <button type="button" class="eds-sortable-handle" aria-label="Mover Revisar contrato">…</button>
    <span>Revisar contrato</span>
  </div>
</div>
<script>
  // Evento no contêiner de destino. detail: { id, from, to, fromIndex, toIndex, order }
  document.addEventListener('eds:sortable-change', (e) => e.detail.order && salvar(e.detail.order));
</script>
```

Contêineres com o mesmo `data-eds-group` trocam itens; `data-eds-orientation="horizontal | grid"` muda as setas; `data-eds-name` gera um `hidden` por item, na ordem. Teclado: Espaço pega e solta, setas movem, Esc cancela. No toque, sem pegador, segure o item 400 ms para arrastar. O resultado sai no evento `eds:sortable-change`.

## Árvore (Tree)

```html
<div
  class="eds-tree"
  data-eds-tree
  data-eds-editable
  data-eds-name="estrutura"
  aria-label="Estrutura"
>
  <ul role="tree">
    <li role="treeitem" aria-expanded="true" data-id="n1">
      <div class="eds-tree-row">
        <span class="eds-tree-toggle" aria-hidden="true"></span
        ><span class="eds-tree-label">Diretoria Fictícia</span>
      </div>
      <ul role="group">
        <li role="treeitem" data-id="n2">
          <div class="eds-tree-row">
            <span class="eds-tree-toggle" aria-hidden="true"></span
            ><span class="eds-tree-label">Sede Modelo</span>
          </div>
        </li>
      </ul>
    </li>
  </ul>
</div>
```

Navegação pelo padrão APG (setas, Home/End, `*`, digitar a letra). Com `data-eds-editable`: F2 renomeia, Insert/Ctrl+Enter adiciona filho, Shift+Enter irmão, Delete exclui (com "Desfazer" por 8 s), Alt+setas movem, Shift+F10 abre o menu "⋯"; arrastar solta antes, dentro ou depois. `data-eds-source` monta a árvore de um JSON e `data-eds-children-url` carrega filhos sob demanda. Eventos: `eds:tree-change` (traz a estrutura em JSON), `eds:tree-beforechange` (cancelável), `eds:tree-select`, `eds:tree-activate`, `eds:tree-toggle`.

## Exportar tabelas (CSV, Excel, JSON, PDF)

Gerados no navegador, sem dependência. Botões ou itens de menu apontam para a tabela:

```html
<button
  type="button"
  class="eds-dropdown-item"
  data-eds-export="xlsx"
  data-eds-export-target="pedidos"
  data-eds-export-filename="pedidos"
>
  Excel (.xlsx)
</button>
```

`data-eds-export="csv|xlsx|json|pdf"`, `-target` (id da tabela), `-filename`, `-title`, `-subtitle` e `-scope="auto|visible|selected|all"`. `th[data-type="text|number|currency|date|percent"]`, `td[data-value]` e `data-eds-export-ignore` descrevem colunas e células. O evento `eds:table-beforeexport` (cancelável) deixa mascarar `detail.data` (CPF, colunas sensíveis) antes de gerar; `eds:table-export` sai depois. Só o que está no DOM é exportado.

Sem HTML, os geradores servem a qualquer código: `exportData(data, 'xlsx', { filename })`, `toCsv`, `toJson`, `toXlsx` e `toPdf`. Para importar só eles, sem o `init` nem os demais módulos, use o subcaminho `@efds-ui/behavior/export` (é o que o `@efds-ui/react` faz).

## Máscara de entrada

`data-eds-mask` num `<input>` formata o valor enquanto se digita. Valor enviado: o que aparece, com a máscara; com `data-eds-mask-unmask`, o campo visível perde o `name` e um hidden com o mesmo `name` leva só os caracteres significativos.

```html
<label class="eds-label" for="cpf">CPF</label>
<input
  id="cpf"
  class="eds-input"
  name="cpf"
  data-eds-mask="cpf"
  data-eds-mask-unmask
  aria-describedby="cpf-ajuda"
/>
<p class="eds-helper" id="cpf-ajuda">Só números. Ex.: 123.456.789-00</p>
```

| Atributo                 | Efeito                                                                                                                                                                                                                |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data-eds-mask`          | `telefone`, `cpf`, `cnpj` (aceita letras A-Z nas 12 primeiras posições), `cpf-cnpj`, `cep`, `moeda`, `numero` ou um padrão: `0` dígito, `A` letra, `*` letra ou dígito, `\` escapa, o resto é literal (`00.000-AAA`). |
| `data-eds-mask-unmask`   | Hidden com o valor limpo (moeda: `1234.56`). Exige `name`.                                                                                                                                                            |
| `data-eds-mask-decimals` | Moeda e número: casas decimais (0 a 8, padrão 2).                                                                                                                                                                     |
| `data-eds-mask-prefix`   | Moeda e número: símbolo (padrão `"R$ "` na moeda; vazio é permitido).                                                                                                                                                 |
| `data-eds-mask-negative` | Moeda e número: aceita negativo (a tecla `-` alterna o sinal).                                                                                                                                                        |

O pacote define `inputmode`, `autocomplete` (telefone: `tel`, CEP: `postal-code`) e `maxlength` (menos na moeda e no número) só quando o autor não os pôs. Evento `eds:mask-change` (`{ value, raw }`). A máscara não valida (dígito verificador, faixa): continue com `required`, `pattern` e o servidor. Dados de exemplo, sempre fictícios (LGPD). Para importar só o núcleo, sem DOM: `import { createMask } from '@efds-ui/behavior/mask'`.

## Uso por módulo (Vue, Angular, bundlers)

```ts
import { init, toast, loader } from '@efds-ui/behavior';

const destroy = init(document.querySelector('#app')!, {
  loader: {
    auto: true,
    delay: 300,
    minVisible: 400,
    slowAfter: 20000,
    trigger: 'all',
    exclude: [/\/api\/poll/],
  },
});
// ao desmontar: destroy();
```

`init(root, options)` liga o que existe em `root`, observa o que entra e sai depois (htmx, Turbo, Livewire, parciais do servidor) e **não toca em nada fora do `root`**. Também há `initTabs`, `initModal`, `initDropdown`, `initAlert`, `initTable`, `initTableFilter`, `initSidebar`, `initCombobox`, `initDatepicker`, `initUpload`, `initButtonBusy`, `initConfirm`, `initSortable`, `initTree`, `initNativeAlert`, `initToast` e `initLoader` para importar só o que usa (tree shaking).

Referência completa (atributos, eventos, opções, configuração do loader): [Comportamento](https://efds-ui.com.br/comecar/comportamento) e [Eventos](https://efds-ui.com.br/comecar/eventos), no site de documentação.

## O que cada componente espera

O markup é o contrato do core (`.eds-*`); o pacote detecta por classes e ARIA. Só acrescenta `data-eds-*` onde o markup não basta: `data-eds-open`, `data-eds-close`, `data-eds-backdrop="static"`, `data-eds-close`, `data-eds-select-all`/`-row`, `data-eds-table-filter`, `data-eds-filter-columns`, `data-eds-filter-ignore`, `data-eds-sidebar-collapse`, `data-eds-source`, `data-eds-min-chars`, `data-eds-free-text`, `data-eds-multiple`, `data-eds-name`, `data-eds-max-selected`, `data-eds-upload`, `data-eds-max-size`, `data-eds-max-files`, `data-eds-upload-url`, `data-eds-upload-field`, `data-eds-confirm` (e `-title`, `-tone`, `-ok`), `data-eds-sortable`, `data-eds-group`, `data-eds-orientation`, `data-eds-editable`, `data-eds-multiple`, `data-eds-tree`, `data-eds-children-url`, `data-eds-native-alert`, `data-eds-loader`, `data-eds-mask` (e `-unmask`, `-decimals`, `-prefix`, `-negative`).

## Scripts

`pnpm build` (ESM + `.d.ts` + IIFE) · `pnpm typecheck` · `pnpm test`.

## Documentação

- [Comportamento (JS)](https://efds-ui.com.br/comecar/comportamento) e [Referência de eventos](https://efds-ui.com.br/comecar/eventos)
- [Máscara de entrada](https://efds-ui.com.br/comecar/mascara), [Formatadores](https://efds-ui.com.br/comecar/formatadores) e [Exportação de tabelas](https://efds-ui.com.br/comecar/exportacao)
- [Políticas](https://efds-ui.com.br/comecar/politicas): versionamento, depreciação e estabilidade de cada componente (Árvore, Sortable, Lookup, Agenda e Paleta de comandos são experimentais)

## Código-fonte e contribuição

[github.com/mrclpantoja/efds-ui](https://github.com/mrclpantoja/efds-ui). Problemas e sugestões: [issues](https://github.com/mrclpantoja/efds-ui/issues). Guia: [CONTRIBUTING.md](https://github.com/mrclpantoja/efds-ui/blob/main/CONTRIBUTING.md). Falhas de segurança: [SECURITY.md](https://github.com/mrclpantoja/efds-ui/blob/main/SECURITY.md).

## Licença

MIT. Desenvolvido e mantido pela [Innovation Tech](https://innovationtech.com.br/).
