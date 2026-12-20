import { Alert } from '@efds-ui/react';
import { ClassTable } from '../../components/ClassTable';
import { Example } from '../../components/Example';
import { PropsTable } from '../../components/PropsTable';
import { Section } from '../../components/Section';
import { UseCases } from '../../components/UseCases';
import Basico from '../../examples/image-compare/basico';
import basicoHtml from '../../examples/image-compare/basico.html?raw';
import basicoSource from '../../examples/image-compare/basico.tsx?raw';
import Posicao from '../../examples/image-compare/posicao';
import posicaoHtml from '../../examples/image-compare/posicao.html?raw';
import posicaoSource from '../../examples/image-compare/posicao.tsx?raw';

export default function ImageComparePage() {
  return (
    <>
      <p className="eds-text-body-lg docs-muted">
        Comparação antes e depois de duas imagens com um controle deslizante nativo (
        <code>input type=&quot;range&quot;</code>) por cima: arrastar, clicar e as setas funcionam
        sem JavaScript próprio. O comportamento só copia o valor para o CSS e escreve o texto lido
        pelo leitor de tela.
      </p>

      <UseCases
        use={[
          'Para mostrar o efeito de uma obra, reforma, edição ou tratamento sobre a mesma cena.',
          'Quando as duas imagens têm o mesmo enquadramento e a diferença está nos detalhes.',
        ]}
        avoid={[
          'Para imagens de cenas diferentes: use a Galeria ou o Carrossel.',
          'Quando a informação só aparece na diferença e precisa de descrição: descreva a mudança no texto ao redor.',
          'Para mais de duas imagens: use duas comparações.',
        ]}
      />

      <Alert tone="info" title="Componente experimental">
        <p>
          A API pode mudar numa versão menor. Sem JavaScript, as duas imagens aparecem lado a lado
          (e o controle fica oculto). O comportamento só existe na compilação completa do{' '}
          <a href="/comecar/comportamento">@efds-ui/behavior</a>.
        </p>
      </Alert>

      <Section title="Exemplos">
        <Example
          title="Antes e depois"
          description="Arraste a alça, clique na imagem ou use as setas (Page Up e Page Down andam de 10 em 10). O valor é a posição da alça: a parcela do “antes”, que fica do lado do início."
          html={basicoHtml}
          react={{ Component: Basico, source: basicoSource }}
        />
        <Example
          title="Posição inicial e valor controlado"
          description="No HTML, o value do input. No React, value e onValueChange."
          html={posicaoHtml}
          react={{ Component: Posicao, source: posicaoSource }}
        />
      </Section>

      <Section title="HTML puro">
        <p>
          Duas <code>img</code> (a primeira é o “antes”, a segunda o “depois”) e o{' '}
          <code>input.eds-image-compare-range</code> dentro de <code>.eds-image-compare</code>. Dê{' '}
          <code>width</code> e <code>height</code> às imagens para reservar o espaço. O{' '}
          <code>aria-label</code> do controle é obrigatório; se faltar, o comportamento escreve
          “Comparar antes e depois”.
        </p>
        <ClassTable
          caption="Atributos"
          headers={['Atributo', 'Efeito']}
          rows={[
            { name: 'data-eds-image-compare', effect: 'Liga o comportamento (no contêiner).' },
            { name: 'data-eds-before', effect: 'Rótulo do canto do lado “antes” (texto).' },
            { name: 'data-eds-after', effect: 'Rótulo do canto do lado “depois” (texto).' },
          ]}
        />
      </Section>

      <Section title="API React">
        <PropsTable
          caption="Props de ImageCompare"
          rows={[
            {
              name: 'before / after',
              type: 'string',
              required: true,
              description:
                'Endereços das imagens “antes” (lado do início) e “depois” (lado do fim).',
            },
            {
              name: 'beforeAlt / afterAlt',
              type: 'string',
              required: true,
              description: 'Texto alternativo de cada imagem: descreva o que muda.',
            },
            {
              name: 'label',
              type: 'string',
              required: true,
              description: 'Nome do controle deslizante.',
            },
            {
              name: 'value / defaultValue',
              type: 'number',
              default: '50',
              description:
                'Posição do controle, de 0 a 100: a parcela do “antes” (controlada ou inicial).',
            },
            {
              name: 'onValueChange',
              type: '(value: number) => void',
              description: 'O controle mudou.',
            },
            {
              name: 'width / height',
              type: 'number',
              description: 'Tamanho das imagens, para reservar o espaço.',
            },
            {
              name: 'texts',
              type: '{ before, after, valueText(percent) }',
              description: 'Rótulos dos cantos e o texto lido pelo controle (pt-BR por padrão).',
            },
          ]}
        />
      </Section>

      <Section title="Classes CSS">
        <ClassTable
          caption="Classes da comparação"
          rows={[
            {
              name: '.eds-image-compare',
              effect:
                'O contêiner. Sem [data-ready] as imagens ficam lado a lado; com ele se empilham.',
            },
            {
              name: '.eds-image-compare-range',
              effect: 'O controle nativo, transparente sobre as imagens; o polegar é a alça.',
            },
            {
              name: '--_compare',
              effect: 'Variável de 0 a 100 escrita pelo JS: a posição da alça.',
            },
          ]}
        />
      </Section>

      <Section title="Eventos">
        <ClassTable
          caption="Eventos da comparação"
          headers={['Evento', 'Detalhe']}
          rows={[
            { name: 'eds:compare-change', effect: '{ value }: o controle mudou (no contêiner).' },
          ]}
        />
      </Section>

      <Section title="Acessibilidade">
        <ul className="docs-list">
          <li>
            <strong>Controle nativo:</strong> <code>input type=&quot;range&quot;</code> com nome,
            teclas (setas, Page Up e Page Down, Home e End) e toque, sem JavaScript de gesto. Não há
            gesto sem alternativa (2.5.1 e 2.5.7).
          </li>
          <li>
            <strong>Texto lido:</strong> <code>aria-valuetext</code> diz “Antes 60%, depois 40%”, em
            vez de um número solto.
          </li>
          <li>
            <strong>Imagens:</strong> cada uma leva o seu <code>alt</code>; descreva o que mostra,
            para quem não vê, a mudança ficar clara.
          </li>
          <li>
            <strong>Foco visível:</strong> anel no contêiner e alça realçada. Em alto contraste a
            alça usa cores de sistema.
          </li>
        </ul>
      </Section>

      <Section title="Limitações">
        <ul className="docs-list">
          <li>
            Em leitura da direita para a esquerda o “depois” aparece do lado direito (o lado do
            início) e o controle acompanha.
          </li>
          <li>
            As duas imagens precisam do mesmo enquadramento; a segunda é cortada por clip-path.
          </li>
        </ul>
      </Section>
    </>
  );
}
