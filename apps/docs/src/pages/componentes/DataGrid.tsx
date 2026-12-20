import { Alert } from '@efds-ui/react';
import { ClassTable } from '../../components/ClassTable';
import { CodeBlock } from '../../components/CodeBlock';
import { Example } from '../../components/Example';
import { PropsTable } from '../../components/PropsTable';
import { Section } from '../../components/Section';
import { UseCases } from '../../components/UseCases';
import AlturaVariavel from '../../examples/datagrid/altura-variavel';
import alturaVariavelHtml from '../../examples/datagrid/altura-variavel.html?raw';
import alturaVariavelSource from '../../examples/datagrid/altura-variavel.tsx?raw';
import ColunasVirtuais from '../../examples/datagrid/colunas-virtuais';
import colunasVirtuaisHtml from '../../examples/datagrid/colunas-virtuais.html?raw';
import colunasVirtuaisSource from '../../examples/datagrid/colunas-virtuais.tsx?raw';
import Agrupamento from '../../examples/datagrid/agrupamento';
import agrupamentoHtml from '../../examples/datagrid/agrupamento.html?raw';
import agrupamentoSource from '../../examples/datagrid/agrupamento.tsx?raw';
import Basico from '../../examples/datagrid/basico';
import basicoHtml from '../../examples/datagrid/basico.html?raw';
import basicoSource from '../../examples/datagrid/basico.tsx?raw';
import Edicao from '../../examples/datagrid/edicao';
import edicaoHtml from '../../examples/datagrid/edicao.html?raw';
import edicaoSource from '../../examples/datagrid/edicao.tsx?raw';
import EdicaoLinha from '../../examples/datagrid/edicao-linha';
import edicaoLinhaHtml from '../../examples/datagrid/edicao-linha.html?raw';
import edicaoLinhaSource from '../../examples/datagrid/edicao-linha.tsx?raw';
import Intervalo from '../../examples/datagrid/intervalo';
import intervaloHtml from '../../examples/datagrid/intervalo.html?raw';
import intervaloSource from '../../examples/datagrid/intervalo.tsx?raw';
import LinhaNova from '../../examples/datagrid/linha-nova';
import linhaNovaHtml from '../../examples/datagrid/linha-nova.html?raw';
import linhaNovaSource from '../../examples/datagrid/linha-nova.tsx?raw';
import Lote from '../../examples/datagrid/lote';
import loteSource from '../../examples/datagrid/lote.tsx?raw';
import Visoes from '../../examples/datagrid/visoes';
import visoesHtml from '../../examples/datagrid/visoes.html?raw';
import visoesSource from '../../examples/datagrid/visoes.tsx?raw';
import Remoto from '../../examples/datagrid/remoto';
import remotoSource from '../../examples/datagrid/remoto.tsx?raw';
import { cdn, cssTag, scriptTag as scriptTag_ } from '../../cdn';

const scriptTag = `${cssTag(cdn.coreCss)}
${scriptTag_(cdn.behavior)}
${scriptTag_(cdn.datagrid)}`;

const scriptApi = `const grid = EDS.datagrid.createDataGrid(document.getElementById('pedidos'), {
  columns: [
    { key: 'id', label: 'Pedido', pin: 'start' },
    { key: 'total', label: 'Total', type: 'currency', editable: true },
  ],
  data: linhas,              // modo local; ou source: '/api/pedidos' | (consulta, sinal) => Promise
  rowId: 'id',
  selectable: true,
});
grid.setData(novasLinhas);   // troca as linhas
grid.refresh();              // remoto: descarta e pede de novo
grid.getSelection();         // ids selecionados
grid.export('xlsx');         // colunas visíveis e linhas da vista
grid.destroy();`;

const contrato = `GET /api/pedidos?page=2&size=100&sort=cliente,-total&q=ana&filter[situacao]=pago
→ { "rows": [ … ], "total": 50000, "totals": { "total": 1234567.89 } }`;

const operadores = `filter[cliente]=ana                          contém (forma simples)
filter[uf]=AP&filter[uf]=PA                  é um de (lista)
filter[total][gte]=100&filter[total][lte]=500  faixa
filter[total][gt]=100                        uma condição com operador
filter[total][between]=10,50                 entre (inclusivo; decimal com ponto)
filter[uf][in]=AP,PA                         é um de (vírgula no valor vai como %2C)
filter[obs][empty]=1                         está vazio
filter[nome][logic]=or&filter[nome][0][startsWith]=Jo&filter[nome][1][contains]=ana`;

const gravacao = `grade.addEventListener('eds:datagrid-row-edit', (e) => {
  e.detail.respondWith(
    fetch('/api/pedidos/' + encodeURIComponent(e.detail.rowId), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(e.detail.values), // só as colunas alteradas
    }).then(async (resposta) => {
      const corpo = await resposta.json();
      if (resposta.ok) return corpo; // campos calculados no servidor
      throw Object.assign(new Error(corpo.message), { errors: corpo.errors });
    }),
  );
});`;

/** Medidas do benchmark (scripts/bench-datagrid.mjs, versão 1.6.0, 2026-12-19): uma execução nesta máquina. */
const medidas: [number, number, string, number, number, number, number, number, number, number][] =
  [
    [1000, 10, 'fixa', 21, 28, 28, 89, 0, 665, 0.2],
    [1000, 10, 'auto', 36, 15, 27, 88, 0, 350, 0.2],
    [1000, 100, 'fixa', 25, 30, 21, 89, 0, 665, 0.2],
    [1000, 100, 'auto', 44, 14, 25, 78, 0, 350, 0.2],
    [10000, 10, 'fixa', 33, 25, 31, 80, 0, 707, 0.5],
    [10000, 10, 'auto', 34, 28, 18, 68, 0, 518, 0.6],
    [10000, 100, 'fixa', 30, 30, 17, 68, 0, 707, 0.5],
    [10000, 100, 'auto', 48, 39, 21, 48, 0, 413, 0.6],
    [100000, 10, 'fixa', 36, 72, 41, 80, 0, 707, 4.7],
    [100000, 10, 'auto', 59, 88, 39, 62, 0, 497, 6.3],
    [100000, 100, 'fixa', 53, 92, 45, 70, 0, 707, 4.7],
    [100000, 100, 'auto', 91, 148, 42, 46, 0, 518, 6.3],
  ];

