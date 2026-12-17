import { Alert } from '@efds-ui/react';
import { ClassTable } from '../../components/ClassTable';
import { CodeBlock } from '../../components/CodeBlock';
import { Example } from '../../components/Example';
import { PropsTable } from '../../components/PropsTable';
import { Section } from '../../components/Section';
import { UseCases } from '../../components/UseCases';
import Agrupamento from '../../examples/datagrid/agrupamento';
import agrupamentoHtml from '../../examples/datagrid/agrupamento.html?raw';
import agrupamentoSource from '../../examples/datagrid/agrupamento.tsx?raw';
import Basico from '../../examples/datagrid/basico';
import basicoHtml from '../../examples/datagrid/basico.html?raw';
import basicoSource from '../../examples/datagrid/basico.tsx?raw';
import Edicao from '../../examples/datagrid/edicao';
import edicaoHtml from '../../examples/datagrid/edicao.html?raw';
import edicaoSource from '../../examples/datagrid/edicao.tsx?raw';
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

export default function DataGridPage() {
  return (
    <>
      <p className="eds-text-body-lg docs-muted">
        Grade de dados por <strong>dados</strong> (não por DOM existente) para milhares de linhas:{' '}
        <strong>virtualiza as linhas</strong> (só as visíveis existem no DOM), mantém o cabeçalho e
        colunas fixos e segue o padrão <strong>APG Grid</strong> (<code>role="grid"</code>,
        navegação célula a célula). Soma ordenação múltipla, filtro por coluna, redimensionar,
        reordenar e ocultar colunas, seleção, edição na célula, filtros com operadores e E/OU,
        agrupamento com subtotais, linha de total, exportação e uma fonte de dados remota. Pacote à
        parte, <code>@efds-ui/datagrid</code> (MIT, sem dependência além do{' '}
        <code>@efds-ui/behavior</code>).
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
          'Para linhas de altura variável ou células com conteúdo rico (a altura da linha é uma só, a da densidade).',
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
                '{ selected, count, total }: ids selecionados (todos, inclusive os fora da busca), quantas estão entre as linhas visíveis (filtradas) e o total de linhas. O cabeçalho e o “selecionar todas” olham só as linhas visíveis.',
            },
            {
              name: 'eds:datagrid-edit',
              effect:
                'Cancelável. { rowId, key, value, previous, row } antes de gravar a edição; preventDefault recusa.',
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
            { name: 'eds:datagrid-load / -error', effect: 'Bloco remoto carregado / falha.' },
          ]}
        />
        <p>
          Os métodos que mudam o estado por código (<code>setSort</code>, <code>setFilters</code>,{' '}
          <code>setSelection</code>, <code>setData</code>…) não disparam eventos: só a ação do
          usuário dispara.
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
              description: 'Seleção controlada.',
            },
            {
              name: 'onCellEdit',
              type: '(detail) => void | false',
              description: 'Edição confirmada; devolver false recusa a gravação.',
            },
            {
              name: 'onColumnChange / onBlockLoad / onLoadError',
              type: 'funções',
              description: 'Redimensionar, mover, ocultar; bloco remoto carregado; falha de carga.',
            },
            {
              name: 'rowHeight',
              type: 'number',
              description: 'Altura da linha em px (padrão: a da densidade).',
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
                'setData, setColumns, refresh, setSort, setFilters, setSearch, setGroupBy, expandAll, collapseAll, getSelection, scrollToRow, focusCell, export.',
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
            cabeçalho com estado misto; <code>aria-selected</code> em cada linha.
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
            aberto, <code>aria-invalid</code>, e a mensagem é anunciada.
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
          agrupamento só no modo local, sem caixa de seleção por grupo; subtotais não entram na
          exportação; o popover mostra até duas condições por coluna; o arrasto da borda de
          redimensionar não tem teste automatizado; leitor de tela e toque reais ainda por validar.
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
            { name: '[data-editing]', effect: 'Célula em edição.' },
            {
              name: '.eds-datagrid-group [data-level] / -group-label',
              effect:
                'Linha de grupo (níveis 1 a 3, recuo por --_dg-level) e a célula com ícone, nome e contagem.',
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
