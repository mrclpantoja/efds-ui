import { Alert } from '@efds-ui/react';
import { ClassTable } from '../../components/ClassTable';
import { Example } from '../../components/Example';
import { PropsTable } from '../../components/PropsTable';
import { Section } from '../../components/Section';
import { UseCases } from '../../components/UseCases';
import Basico from '../../examples/gallery/basico';
import basicoHtml from '../../examples/gallery/basico.html?raw';
import basicoSource from '../../examples/gallery/basico.tsx?raw';
import Legendas from '../../examples/gallery/legendas';
import legendasHtml from '../../examples/gallery/legendas.html?raw';
import legendasSource from '../../examples/gallery/legendas.tsx?raw';
import Limite from '../../examples/gallery/limite';
import limiteHtml from '../../examples/gallery/limite.html?raw';
import limiteSource from '../../examples/gallery/limite.tsx?raw';
import Mosaico from '../../examples/gallery/mosaico';
import mosaicoHtml from '../../examples/gallery/mosaico.html?raw';
import mosaicoSource from '../../examples/gallery/mosaico.tsx?raw';
import Proporcao from '../../examples/gallery/proporcao';
import proporcaoHtml from '../../examples/gallery/proporcao.html?raw';
import proporcaoSource from '../../examples/gallery/proporcao.tsx?raw';

