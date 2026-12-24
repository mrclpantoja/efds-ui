import { Alert } from '@efds-ui/react';
import { ClassTable } from '../../components/ClassTable';
import { CodeBlock } from '../../components/CodeBlock';
import { Example } from '../../components/Example';
import { PropsTable } from '../../components/PropsTable';
import { Section } from '../../components/Section';
import { UseCases } from '../../components/UseCases';
import Basico from '../../examples/editor/basico';
import basicoHtml from '../../examples/editor/basico.html?raw';
import basicoSource from '../../examples/editor/basico.tsx?raw';
import Completo from '../../examples/editor/completo';
import completoHtml from '../../examples/editor/completo.html?raw';
import completoSource from '../../examples/editor/completo.tsx?raw';
import Estados from '../../examples/editor/estados';
import estadosHtml from '../../examples/editor/estados.html?raw';
import estadosSource from '../../examples/editor/estados.tsx?raw';
import exibirHtml from '../../examples/editor/exibir.html?raw';
import { cdn, cssTag, scriptTag as scriptTag_ } from '../../cdn';

const scriptTag = `${cssTag(cdn.coreCss)}
${scriptTag_(cdn.editor)}`;

const allowedHtml = `{
  "basic": {
    "a": {
      "href": { "type": "url", "schemes": ["http", "https", "mailto", "tel"], "relative": true },
      "rel": { "type": "values", "values": ["noopener noreferrer"] },
      "target": { "type": "values", "values": ["_blank"] }
    },
    "blockquote": {},
    "ol": { "start": { "type": "integer" } },
    "p": { "class": { "type": "classes", "values": ["eds-prose-align-center", …] } }
  },
  "full": { … }
}`;

const scriptApi = `EDS.editor.initEditors(document);              // liga os textarea[data-eds-editor]
const ed = EDS.editor.createEditor(textarea);  // um só; devolve a instância
ed.getHTML(); ed.setHTML('<p>Novo</p>'); ed.focus(); ed.destroy();`;

