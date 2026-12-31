import { Alert } from '@efds-ui/react';
import { ClassTable } from '../../components/ClassTable';
import { Example } from '../../components/Example';
import { PropsTable } from '../../components/PropsTable';
import { Section } from '../../components/Section';
import { UseCases } from '../../components/UseCases';
import Automatico from '../../examples/carousel/automatico';
import automaticoHtml from '../../examples/carousel/automatico.html?raw';
import automaticoSource from '../../examples/carousel/automatico.tsx?raw';
import Basico from '../../examples/carousel/basico';
import basicoHtml from '../../examples/carousel/basico.html?raw';
import basicoSource from '../../examples/carousel/basico.tsx?raw';
import Varios from '../../examples/carousel/varios';
import variosHtml from '../../examples/carousel/varios.html?raw';
import variosSource from '../../examples/carousel/varios.tsx?raw';

export default function CarouselPage() {
  return (
    <>
      <p className="eds-text-body-lg docs-muted">
        Faixa de itens com rolagem e encaixe (<code>scroll-snap</code>): rola com o dedo, a roda e o
        teclado mesmo sem JavaScript. O comportamento acrescenta os botões, os indicadores, a fala
        da troca e o avanço automático opcional. Aceita qualquer conteúdo em cada item.
      </p>

      <UseCases
        use={[
          'Para uma série de itens do mesmo tipo (obras, depoimentos, produtos) que não cabem juntos.',
          'Quando os itens são independentes e a pessoa vê alguns de cada vez.',
          'Para destaques que a pessoa percorre no seu ritmo: o avanço automático é opcional e desligado.',
        ]}
        avoid={[
          'Para conteúdo essencial: o que está fora da vista fica inert e pouca gente chega lá. Prefira uma lista.',
          'Para fotos que a pessoa quer ampliar e comparar: use a Galeria.',
          'Com vídeo de reprodução automática ou efeitos de transição (cubo, dissolver): ficam fora.',
          'Para navegar entre etapas de um fluxo: use o Stepper ou o Wizard.',
        ]}
      />

      <Alert tone="info" title="Componente experimental">
        <p>
          A API pode mudar numa versão menor. O comportamento do carrossel só existe na compilação
          completa do <a href="/comecar/comportamento">@efds-ui/behavior</a>.
        </p>
      </Alert>

      <Section title="Exemplos">
        <Example
          title="Carrossel básico"
          description="Uma imagem por vista. Setas, pontos e a própria faixa (Tab, setas, Home e End) navegam; nas pontas o botão fica aria-disabled e guarda o foco."
          html={basicoHtml}
          react={{ Component: Basico, source: basicoSource }}
        />
        <Example
          title="Vários itens, ponta do próximo e volta"
          description="eds-carousel-3 mostra três por vista no contêiner largo e um no estreito; eds-carousel-peek deixa a ponta do próximo à mostra; data-eds-carousel-loop volta da última à primeira."
          html={variosHtml}
          react={{ Component: Varios, source: variosSource }}
        />
        <Example
          title="Avanço automático"
          description="Desligado por padrão. Com o atributo, o botão Pausar é o primeiro controle e o avanço para com foco, mouse em cima, toque e aba oculta; com movimento reduzido nunca avança."
          html={automaticoHtml}
          react={{ Component: Automatico, source: automaticoSource }}
        />
      </Section>

      <Section title="HTML puro">
        <p>
          O markup é uma <code>section</code> com um nome (<code>aria-label</code>), uma lista{' '}
          <code>.eds-carousel-track</code> focável (<code>tabindex=&quot;0&quot;</code>) e um{' '}
          <code>.eds-carousel-slide</code> por item. Sem JavaScript a faixa já rola com o encaixe. O
          comportamento cria os controles <strong>antes</strong> da faixa na ordem do DOM (padrão
          APG) e os mostra <strong>abaixo</strong> dela, e marca cada item com{' '}
          <code>aria-roledescription=&quot;slide&quot;</code> e o nome “3 de 12”, preservando um{' '}
          <code>aria-label</code> dado por você. Item que não é <code>li</code> ganha{' '}
          <code>role=&quot;group&quot;</code>; o <code>li</code> segue item de lista.
        </p>
        <ClassTable
          caption="Atributos do carrossel"
          headers={['Atributo', 'Efeito']}
          rows={[
            { name: 'data-eds-carousel', effect: 'Liga o comportamento (na section).' },
            {
              name: 'data-eds-carousel-loop',
              effect: 'Da última volta à primeira, sem clonar itens.',
            },
            {
              name: 'data-eds-carousel-autoplay="6000"',
              effect:
                'Avanço automático em milissegundos (mínimo 5000; sem valor, 6000). Desligado se ausente.',
            },
            {
              name: 'data-eds-carousel-indicators="dots|count|none"',
              effect:
                'Pontos (padrão, até 8 páginas), contagem “3 de 12” ou nenhum. Acima de 8 páginas, dots vira count.',
            },
          ]}
        />
        <p>
          Para controlar por código: <code>EDS.carousel(elemento)</code> devolve{' '}
          <code>goTo(indice)</code>, <code>next()</code>, <code>prev()</code>, <code>play()</code>,{' '}
          <code>pause()</code> e <code>index()</code> (índice do primeiro item visível). Itens
          acrescentados depois são rotulados sozinhos.
        </p>
      </Section>

      <Section title="API React">
        <PropsTable
          caption="Props de Carousel"
          rows={[
            {
              name: 'label',
              type: 'string',
              required: true,
              description: 'Nome do carrossel: nomeia a região.',
            },
            {
              name: 'children',
              type: 'CarouselSlide[]',
              required: true,
              description: 'Os itens; aceitam qualquer conteúdo.',
            },
            {
              name: 'perView',
              type: '1 | 2 | 3 | 4',
              default: '1',
              description:
                'Itens por vista no contêiner largo; no estreito é 1 (consulta de contêiner).',
            },
            {
              name: 'peek',
              type: 'boolean',
              default: 'false',
              description: 'Mostra a ponta do próximo item.',
            },
            {
              name: 'loop',
              type: 'boolean',
              default: 'false',
              description: 'Da última volta à primeira.',
            },
            {
              name: 'autoplay',
              type: 'number',
              description:
                'Avanço automático em ms (mínimo 5000). Desligado por padrão; nunca avança com movimento reduzido.',
            },
            {
              name: 'indicators',
              type: "'dots' | 'count' | 'none'",
              default: "'dots'",
              description: 'Pontos (até 8 páginas), contagem ou nenhum.',
            },
            {
              name: 'index / defaultIndex',
              type: 'number',
              description: 'Índice do primeiro item visível (controlado ou inicial).',
            },
            {
              name: 'onIndexChange',
              type: '(index: number) => void',
              description: 'O item visível mudou (rolagem, controles ou avanço automático).',
            },
            {
              name: 'texts',
              type: '{ prev, next, pause, play, goTo(atual, total), count(atual, total), slideLabel(atual, total), slideRole, role, slides, status(de, ate, total) }',
              description: 'Textos internos (pt-BR por padrão).',
            },
          ]}
        />
        <PropsTable
          caption="Props de CarouselSlide"
          rows={[
            {
              name: '…',
              type: 'LiHTMLAttributes',
              description: 'Um item (li). Um aria-label seu é preservado; sem ele vale “3 de 12”.',
            },
          ]}
        />
      </Section>

      <Section title="Classes CSS">
        <ClassTable
          caption="Classes do carrossel"
          rows={[
            { name: '.eds-carousel', effect: 'A região (contêiner de consulta).' },
            { name: '.eds-carousel-2 / -3 / -4', effect: 'Itens por vista no contêiner largo.' },
            { name: '.eds-carousel-peek', effect: 'Mostra a ponta do próximo item.' },
            { name: '.eds-carousel-track', effect: 'A faixa com encaixe (lista, focável).' },
            { name: '.eds-carousel-slide', effect: 'Um item.' },
            {
              name: '.eds-carousel-controls',
              effect: 'Barra criada pelo JS: Pausar, anterior, indicadores, próximo.',
            },
            { name: '.eds-carousel-dots / .eds-carousel-dot', effect: 'Pontos (alvo de 24 px).' },
            { name: '.eds-carousel-count', effect: 'Contagem “3 de 12”.' },
          ]}
        />
      </Section>

      <Section title="Eventos">
        <ClassTable
          caption="Eventos do carrossel"
          headers={['Evento', 'Detalhe']}
          rows={[
            {
              name: 'eds:carousel-change',
              effect:
                "{ index, total, reason }: reason é 'user', 'autoplay' ou 'api' (na section).",
            },
          ]}
        />
      </Section>

      <Section title="Acessibilidade">
        <ul className="docs-list">
          <li>
            <strong>Semântica (APG):</strong> <code>section</code> com{' '}
            <code>aria-roledescription=&quot;carrossel&quot;</code> e nome; cada item é um “slide”
            com o nome “3 de 12” (item de lista quando é <code>li</code>, onde{' '}
            <code>role=&quot;group&quot;</code> não é permitido).
          </li>
          <li>
            <strong>Fora da vista não é acessível:</strong> itens fora da vista ficam{' '}
            <code>inert</code> (sem foco nem leitura). Se o foco estava num item que sai da vista,
            ele vai para a faixa: nunca se perde.
          </li>
          <li>
            <strong>Avanço automático (2.2.2):</strong> desligado por padrão. Quando ligado, o botão
            Pausar é o primeiro controle; o avanço para com foco, mouse, toque e aba oculta, e nunca
            roda com <code>prefers-reduced-motion</code>. Enquanto avança sozinho nada é falado;
            parado, a troca é falada (“Slide 3 de 12”).
          </li>
          <li>
            <strong>Indicadores:</strong> botões com <code>aria-current=&quot;true&quot;</code> e
            alvo de 24 px no mínimo (2.5.8). Nas pontas, sem <code>loop</code>, anterior e próximo
            ficam <code>aria-disabled</code> e guardam o foco.
          </li>
          <li>
            <strong>Teclado:</strong> a faixa é focável; setas, Home e End trocam de página (as
            teclas dentro de um item pertencem ao item).
          </li>
        </ul>
      </Section>

      <Section title="Limitações">
        <ul className="docs-list">
          <li>
            A ponta do próximo item (<code>peek</code>) não é acessível nem clicável: só o que está
            (ao menos metade) na vista recebe foco.
          </li>
          <li>
            Sem <code>loop</code> o avanço automático dá a volta ao chegar ao fim, para o carrossel
            não parar sozinho.
          </li>
          <li>
            Os pontos representam páginas (itens por vista); com vários itens por vista, a contagem
            é de páginas, e o <code>index</code> do evento é o do primeiro item visível.
          </li>
          <li>
            Sem vídeo com reprodução automática, efeitos de transição (cubo, dissolver) nem pontos
            clicáveis sobre a imagem.
          </li>
        </ul>
      </Section>
    </>
  );
}
