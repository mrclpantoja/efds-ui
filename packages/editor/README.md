# @efds-ui/editor

Editor de conteúdo do efDS.ui, edições **Básica** e **Completa**, sobre o [ProseMirror](https://prosemirror.net). A Básica (padrão) traz parágrafos, títulos 2 a 4, negrito, itálico, sublinhado, tachado, listas, alinhamento, três fontes, link e tabela simples. A Completa (`preset="full"` ou `data-eds-editor="full"`) soma imagens (URL ou envio ao seu sistema, legenda, texto alternativo obrigatório, `srcset`, corte), anexo de arquivo (envio ao seu sistema), mídia incorporada só de provedores liberados por você, tabela avançada (mesclar, alinhar, legenda), código-fonte e bloco de código, busca e troca, modelos, colunas, caracteres especiais, tela cheia, Markdown, contador de palavras e colar do Word com limpeza. A saída é HTML limpo, sem `style=`. Nada é enviado a lugar nenhum sem você configurar.

> **Versão 1.8.0.** Licença MIT. Documentação: https://efds-ui.com.br. **Componente experimental:** a API pode mudar numa versão menor (veja as [Políticas](https://efds-ui.com.br/comecar/politicas)). A edição Pro é planejada para uma versão futura.

## Como se encaixa no conjunto

| Pacote                                                                 | O que traz                                                           |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------- |
| [`@efds-ui/core`](https://www.npmjs.com/package/@efds-ui/core)         | CSS: tokens, base, layout e componentes                              |
| [`@efds-ui/themes`](https://www.npmjs.com/package/@efds-ui/themes)     | Temas, modo, densidade e forma por atributos `data-*`                |
| [`@efds-ui/behavior`](https://www.npmjs.com/package/@efds-ui/behavior) | JavaScript puro para HTML: modal, abas, toast, tabela, datas, upload |
| [`@efds-ui/react`](https://www.npmjs.com/package/@efds-ui/react)       | Componentes React sobre as classes do core                           |
| [`@efds-ui/icons`](https://www.npmjs.com/package/@efds-ui/icons)       | Ícones SVG para React                                                |
| **`@efds-ui/editor`** (este)                                           | Editor de conteúdo (HTML e React)                                    |

O visual vem do `@efds-ui/core` (`.eds-editor` e `.eds-prose`); este pacote só liga o comportamento. Depende do `@efds-ui/behavior` só pelas entradas `@efds-ui/behavior/image` e `/internal` (corte de imagem da edição Completa), nunca do `@efds-ui/react`. O React é peer opcional, só para `@efds-ui/editor/react`.

## Acessibilidade e testes

Barra de ferramentas no padrão APG Toolbar (Alt+F10 leva à barra, Esc volta ao texto), comandos sem efeito com `aria-disabled`, modo somente leitura com conteúdo focável, campo `required` que bloqueia o envio vazio com erro visível. Há testes automatizados (Vitest e jsdom). A validação em navegadores reais cobriu só o Chromium; Firefox, Safari e leitor de tela ainda estão pendentes, e por isso o selo experimental.

## HTML (PHP, Java, .NET...)

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@efds-ui/core@1.8.0/dist/index.css" />
<label class="eds-label" for="descricao">Descrição</label>
<textarea
  class="eds-textarea"
  id="descricao"
  name="descricao"
  rows="8"
  data-eds-editor="basic"
></textarea>
<script src="https://cdn.jsdelivr.net/npm/@efds-ui/editor@1.8.0/dist/eds-editor.js" defer></script>
```

O script liga os `textarea[data-eds-editor]` (e os que entrarem depois) e mescla a API em `window.EDS.editor`, sem apagar o `window.EDS` do `@efds-ui/behavior`, em qualquer ordem. `data-eds-manual` na tag desliga a ligação automática.

O textarea fica `hidden`, recebe o HTML a cada mudança (150 ms) e no envio do formulário; `reset` restaura o original. Eventos no textarea: `eds:editor-ready`, `eds:editor-change` (`{ html }`), `eds:editor-focus`, `eds:editor-blur`.

## React

```sh
npm install @efds-ui/editor @efds-ui/core
```

```tsx
import { Editor } from '@efds-ui/editor/react';

<Editor label="Descrição" name="descricao" value={html} onValueChange={setHtml} rows={8} />;
```

## Anexos (edição Completa)

```html
<textarea
  data-eds-editor="full"
  data-eds-editor-file-upload-url="/api/anexos"
  data-eds-editor-file-accept="application/pdf"
  data-eds-editor-file-max-size="10485760"
></textarea>
```

Em JavaScript ou React: `attachments: { uploadUrl }` ou `attachments: { upload(file, { signal, onProgress }) }`, que devolve `{ url }`. O servidor responde `{ "url": "…" }` e, na recusa, `{ "error": "motivo" }`. O link gravado é `<a class="eds-prose-file" href="…">Nome (PDF, 240 KB)</a>`. Sem endereço ou função de envio, o item nem aparece. Cabeçalhos e CSRF são os do envio de imagem, só para a mesma origem.

## Tabelas largas

Dentro do editor, só a tabela rola. Na página que exibe o conteúdo, quem faz isso é o `@efds-ui/behavior` (ou `<Prose html={html} />` do `@efds-ui/react`), sem mudar o HTML salvo.

## Barra e texto não salvo

```html
<textarea
  id="texto"
  name="texto"
  data-eds-editor="full"
  data-eds-editor-hide="font,codeBlock,markdown,source"
  data-eds-editor-draft="u7-materia-12"
></textarea>
```

`data-eds-editor-hide` tira controles da barra (`EDITOR_CONTROLS` tem os nomes). `data-eds-editor-draft` guarda no navegador uma cópia do texto não salvo e a oferece ao reabrir. Vem desligado: a cópia fica no computador da pessoa, então não use com dado sensível nem em máquina compartilhada. Veja a [documentação](https://efds-ui.com.br/componentes/editor#texto-nao-salvo).

## Segurança

**Sanitize o HTML no servidor antes de gravar e de exibir.** A limpeza do navegador (`sanitizeHtml`) não é fronteira de confiança.

O que permitir está em `dist/allowed-html.json` (`@efds-ui/editor/allowed-html.json`): tags, atributos, valores e classes que cada edição grava, gerados do esquema do editor a cada versão. O formato está na [documentação](https://efds-ui.com.br/componentes/editor#html-gerado).

## Documentação

- [Editor de conteúdo](https://efds-ui.com.br/componentes/editor)
- [Políticas](https://efds-ui.com.br/comecar/politicas)

## Código-fonte e contribuição

[github.com/mrclpantoja/efds-ui](https://github.com/mrclpantoja/efds-ui). Problemas e sugestões: [issues](https://github.com/mrclpantoja/efds-ui/issues). Guia: [CONTRIBUTING.md](https://github.com/mrclpantoja/efds-ui/blob/main/CONTRIBUTING.md). Falhas de segurança: [SECURITY.md](https://github.com/mrclpantoja/efds-ui/blob/main/SECURITY.md).

## Licença

MIT. Desenvolvido e mantido pela [Innovation Tech](https://innovationtech.com.br/).