export default function DataGridPage() {
  return (
    <>
      <p className="eds-text-body-lg docs-muted">
        Grade de dados por <strong>dados</strong> (não por DOM existente) para milhares de linhas:{' '}
        <strong>virtualiza as linhas</strong> (só as visíveis existem no DOM), mantém o cabeçalho e
        colunas fixos e segue o padrão <strong>APG Grid</strong> (<code>role="grid"</code>,
        navegação célula a célula). Soma ordenação múltipla, filtro por coluna, redimensionar,
        reordenar e ocultar colunas, seleção entre páginas, ações em lote, edição na célula ou por
        linha, filtros com operadores e E/OU, agrupamento com subtotais, linha de total, exportação
        e uma fonte de dados remota. Pacote à parte, <code>@efds-ui/datagrid</code> (MIT, sem
        dependência além do <code>@efds-ui/behavior</code>).
      </p>

      <Alert tone="info" title="Experimental">
        <p>
          O DataGrid estreia como experimental: a API pode mudar em versão menor. Para tabelas
          pequenas, com linhas já no HTML, a <a href="/componentes/table">Table</a> segue sendo a
          escolha (menos JavaScript, funciona sem ele).
        </p>
      </Alert>

      <UseCases
        use={[
          'Para listas grandes (milhares a dezenas de milhares de linhas) que não cabem inteiras no DOM.',
          'Para grades de trabalho: navegação por teclado como planilha, edição na célula, seleção e exportação.',
          'Para dados remotos carregados por blocos conforme o usuário rola, com ordenação e filtro no servidor.',
        ]}
        avoid={[
          <>
            Para poucas dezenas de linhas, ou conteúdo que precisa funcionar sem JavaScript: use a{' '}
            <a href="/componentes/table">Table</a>.
          </>,
          'Para células com conteúdo rico ou leitura corrida: a grade mostra texto, em altura única ou variável.',
        ]}
      />

      <Section title="Exemplos">
        <Example
          title="10.000 linhas"
          description="Só cerca de vinte linhas existem no DOM. Role, ordene (Enter no cabeçalho, Shift+Enter para somar um critério), filtre pelo ícone do cabeçalho ou com Alt+Seta para baixo, e use as setas, Home, End, PageUp e PageDown. No exemplo em HTML são só seis linhas, lidas do JSON da própria página."
          html={basicoHtml}
          react={{ Component: Basico, source: basicoSource }}
        />
        <Example
          title="Agrupamento e totais"
          description="Agrupado por Situação, com a data mais recente e a soma do Total em cada grupo e na linha de total no rodapé. Mude os níveis no botão Agrupar (até 3). Na linha de grupo, Enter ou Espaço abre e fecha; Seta para cima vai ao grupo pai. O filtro da coluna aceita operadores (maior que, entre, começa com…) e duas condições ligadas por Todas (E) ou Qualquer (OU); os filtros ativos aparecem como etiquetas abaixo da barra."
          html={agrupamentoHtml}
          react={{ Component: Agrupamento, source: agrupamentoSource }}
        />
        <Example
          title="Fonte remota por blocos"
          description="Cinquenta mil linhas num servidor simulado: a grade pede 100 por vez conforme a rolagem, mostra faixas nas linhas ainda não carregadas e cancela o pedido anterior quando a consulta muda (digite na busca)."
          react={{ Component: Remoto, source: remotoSource }}
        />
        <Example
          title="Edição na célula"
          description="Enter ou F2 (ou duplo clique) edita; Enter grava, Esc cancela. A coluna Total valida o valor (erro mantém o editor aberto) e a Situação usa uma lista. A ordenação é controlada pelo React."
          html={edicaoHtml}
          react={{ Component: Edicao, source: edicaoSource }}
        />
        <Example
          title="Edição por linha"
          description="Enter, F2, duplo clique ou, no toque, tocar na célula já ativa abre todos os campos editáveis da linha. Tab anda entre eles e chega a Salvar e Cancelar, no rodapé da grade; Enter salva e Esc cancela. No exemplo em React a gravação é simulada: use a cidade Atlântida para ver o servidor recusar o campo."
          html={edicaoLinhaHtml}
          react={{ Component: EdicaoLinha, source: edicaoLinhaSource }}
        />
        <Example
          title="Seleção entre páginas e ações em lote"
          description="Cinco mil linhas num servidor simulado. Marque a caixa do cabeçalho e use “Selecionar todas” para incluir as que ainda não foram carregadas; desmarcar uma linha depois vira exceção. Mudar a busca limpa essa seleção, para a ação nunca atingir outra consulta."
          react={{ Component: Lote, source: loteSource }}
        />
        <Example
          title="Seleção por intervalo"
          description="Marque uma caixa e use Shift+clique em outra para marcar (ou desmarcar) tudo entre elas. Com o foco numa célula, Shift+Seta para baixo ou para cima estende a seleção uma linha por vez; Shift+Espaço faz o mesmo que o Shift+clique."
          html={intervaloHtml}
          react={{ Component: Intervalo, source: intervaloSource }}
        />
        <Example
          title="Linha nova"
          description="O botão “Nova linha” abre uma linha fixa no topo, abaixo dos títulos, com os valores iniciais de cada coluna. Enter inclui, Esc cancela. No exemplo em React a gravação é simulada: o cliente “Repetido” volta como erro 422 no campo e a linha continua aberta."
          html={linhaNovaHtml}
          react={{ Component: LinhaNova, source: linhaNovaSource }}
        />
        <Example
          title="Visões salvas"
          description="O botão “Visões” guarda filtros, ordenação, agrupamento e colunas com um nome, e volta a eles depois. Este exemplo deixa a busca de fora (include) e traz uma visão fixa do app. As visões ficam guardadas neste navegador."
          html={visoesHtml}
          react={{ Component: Visoes, source: visoesSource }}
        />
        <Example
          title="Altura de linha variável"
          description="Com rowHeight auto a linha cresce com o texto das colunas com wrap (Assunto e Resumo). Role, ordene e use PageDown: a grade mede as linhas desenhadas, guarda as alturas por id e compensa a rolagem para o que se vê não pular."
          html={alturaVariavelHtml}
          react={{ Component: AlturaVariavel, source: alturaVariavelSource }}
        />
        <Example
          title="Cento e vinte colunas"
          description="Acima de 30 colunas a grade desenha só as que cruzam a janela horizontal, mais a fixa, a da célula ativa e as da linha em edição. Role na horizontal, ou vá com End e as setas: as colunas fora da tela passam a existir quando o foco chega a elas. A aba HTML mostra o atributo com poucas colunas, para o JSON caber na página."
          html={colunasVirtuaisHtml}
          react={{ Component: ColunasVirtuais, source: colunasVirtuaisSource }}
        />
      </Section>

      <Section title="HTML puro">
        <p>
          Marque um <code>div</code> com <code>data-eds-datagrid</code>, coloque colunas e linhas
          num <code>&lt;script type="application/json"&gt;</code> dentro dele e carregue o script.
          Sem JavaScript sobra só o JSON (o DataGrid não tem versão sem script; para isso use a
          Table).
        </p>
        <CodeBlock code={scriptTag} label="Código HTML: carregar o eds-datagrid.js" />
        <p>
          O <code>eds-datagrid.js</code> liga sozinho os elementos da página e expõe{' '}
          <code>window.EDS.datagrid</code>, junto do <code>eds-behavior.js</code>, em qualquer
          ordem. Com <code>data-eds-manual</code> na tag, ligue você mesmo:
        </p>
        <CodeBlock code={scriptApi} label="Código JavaScript: EDS.datagrid" />
        <ClassTable
          caption="Atributos do elemento"
          headers={['Atributo', 'Efeito']}
          rows={[
            {
              name: 'data-eds-datagrid',
              effect: 'Liga a grade. Colunas e linhas vêm do JSON embutido.',
            },
            {
              name: 'data-eds-source',
              effect:
                'URL do modo remoto (o JSON traz só as colunas). Contrato: ?page=&size=&sort=&q=&filter[x]= e resposta { rows, total }.',
            },
            { name: 'data-eds-label', effect: 'Nome acessível da grade.' },
            { name: 'data-eds-selectable', effect: 'Mostra a coluna de seleção.' },
            {
              name: 'data-eds-edit-mode="row"',
              effect:
                'Edita a linha inteira, com Salvar e Cancelar (padrão: cell, célula a célula).',
            },
            {
              name: 'data-eds-select-all-results',
              effect:
                'Oferece “Selecionar todas as N” na fonte remota (padrão: ligado se houver bulkActions no JSON).',
            },
            { name: 'data-eds-row-id', effect: 'Chave que identifica a linha (padrão id).' },
            { name: 'data-eds-page-size', effect: 'Linhas por requisição no modo remoto (100).' },
            {
              name: 'data-eds-export',
              effect:
                'Botões de exportação na barra: csv, json, xlsx, pdf (separados por vírgula).',
            },
            {
              name: 'data-eds-preferences',
              effect: 'Chave do localStorage onde ficam larguras, ordem e colunas ocultas.',
            },
            {
              name: 'data-eds-toolbar="false"',
              effect: 'Esconde a barra (busca, colunas, exportar).',
            },
            {
              name: 'data-eds-group-by',
              effect: 'Colunas do agrupamento inicial, por vírgula (até 3; só no modo local).',
            },
            { name: 'data-eds-groups-collapsed', effect: 'Grupos começam fechados.' },
            {
              name: 'data-eds-add-row',
              effect:
                'Mostra o botão “Nova linha”. As colunas editable ou editableOnAdd entram na linha nova; defaultValue (no JSON, só valor) traz o valor inicial.',
            },
            {
              name: 'data-eds-row-height="auto"',
              effect:
                'Linhas de altura variável: crescem com o conteúdo das colunas com "wrap": true no JSON. Sem o atributo a altura é única, a do token de densidade.',
            },
            {
              name: 'data-eds-virtual-columns',
              effect:
                'Força a virtualização de colunas ("false" a desliga). Sem o atributo ela liga sozinha acima de 30 colunas visíveis.',
            },
            {
              name: 'data-eds-views="chave"',
              effect:
                'Liga as visões salvas e as guarda no localStorage (eds:views:chave). Sem a chave, o botão Visões não aparece (a menos que as visões venham do JS). Visões fixas: "views": { "presets": [...] } no JSON.',
            },
            {
              name: 'data-eds-views-include / -initial',
              effect:
                'Partes que a visão guarda (search, filters, sort, group, columns; padrão todas) / nome da visão aplicada ao iniciar.',
            },
            {
              name: 'data-eds-groupable="false"',
              effect: 'Esconde o botão Agrupar.',
            },
            {
              name: 'data-eds-totals / data-eds-export-totals="false"',
              effect:
                'Força a linha de total (padrão: aparece se alguma coluna tem aggregate) / tira o total do arquivo exportado.',
            },
            {
              name: 'data-eds-filter-chips="false"',
              effect: 'Esconde as etiquetas de filtros ativos.',
            },
          ]}
        />
        <ClassTable
          caption="Eventos (bubbles, no elemento)"
          headers={['Evento', 'detail']}
          rows={[
            { name: 'eds:datagrid-sort', effect: '{ sort } depois de ordenar pelo usuário.' },
            {
              name: 'eds:datagrid-filter',
              effect: '{ filters, search } depois de filtrar ou buscar.',
            },
            {
              name: 'eds:datagrid-select-change',
              effect:
                '{ selected, count, total }: ids selecionados (todos, inclusive os fora da busca), quantas estão entre as linhas visíveis (filtradas) e o total de linhas. O cabeçalho e o “selecionar todas” olham só as linhas visíveis. selection traz o escopo: { scope: "ids", ids } ou { scope: "all", excluded, query }, este com selected vazio.',
            },
            {
              name: 'eds:datagrid-edit',
              effect:
                'Cancelável. { rowId, key, value, previous, row, respondWith } antes de gravar a célula; preventDefault recusa.',
            },
            {
              name: 'eds:datagrid-row-edit',
              effect:
                'Cancelável. { rowId, values, previous, row, respondWith } ao salvar a linha; values e previous trazem só as colunas alteradas.',
            },
            {
              name: 'eds:datagrid-bulk-action',
              effect:
                'Cancelável. { action, selection, rows, respondWith } ao acionar um botão da barra de lote. Use selection.count na confirmação; com scope "all", rows vem vazio.',
            },
            {
              name: 'eds:datagrid-column-change',
              effect: '{ action: resize | move | hide | show, key, … }.',
            },
            {
              name: 'eds:datagrid-copy',
              effect:
                'Cancelável. { scope: selection | cell, rows, columns, text } antes de copiar com Ctrl/Cmd+C; preventDefault cancela e mudar text altera a cópia. Use para mascarar dado pessoal (LGPD).',
            },
            {
              name: 'eds:datagrid-group',
              effect: '{ groupBy } depois de mudar o agrupamento pelo botão Agrupar.',
            },
            {
              name: 'eds:datagrid-group-toggle',
              effect: '{ path, expanded } ao abrir ou fechar um grupo.',
            },
            {
              name: 'eds:datagrid-row-add',
              effect:
                'Cancelável. { values, respondWith } ao incluir a linha nova. Sem respondWith a linha entra nos dados (createRowId ou id temporário); com respondWith, o objeto devolvido é mesclado e precisa trazer o id. Fonte remota: a grade recarrega.',
            },
            {
              name: 'eds:datagrid-view-change',
              effect:
                '{ name, views, reason } com reason apply, save, update, rename, delete ou reset. name é a visão atual (null = padrão).',
            },
            { name: 'eds:datagrid-load / -error', effect: 'Bloco remoto carregado / falha.' },
          ]}
        />
        <p>
          Os métodos que mudam o estado por código (<code>setSort</code>, <code>setFilters</code>,{' '}
          <code>setSelection</code>, <code>setData</code>…) não disparam eventos: só a ação do
          usuário dispara.
        </p>
        <p>
          <code>setData</code> durante uma edição não interrompe quem digita: o editor continua
          aberto, com o texto e o foco, e os campos que a pessoa não mudou acompanham o valor novo.
          Se a linha sair da lista, a edição é cancelada e isso é falado. Na fonte remota,{' '}
          <code>refresh()</code> espera o fim da edição.
        </p>
      </Section>

      <Section title="Fonte remota">
        <p>
          Com <code>source</code> (URL ou função) a grade não guarda todas as linhas: pede blocos de{' '}
          <code>pageSize</code> conforme a rolagem, descarta o que carregou quando ordenação, filtro
          ou busca mudam e cancela, por <code>AbortController</code>, o pedido que ficou velho.
          Ordenar, filtrar e buscar passam a ser do servidor.
        </p>
        <CodeBlock code={contrato} label="Contrato da consulta (o mesmo da Table remota)" />
        <p>
          Sem <code>total</code> na resposta a grade soma enquanto o usuário rola e o{' '}
          <code>aria-rowcount</code> vira <code>-1</code> (desconhecido). &quot;Selecionar
          todas&quot;, a exportação e a contagem olham só as linhas já carregadas. Os totais vêm do
          servidor em <code>totals</code>; sem eles, não há linha de total (a grade não soma blocos
          parciais). Agrupamento no servidor ainda não existe: com fonte remota,{' '}
          <code>groupBy</code> é ignorado.
        </p>
      </Section>

      <Section title="Seleção entre páginas e ações em lote">
        <p>
          A seleção guarda os ids e sobrevive à rolagem, ao filtro e à busca. Na fonte remota, a
          barra de lote oferece <strong>Selecionar todas as N</strong> depois que todas as linhas
          carregadas estão marcadas. A seleção passa então a valer para a consulta inteira:{' '}
          <code>{"{ scope: 'all', excluded, count, query }"}</code>. Envie ao servidor a consulta e
          as exceções. Nesse escopo <code>getSelection()</code> devolve uma lista vazia, para nenhum
          código antigo agir sobre parte do conjunto.
        </p>
        <p>
          As ações vêm em <code>bulkActions</code> (<code>id</code>, <code>label</code> e{' '}
          <code>tone: &apos;danger&apos;</code>). A grade não executa nada nem pede confirmação:
          confirme as destrutivas com o diálogo <a href="/componentes/dialogos">confirm</a> e refaça
          no servidor a checagem de permissão. Passe a gravação a{' '}
          <code>detail.respondWith(promise)</code> (no React, devolva a Promise): a barra trava até
          a resposta, a seleção é limpa no sucesso e mantida, com a mensagem, na falha. Resolver com{' '}
          <code>false</code> significa que a pessoa desistiu.
        </p>
      </Section>

      <Section title="Seleção por intervalo">
        <p>
          A âncora é a última caixa marcada ou desmarcada sem Shift, guardada pelo <em>id</em> da
          linha: ordenar ou filtrar depois não a perde (se o filtro a escondeu, o Shift+clique age
          como um clique comum). Linhas de grupo são puladas. Na fonte remota o intervalo cobre só
          as linhas já carregadas e a fala diz quantas faltam: “40 selecionadas; 10 ainda não
          carregadas.”. Um intervalo gera um só evento <code>eds:datagrid-select-change</code> e uma
          só fala. Com a edição por linha aberta a seleção fica travada e a grade diz o motivo.
        </p>
      </Section>

      <Section title="Altura de linha variável">
        <p>
          Com <code>rowHeight=&quot;auto&quot;</code> (
          <code>data-eds-row-height=&quot;auto&quot;</code>) a linha cresce com o conteúdo; a coluna
          escolhe quebrar o texto com <code>wrap: true</code>. Um número, ou a ausência da opção,
          mantém o caminho de altura única, sem custo novo. A grade mede com{' '}
          <code>ResizeObserver</code> as linhas desenhadas e guarda a altura de cada uma pelo{' '}
          <em>id</em> (grupos têm a própria chave); uma linha ainda não medida usa a média das
          medidas. As posições ficam numa árvore de Fenwick: o topo de uma linha e a linha numa
          posição custam O(log n), o que mantém 100 mil linhas fluidas.
        </p>
        <p>
          Quando uma medida real troca a estimada acima da janela, a rolagem compensa a diferença a
          partir da primeira linha visível: o que se vê não pula. <code>scrollToRow</code> e as
          teclas convergem em até três passadas (rola, mede, corrige). PageDown e PageUp andam pela
          altura visível, não por um número fixo de linhas. Mudar a largura de uma coluna ou a
          densidade descarta as medidas. Funciona com grupos, edição por linha e fonte remota (os
          blocos ainda não carregados usam a média).
        </p>
      </Section>

      <Section title="Colunas virtuais">
        <p>
          Acima de 30 colunas visíveis, ou com <code>virtualColumns</code> verdadeiro, a grade
          desenha só as colunas que cruzam a janela horizontal (com folga). Ficam sempre desenhadas
          as fixas (<code>pin</code>), a coluna da célula ativa e as colunas da linha em edição; a
          linha em edição e a linha nova têm todos os campos no DOM, mesmo fora da tela. A ordem do
          DOM e o <code>aria-colindex</code> de <strong>cada</strong> célula são os da grade
          completa, e o <code>aria-colcount</code> conta todas as colunas. O espaço das omitidas é
          mantido pela grade CSS (cada célula ocupa a própria coluna), sem célula falsa.
        </p>
        <p>
          Setas, Home e End chegam a colunas que ainda não existem: a grade rola na horizontal até a
          coluna, a desenha e leva o foco a ela, que nunca cai no <code>body</code>. Copiar,
          exportar, buscar, filtrar e somar usam o modelo de dados, nunca o DOM, então o resultado
          não depende do que está desenhado. Leitores de tela leem o <code>aria-colindex</code>, não
          a posição no DOM.
        </p>
      </Section>

      <Section title="Linha nova">
        <p>
          Com <code>addRow</code> a barra ganha o botão <strong>Nova linha</strong> (e{' '}
          <code>startAddRow(valores?)</code> faz o mesmo por código). A linha abre fixa no topo,
          abaixo dos títulos, fora da ordenação e do filtro, e é sempre editada como linha inteira,
          mesmo com <code>editMode=&quot;cell&quot;</code>. Entram os campos das colunas{' '}
          <code>editable</code> ou <code>editableOnAdd</code>, com <code>defaultValue</code> (valor
          ou função). A validação é a da edição por linha: <code>validate</code> de cada coluna e{' '}
          <code>validateRow(valores, null)</code>; o segundo argumento <code>null</code> indica
          linha nova.
        </p>
        <p>
          Depois de salvar, a linha vai para o seu lugar, com foco e rolagem. Se o filtro ou a busca
          a escondem, a grade avisa: “Linha incluída. Os filtros atuais a escondem.”. Cancelar
          devolve o foco ao botão. Na fonte remota a grade sempre recarrega depois da gravação.
        </p>
      </Section>

      <Section title="Visões salvas">
        <Alert tone="warning" title="Dados pessoais nas visões">
          Filtros e buscas podem conter dado pessoal (um nome, um CPF) e uma visão fica guardada em
          texto no navegador (<code>localStorage</code>). Por isso as visões vêm{' '}
          <strong>desligadas</strong>: só existem com <code>views.storageKey</code> ou com uma lista
          do app. Use <code>views.include</code> para deixar <code>search</code> e{' '}
          <code>filters</code> de fora, ou guarde no servidor com <code>views.list</code> e{' '}
          <code>onChange</code> (aí o app responde pela retenção). O painel avisa a pessoa de que as
          visões ficam neste navegador.
        </Alert>
        <p>
          Uma visão guarda filtros, busca, ordenação, agrupamento e, das colunas, ordem, largura e
          visibilidade. O botão <strong>Visões</strong> mostra a visão atual e “(alterada)” quando o
          estado mudou depois de aplicá-la. O painel lista as visões (a atual com{' '}
          <code>aria-current</code> e barra, não só cor), e oferece Salvar visão atual, Atualizar,
          Renomear, Excluir (com confirmação) e Voltar ao padrão. O nome é obrigatório, tem até 60
          caracteres e não repete outro, sem diferenciar maiúsculas. Visões fixas (
          <code>views.presets</code>) não se renomeiam nem se excluem e vencem uma visão da pessoa
          de mesmo nome. Colunas que deixaram de existir são ignoradas ao aplicar, e um JSON
          inválido no armazenamento equivale a uma lista vazia.
        </p>
      </Section>

      <Section title="Gravação no servidor">
        <p>
          <code>eds:datagrid-edit</code> e <code>eds:datagrid-row-edit</code> aceitam{' '}
          <code>detail.respondWith(promise)</code>. Enquanto a Promise não termina, os campos ficam
          somente leitura. Se ela resolver com um objeto, os campos dele entram na linha (valores
          calculados no servidor). Se for rejeitada, a edição continua aberta com o que foi
          digitado. Um erro com <code>errors</code> no formato 422 marca cada campo:
        </p>
        <CodeBlock code={gravacao} label="Código JavaScript: gravar com erros por campo" />
      </Section>

      <Section title="Filtros com operadores">
        <p>
          Cada coluna oferece os operadores do seu tipo: texto (contém, não contém, é igual a, é
          diferente de, começa com, termina com), número e data (igual, diferente, maior, maior ou
          igual, menor, menor ou igual, entre), lista de opções (é um de, não é nenhum de) e, em
          todos, está vazio e não está vazio. Até duas condições por coluna, ligadas por Todas (E)
          ou Qualquer (OU); entre colunas a ligação é sempre E. Os operadores negativos deixam
          passar a célula vazia, como nas planilhas. Restrinja com <code>filterOperators</code> na
          coluna.
        </p>
        <p>
          O modelo (<code>FilterValue</code>) é o mesmo da Table e do <code>useTableQuery</code>, e
          as formas antigas seguem valendo e indo à URL do mesmo jeito. Filtro de uma condição que
          tem forma antiga (contém, é um de, faixa) sai na forma antiga.
        </p>
        <CodeBlock code={operadores} label="Serialização dos filtros na consulta remota" />
      </Section>

      <Section title="React">
        <p>
          Importe de <code>@efds-ui/datagrid/react</code>. O componente não tem estilo próprio:
          monta as classes do core dentro do próprio elemento. Defina <code>columns</code> fora do
          render (ou com <code>useMemo</code>).
        </p>
        <PropsTable
          caption="Props de DataGrid"
          rows={[
            {
              name: 'columns',
              type: 'DataGridColumn[]',
              required: true,
              description:
                'key, label, type (text, number, currency, percent, date), width, minWidth, sortable, filterable, filterOperators, resizable, hidden, pin (start | end), editable, editor (text | number | date | select), options, format, validate, groupable, groupFormat, aggregate (sum | avg | min | max | count | função), aggregateLabel, aggregateFormat (texto do total; o format da coluna não vale no total).',
            },
            {
              name: 'rows',
              type: 'readonly DataGridRow[]',
              description: 'Linhas em memória (modo local). Trocar a identidade atualiza a grade.',
            },
            {
              name: 'source',
              type: 'string | (query, signal) => Promise<{ rows, total? }>',
              description: 'Modo remoto. Trocar a fonte recria a grade.',
            },
            {
              name: 'pageSize',
              type: 'number',
              default: '100',
              description: 'Linhas por bloco remoto.',
            },
            {
              name: 'rowId',
              type: 'string | (row, index) => string',
              description: 'Identifica a linha na seleção e nos eventos (padrão: id).',
            },
            { name: 'label', type: 'string', description: 'Nome acessível da grade.' },
            {
              name: 'selectable',
              type: 'boolean',
              default: 'false',
              description: 'Coluna de seleção.',
            },
            {
              name: 'toolbar',
              type: 'boolean',
              default: 'true',
              description: 'Busca, colunas e exportação.',
            },
            {
              name: 'rowLabel',
              type: '(row, index) => string',
              description:
                'Nome da caixa de seleção da linha (“Selecionar {rótulo}”). Padrão: o valor da primeira coluna visível; sem rótulo, “Selecionar linha N”.',
            },
            {
              name: 'copy',
              type: 'boolean',
              default: 'true',
              description:
                'Ctrl/Cmd+C copia como TSV as linhas selecionadas ou, sem seleção, a célula ativa.',
            },
            {
              name: 'position',
              type: 'boolean',
              default: 'true',
              description: 'Mostra “Linha X de N” na barra (some com toolbar={false}).',
            },
            {
              name: 'onBeforeCopy',
              type: '(detail) => void | false',
              description:
                'Antes de copiar: { scope, rows, columns, text }. false cancela; reescrever detail.text altera o que é copiado (ex.: mascarar CPF).',
            },
            {
              name: 'exportFormats / exportOptions',
              type: 'ExportFormat[] / ExportOptions',
              description: 'Botões de exportação da barra e as opções do arquivo.',
            },
            {
              name: 'sort / onSortChange',
              type: 'SortCriterion[] / (sort) => void',
              description: 'Ordenação controlada.',
            },
            {
              name: 'filters / onFiltersChange',
              type: 'Record<string, FilterValue> / (filters, search) => void',
              description: 'Filtros por coluna controlados.',
            },
            {
              name: 'groupBy / onGroupByChange',
              type: 'string[] / (groupBy) => void',
              description:
                'Agrupamento (até 3 colunas, só no modo local); controlado quando vem com onGroupByChange.',
            },
            {
              name: 'groupsExpanded',
              type: 'boolean',
              default: 'true',
              description: 'Estado inicial dos grupos.',
            },
            {
              name: 'groupable',
              type: 'boolean',
              default: 'true',
              description: 'Botão Agrupar na barra.',
            },
            {
              name: 'totals / exportTotals',
              type: 'boolean',
              description:
                'Linha de total no rodapé (padrão: se alguma coluna tem aggregate) / total no CSV, XLSX e PDF (padrão true).',
            },
            {
              name: 'filterChips',
              type: 'boolean',
              default: 'true',
              description: 'Etiquetas dos filtros ativos abaixo da barra, com Limpar filtros.',
            },
            {
              name: 'selectedIds / onSelectedIdsChange',
              type: 'string[] / (ids) => void',
              description:
                'Seleção controlada, só por ids (a de todos os resultados fica em onSelectionChange).',
            },
            {
              name: 'onSelectionChange',
              type: '(selection: DataGridSelection) => void',
              description: 'Seleção com o escopo (ids ou all, com exceções e consulta).',
            },
            {
              name: 'selectAllResults',
              type: 'boolean',
              description:
                'Oferece “Selecionar todas as N” na fonte remota (padrão: ligado com bulkActions).',
            },
            {
              name: 'bulkActions / onBulkAction',
              type: 'DataGridBulkAction[] / (detail) => void | false | Promise',
              description:
                'Botões da barra de lote e a ação. A Promise devolvida trava a barra até terminar; resolver com false mantém a seleção.',
            },
            {
              name: 'editMode',
              type: "'cell' | 'row'",
              default: "'cell'",
              description: 'Edita célula a célula ou a linha inteira.',
            },
            {
              name: 'validateRow',
              type: '(values, row: DataGridRow | null) => Record<string, string> | null',
              description:
                'Regras entre campos na edição por linha: recebe a linha já com os valores novos e a original (null na linha nova); devolve mensagens por chave de coluna.',
            },
            {
              name: 'addRow / createRowId / onRowAdd',
              type: 'boolean / () => string / (detail) => void | false | Promise',
              description:
                'Botão “Nova linha”. onRowAdd recebe { values, respondWith }; devolver uma Promise espera o servidor (o objeto resolvido é mesclado e traz o id), rejeitar com errors marca os campos, false mantém a linha aberta. createRowId gera o id da linha incluída só no navegador.',
            },
            {
              name: 'views / onViewChange',
              type: 'ViewsConfig / (detail) => void',
              description:
                'Visões salvas, desligadas por padrão. ViewsConfig: storageKey (localStorage), list + onChange (o app guarda), presets (fixas), include (search, filters, sort, group, columns), initial. Filtros e busca podem ter dado pessoal: veja o aviso da seção Visões salvas.',
            },
            {
              name: 'onCellEdit / onRowEdit',
              type: '(detail) => void | false | Promise',
              description:
                'Edição confirmada. false recusa; uma Promise mantém a edição aberta até o servidor responder.',
            },
            {
              name: 'onColumnChange / onBlockLoad / onLoadError',
              type: 'funções',
              description: 'Redimensionar, mover, ocultar; bloco remoto carregado; falha de carga.',
            },
            {
              name: 'rowHeight',
              type: "number | 'auto'",
              description:
                "Altura da linha em px (padrão: a da densidade). 'auto' deixa a linha crescer com o conteúdo das colunas com wrap.",
            },
            {
              name: 'virtualColumns',
              type: 'boolean',
              description:
                'Desenha só as colunas da janela horizontal. Padrão: automático acima de 30 colunas visíveis; true e false forçam.',
            },
            {
              name: 'overscan',
              type: 'number',
              default: '6',
              description: 'Linhas extras além da janela.',
            },
            {
              name: 'locale / currency',
              type: 'string',
              default: "'pt-BR' / 'BRL'",
              description: 'Formatação de datas e números.',
            },
            {
              name: 'preferencesKey',
              type: 'string',
              description: 'Guarda larguras, ordem e colunas ocultas no localStorage.',
            },
            {
              name: 'texts',
              type: 'Partial<DataGridTexts>',
              description: 'Todos os textos internos (padrão pt-BR).',
            },
            {
              name: 'ref',
              type: 'DataGridHandle',
              description:
                'setData, setColumns, refresh, setSort, setFilters, setSearch, setGroupBy, expandAll, collapseAll, getSelection, getSelectionState, clearSelection, selectAllResults, scrollToRow, focusCell, export, startAddRow, getViews, getCurrentView, applyView, saveView, renameView, removeView, setViews.',
            },
          ]}
        />
      </Section>

      <Section title="Teclado e acessibilidade">
        <ul>
          <li>
            <strong>Padrão APG Grid:</strong> <code>role="grid"</code> com{' '}
            <code>aria-rowcount</code> e <code>aria-colcount</code> (o total, mesmo com linhas fora
            do DOM), e <code>aria-rowindex</code>/<code>aria-colindex</code> em cada linha e célula.
            Um só tab stop (roving tabindex): Tab entra na célula ativa e Tab seguinte sai da grade.
          </li>
          <li>
            <strong>Navegação:</strong> setas entre células (o cabeçalho é a primeira linha), Home e
            End na linha, Ctrl+Home e Ctrl+End nas pontas da grade, PageUp e PageDown por página. A
            linha ativa nunca sai do DOM, então o foco não se perde ao rolar.
          </li>
          <li>
            <strong>Cabeçalho:</strong> Enter ou Espaço ordena (Shift soma um critério; o número da
            ordem aparece e <code>aria-sort</code> marca a primária); Alt+Seta para baixo ou F4 abre
            o filtro; Alt+Seta para os lados redimensiona (Shift = passo maior); Ctrl+Shift+Seta
            reordena.
          </li>
          <li>
            <strong>Agrupamento:</strong> com grupos a grade passa a <code>role="treegrid"</code>; a
            linha de grupo tem <code>aria-level</code>, <code>aria-expanded</code>,{' '}
            <code>aria-posinset</code> e <code>aria-setsize</code> e uma célula por coluna, para os
            subtotais ficarem sob as colunas (cada um com o nome da agregação, oculto). Enter ou
            Espaço em qualquer célula da linha de grupo abre e fecha; as setas para os lados
            continuam andando entre células; Seta para cima numa linha filha chega ao grupo pai.
            Fechar o grupo com o foco dentro leva o foco à linha do grupo, na mesma coluna.
          </li>
          <li>
            <strong>Total:</strong> linha fixa no rodapé, alcançável pelas setas e por Ctrl+End,
            somente leitura; a rolagem reserva o espaço dela (WCAG 2.4.11). Some quando nenhuma
            linha passa no filtro.
          </li>
          <li>
            <strong>Filtro:</strong> operador em lista, condições em grupos nomeados (Condição 1 e
            2), erro visível no próprio campo e foco no primeiro inválido; Aplicar e Limpar devolvem
            o foco ao botão do cabeçalho, cujo nome cita o filtro ativo. Remover uma etiqueta leva o
            foco à etiqueta seguinte (ou ao botão de filtro da coluna).
          </li>
          <li>
            <strong>Seleção:</strong> Espaço na linha, Ctrl+A seleciona tudo, caixa de marcação no
            cabeçalho com estado misto; <code>aria-selected</code> em cada linha. A linha de grupo
            tem caixa própria, mista quando só parte do grupo está marcada; nela, Espaço e Enter
            marcam o grupo em vez de abrir e fechar. A barra de lote não rouba o foco ao aparecer e,
            ao sumir, devolve o foco à célula ativa.
          </li>
          <li>
            <strong>Copiar:</strong> Ctrl/Cmd+C copia as linhas selecionadas (texto com tabulação,
            uma linha por registro, colunas visíveis na ordem atual) ou a célula ativa, com os
            valores formatados; anuncia “N linhas copiadas” (ou “Não foi possível copiar.”). Havendo
            linhas selecionadas, copia as linhas, não a célula ativa; na fonte remota as marcadas em
            blocos ainda não carregados ficam de fora e a fala diz quantas. Não age dentro de campo
            de edição nem com texto selecionado à mão. Escute <code>eds:datagrid-copy</code> para
            mascarar dados pessoais antes da cópia.
          </li>
          <li>
            <strong>Posição:</strong> a barra mostra “Linha X de N” (N respeita filtro e busca) e
            conta só linhas de dados; o leitor de tela ouve o índice com o cabeçalho (
            <code>aria-rowindex</code>, a primeira linha de dados é a 2).
          </li>
          <li>
            <strong>Edição:</strong> Enter ou F2 abre o editor (nome &quot;Editar coluna&quot;),
            Enter grava, Esc cancela e devolve o foco à célula. Valor inválido mantém o editor
            aberto, com <code>aria-invalid</code> e a mensagem visível no rodapé da grade, ligada ao
            campo por <code>aria-describedby</code>; acionar a mensagem leva ao campo. Na edição por
            linha, a busca, o cabeçalho e a seleção ficam sem efeito até salvar ou cancelar.
          </li>
          <li>
            <strong>Intervalo:</strong> Shift+clique na caixa, Shift+Espaço em qualquer célula e
            Shift+Seta para baixo ou para cima em qualquer célula, estendem ou encolhem a seleção;
            cada intervalo é dito uma vez (“4 selecionadas.”), e a seleção travada pela edição diz o
            motivo.
          </li>
          <li>
            <strong>Linha nova:</strong> o foco vai ao primeiro campo, os erros ficam visíveis por
            campo na barra, ligados por <code>aria-describedby</code>, e cancelar devolve o foco ao
            botão “Nova linha”. A inclusão é dita (“Linha incluída.”), inclusive quando o filtro a
            esconde.
          </li>
          <li>
            <strong>Visões:</strong> o painel é um popup com foco no botão de volta; a visão atual
            tem <code>aria-current</code>; o erro do nome é <code>role=&quot;alert&quot;</code> e
            Esc volta da edição do nome à lista sem fechar o painel; salvar, renomear, excluir e
            aplicar são ditos na região de status.
          </li>
          <li>
            <strong>Anúncios:</strong> contagem de linhas, ordenação (&quot;Ordenado por Valor,
            decrescente&quot;), colunas exibidas ou ocultas, redimensionamento e edição, em região{' '}
            <code>role="status"</code>. Estados vazio, carregando e erro (com &quot;Tentar de
            novo&quot;) são visíveis na grade; a falha de carga é <code>role="alert"</code> e o
            botão fica na ordem de Tab logo depois da grade.
          </li>
          <li>
            <strong>Reflow e foco:</strong> colunas fixas deixam de fixar quando passam de 60% da
            largura; a rolagem reserva o espaço delas e do cabeçalho (WCAG 2.4.11). Cor nunca é o
            único sinal: filtro ativo tem ponto, ordenação tem chevron e número.
          </li>
        </ul>
        <p>
          Limitações: reordenar colunas é só por teclado (sem arrastar); linhas de altura única;
          agrupamento só no modo local; a seleção por intervalo na fonte remota cobre só as linhas
          carregadas; a visão atual não é guardada entre visitas (só a lista); subtotais não entram
          na exportação; o popover mostra até duas condições por coluna; o arrasto da borda de
          redimensionar não tem teste automatizado; leitor de tela e toque reais ainda por validar.
        </p>
      </Section>

      <Section title="Desempenho">
        <p>
          O benchmark é o script <code>scripts/bench-datagrid.mjs</code> (
          <code>pnpm bench:datagrid</code>
          ), que roda só sob demanda, fora do CI, no Chrome do Playwright. Para 1 mil, 10 mil e 100
          mil linhas, com 10 e 100 colunas, em altura única e variável, mede a montagem, a ordenação
          e o filtro (até dois quadros depois), os quadros por segundo e a tarefa mais longa durante
          uma descida de 3 segundos, a memória do JS usada pela grade e a quantidade de nós do DOM.
          Os dados são fictícios, com semente fixa, e o resultado sai em JSON com a máquina, a
          versão e a data.
        </p>
        <div
          className="eds-table-wrap"
          // A região rola em tela estreita: precisa de foco pelo teclado.
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          role="region"
          aria-label="Medidas do benchmark"
        >
          <table className="eds-table eds-table-compact">
            <caption>
              Medidas da versão 1.6.0 em 2026-12-19 (AMD Ryzen 7 8700F 8-Core Processor, 16 núcleos,
              16 GB, Chrome 159.0.8154.112), uma execução por linha
            </caption>
            <thead>
              <tr>
                <th scope="col">Linhas</th>
                <th scope="col">Colunas</th>
                <th scope="col">Altura</th>
                <th scope="col">Montar (ms)</th>
                <th scope="col">Ordenar (ms)</th>
                <th scope="col">Filtrar (ms)</th>
                <th scope="col">Quadros/s</th>
                <th scope="col">Maior tarefa (ms)</th>
                <th scope="col">Nós do DOM</th>
                <th scope="col">Memória (MB)</th>
              </tr>
            </thead>
            <tbody>
              {medidas.map((m) => (
                <tr key={m.slice(0, 3).join('-')}>
                  {m.map((v, i) => (
                    <td key={i}>{typeof v === 'number' ? v.toLocaleString('pt-BR') : v}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Limitações: é uma máquina, um navegador e uma execução por linha, então valores pequenos
          variam de uma rodada para outra; os quadros por segundo são limitados pela taxa de
          atualização da tela e a coleta de lixo pode cair no meio de uma medida. A memória é o
          custo da grade depois de gerar as linhas, sem contá-las. Não há comparação com outras
          grades: os números são só os nossos e servem para você repetir a medida na sua máquina.
        </p>
      </Section>

      <Section title="Classes CSS">
        <ClassTable
          caption="Classes do DataGrid"
          rows={[
            {
              name: '.eds-datagrid',
              effect: 'Casca. Altura: --eds-datagrid-height (padrão 12 linhas).',
            },
            {
              name: '.eds-datagrid-toolbar / -search / -count / -actions',
              effect: 'Barra com busca, contagem e ações.',
            },
            {
              name: '.eds-datagrid-viewport / -grid / -head / -body / -row / -cell',
              effect: 'Estrutura da grade; role="grid" no -grid.',
            },
            {
              name: '.eds-datagrid-hcell [aria-sort]',
              effect: 'Célula do cabeçalho; aria-sort e data-sort-dir mostram a ordem.',
            },
            {
              name: '[aria-selected="true"]',
              effect: 'Linha selecionada: fundo e barra na primeira célula.',
            },
            {
              name: '[data-pin="start|end"], [data-pin-edge]',
              effect: 'Coluna fixa e a última do grupo.',
            },
            { name: '[data-editing]', effect: 'Célula ou linha em edição.' },
            {
              name: '.eds-datagrid-bulk',
              effect: 'Barra de lote no rodapé da grade (com as classes .eds-table-bulk-*).',
            },
            {
              name: '.eds-datagrid-edit / -edit-title / -edit-errors / -edit-error / -edit-actions',
              effect: 'Barra de edição: título, erros que levam ao campo, Salvar e Cancelar.',
            },
            {
              name: '.eds-datagrid-group [data-level] / -group-label',
              effect:
                'Linha de grupo (níveis 1 a 3, recuo por --_dg-level) e a célula com ícone, nome e contagem.',
            },
            {
              name: '.eds-datagrid-add-row',
              effect:
                'Linha nova (data-editing), dentro do .eds-datagrid-head, abaixo dos títulos.',
            },
            {
              name: '.eds-datagrid-views / -view-list / -view / -view-apply [aria-current] / -view-fixed',
              effect: 'Painel de visões: lista, visão atual marcada e selo das fixas.',
            },
            {
              name: '.eds-datagrid-foot / .eds-datagrid-total',
              effect: 'Rodapé fixo com a linha de total geral.',
            },
            {
              name: '.eds-datagrid-filters / -chip-remove',
              effect: 'Etiquetas dos filtros ativos e o botão de remover.',
            },
            {
              name: '.eds-datagrid-pop-condition / -pop-logic / -pop-add',
              effect: 'Condição do filtro, escolha E/OU e Adicionar condição.',
            },
            { name: '[data-loading]', effect: 'Linha remota ainda não carregada.' },
            {
              name: '.eds-datagrid-overlay / -pop',
              effect: 'Vazio, carregando e erro; popup de filtro e colunas.',
            },
          ]}
        />
        <p>
          A altura da linha vem do token de densidade (<code>--eds-table-row-height</code>); o JS
          mede a linha e só grava a geometria (<code>--_dg-*</code>) em custom properties.
        </p>
      </Section>
    </>
  );
}
