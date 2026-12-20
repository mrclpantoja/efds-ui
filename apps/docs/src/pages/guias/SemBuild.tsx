import { Alert } from '@efds-ui/react';
import { cdn, cssTag, scriptTag, VERSION } from '../../cdn';
import { CodeBlock } from '../../components/CodeBlock';
import { Section } from '../../components/Section';
import { toHref } from '../../router';

// Guia em código: uma tela administrativa só com arquivos estáticos. Dados fictícios.

const pastas = `meu-sistema/
  index.html
  assets/
    efds/            <- os arquivos do efDS.ui, baixados uma vez
    app.js           <- o seu código`;

const baixar = `npm pack @efds-ui/core@${VERSION} @efds-ui/themes@${VERSION} @efds-ui/behavior@${VERSION}`;

const copiar = `efds-ui-core-${VERSION}.tgz        package/dist/index.css        ->  assets/efds/core.css
efds-ui-themes-${VERSION}.tgz      package/dist/index.css        ->  assets/efds/themes.css
efds-ui-behavior-${VERSION}.tgz    package/dist/eds-behavior.js  ->  assets/efds/eds-behavior.js`;

const pagina = `<!doctype html>
<html lang="pt-BR" data-theme="blue" data-mode="light" data-density="comfortable" data-shape="soft">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Fornecedores</title>
    <link rel="stylesheet" href="assets/efds/core.css" />
    <link rel="stylesheet" href="assets/efds/themes.css" />
    <script src="assets/efds/eds-behavior.js" defer></script>
    <script src="assets/app.js" defer></script>
  </head>
  <body>
    <main class="eds-container eds-stack eds-gap-6">
      <h1 class="eds-text-h1">Fornecedores</h1>
      <!-- os trechos dos passos 3 e 4 entram aqui -->
    </main>
  </body>
</html>`;

const viaCdn = `${cssTag(cdn.coreCss)}
${cssTag(cdn.themesCss)}
${scriptTag(cdn.behavior)}`;

const listagem = `<div class="eds-field">
  <label class="eds-label" for="busca">Buscar fornecedor</label>
  <input class="eds-input" id="busca" type="search" data-eds-table-filter="fornecedores" />
</div>

<div class="eds-table-wrap">
  <table class="eds-table" id="fornecedores" data-eds-table>
    <caption class="eds-table-caption eds-visually-hidden">Fornecedores</caption>
    <thead>
      <tr>
        <th scope="col">Nome</th>
        <th scope="col">Cidade</th>
      </tr>
    </thead>
    <tbody>
      <tr><td>Papelaria Exemplo</td><td>Pelotas</td></tr>
      <tr><td>Transportes Modelo</td><td>Bagé</td></tr>
    </tbody>
  </table>
</div>`;

const formulario = `<form class="eds-stack eds-gap-4" id="novo-fornecedor" action="/api/fornecedores" method="post"
      data-eds-validate-form data-eds-submit="fetch">
  <div class="eds-field">
    <label class="eds-label" for="nome">Nome</label>
    <input class="eds-input" id="nome" name="nome" required />
  </div>
  <div class="eds-field">
    <label class="eds-label" for="cnpj">CNPJ</label>
    <input class="eds-input" id="cnpj" name="cnpj" required data-eds-mask="cnpj" data-eds-validate="cnpj" />
  </div>
  <div><button type="submit" class="eds-button eds-button-primary">Salvar</button></div>
</form>`;

const app = `// assets/app.js: o EDS já existe, porque os dois scripts têm defer e rodam na ordem da página.
const form = document.getElementById('novo-fornecedor');

form.addEventListener('eds:form-success', () => {
  EDS.toast({ tone: 'success', message: 'Fornecedor cadastrado.' });
  form.reset();
});

// Texto vindo de dados entra por textContent, nunca por innerHTML.
function acrescentar(fornecedor) {
  const linha = document.createElement('tr');
  for (const texto of [fornecedor.nome, fornecedor.cidade]) {
    const celula = document.createElement('td');
    celula.textContent = texto;
    linha.append(celula);
  }
  document.querySelector('#fornecedores tbody').append(linha);
}`;

const servidor = `python -m http.server 8080`;

