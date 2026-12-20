import { Alert } from '@efds-ui/react';
import { CodeBlock } from '../../components/CodeBlock';
import { Section } from '../../components/Section';
import { toHref } from '../../router';

// O que é público para personalizar, do mais simples ao mais trabalhoso.

const eixos = `<html data-theme="green" data-mode="dark" data-density="compact" data-shape="soft">`;

const tokens = `/* Depois do CSS do core. Fora de @layer, a sua regra vence a dele. */
:root {
  --eds-font-family: 'Fonte do Órgão', system-ui, sans-serif;
  --eds-layout-sidebar-width: 18rem;
}

/* Cor muda por modo: no escuro, o mesmo valor pode não ter contraste. */
:root[data-mode='light'] {
  --eds-color-bg-page: #f7f7f5;
}`;

const classe = `/* <button class="eds-button eds-button-primary app-botao-largo"> */
.app-botao-largo {
  min-inline-size: 12rem;
}`;

const componente = `/* Usa os tokens semânticos e acompanha tema, modo, densidade e forma. */
.app-protocolo {
  padding: var(--eds-inset-md);
  border: var(--eds-border-width) solid var(--eds-color-border-default);
  background: var(--eds-color-bg-surface);
  color: var(--eds-color-text-primary);
  font-size: var(--eds-font-size-body);
}

.app-protocolo:focus-visible {
  outline: var(--eds-focus-ring-width) solid var(--eds-color-focus-ring);
  outline-offset: var(--eds-focus-ring-offset);
}`;

const fragil = `/* Não faça: uma atualização qualquer pode quebrar. */
.eds-card > div:nth-child(2) { padding: 0; }  /* depende da ordem interna */
.eds-button { --_button-bg: red; }            /* --_* é interno do componente */
.eds-modal { z-index: 99999 !important; }     /* briga com a pilha de camadas */`;

const camada = `/* app.css: o legado numa camada declarada antes das do efDS.ui. */
@layer legado, eds.reset, eds.tokens, eds.base, eds.layout, eds.components, eds.utilities;

@import './legado.css' layer(legado);
@import '@efds-ui/core/index.css';`;

export default function Personalizacao() {
  return (
    <>
      <p className="eds-text-body-lg">
        Como deixar o efDS.ui com a cara do seu sistema sem que a próxima atualização desfaça o
        trabalho. Comece pelo primeiro passo e só desça se ele não bastar.
      </p>

      <Section title="1. Eixos">
        <p>
          Tema, modo, densidade e forma trocam a aparência inteira, com contraste já conferido. Veja{' '}
          <a href={toHref('/fundamentos/temas-e-eixos')}>Temas e eixos</a>.
        </p>
        <CodeBlock code={eixos} label="Código HTML: eixos no html" />
      </Section>

      <Section title="2. Tema a partir da sua cor">
        <p>
          <code>createTheme</code> recebe a cor da marca, gera a escala para claro e escuro e ajusta
          os tons que não alcançam o contraste mínimo. É o caminho certo para a identidade de um
          órgão ou cliente. Há um exemplo em{' '}
          <a href={toHref('/fundamentos/temas-e-eixos')}>Temas e eixos</a>.
        </p>
      </Section>

      <Section title="3. Tokens semânticos">
        <p>
          Os tokens <code>--eds-*</code> semânticos são API pública: sobrescreva o que precisar, e
          todos os componentes acompanham. A lista está em{' '}
          <a href={toHref('/fundamentos/tokens')}>Tokens</a>.
        </p>
        <CodeBlock code={tokens} label="Código CSS: sobrescrever tokens" />
        <Alert tone="warning" title="Cor trocada à mão precisa de conferência">
          <p>
            Ao trocar uma cor, confira o contraste de novo, nos dois modos: 4,5:1 para texto e 3:1
            para bordas de campos e ícones.
          </p>
        </Alert>
      </Section>

      <Section title="4. Uma classe sua no elemento">
        <p>
          Para um ajuste pontual, acrescente uma classe com o prefixo do seu sistema. Em React, use{' '}
          <code>className</code>. O core vive em <code>@layer</code>, então a sua regra vence sem{' '}
          <code>!important</code>.
        </p>
        <CodeBlock code={classe} label="Código CSS: ajuste pontual" />
      </Section>

      <Section title="5. Um componente seu">
        <p>
          Se o ajuste muda a função ou a estrutura, crie um componente próprio com os mesmos tokens.
          Ele acompanha os temas e o modo escuro sem trabalho extra.
        </p>
        <CodeBlock code={componente} label="Código CSS: componente próprio com tokens" />
      </Section>

      <Section title="O que é público e o que não é">
        <div className="eds-table-wrap">
          <table className="eds-table eds-table-wrap-text">
            <caption className="eds-table-caption eds-visually-hidden">
              O que pode ser usado na personalização
            </caption>
            <thead>
              <tr>
                <th scope="col">Pode contar com</th>
                <th scope="col">Pode mudar em qualquer versão</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Classes documentadas na página do componente</td>
                <td>Elementos internos sem classe documentada, e a ordem deles</td>
              </tr>
              <tr>
                <td>
                  Tokens semânticos <code>--eds-*</code>
                </td>
                <td>
                  Tokens primitivos e variáveis <code>--_*</code> de componente
                </td>
              </tr>
              <tr>
                <td>
                  Atributos <code>data-eds-*</code>, props e chaves de <code>texts</code>
                </td>
                <td>
                  Atributos <code>data-*</code> sem <code>eds</code> que a página não cita
                </td>
              </tr>
              <tr>
                <td>
                  Eventos <code>eds:*</code> e o <code>detail</code> deles
                </td>
                <td>
                  O subcaminho <code>@efds-ui/behavior/internal</code>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <CodeBlock code={fragil} label="Código CSS: o que evitar" />
        <p>
          A regra completa, com prazos de depreciação, está em{' '}
          <a href={toHref('/comecar/politicas')}>Políticas</a>.
        </p>
      </Section>

      <Section title="Conviver com CSS que já existe">
        <p>
          CSS fora de <code>@layer</code> vence o do core. Num sistema antigo, uma regra como{' '}
          <code>button &#123; … &#125;</code> deforma os componentes. Ponha o CSS legado numa camada
          declarada antes das do efDS.ui.
        </p>
        <CodeBlock code={camada} label="Código CSS: CSS legado numa camada" />
      </Section>

      <Section title="Textos">
        <p>
          Todo texto interno troca por <code>texts</code> no React e por <code>configure</code> no
          JavaScript puro. Veja <a href={toHref('/comecar/idiomas')}>Idiomas e textos</a>.
        </p>
      </Section>
    </>
  );
}
