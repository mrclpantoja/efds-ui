import { Alert } from '@efds-ui/react';
import { CodeBlock } from '../../components/CodeBlock';
import { Section } from '../../components/Section';
import { toHref } from '../../router';

// Recursos de desenvolvimento do @efds-ui/behavior (ainda não publicados): diagnóstico, eventos
// tipados e dados de autocomplete para o VS Code. Fonte: packages/behavior/src/debug, events.ts.

const debugHtml = `<script src="…/eds-behavior.js" defer></script>
<!-- Depois do behavior. Só em desenvolvimento: não leve esta linha para produção. -->
<script src="/caminho/do/seu/projeto/eds-behavior-debug.js" defer></script>

<!-- Continua varrendo a cada mudança no DOM: -->
<script src="…/eds-behavior-debug.js" data-eds-debug="watch" defer></script>

<!-- Não varre sozinho: chame EDS.debug() quando quiser. -->
<script src="…/eds-behavior-debug.js" data-eds-manual defer></script>`;

const debugManual = `// No console do navegador, com o debug carregado em modo manual:
EDS.debug();       // varre o documento e avisa no console
EDS.watchDebug();  // varre de novo a cada mudança no DOM`;

const debugEsm = `import { debug, watchDebug } from '@efds-ui/behavior/debug';

if (import.meta.env.DEV) {
  debug(document);                   // uma varredura
  // watchDebug(document);           // ou: acompanha as mudanças
}

// Sem escrever no console, só a lista:
const problemas = debug(document, { log: false });`;

const eventos = `import '@efds-ui/behavior'; // ou: import '@efds-ui/behavior/events' (só tipos)

document.addEventListener('eds:table-sort', (e) => {
  // e é um CustomEvent; e.detail está tipado.
  console.log(e.detail.label, e.detail.direction, e.detail.reason);
});

import type { EdsEventMap } from '@efds-ui/behavior/events';
type Ordenacao = EdsEventMap['eds:table-sort']['detail'];`;

const vscode = `{
  "html.customData": ["./node_modules/@efds-ui/behavior/dist/ide/html.customData.json"]
}`;

export default function Ferramentas() {
  return (
    <>
      <p className="eds-text-body-lg">
        Três recursos do <code>@efds-ui/behavior</code> para quem está desenvolvendo: o diagnóstico
        que avisa no console o que falha em silêncio, os tipos dos eventos <code>eds:*</code> e o
        autocomplete dos atributos <code>data-eds-*</code> no VS Code.
      </p>

      <Alert tone="info" title="Disponível a partir da próxima versão">
        <p>
          Estes recursos ainda não foram publicados no npm nem no CDN. Até lá, não há endereço para
          carregar o arquivo de diagnóstico por CDN.
        </p>
      </Alert>

      <Section title="Diagnóstico">
        <p>
          Um atributo <code>data-eds-*</code> digitado errado não gera erro: o recurso simplesmente
          não liga. O diagnóstico varre a página e avisa, em português, no console. É só para
          desenvolvimento: não o carregue em produção.
        </p>
        <p>
          <strong>O que ele acusa:</strong>
        </p>
        <ul className="docs-list">
          <li>
            atributo <code>data-eds-*</code> desconhecido, com a sugestão do nome mais parecido;
          </li>
          <li>alvo ou id que não existe na página;</li>
          <li>valor fora do conjunto aceito;</li>
          <li>número ou JSON inválido;</li>
          <li>
            booleano ambíguo: <code>data-eds-x=&quot;off&quot;</code> liga o recurso, porque só{' '}
            <code>&quot;false&quot;</code> desliga;
          </li>
          <li>
            três erros de markup: diálogo sem nome acessível, botão só de ícone sem nome e campo sem
            rótulo.
          </li>
        </ul>
        <p>
          <strong>Em HTML puro:</strong> carregue o arquivo <code>eds-behavior-debug.js</code>{' '}
          depois do behavior. Ele varre ao terminar de carregar a página. Com{' '}
          <code>data-eds-debug=&quot;watch&quot;</code> na tag continua varrendo a cada mudança no
          DOM; com <code>data-eds-manual</code> não varre sozinho e você chama{' '}
          <code>EDS.debug()</code>.
        </p>
        <CodeBlock code={debugHtml} label="Código HTML: carregar o diagnóstico" />
        <CodeBlock code={debugManual} label="Código JavaScript: modo manual" />
        <p>
          <strong>Com bundler:</strong> importe do subcaminho <code>@efds-ui/behavior/debug</code>.
        </p>
        <CodeBlock code={debugEsm} label="Código TypeScript: diagnóstico por módulo" />
      </Section>

      <Section title="Eventos tipados">
        <p>
          Ao importar <code>@efds-ui/behavior</code> (ou só os tipos, em{' '}
          <code>@efds-ui/behavior/events</code>), o <code>addEventListener</code> de qualquer evento{' '}
          <code>eds:*</code> devolve um <code>CustomEvent</code> com o <code>detail</code> tipado,
          em <code>HTMLElement</code>, <code>Document</code> e <code>Window</code>. O mapa completo
          é o tipo <code>EdsEventMap</code>. A lista de eventos e seus campos está em{' '}
          <a href={toHref('/comecar/eventos')}>Eventos</a>.
        </p>
        <CodeBlock code={eventos} label="Código TypeScript: evento com detail tipado" />
      </Section>

      <Section title="Autocomplete no VS Code">
        <p>
          O pacote traz uma lista dos atributos <code>data-eds-*</code> com descrição e valores
          aceitos. Aponte o VS Code para ela no <code>.vscode/settings.json</code> do projeto:
        </p>
        <CodeBlock code={vscode} label="Código JSON: .vscode/settings.json" />
        <p>
          Na mesma pasta <code>ide/</code> há o <code>eds-classes.json</code>, a lista das classes{' '}
          <code>.eds-*</code> do core, para ferramentas suas. O VS Code não consome esse arquivo.
        </p>
      </Section>

      <Section title="Para assistentes de IA">
        <p>
          O site publica <a href="/llms.txt">/llms.txt</a> (índice) e{' '}
          <a href="/llms-full.txt">/llms-full.txt</a> (instalação, convenções e, por componente, o
          markup HTML mínimo e o uso em React), no formato llmstxt.org, para colocar no contexto de
          um assistente de código.
        </p>
      </Section>
    </>
  );
}