export default function GalleryPage() {
  return (
    <>
      <p className="eds-text-body-lg docs-muted">
        Grade de miniaturas que abre num visualizador (lightbox) com contador, legenda, setas,
        teclado, deslizar no toque e zoom de 1× a 4×, e que pode mostrar legendas, virar mosaico,
        limitar as miniaturas com “+N” e ganhar tira de miniaturas e botão Baixar. Sem JavaScript,
        cada miniatura é um link para a imagem grande.
      </p>

      <UseCases
        use={[
          'Para um conjunto de fotos que a pessoa quer ver ampliadas e percorrer em sequência.',
          'Quando cada foto tem legenda curta e o contador “3 de 12” ajuda a se situar.',
        ]}
        avoid={[
          'Para uma imagem só: use Image, com um link para a versão grande se precisar.',
          'Como carrossel de destaque ou banner rotativo: use o Carrossel.',
          'Para vídeos ou documentos: o visualizador mostra apenas imagens.',
        ]}
      />

      <Section title="Exemplos">
        <Example
          title="Galeria com legendas"
          description="Clique ou Enter numa miniatura abre o visualizador. As setas do teclado, Home, End e Esc funcionam; no toque, deslize para os lados."
          html={basicoHtml}
          react={{ Component: Basico, source: basicoSource }}
        />
        <Example
          title="Miniaturas 4x3"
          description="Por padrão as miniaturas são quadradas; eds-gallery-4x3 usa a proporção 4 por 3."
          html={proporcaoHtml}
          react={{ Component: Proporcao, source: proporcaoSource }}
        />
        <Example
          title="Mosaico"
          description="Linhas de altura igual, largura de cada item pela proporção da imagem (informe width e height). A ordem do DOM é a ordem visual."
          html={mosaicoHtml}
          react={{ Component: Mosaico, source: mosaicoSource }}
        />
        <Example
          title="Legendas visíveis e miniatura menor"
          description="eds-gallery-captions mostra a legenda sob a miniatura; eds-gallery-sm e eds-gallery-lg mudam o tamanho mínimo."
          html={legendasHtml}
          react={{ Component: Legendas, source: legendasSource }}
        />
        <Example
          title="Limite com “+N”, tira de miniaturas e Baixar"
          description="Mostra 6 de 10 miniaturas; a última leva “+4” e abre o visualizador nela. No visualizador: tira de miniaturas, botão Baixar, zoom por botões, teclas + - 0, duplo clique, pinça e Ctrl com a roda."
          html={limiteHtml}
          react={{ Component: Limite, source: limiteSource }}
        />
      </Section>

      <Section title="HTML puro">
        <Alert tone="info" title="Funciona sem JavaScript">
          <p>
            Sem o <a href="/comecar/comportamento">@efds-ui/behavior</a> o link abre a imagem grande
            numa página própria, o que já é uma boa experiência. Com a compilação completa (
            <code>eds-behavior.js</code>; a compilação core não inclui o visualizador), o clique
            abre o diálogo <code>eds-lightbox</code>, escuro no tema vigente. As opções são
            atributos da galeria: <code>data-eds-gallery-limit=&quot;8&quot;</code>,{' '}
            <code>data-eds-gallery-thumbs</code> e <code>data-eds-gallery-download</code>. O{' '}
            <code>alt</code> da imagem grande é o da miniatura; <code>data-eds-caption</code> é a
            legenda. Clique com Ctrl, Cmd ou Shift segue o link normal.
          </p>
        </Alert>
        <p>
          Quem quiser chamar o comportamento a partir de código usa{' '}
          <code>EDS.initGallery(raiz)</code>. O visualizador é criado ao abrir e removido ao fechar;
          as miniaturas podem ser acrescentadas depois (o comportamento observa a raiz).
        </p>
      </Section>

      <Section title="API React">
        <PropsTable
          caption="Props de Gallery"
          rows={[
            {
              name: 'label',
              type: 'string',
              required: true,
              description: 'Nome da galeria; também nomeia o visualizador.',
            },
            {
              name: 'items',
              type: '{ src, thumb, alt, caption?, width?, height? }[]',
              required: true,
              description:
                'src é a imagem grande; thumb, a miniatura. width e height reservam o espaço da miniatura.',
            },
            {
              name: 'ratio',
              type: "'1x1' | '4x3'",
              default: "'1x1'",
              description: 'Proporção das miniaturas.',
            },
            {
              name: 'layout',
              type: "'grid' | 'mosaic'",
              default: "'grid'",
              description:
                'Mosaico: linhas de altura igual com a largura pela proporção da imagem (use width e height nos itens). Ignora ratio.',
            },
            {
              name: 'captions',
              type: 'boolean',
              default: 'false',
              description: 'Legenda visível sob a miniatura (a legenda do item).',
            },
            {
              name: 'size',
              type: "'sm' | 'md' | 'lg'",
              default: "'md'",
              description: 'Tamanho mínimo da miniatura.',
            },
            {
              name: 'limit',
              type: 'number',
              description:
                'Mostra N miniaturas; a última leva “+N” e abre o visualizador nela, que percorre todas. Sem JS aparecem todas.',
            },
            {
              name: 'thumbs',
              type: 'boolean',
              default: 'false',
              description: 'Tira de miniaturas no visualizador (some em tela baixa ou estreita).',
            },
            {
              name: 'downloadable',
              type: 'boolean',
              default: 'false',
              description: 'Botão “Baixar imagem” no visualizador.',
            },
            {
              name: 'index / defaultIndex',
              type: 'number | null',
              description:
                'Índice da imagem aberta no visualizador (controlado ou inicial); null = fechado.',
            },
            {
              name: 'onIndexChange',
              type: '(index: number | null) => void',
              description: 'A imagem mostrada mudou, o visualizador abriu ou fechou (null).',
            },
            {
              name: 'texts',
              type: '{ close, prev, next, counter(atual, total), unavailable, thumbs, thumb(atual, total), download, zoomIn, zoomOut, zoomFit, zoomStatus(percent), more(count), moreLabel(total) }',
              description: 'Textos internos (pt-BR por padrão).',
            },
          ]}
        />
      </Section>

      <Section title="Classes CSS">
        <ClassTable
          caption="Classes da galeria e do visualizador"
          rows={[
            { name: '.eds-gallery', effect: 'A grade de miniaturas (lista).' },
            { name: '.eds-gallery-4x3', effect: 'Miniaturas em 4 por 3.' },
            { name: '.eds-gallery-item', effect: 'O link de cada miniatura.' },
            {
              name: '.eds-gallery-mosaic',
              effect: 'Mosaico: linhas de altura igual, largura pela proporção.',
            },
            {
              name: '.eds-gallery-captions / .eds-gallery-caption',
              effect: 'Legenda visível sob a miniatura (o p dentro do li, depois do link).',
            },
            { name: '.eds-gallery-sm / .eds-gallery-lg', effect: 'Miniatura menor ou maior.' },
            {
              name: '.eds-gallery-more',
              effect: 'O “+N” sobre a última miniatura visível (criado pelo limite).',
            },
            {
              name: 'dialog.eds-modal.eds-lightbox',
              effect: 'O visualizador (data-mode="dark" e o data-theme vigente).',
            },
            {
              name: '.eds-lightbox-prev / -next',
              effect: 'Botões de navegação; disabled nas pontas, sem volta ao início.',
            },
            {
              name: '.eds-lightbox-header / -counter',
              effect: 'Cabeçalho com o contador “3 de 12” e o botão de fechar.',
            },
            {
              name: '.eds-lightbox-stage',
              effect: 'Onde fica a imagem; data-state="loading|error".',
            },
            { name: '.eds-lightbox-caption', effect: 'A legenda (oculta quando vazia).' },
            {
              name: '.eds-lightbox-tools',
              effect: 'Zoom (Reduzir, Ampliar, Ajustar) e Baixar, no cabeçalho.',
            },
            {
              name: '.eds-lightbox-thumbs / .eds-lightbox-thumb',
              effect: 'Tira de miniaturas (botões com aria-current), na linha de baixo.',
            },
          ]}
        />
      </Section>

      <Section title="Limitações">
        <ul className="docs-list">
          <li>
            O mosaico depende de <code>width</code> e <code>height</code> nas imagens (ou das
            imagens já carregadas) para calcular a largura de cada item. Masonry não existe: ele
            quebra a ordem de leitura.
          </li>
          <li>Tela cheia não entra: o visualizador já ocupa a janela.</li>
          <li>
            O botão Baixar usa o atributo <code>download</code>, que o navegador ignora em imagens
            de outra origem; nesse caso a imagem abre numa aba.
          </li>
          <li>Galeria, limite, tira e Baixar só existem na compilação completa do behavior.</li>
        </ul>
      </Section>

      <Section title="Eventos">
        <ClassTable
          caption="Eventos da galeria"
          headers={['Evento', 'Detalhe']}
          rows={[
            { name: 'eds:gallery-open', effect: '{ index, total, trigger } (na galeria).' },
            {
              name: 'eds:gallery-change',
              effect: '{ index, total, src }: a cada troca de imagem.',
            },
            { name: 'eds:gallery-close', effect: '{ index, total }: a última imagem vista.' },
          ]}
        />
      </Section>

      <Section title="Acessibilidade">
        <ul className="docs-list">
          <li>
            <strong>Diálogo modal:</strong> o foco fica preso, Esc fecha e, ao fechar, o foco volta
            à miniatura da última imagem vista (não à primeira).
          </li>
          <li>
            <strong>Teclado:</strong> setas esquerda e direita trocam, Home e End vão às pontas. Nas
            pontas o botão fica desabilitado e o foco passa ao outro lado.
          </li>
          <li>
            <strong>Anúncio a cada troca:</strong> a região polida lê “3 de 12” e a legenda.
          </li>
          <li>
            <strong>Zoom sem gesto obrigatório:</strong> Reduzir, Ampliar e Ajustar são botões (
            <code>aria-disabled</code> nos limites, o foco fica); teclas <code>+</code>,{' '}
            <code>-</code> e <code>0</code>; duplo clique, duplo toque, pinça e Ctrl com a roda são
            atalhos. Ampliada, clicar ou tocar num ponto o traz para o centro (alternativa ao
            arrasto), as setas deslocam a imagem e PageUp e PageDown trocam de imagem; o deslizar só
            troca com a imagem ajustada. A fala é “Zoom de 200%”, 300 ms depois do último passo.
          </li>
          <li>
            <strong>Tira de miniaturas:</strong> lista de botões com <code>aria-current</code>, uma
            única parada de Tab e setas, Home e End movendo o foco entre elas (Enter ou Espaço
            escolhe). Some em tela estreita ou baixa; os botões do visualizador continuam.
          </li>
          <li>
            <strong>“+N”:</strong> o número é decorativo; o nome da miniatura ganha “Ver todas as N
            imagens”.
          </li>
          <li>
            <strong>Texto alternativo:</strong> a imagem grande leva o alt da miniatura; descreva
            cada foto, não a galeria.
          </li>
          <li>
            <strong>Sem armadilha de gesto:</strong> tudo que se faz deslizando também se faz pelos
            botões.
          </li>
        </ul>
      </Section>
    </>
  );
}
