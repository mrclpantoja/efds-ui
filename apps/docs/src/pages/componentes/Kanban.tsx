import { ClassTable } from '../../components/ClassTable';
import { CodeBlock } from '../../components/CodeBlock';
import { Example } from '../../components/Example';
import { PropsTable } from '../../components/PropsTable';
import { Section } from '../../components/Section';
import { UseCases } from '../../components/UseCases';
import { toHref } from '../../router';
import basicoHtml from '../../examples/kanban/basico.html?raw';
import Basico from '../../examples/kanban/basico';
import basicoSource from '../../examples/kanban/basico.tsx?raw';
import limiteHtml from '../../examples/kanban/limite.html?raw';
import Limite from '../../examples/kanban/limite';
import limiteSource from '../../examples/kanban/limite.tsx?raw';

const eventosHtml = `<script>
  const quadro = document.querySelector('[data-eds-kanban]');

  // Pergunta antes de aceitar. O cartão já está no destino: preventDefault() o devolve ao lugar.
  quadro.addEventListener('eds:kanban-beforechange', (event) => {
    const { id, toId } = event.detail;
    if (toId === 'feito' && !podeConcluir(id)) {
      event.detail.reason = 'Falta aprovação do financeiro.'; // falado a quem usa leitor de tela
      event.preventDefault();
    }
  });

  // Mudança aceita (arrasto, teclado ou menu "Mover para…").
  quadro.addEventListener('eds:kanban-change', (event) => {
    const { id, fromId, toId, fromIndex, toIndex, source } = event.detail;
    fetch('/api/cartoes/' + id, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ coluna: toId, posicao: toIndex }),
    });
  });
</script>`;

const reactCodigo = `import { Kanban, KanbanCard, Tag, type KanbanColumnData } from '@efds-ui/react';

const [colunas, setColunas] = useState<KanbanColumnData[]>(inicial);

<Kanban
  columns={colunas}
  onChange={(proximas, mudanca) => {
    setColunas(proximas);
    // mudanca: { id, from, to, fromIndex, toIndex } (from e to são ids de coluna)
    salvar(mudanca);
  }}
  onBeforeChange={(mudanca) => (mudanca.to === 'feito' && !podeConcluir(mudanca.id)
    ? 'Falta aprovação do financeiro.'  // texto = recusa com motivo; false = recusa sem motivo
    : undefined)}
  blockOverLimit
  renderCard={(cartao) => (
    <KanbanCard title={cartao.label} description={cartao.description} meta={cartao.meta} />
  )}
/>`;