export default function GuiaSemBuild() {
  return (
    <>
      <p className="eds-text-body-lg">
        Uma tela completa com arquivos estáticos: sem Node no projeto, sem empacotador e sem
        framework. Serve para sistemas em PHP, Java ou .NET, para protótipos e para páginas
        internas.
      </p>

      <Section title="1. Os arquivos">
        <p>
          São três: o CSS do core, o dos temas e o JavaScript de comportamento. Guardá-los no seu
          servidor evita depender de terceiros em produção e funciona em rede fechada.
        </p>
        <CodeBlock code={pastas} label="Estrutura de pastas" />
        <p>
          Numa máquina com Node (só para baixar), o comando abaixo traz os pacotes compactados. O
          número da versão fica fixo, e o sistema só muda quando você quiser.
        </p>
        <CodeBlock code={baixar} label="Terminal: baixar os pacotes" />
        <CodeBlock code={copiar} label="Arquivos a copiar de cada pacote" />
        <p>
          Para experimentar, dá para usar o CDN. O atributo <code>integrity</code> faz o navegador
          recusar um arquivo adulterado.
        </p>
        <CodeBlock code={viaCdn} label="Código HTML: os mesmos arquivos pelo CDN" />
      </Section>

      <Section title="2. A página">
        <p>
          Os eixos de aparência ficam no <code>&lt;html&gt;</code>. O script se liga sozinho ao
          markup, inclusive ao que entrar na página depois.
        </p>
        <CodeBlock code={pagina} label="Código HTML: index.html" />
      </Section>

      <Section title="3. Uma listagem com busca">
        <p>
          O atributo <code>data-eds-table-filter</code> aponta para o <code>id</code> da tabela e
          filtra as linhas que estão na página, sem diferenciar acento nem maiúscula. Com muitos
          registros, filtre no servidor: veja a{' '}
          <a href={toHref('/componentes/table-avancada')}>Table avançada</a>.
        </p>
        <CodeBlock code={listagem} label="Código HTML: listagem com busca" />
      </Section>

      <Section title="4. Um formulário">
        <p>
          Máscara, validação do CNPJ, bloqueio de envio duplo e mensagens de erro por campo vêm dos
          atributos. Com <code>data-eds-submit=&quot;fetch&quot;</code> a página não recarrega, e a
          resposta de erro do servidor aparece no campo certo.
        </p>
        <CodeBlock code={formulario} label="Código HTML: formulário" />
        <CodeBlock code={app} label="Código JavaScript: assets/app.js" />
        <Alert tone="warning" title="Valide também no servidor">
          <p>
            A validação do navegador ajuda quem preenche, mas não protege o sistema: qualquer pessoa
            consegue enviar uma requisição sem passar por ela.
          </p>
        </Alert>
      </Section>

      <Section title="5. Ver funcionando">
        <p>
          Abra por um servidor, e não com dois cliques no arquivo: em <code>file://</code> o
          navegador bloqueia requisições e parte do armazenamento. Qualquer servidor estático serve.
        </p>
        <CodeBlock code={servidor} label="Terminal: servidor local" />
      </Section>

      <Section title="Se algo não ligar">
        <ul className="docs-list">
          <li>
            Carregue o diagnóstico durante o desenvolvimento: ele avisa no console sobre atributo
            digitado errado ou <code>id</code> que não existe. Veja{' '}
            <a href={toHref('/comecar/ferramentas-de-desenvolvimento')}>
              Ferramentas de desenvolvimento
            </a>
            .
          </li>
          <li>
            Confira se os scripts têm <code>defer</code> e se o seu vem depois do{' '}
            <code>eds-behavior.js</code>.
          </li>
        </ul>
      </Section>

      <Section title="Próximos passos">
        <ul className="docs-list">
          <li>
            <a href={toHref('/comecar/comportamento')}>Comportamento</a>: tudo o que os atributos
            ligam.
          </li>
          <li>
            <a href={toHref('/templates')}>Templates</a>: três sistemas gratuitos prontos em HTML.
          </li>
          <li>
            <a href={toHref('/guias/laravel')}>Laravel</a>,{' '}
            <a href={toHref('/guias/spring-boot')}>Spring Boot</a> e{' '}
            <a href={toHref('/guias/aspnet-core')}>ASP.NET Core</a>: a mesma base com telas geradas
            no servidor.
          </li>
        </ul>
      </Section>
    </>
  );
}