export default function EditorPage() {
  return (
    <>
      <p className="eds-text-body-lg docs-muted">
        Editor de conteúdo rico em duas edições gratuitas. A <strong>Básica</strong> traz
        parágrafos, títulos, negrito, itálico, sublinhado, tachado, sobrescrito, subscrito, listas,
        citação, linha divisória, alinhamento, três fontes, link e tabela simples. A{' '}
        <strong>Completa</strong> (<code>preset="full"</code>) soma nota em letra menor, lista de
        termos, imagens, anexos, mídia incorporada, tabela avançada, código, busca e troca, modelos,
        colunas, caracteres especiais, tela cheia, Markdown, contador e colar do Word com limpeza. É
        um pacote à parte, <code>@efds-ui/editor</code>, sobre o ProseMirror, e entrega HTML limpo e
        sem o atributo <code>style</code>.
      </p>

      <Alert tone="warning" title="Sanitize o HTML no servidor">
        <p>
          O HTML que o editor produz é limpo no navegador, mas{' '}
          <strong>o navegador não é fronteira de confiança</strong>: quem envia o formulário pode
          mandar qualquer texto. Antes de gravar, sanitize o HTML no servidor com a biblioteca da
          sua linguagem e só então exiba-o. O que permitir está na{' '}
          <a href="#html-gerado">lista oficial do HTML gerado</a>, publicada no pacote. O efDS.ui
          nunca injeta HTML por conta própria.
        </p>
      </Alert>

      <UseCases
        use={[
          'Para descrições, pareceres, comunicados e textos longos que precisam de formatação simples.',
          'Quando o conteúdo será exibido de novo em outra tela, com a mesma tipografia (.eds-prose).',
        ]}
        avoid={[
          <>
            Para texto sem formatação: use <a href="/componentes/textarea">Textarea</a>.
          </>,
          'Para imagens, vídeos, código-fonte, modelos, colunas ou mesclagem de células na edição Básica: use a Completa (preset="full").',
        ]}
      />

      <Alert tone="info" title="Edições">
        <p>
          A edição <strong>Básica</strong> (padrão) e a <strong>Completa</strong> são gratuitas e
          MIT, no mesmo pacote: o <code>preset</code> escolhe a edição. A edição{' '}
          <strong>Pro</strong> (armazenamento S3, fontes premium, importação de .docx fiel, Google
          Drive e OneDrive) virá depois e se encaixa por extensão; as edições gratuitas nunca
          verificam licença.
        </p>
      </Alert>

      <Section title="Exemplos">
        <Example
          title="Editor básico"
          description="Digite, use a barra (ou os atalhos) e veja o HTML salvo no campo. Com JavaScript, o textarea fica escondido e continua no formulário."
          html={basicoHtml}
          react={{ Component: Basico, source: basicoSource }}
        />
        <Example
          title="Editor completo"
          description="Edição Completa: nota em letra menor, lista de termos, menu Inserir (imagem, mídia, código, colunas, caracteres), tabela avançada, busca e troca (Ctrl+F e Ctrl+H), código-fonte, Markdown, tela cheia e contador. No exemplo em React, o envio de imagem é simulado e há modelos prontos; no HTML só o YouTube e o Vimeo estão liberados."
          html={completoHtml}
          react={{ Component: Completo, source: completoSource }}
        />
        <Example
          title="Erro, somente leitura e desabilitado"
          description="Os estados do textarea (aria-invalid, readonly, disabled, required) viram estados do editor."
          html={estadosHtml}
          react={{ Component: Estados, source: estadosSource }}
        />
        <Example
          title="Exibir o conteúdo salvo"
          description="O HTML salvo (já sanitizado no servidor) é exibido dentro de .eds-prose, a mesma tipografia do editor. Funciona em qualquer página, sem o pacote do editor."
          html={exibirHtml}
        />
      </Section>

      <Section title="HTML puro">
        <p>
          Marque o <code>textarea</code> com <code>data-eds-editor</code> e carregue o script. Sem
          JavaScript o campo segue sendo um <code>textarea</code> que envia o HTML como texto.
        </p>
        <CodeBlock code={scriptTag} label="Código HTML: carregar o eds-editor.js" />
        <p>
          O <code>eds-editor.js</code> liga sozinho os editores da página (e os que entrarem depois)
          e expõe <code>window.EDS.editor</code>, junto do <code>eds-behavior.js</code> se ele
          também estiver na página, em qualquer ordem. Com <code>data-eds-manual</code> na tag,
          ligue você mesmo:
        </p>
        <CodeBlock code={scriptApi} label="Código JavaScript: EDS.editor" />
        <ClassTable
          caption="O que o textarea controla"
          headers={['No textarea', 'No editor']}
          rows={[
            {
              name: 'data-eds-editor / ="full"',
              effect:
                'Liga o editor. Sem valor (ou "basic"), edição Básica; "full", edição Completa.',
            },
            {
              name: 'data-eds-editor-upload-url',
              effect:
                'Edição Completa: endereço do seu sistema que recebe a imagem (POST multipart). Sem ele, nada é enviado.',
            },
            {
              name: 'data-eds-editor-upload-field',
              effect: 'Nome do campo do arquivo no envio (padrão file).',
            },
            {
              name: 'data-eds-editor-file-upload-url',
              effect:
                'Edição Completa: endereço do seu sistema que recebe o arquivo anexado (POST multipart). Sem ele, o menu não mostra "Anexar arquivo".',
            },
            {
              name: 'data-eds-editor-file-accept / -file-max-size',
              effect:
                'Tipos aceitos no anexo, como no accept do input (padrão application/pdf), e tamanho máximo em bytes (padrão 10 MB).',
            },
            {
              name: 'data-eds-editor-upload-headers',
              effect:
                'Só na edição full: cabeçalhos do envio de imagem e de anexo, em JSON (ex.: {"X-CSRF-TOKEN":"…"}). Só vão para um endereço da mesma origem da página. O token de <meta name="csrf-token"> já vai sozinho, como X-CSRF-TOKEN.',
            },
            {
              name: 'data-eds-editor-max-width / -max-bytes',
              effect:
                'Largura máxima em px (reduz no navegador, padrão 1920) e tamanho máximo em bytes (padrão 5 MB).',
            },
            {
              name: 'data-eds-editor-embeds',
              effect:
                'Provedores de mídia liberados, separados por vírgula (youtube, vimeo). Sem o atributo, nenhuma mídia incorporada.',
            },
            {
              name: 'data-eds-editor-templates',
              effect:
                'id de um <script type="application/json"> com a lista [{ "title", "html" }] do menu Modelos.',
            },
            {
              name: 'data-eds-editor-counter',
              effect: '"off" esconde o contador; "live" anuncia a contagem (aria-live).',
            },
            {
              name: 'data-eds-editor-hide',
              effect:
                'Controles que não aparecem na barra, separados por vírgula (ex.: font,codeBlock,markdown,source). Veja "Esconder controles".',
            },
            {
              name: 'data-eds-editor-draft',
              effect:
                'Chave da cópia do texto não salvo, guardada no navegador. Sem o atributo, nada é guardado. Veja "Texto não salvo".',
            },
            {
              name: 'o <label for>',
              effect: 'Nomeia o conteúdo (aria-labelledby); clicar nele foca o editor.',
            },
            {
              name: 'rows',
              effect: 'Altura mínima, em linhas; o conteúdo rola depois de um máximo.',
            },
            { name: 'placeholder', effect: 'Texto de dica enquanto estiver vazio.' },
            {
              name: 'disabled / readonly',
              effect: 'Editor desabilitado / somente leitura (sem barra).',
            },
            {
              name: 'aria-invalid / aria-describedby',
              effect: 'Borda de erro e descrição do conteúdo.',
            },
            {
              name: 'required',
              effect: 'Envio bloqueado com o campo vazio (o editor recebe o foco).',
            },
          ]}
        />
        <p>
          O textarea recebe o HTML a cada mudança (agrupada em 150 ms) e de novo no envio do
          formulário; o <code>reset</code> do formulário restaura o conteúdo original, e{' '}
          <code>destroy()</code> devolve o textarea ao que era.
        </p>
      </Section>

      <Section title="React">
        <p>
          Importe de <code>@efds-ui/editor/react</code> (o React é peer opcional: quem usa só HTML
          não precisa dele). O componente não tem estilo próprio.
        </p>
        <PropsTable
          caption="Props de Editor"
          rows={[
            { name: 'label', type: 'string', description: 'Rótulo visível; nomeia o conteúdo.' },
            { name: 'id', type: 'string', description: 'id do conteúdo editável.' },
            {
              name: 'name',
              type: 'string',
              description: 'Com name, um input hidden leva o HTML no envio do formulário.',
            },
            {
              name: 'value / onValueChange',
              type: 'string / (html) => void',
              description: 'Uso controlado.',
            },
            {
              name: 'defaultValue',
              type: 'string',
              description: 'HTML inicial (uso não controlado).',
            },
            {
              name: 'preset',
              type: "'basic' | 'full'",
              default: "'basic'",
              description: 'Edição do editor. Lido na montagem.',
            },
            {
              name: 'images',
              type: 'EditorImageOptions',
              description:
                "Só 'full'. uploadUrl (ou upload: função própria), uploadField, headers, credentials, maxBytes, maxWidth, accept, format, quality, variantUrl + widths (srcset pronto) e sizes. Nada é enviado sem uploadUrl ou upload.",
            },
            {
              name: 'attachments',
              type: 'EditorAttachmentOptions',
              description:
                "Só 'full'. uploadUrl (ou upload(file, { signal, onProgress }) que devolve { url }), uploadField, headers, credentials, accept (padrão application/pdf) e maxSize (padrão 10 MB). Lido na montagem.",
            },
            {
              name: 'embeds',
              type: '{ providers }',
              description:
                "Só 'full'. providers: 'youtube', 'vimeo' ou { id, name, hosts, toEmbed? }. Vazio por padrão: nenhum iframe.",
            },
            {
              name: 'templates',
              type: '{ title, html }[]',
              description: "Só 'full'. Trechos do menu Modelos (passam pelo esquema ao inserir).",
            },
            {
              name: 'counter',
              type: 'boolean | { live }',
              default: 'true',
              description:
                "Só 'full'. Contador de palavras e caracteres; live anuncia a contagem a cada pausa de 1 s.",
            },
            {
              name: 'hide',
              type: 'EditorControl[]',
              description:
                "Controles que não aparecem na barra, ex.: ['font', 'source']. Lido na montagem.",
            },
            {
              name: 'draft',
              type: 'string',
              description:
                'Chave da cópia do texto não salvo no navegador. Desligado sem ela. Lida na montagem.',
            },
            { name: 'rows', type: 'number', description: 'Altura mínima, em linhas.' },
            { name: 'placeholder', type: 'string', description: 'Dica quando vazio.' },
            { name: 'disabled / readOnly / invalid', type: 'boolean', description: 'Estados.' },
            {
              name: 'aria-describedby',
              type: 'string',
              description: 'Ajuda e erro ligados ao conteúdo.',
            },
            {
              name: 'texts',
              type: 'objeto parcial',
              description:
                'Todos os textos (rótulos da barra, anúncios, diálogo do link), pt-BR por padrão. Lidos na montagem.',
            },
            {
              name: 'ref',
              type: '{ focus, getHTML, setHTML, clearDraft, view }',
              description: 'view é a EditorView do ProseMirror.',
            },
          ]}
        />
      </Section>

      <Section title="API">
        <ClassTable
          caption="@efds-ui/editor"
          headers={['Função', 'O que faz']}
          rows={[
            {
              name: 'createEditor(textarea | elemento, opções)',
              effect:
                'Cria o editor. Com textarea, liga o campo; com outro elemento, monta dentro dele. Devolve { getHTML, setHTML, focus, update, flush, clearDraft, destroy, view, element }.',
            },
            {
              name: 'initEditors(raiz?)',
              effect:
                'Liga todos os textarea[data-eds-editor] e observa os novos. Devolve destroy().',
            },
            {
              name: 'sanitizeHtml(html, { preset, embeds })',
              effect:
                'Lê o HTML pelo esquema e serializa de volta: scripts, estilos, atributos on* e style, e javascript: somem. Com preset: "full" e os provedores de mídia, valem também imagem e iframe. Útil no navegador; no servidor use a biblioteca da sua linguagem.',
            },
            {
              name: 'clearDraft(chave)',
              effect:
                'Apaga a cópia do texto não salvo. Na instância, clearDraft() apaga a do próprio editor.',
            },
            {
              name: 'getMarkdown() / setMarkdown(texto)',
              effect:
                'Na instância: o conteúdo em Markdown e a troca por um Markdown (passa pelo esquema).',
            },
            {
              name: 'docToMarkdown(doc) / markdownToHtml(texto)',
              effect: 'Conversões soltas, sem dependência. O HTML escrito no Markdown vira texto.',
            },
            {
              name: 'basicSchema / createFullSchema(política)',
              effect: 'Esquemas ProseMirror das edições.',
            },
            {
              name: 'configure({ messages })',
              effect: 'Troca os textos de forma global (idioma).',
            },
          ]}
        />
        <p>
          A saída não tem <code>style</code>. Alinhamento sai como{' '}
          <code>eds-prose-align-center|right|justify</code> e fonte como{' '}
          <code>span.eds-prose-font-serif|mono</code>. Links aceitam http, https, mailto, tel e
          caminhos relativos; <code>javascript:</code> é recusado.
        </p>
      </Section>

      <Section title="HTML gerado" id="html-gerado">
        <p>
          O arquivo <code>@efds-ui/editor/allowed-html.json</code> (
          <code>dist/allowed-html.json</code> no pacote) lista, para cada edição, todas as tags,
          atributos, valores e classes que o editor grava. Ele é gerado do esquema do editor, então
          acompanha cada versão. Use-o para montar o filtro do servidor em qualquer linguagem.
        </p>
        <CodeBlock code={allowedHtml} label="Trecho do allowed-html.json" />
        <ClassTable
          caption="Tipos de valor no allowed-html.json"
          headers={['type', 'O que aceitar']}
          rows={[
            { name: 'values', effect: 'Só um dos valores de values.' },
            {
              name: 'classes',
              effect: 'Classes separadas por espaço, cada uma presente em values.',
            },
            {
              name: 'url / srcset',
              effect:
                'Endereço só com os esquemas de schemes; relative diz se vale caminho do próprio site. No iframe, hosts: "embeds" lembra de aceitar só os hosts dos provedores que você liberou.',
            },
            {
              name: 'integer / integers',
              effect: 'Número inteiro (com min, se houver), ou vários separados por vírgula.',
            },
            { name: 'text', effect: 'Texto livre, escapado ao gravar.' },
          ]}
        />
        <p>
          Tag, atributo ou valor fora da lista: remova. Conteúdo de <code>script</code> e{' '}
          <code>style</code> sai junto com a tag; nas demais, o texto pode ficar.
        </p>
      </Section>

      <Section title="Formatos de texto e bloco">
        <ClassTable
          caption="Citação, divisória, índices, numeração, nota e termos"
          headers={['Formato', 'Como usar']}
          rows={[
            {
              name: 'Citação',
              effect:
                'Botão da barra, Ctrl+Shift+9 ou "> " no começo da linha. Grava blockquote. Inserir > Autor da citação cria a linha do autor (cite). Enter num parágrafo vazio no fim, ou na linha do autor, sai da citação; Backspace no começo do primeiro parágrafo a desfaz.',
            },
            {
              name: 'Linha divisória',
              effect: 'Inserir > Linha divisória, ou --- num parágrafo vazio. Grava hr.',
            },
            {
              name: 'Sobrescrito e subscrito',
              effect: 'Botões da barra, Ctrl+. e Ctrl+, (m², CO₂). Gravam sup e sub.',
            },
            {
              name: 'Início da numeração',
              effect:
                'Inserir > Início da numeração…, com o cursor na lista numerada; o diálogo sugere o número que continua a lista anterior. Digitar "3. " já começa no 3. Grava ol start.',
            },
            {
              name: 'Tabela',
              effect:
                'Tabela > Inserir tabela… pergunta quantas linhas (até 50, com a de cabeçalho) e colunas (até 20). Os cabeçalhos são gravados com scope="col" e, no começo da linha, scope="row".',
            },
            {
              name: 'Link',
              effect:
                'Botão da barra ou Ctrl+K. "Abrir em nova aba" grava target="_blank" com rel="noopener noreferrer"; use só quando sair da página atrapalha quem lê, e avise no texto do link.',
            },
            {
              name: 'Nota (só na Completa)',
              effect:
                'Opção "Nota (letra menor)" do estilo do bloco, para fonte de tabela e observação. Grava p e small.',
            },
            {
              name: 'Lista de termos (só na Completa)',
              effect:
                'Botão da barra: o parágrafo vira o termo. Enter passa do termo à descrição e de uma descrição a outra; Enter numa descrição vazia começa um termo novo, e num termo vazio sai da lista. Grava dl, dt e dd.',
            },
          ]}
        />
        <p>
          Citação, divisória e lista de termos não entram em itens de lista nem em células de
          tabela: ao ler um HTML assim, o texto fica e a marcação sai.
        </p>
      </Section>

      <Section title="Tabelas largas" id="tabelas-largas">
        <p>
          Numa tela estreita, só a tabela rola; o texto em volta fica parado. No editor isso é
          automático. Na página que exibe o conteúdo, o <code>eds-behavior.js</code> (ou{' '}
          <code>init()</code>) envolve cada tabela de um <code>.eds-prose</code> num{' '}
          <code>div.eds-prose-table</code>; quando ela não cabe, o contêiner recebe foco pelo
          teclado e vira uma região com o nome da legenda (sem legenda, "Tabela", trocável em{' '}
          <code>
            configure({'{'} messages: {'{'} proseTable {'}'} {'}'})
          </code>
          ). O HTML salvo não muda. Sem JavaScript, o conteúdo inteiro rola, como antes.
        </p>
        <p>
          Em React, use{' '}
          <code>
            &lt;Prose html={'{'}html{'}'} /&gt;
          </code>
          , de <code>@efds-ui/react</code>. O <code>html</code> é inserido como está:{' '}
          <strong>sanitize no servidor</strong>. Com <code>children</code>, o componente não move
          nada de lugar: ponha a tabela dentro de{' '}
          <code>&lt;div className="eds-prose-table"&gt;</code>.
        </p>
      </Section>

      <Section title="Esconder controles">
        <p>
          Quem escreve notícia não precisa de código-fonte nem de fonte monoespaçada. Liste em{' '}
          <code>data-eds-editor-hide</code> (ou na opção <code>hide</code>) o que não deve aparecer
          na barra. Só o controle some: o formato continua valendo no texto já escrito, ao colar e
          nos atalhos de teclado. Para proibir um formato de verdade, filtre o HTML no servidor.
        </p>
        <ClassTable
          caption="Nomes aceitos em hide"
          headers={['Onde', 'Nomes']}
          rows={[
            {
              name: 'Barra',
              effect:
                'history, style, font, bold, italic, underline, strike, superscript, subscript, align, bulletList, orderedList, termList, quote, link, clearFormat',
            },
            { name: 'Menus inteiros', effect: 'insert, table, templates' },
            {
              name: 'Itens de Inserir',
              effect:
                'image, embed, attachment, rule, quoteAuthor, listStart, codeBlock, columns, chars',
            },
            {
              name: 'Ferramentas',
              effect:
                'find (o Ctrl+F volta a ser a busca do navegador), source, markdown, fullscreen',
            },
          ]}
        />
      </Section>

      <Section title="Texto não salvo" id="texto-nao-salvo">
        <p>
          Com uma chave em <code>data-eds-editor-draft</code> (ou <code>draft</code>), o editor
          guarda no <code>localStorage</code> uma cópia do que foi digitado e não foi salvo. Ao
          reabrir, um aviso mostra a data e pergunta se a pessoa quer <strong>Recuperar</strong> ou{' '}
          <strong>Descartar</strong>; a cópia nunca entra sozinha no texto, e Ctrl+Z desfaz a
          recuperação.
        </p>
        <ul className="docs-list">
          <li>
            <strong>Chave:</strong> uma por registro e por pessoa, como <code>u7-materia-12</code>.
            Chave repetida mistura textos de registros diferentes.
          </li>
          <li>
            <strong>Validade:</strong> 7 dias. Depois do envio do formulário, 1 hora: tempo de
            voltar se o envio falhar. Cópia igual ao texto que veio do sistema é apagada sem
            perguntar.
          </li>
          <li>
            <strong>Ao recarregar:</strong> o Firefox devolve sozinho o texto ao campo, sem o aviso.
            A cópia continua guardada até o texto ser salvo ou apagado.
          </li>
          <li>
            <strong>Depois de salvar:</strong> chame <code>EDS.editor.clearDraft('chave')</code> na
            página que confirma a gravação, ou <code>clearDraft()</code> na instância quando salvar
            sem recarregar.
          </li>
        </ul>
        <Alert tone="warning" title="LGPD: a cópia fica no computador da pessoa">
          <p>
            Por isso o recurso vem desligado. O texto não sai do navegador, mas outra pessoa que use
            a mesma conta do computador pode lê-lo. Não ligue em campos com dado pessoal sensível ou
            sigiloso nem em máquina compartilhada, e apague as cópias na saída do sistema.
          </p>
        </Alert>
      </Section>

      <Section title="Eventos">
        <ClassTable
          caption="Eventos no textarea (ou no elemento ligado)"
          headers={['Evento', 'Detalhe']}
          rows={[
            { name: 'eds:editor-ready', effect: '{ editor }: o editor foi montado.' },
            { name: 'eds:editor-change', effect: '{ html }: conteúdo mudou (agrupado em 150 ms).' },
            { name: 'eds:editor-focus', effect: 'O conteúdo recebeu o foco.' },
            { name: 'eds:editor-blur', effect: 'O conteúdo perdeu o foco.' },
          ]}
        />
      </Section>

      <Section title="Edição Completa">
        <p>
          Com <code>preset="full"</code> (ou <code>data-eds-editor="full"</code>) a barra ganha o
          menu <strong>Modelos</strong>, o botão <strong>Lista de termos</strong>, a opção{' '}
          <strong>Nota</strong>, mais itens nos menus <strong>Inserir</strong> e{' '}
          <strong>Tabela</strong> e o grupo <strong>Ferramentas</strong>. Nenhuma chamada de rede
          acontece sem você configurar: o envio de imagem e de arquivo e a mídia incorporada vêm
          desligados.
        </p>
        <ClassTable
          caption="Recursos da edição Completa"
          headers={['Recurso', 'Como funciona']}
          rows={[
            {
              name: 'Imagem',
              effect:
                'Inserir > Imagem…: endereço (URL) ou arquivo, texto alternativo obrigatório (ou "decorativa"), legenda (figure e figcaption), tamanho e posição, srcset e sizes em Avançado. Com uploadUrl ou upload, o arquivo vai para o seu sistema e o endereço devolvido entra no texto; tipos JPEG, PNG, WebP e GIF (SVG nunca), 5 MB, reduzido no navegador acima de 1920 px. Cortar… usa o mesmo cortador da Imagem. Duplo clique, Enter ou o menu abrem as propriedades; colar ou soltar um arquivo também abre o diálogo.',
            },
            {
              name: 'Tamanho e posição da imagem',
              effect:
                'Largura total, média (metade) ou pequena (um terço). As duas menores ficam ao centro ou ao lado do texto, à esquerda ou à direita. Onde o texto tem menos de 512 px, a imagem volta à largura total. Títulos 2, tabelas, divisórias e outras imagens começam abaixo da figura.',
            },
            {
              name: 'Envio recusado',
              effect:
                'O diálogo mostra o motivo que o servidor mandar em JSON: { "error": "O arquivo passa de 2 MB." }. Nas respostas 4xx valem também errors (Laravel), detail (ProblemDetails) e message. O texto entra puro, sem HTML, com até 200 caracteres; sem motivo, aparece a mensagem padrão. No envio próprio (upload), rejeite com new ImageUploadError("motivo").',
            },
            {
              name: 'Anexar arquivo',
              effect:
                'Inserir > Anexar arquivo…, só com envio configurado. O diálogo pede o arquivo e o texto do link (o padrão é o nome sem a extensão), mostra o andamento e permite cancelar. O link entra como texto comum, com o tipo e o tamanho no fim: <a class="eds-prose-file" href="…">Edital (PDF, 240 KB)</a>. O servidor responde { "url": "…" } (ou href, location) e, na recusa, o motivo como no envio de imagem. Aceite http, https ou caminho do próprio sistema.',
            },
            {
              name: 'Mídia incorporada',
              effect:
                'Só com provedores liberados por você (YouTube e Vimeo prontos; ou { id, name, hosts }). O iframe sai com sandbox, loading="lazy", referrerpolicy e title obrigatório; o endereço do YouTube vira youtube-nocookie. No editor aparece só um espaço reservado (o iframe não carrega ao editar).',
            },
            {
              name: 'Tabela avançada',
              effect:
                'Mesclar e dividir células (selecione várias com Shift ou arrastando), alternar a linha e a coluna de cabeçalho, alinhar a célula e Legenda da tabela (caption).',
            },
            {
              name: 'Código-fonte e bloco de código',
              effect:
                'Ferramentas > Código-fonte edita o HTML; ao aplicar, ele passa pelo esquema (script, style e on* somem). Inserir > Bloco de código gera pre e code; ``` e espaço no começo da linha também.',
            },
            {
              name: 'Buscar e substituir',
              effect:
                'Ctrl+F e Ctrl+H com o foco no editor (fora dele, o navegador segue com a busca dele). Contagem anunciada, Enter e Shift+Enter percorrem, Esc fecha; Substituir tudo é um passo só do histórico.',
            },
            {
              name: 'Modelos',
              effect:
                'Menu Modelos com os trechos que você fornece (templates ou data-eds-editor-templates). Um parágrafo entra no texto; o resto entra como bloco.',
            },
            {
              name: 'Colunas',
              effect:
                'Inserir > Duas ou Três colunas (div.eds-prose-columns-N), que empilham sozinhas quando não cabem; Desfazer colunas devolve os blocos.',
            },
            {
              name: 'Caracteres especiais',
              effect:
                'Grade navegável por setas (Home, End, PageUp e PageDown também), nomes em português.',
            },
            {
              name: 'Tela cheia',
              effect:
                'O editor ocupa a janela (sem a API Fullscreen), acima de cabeçalhos fixos do site, com o texto numa coluna de leitura de cerca de 72 caracteres. O resto da página fica inerte, para o foco e o leitor de tela não escaparem por trás; os toasts continuam à vista. Esc, no texto ou na barra, sai e o foco volta ao botão, que mantém o rótulo e usa aria-pressed.',
            },
            {
              name: 'Markdown',
              effect:
                'Ferramentas > Markdown mostra o conteúdo como texto e importa de volta (colar, abrir .md, baixar .md). CommonMark com tabelas, tachado e lista de termos (": descrição" abaixo do termo). O autor da citação vira a última linha dela. Sublinhado, alinhamento, fonte, colunas, tamanho e posição da imagem, nota, sobrescrito e subscrito não existem em Markdown.',
            },
            {
              name: 'Contador',
              effect:
                'Palavras e caracteres numa linha discreta. Só vira região viva com counter: { live: true }, com pausa de 1 s.',
            },
            {
              name: 'Colar do Word',
              effect:
                'Listas do Word viram listas (as interrompidas mantêm a numeração) e os estilos Citação viram citação; o lixo do Office (o:p, mso-*, classes Mso, parágrafos vazios de espaçamento, espaços não separáveis em sequência) é removido.',
            },
          ]}
        />
        <Alert tone="warning" title="LGPD e segurança">
          <p>
            Imagens são enviadas apenas para o endereço que você configura (o seu sistema); nada vai
            a terceiros. A mídia só aceita provedores que você liberar; o YouTube é incorporado pelo
            domínio sem cookies, mas o visitante ainda fala com o provedor ao ver o conteúdo salvo,
            o que pode ser transferência internacional de dados: decida com a governança do órgão.
            Sanitize o HTML no servidor pela <a href="#html-gerado">lista da edição full</a> (iframe
            só dos hosts permitidos) e valide o arquivo recebido (tipo real, tamanho, varredura),
            nunca confiando no navegador.
          </p>
        </Alert>
      </Section>

      <Section title="Teclado e acessibilidade">
        <ul className="docs-list">
          <li>
            <strong>Barra (APG Toolbar):</strong> uma só parada de Tab; ←/→ movem entre os
            controles, Home e End vão ao primeiro e ao último, Esc volta ao texto. No texto, Alt+F10
            leva à barra.
          </li>
          <li>
            <strong>Estado:</strong> negrito, itálico e afins usam <code>aria-pressed</code>; os
            selects de estilo do bloco e de fonte refletem a seleção; os botões sem efeito agora
            ficam com <code>aria-disabled</code> e continuam alcançáveis.
          </li>
          <li>
            <strong>Atalhos:</strong> Ctrl/Cmd+B, I, U e Shift+X (tachado); K (link); Z, Y ou
            Shift+Z (desfazer e refazer); Ctrl+Alt+0 (parágrafo) e Ctrl+Alt+2, 3 e 4 (títulos);
            Ctrl+Shift+7, 8 e 9 (lista numerada, com marcadores e citação); Ctrl+. e Ctrl+,
            (sobrescrito e subscrito). Shift+Enter quebra a linha.
          </li>
          <li>
            <strong>Editor estreito (menos de 30rem):</strong> a barra mostra o essencial numa linha
            e o botão "Mais opções" (<code>aria-expanded</code>) revela o resto logo abaixo.
            Recolhidos, esses controles saem do caminho das setas e do Tab; os atalhos continuam
            valendo.
          </li>
          <li>
            <strong>Menus da barra (Inserir, Tabela, Modelos):</strong> padrão APG Menu Button (
            <code>role="menu"</code>, setas, Home, End, digitação e Esc). <strong>Tabela:</strong> o
            menu Tabela (insere no tamanho que a pessoa escolher, com linha de cabeçalho, linha e
            coluna acima, abaixo, à esquerda e à direita, exclui). Dentro da tabela, Tab e Shift+Tab
            andam entre as células; na última célula (ou fora da tabela) o Tab sai do editor.
          </li>
          <li>
            <strong>Digitação rápida:</strong> <code>- </code> e <code>1. </code> criam listas (
            <code>3. </code> começa no 3); <code>&gt; </code> cria uma citação e <code>---</code>,
            uma linha divisória; <code>## </code>, <code>### </code> e <code>#### </code> criam
            títulos.
          </li>
          <li>
            <strong>Colar:</strong> o esquema descarta o que não conhece (cores, tamanhos, classes).
            Do Word, parágrafos de lista viram listas. Na edição Básica não há imagens nem mesclagem
            de células.
          </li>
          <li>
            <strong>Anúncios:</strong> ações sem retorno visual óbvio (tabela inserida, linha
            removida, link aplicado) são anunciadas de forma educada; o diálogo do link valida o
            endereço com erro visível ligado ao campo.
          </li>
        </ul>
      </Section>

      <Section title="Classes CSS">
        <ClassTable
          caption="Classes do editor e do conteúdo"
          rows={[
            {
              name: '.eds-editor',
              effect:
                'Casca do campo. Estados por atributo: data-disabled, data-readonly, data-invalid.',
            },
            {
              name: '.eds-editor-toolbar / -group / -separator',
              effect: 'Barra (role="toolbar") e seus grupos.',
            },
            {
              name: '.eds-editor-button / -select',
              effect: 'Botão (aria-pressed) e select da barra.',
            },
            {
              name: '.eds-editor-content',
              effect: 'O texto editável; data-placeholder e data-empty mostram a dica.',
            },
            {
              name: '.eds-prose',
              effect:
                'Tipografia do conteúdo rico (títulos, listas, citação, divisória, links, tabela, alinhamento e fontes; na Completa, também nota, lista de termos, figure, figcaption, pre, caption). Use também ao exibir o HTML salvo.',
            },
            {
              name: '.eds-prose-columns / -columns-2 / -columns-3 / .eds-prose-column',
              effect:
                'Colunas da edição Completa: grade que empilha sozinha em contêiner estreito.',
            },
            {
              name: '.eds-prose-figure-md / -sm / -left / -right',
              effect:
                'No figure: metade ou um terço da largura e, com -left ou -right, ao lado do texto. Sem -left nem -right, ao centro.',
            },
            {
              name: '.eds-prose-embed / -embed-16x9 / -4x3 / -1x1',
              effect:
                'Quadro com proporção fixa da mídia incorporada (o iframe preenche o quadro).',
            },
            {
              name: '.eds-editor-find / -draft / -footer / [data-fullscreen]',
              effect:
                'Painel de busca, aviso do texto não salvo, rodapé com o contador e o estado de tela cheia do editor.',
            },
          ]}
        />
      </Section>
    </>
  );
}