export default function KanbanPage() {
  return (
    <>
      <p className="eds-text-body-lg docs-muted">
        Quadro de colunas com cartões, montado sobre o{' '}
        <a href={toHref('/componentes/sortable')}>Sortable</a>: arrastar com mouse ou toque, teclado
        completo e, para o toque, um menu &quot;Mover para…&quot; em cada cartão. Cada coluna pode
        ter um limite de cartões em andamento (WIP) que avisa em texto e forma, sem depender só da
        cor.
      </p>

      <UseCases
        use={[
          'Para acompanhar etapas de um fluxo (A fazer, Em andamento, Feito) com poucos cartões por coluna.',
          'Para limitar o trabalho em andamento por etapa (limite de cartões).',
          'Para quem usa só HTML, pelo eds-behavior.js completo, ou em React, controlado.',
        ]}
        avoid={[
          'Para listas longas (centenas de cartões): o arrasto fica impreciso. Pagine ou filtre no servidor.',
          <>
            Para só reordenar uma lista: use o{' '}
            <a href={toHref('/componentes/sortable')}>Sortable</a>.
          </>,
          'Quando a coluna é decidida por regra dos dados (status calculado): mostre o status em uma tabela.',
        ]}
      />

      <Section title="Exemplos">
        <Example
          title="Quadro com limite que só avisa"
          description={
            <>
              A coluna <strong>Em andamento</strong> tem limite 2. Passando dele, a coluna ganha
              contorno tracejado, o contador mostra &quot;3 de 2&quot;, o aviso &quot;Limite
              excedido&quot; aparece em texto e a mudança é anunciada. Teclado: Espaço pega e solta,
              ←/→ (ou PageUp/PageDown) trocam de coluna, ↑/↓ mudam a posição, Esc cancela; a fala
              cita a coluna (&quot;Movido para Em andamento, posição 2 de 3.&quot;). A posição
              falada é a que ficou depois de o seu código reagir à mudança; se a ordem não importa,
              troque os textos <code>dropped</code> e <code>movedToList</code> por frases sem
              posição. No toque, use <strong>Mover para…</strong>.
            </>
          }
          html={basicoHtml}
          react={{ Component: Basico, source: basicoSource }}
        />
        <Example
          title="Limite que bloqueia e regra própria"
          description={
            <>
              Com <code>data-eds-limit-block</code> (React: <code>blockOverLimit</code>), soltar
              numa coluna cheia é recusado: o cartão volta e a recusa é falada. Para outra regra,
              ouça <code>eds:kanban-beforechange</code> (React: <code>onBeforeChange</code>). Aqui
              também é recusado concluir o cartão &quot;Conciliar extrato&quot;.
            </>
          }
          html={limiteHtml}
          react={{ Component: Limite, source: limiteSource }}
        />
        <div className="docs-example">
          <h3 className="eds-text-h4">Eventos e onChange</h3>
          <p className="docs-muted">
            Os dois eventos saem na raiz <code>[data-eds-kanban]</code> e fazem bubble.{' '}
            <code>eds:kanban-beforechange</code> é cancelável e <code>eds:kanban-change</code> só
            sai se o movimento ficou. Reordenar dentro da mesma coluna também passa por eles (
            <code>fromId === toId</code>).
          </p>
          <CodeBlock code={eventosHtml} label="Código HTML: ouvir os eventos do Kanban" />
          <CodeBlock code={reactCodigo} label="Código React: Kanban controlado" />
        </div>
      </Section>

      <Section title="API React">
        <PropsTable
          caption="Props de Kanban"
          rows={[
            {
              name: 'columns',
              type: 'KanbanColumnData[]',
              required: true,
              description: (
                <>
                  Colunas: <code>{'{ id, title, cards, limit? }'}</code>. Cada cartão é{' '}
                  <code>{'{ id, label?, description?, meta?, disabled? }'}</code>.
                </>
              ),
            },
            {
              name: 'onChange',
              type: '(columns: KanbanColumnData[], change: KanbanChange) => void',
              description: (
                <>
                  Chamado depois de um movimento aceito (arrasto, teclado ou menu), com todas as
                  colunas. <code>change</code> traz <code>id</code>, <code>from</code>,{' '}
                  <code>to</code> (ids das colunas), <code>fromIndex</code> e <code>toIndex</code>.
                  Estado controlado: devolva as colunas ao <code>columns</code>.
                </>
              ),
            },
            {
              name: 'onBeforeChange',
              type: '(change: KanbanChange) => boolean | string | void | Promise<boolean | string | void>',
              description:
                'Pergunta antes de aceitar. false recusa; um texto recusa com o motivo (falado). Recusado, o cartão volta e onChange não é chamado. Com uma promise (salvar no servidor), o cartão se move na hora, fica aria-busy e travado; se ela rejeitar (a mensagem do Error é o motivo) ou resolver false, onChange é chamado de novo com as colunas de antes e só a recusa é falada (a recusa devolve apenas este cartão à origem, sem desfazer movimentos de outros). Passando de 500 ms, "Salvando…" é anunciado uma vez. Enquanto pende, "Mover para…" fica bloqueado.',
            },
            {
              name: 'blockOverLimit',
              type: 'boolean',
              default: 'false',
              description: 'Recusa soltar numa coluna que já está no limite.',
            },
            {
              name: 'renderCard',
              type: '(card: T, column: KanbanColumnData<T>) => ReactNode',
              default: '<KanbanCard …/>',
              description: 'Conteúdo do cartão. O pegador e o menu "Mover para…" vêm do Kanban.',
            },
            {
              name: 'moveMenu',
              type: 'boolean',
              default: 'true',
              description: 'Menu "Mover para…" em cada cartão (alternativa ao arrasto no toque).',
            },
            {
              name: 'headingLevel',
              type: '2 | 3 | 4 | 5 | 6',
              default: '3',
              description: 'Nível dos títulos das colunas.',
            },
            {
              name: 'texts',
              type: 'Partial<KanbanTexts>',
              description: (
                <>
                  Contador, aviso de limite, recusas, &quot;Mover para…&quot;, falas de mover e
                  soltar, coluna vazia e <code>sortable</code> (instruções do Sortable por baixo).
                  Também chegam pelo <code>LocaleProvider</code> (<code>texts.kanban</code>).
                </>
              ),
            },
          ]}
        />
        <PropsTable
          caption="Props de KanbanColumn e KanbanCard (para quem monta o quadro à mão)"
          rows={[
            {
              name: 'KanbanColumn: title, count, limit, headingLevel',
              type: 'string, number, number?, 2–6',
              description:
                'Região da coluna com cabeçalho (título, contador e aviso de limite). Dentro vai um Sortable com className="eds-kanban-list".',
            },
            {
              name: 'KanbanCard: title, description, meta',
              type: 'ReactNode',
              description: 'Conteúdo do cartão com as classes do core.',
            },
          ]}
        />
      </Section>

      <Section title="Classes, atributos e eventos HTML">
        <p>
          Por script, use o <code>eds-behavior.js</code> completo: o{' '}
          <code>eds-behavior-core.js</code> não inclui os componentes experimentais. Cada{' '}
          <code>.eds-kanban-list</code> é um <code>data-eds-sortable</code>, e todas levam o mesmo{' '}
          <code>data-eds-group</code>.
        </p>
        <ClassTable
          caption="Classes e atributos do Kanban"
          headers={['Classe, atributo ou evento', 'Efeito']}
          rows={[
            {
              name: '[data-eds-kanban]',
              effect:
                'Na raiz .eds-kanban: liga contador, limite, o pedido cancelável e o menu Mover para….',
            },
            {
              name: '--eds-kanban-column-min',
              effect:
                'Largura mínima da coluna (padrão 16rem), no .eds-kanban ou num elemento acima dele.',
            },
            {
              name: 'data-eds-limit-block',
              effect: 'Na raiz: recusa soltar numa coluna que já está no limite.',
            },
            {
              name: '.eds-kanban-column[data-id]',
              effect:
                'Coluna. data-id (ou id) a nomeia nos eventos e é o destino do menu Mover para….',
            },
            {
              name: 'data-eds-limit="N"',
              effect:
                'Na coluna: limite de cartões. Passando dele a coluna ganha [data-over], contorno tracejado e o texto de aviso.',
            },
            {
              name: '.eds-kanban-column-header, -title, -count, -warning',
              effect:
                'Cabeçalho, título, contador e aviso. O JS cria o contador e o aviso se faltarem.',
            },
            {
              name: '.eds-kanban-list.eds-sortable',
              effect:
                'Lista de cartões (Sortable do grupo). data-eds-empty="…" é o texto de vazia.',
            },
            {
              name: '.eds-sortable-item.eds-kanban-card[data-id]',
              effect:
                'Cartão, com .eds-sortable-handle e .eds-kanban-card-body (-title, -text, -meta, -actions).',
            },
            {
              name: '[data-eds-kanban-move-to="id-da-coluna"]',
              effect:
                'Botão dentro do cartão (num Dropdown) que o move ao fim da coluna. A opção da própria coluna fica oculta.',
            },
            {
              name: 'eds:kanban-beforechange',
              effect:
                'Cancelável, na raiz. detail: item, id, from, to (colunas), fromId, toId, fromIndex, toIndex, source ("drag" ou "menu"), reason (você preenche) e respondWith(promise) para salvar no servidor: enquanto pende o cartão fica aria-busy e travado; rejeitar (ou resolver false) devolve o cartão e fala a recusa, sem antes falar "solto em".',
            },
            {
              name: 'eds:kanban-change',
              effect: 'Na raiz, depois de um movimento aceito. Mesmo detail.',
            },
          ]}
        />
      </Section>

      <Section title="Acessibilidade">
        <ul>
          <li>
            Cada coluna é uma região nomeada pelo título e a lista leva o mesmo nome; o pegador traz
            &quot;Mover {'{cartão}'}&quot; e a instrução de teclado.
          </li>
          <li>
            Arrastar nunca é o único caminho (WCAG 2.5.7): teclado e menu &quot;Mover para…&quot;
            fazem o mesmo.
          </li>
          <li>
            O limite excedido aparece como texto, borda tracejada e anúncio; a cor reforça, não
            informa sozinha.
          </li>
          <li>
            Falta validar com leitor de tela e toque reais; por isso o componente é experimental.
          </li>
        </ul>
      </Section>
    </>
  );
}
