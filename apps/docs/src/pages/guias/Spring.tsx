import { Alert } from '@efds-ui/react';
import { CodeBlock } from '../../components/CodeBlock';
import { Section } from '../../components/Section';
import { toHref } from '../../router';

// Guia em código: um cadastro de fornecedores com Spring Boot + Thymeleaf. Dados fictícios.

const pacote = `{
  "private": true,
  "scripts": {
    "efds": "node -e \\"const fs=require('fs');const d='src/main/resources/static/efds/';for(const p of ['core','themes','behavior'])fs.cpSync('node_modules/@efds-ui/'+p+'/dist',d+p,{recursive:true});fs.cpSync('node_modules/@fontsource-variable/inter',d+'inter',{recursive:true})\\""
  },
  "dependencies": {
    "@efds-ui/behavior": "^1.4.0",
    "@efds-ui/core": "^1.4.0",
    "@efds-ui/themes": "^1.4.0",
    "@fontsource-variable/inter": "^5.3.0"
  }
}`;

const instalar = `npm install
npm run efds   # copia os arquivos para src/main/resources/static/efds/ (rode a cada atualização)`;

const layout = `<!-- src/main/resources/templates/layout.html -->
<!doctype html>
<html lang="pt-BR" xmlns:th="http://www.thymeleaf.org"
      data-theme="blue" data-mode="light" data-density="comfortable" data-shape="soft"
      th:fragment="pagina(titulo, conteudo)">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title th:text="|\${titulo} · Compras Exemplo|">Compras Exemplo</title>
  <link rel="stylesheet" th:href="@{/efds/inter/index.css}">
  <link rel="stylesheet" th:href="@{/efds/core/index.css}">
  <link rel="stylesheet" th:href="@{/efds/themes/index.css}">
  <script th:src="@{/efds/behavior/eds-behavior.js}" defer></script>
  <script th:src="@{/js/app.js}" defer></script>
</head>
<body>
  <div class="eds-app">
    <a class="eds-skip-link" href="#conteudo">Pular para o conteúdo</a>
    <div th:replace="~{fragmentos :: menu}"></div>
    <main class="eds-app-main" id="conteudo" tabindex="-1" th:insert="\${conteudo}"></main>
  </div>
  <!-- Aviso de sessão (flash): o modo javascript do Thymeleaf serializa o Map como JSON escapado. -->
  <script type="application/json" id="eds-flash" th:if="\${aviso}" th:inline="javascript">[[\${aviso}]]</script>
</body>
</html>`;

const appJs = `// src/main/resources/static/js/app.js — roda depois do eds-behavior.js (os dois com defer).
document.addEventListener('DOMContentLoaded', () => {
  const flash = document.getElementById('eds-flash');
  if (flash) EDS.toast(JSON.parse(flash.textContent));
});`;

const formulario = `<!-- src/main/resources/templates/fornecedores/form.html -->
<html th:replace="~{layout :: pagina('Novo fornecedor', ~{::conteudo})}" xmlns:th="http://www.thymeleaf.org">
<th:block th:fragment="conteudo">
<h1 class="eds-text-h1">Novo fornecedor</h1>

<!-- th:action acrescenta o _csrf do Spring Security. Envio nativo: funciona sem JavaScript. -->
<form method="post" th:action="@{/fornecedores}" th:object="\${fornecedor}"
      enctype="multipart/form-data" class="eds-stack eds-gap-4" data-eds-validate-form>
  <div th:replace="~{fragmentos :: resumo-erros}"></div> <!-- veja "Receitas de formulário" -->

  <div class="eds-field">
    <label class="eds-label" for="razaoSocial" data-required>Razão social</label>
    <input class="eds-input" th:field="*{razaoSocial}" required minlength="3"
           th:attr="aria-invalid=\${#fields.hasErrors('razaoSocial')} ? 'true' : null,
                    aria-describedby=\${#fields.hasErrors('razaoSocial')} ? 'razaoSocial-erro' : null">
    <p class="eds-error" id="razaoSocial-erro" th:if="\${#fields.hasErrors('razaoSocial')}"
       th:errors="*{razaoSocial}"></p>
  </div>

  <div class="eds-field">
    <label class="eds-label" for="cnpj" data-required>CNPJ</label>
    <input class="eds-input" th:field="*{cnpj}" required
           data-eds-mask="cnpj" data-eds-mask-unmask data-eds-validate="cnpj"
           th:attr="aria-invalid=\${#fields.hasErrors('cnpj')} ? 'true' : null,
                    aria-describedby=\${#fields.hasErrors('cnpj')} ? 'cnpj-erro' : null">
    <p class="eds-error" id="cnpj-erro" th:if="\${#fields.hasErrors('cnpj')}" th:errors="*{cnpj}"></p>
  </div>

  <!-- Upload no modo formulário: os arquivos seguem com o POST, junto do _csrf. -->
  <div class="eds-field">
    <span class="eds-label" id="anexos-l">Contrato social</span>
    <div class="eds-upload" data-eds-upload>
      <input id="anexos" class="eds-upload-input" type="file" name="anexos" multiple
             accept="application/pdf" aria-labelledby="anexos-l" aria-describedby="anexos-h">
      <label class="eds-upload-dropzone" for="anexos">
        <span class="eds-upload-title">Arraste arquivos aqui ou
          <span class="eds-upload-link">escolha no computador</span></span>
        <span class="eds-upload-hint" id="anexos-h">Somente PDF</span>
      </label>
      <ul class="eds-upload-list" aria-label="Arquivos selecionados"></ul>
      <span class="eds-visually-hidden" role="status"></span>
    </div>
  </div>

  <div><button class="eds-button eds-button-primary" type="submit">Salvar</button></div>
</form>
</th:block>
</html>`;

const controller = `@PostMapping("/fornecedores")
public String salvar(@Valid @ModelAttribute("fornecedor") FornecedorForm form, BindingResult erros,
                     @RequestParam(name = "anexos", required = false) List<MultipartFile> anexos,
                     RedirectAttributes redirect) {
    // As anotações (@NotBlank, @CNPJ...) repetem as regras do navegador: o cliente é só conveniência.
    if (erros.hasErrors()) {
        return "fornecedores/form"; // mesma página, com os erros e os valores digitados
    }
    Fornecedor salvo = servico.cadastrar(form, anexos);
    redirect.addFlashAttribute("aviso", Map.of("tone", "success", "message", "Fornecedor cadastrado."));
    return "redirect:/fornecedores";
}`;

const listagem = `// Ordenação, busca e paginação no servidor, no formato da tabela remota:
// ?page=2&size=20&sort=razaoSocial,-criadoEm&q=papelaria&filter[situacao]=ATIVO&filter[situacao]=SUSPENSO
private static final Set<String> ORDENAVEIS = Set.of("razaoSocial", "cidade", "criadoEm");

@GetMapping("/fornecedores")
public String listar(@RequestParam(defaultValue = "1") int page,
                     @RequestParam(defaultValue = "20") int size,
                     @RequestParam(defaultValue = "razaoSocial") String sort,
                     @RequestParam(defaultValue = "") String q,
                     @RequestParam(name = "filter[situacao]", required = false) List<String> situacoes,
                     Model model) {
    // Só colunas permitidas; "-" na frente = decrescente. A página da URL começa em 1.
    List<Sort.Order> ordens = Arrays.stream(sort.split(","))
        .map(String::trim)
        .filter(c -> ORDENAVEIS.contains(c.replaceFirst("^-", "")))
        .map(c -> c.startsWith("-") ? Sort.Order.desc(c.substring(1)) : Sort.Order.asc(c))
        .toList();
    Pageable pagina = PageRequest.of(Math.max(page, 1) - 1, Math.clamp(size, 10, 100), Sort.by(ordens));

    Page<Fornecedor> resultado = repositorio.buscar(q.strip(), situacoes, pagina);
    model.addAttribute("fornecedores", resultado);
    model.addAttribute("sort", sort);
    return "fornecedores/lista";
}`;

const tabela = `<!-- Cabeçalho ordenável: aria-sort no th e o link da próxima ordenação. -->
<table class="eds-table" id="fornecedores" data-eds-table-remote="navigate"
       th:attr="data-total=\${fornecedores.totalElements}">
  <caption class="eds-table-caption eds-visually-hidden">Fornecedores</caption>
  <thead>
    <tr>
      <th scope="col"
          th:attr="aria-sort=\${sort == 'razaoSocial'} ? 'ascending' : (\${sort == '-razaoSocial'} ? 'descending' : 'none')">
        <a class="eds-table-sort"
           th:href="@{/fornecedores(sort=\${sort == 'razaoSocial'} ? '-razaoSocial' : 'razaoSocial', q=\${param.q})}">
          Razão social
        </a>
      </th>
      <th scope="col">CNPJ</th>
    </tr>
  </thead>
  <tbody>
    <tr th:each="f : \${fornecedores}">
      <td th:text="\${f.razaoSocial}"></td>
      <td th:text="\${f.cnpjFormatado}"></td>
    </tr>
    <tr th:if="\${fornecedores.empty}"><td colspan="2">Nenhum fornecedor encontrado.</td></tr>
  </tbody>
</table>
<!-- Paginação: nav.eds-pagination com links ?page=N e aria-current="page" na atual. -->
<nav class="eds-pagination" aria-label="Paginação dos fornecedores" data-eds-table-pagination="fornecedores">
  <ul>
    <li th:each="n : \${#numbers.sequence(1, fornecedores.totalPages > 0 ? fornecedores.totalPages : 1)}">
      <a th:href="@{/fornecedores(page=\${n}, sort=\${sort}, q=\${param.q})}" th:text="\${n}"
         th:attr="aria-current=\${n == fornecedores.number + 1} ? 'page' : null, data-eds-page=\${n}"></a>
    </li>
  </ul>
</nav>`;

const combobox = `// Autocompletar: o Combobox chama "/cidades/buscar?q=<texto>" e espera [{ value, label }].
@GetMapping(value = "/cidades/buscar", produces = MediaType.APPLICATION_JSON_VALUE)
@ResponseBody
public List<Map<String, String>> buscarCidades(@RequestParam String q) {
    return cidades.buscarPorPrefixo(q.strip(), PageRequest.of(0, 20)).stream()
        .map(c -> Map.of("value", c.getId().toString(), "label", c.getNome() + "/" + c.getUf()))
        .toList();
}`;

const excluir = `<!-- Exclusão: POST para a rota de exclusão (com o _csrf); a pergunta vem antes do envio. -->
<form method="post" th:action="@{/fornecedores/{id}/excluir(id=\${f.id})}"
      th:attr="data-eds-confirm=|Excluir o fornecedor \${f.razaoSocial}?|"
      data-eds-confirm-tone="danger" data-eds-confirm-ok="Excluir">
  <button class="eds-button eds-button-ghost eds-button-sm" type="submit">Excluir</button>
</form>`;

export default function GuiaSpring() {
  return (
    <>
      <p className="eds-text-body-lg">
        Um cadastro de fornecedores com Spring Boot e Thymeleaf: arquivos estáticos, layout,
        formulário com validação nos dois lados, aviso depois de salvar, listagem paginada no
        servidor, autocompletar e exclusão com confirmação. Tudo funciona sem JavaScript; com o{' '}
        <code>eds-behavior.js</code>, ganha teclado, máscaras e validação antes do envio.
      </p>

      <Section title="1. Arquivos estáticos">
        <p>
          Use o npm só para baixar e copiar os arquivos para <code>static/</code>: o Spring os serve
          como qualquer recurso, sem CDN de terceiros (bom para órgãos públicos e para a LGPD). Para
          usar o CDN com integridade, veja a <a href={toHref('/comecar/instalacao')}>Instalação</a>.
        </p>
        <CodeBlock code={pacote} label="Código JSON: package.json na raiz do projeto" />
        <CodeBlock code={instalar} label="Terminal: baixar e copiar" />
      </Section>

      <Section title="2. Layout">
        <p>
          Os eixos (tema, modo, densidade e forma) vão no <code>&lt;html&gt;</code>. O{' '}
          <code>eds-behavior.js</code> liga tudo sozinho ao carregar e expõe <code>window.EDS</code>
          ; o menu lateral segue o markup do <a href={toHref('/componentes/app-shell')}>AppShell</a>
          .
        </p>
        <CodeBlock code={layout} label="Código Thymeleaf: layout.html" />
        <CodeBlock code={appJs} label="Código JavaScript: static/js/app.js" />
      </Section>

      <Section title="3. Formulário">
        <p>
          O envio é o nativo: o Bean Validation confere, o controller devolve a mesma página com os
          erros ou redireciona com o aviso (Post/Redirect/Get). O{' '}
          <code>data-eds-validate-form</code> confere no navegador antes, com as mesmas regras de
          CPF, CNPJ e datas; o resumo de erros do servidor está nas{' '}
          <a href={toHref('/comecar/receitas-formulario')}>receitas de formulário</a>.
        </p>
        <CodeBlock code={formulario} label="Código Thymeleaf: formulário" />
        <CodeBlock code={controller} label="Código Java: salvar e avisar" />
        <Alert tone="info" title="Upload imediato e CSRF">
          <p>
            A partir da próxima versão, o modo imediato (<code>data-eds-upload-url</code>) lê o{' '}
            <code>&lt;meta name=&quot;csrf-token&quot;&gt;</code> da página (no Thymeleaf,{' '}
            <code>{'th:content="${_csrf.token}"'}</code>) e envia <code>X-CSRF-TOKEN</code>, o
            cabeçalho padrão do Spring Security, só para a mesma origem. Nas versões anteriores,
            essa requisição não leva o token e o Spring Security a recusa com 403: use o modo
            formulário, do exemplo, em que os arquivos vão no próprio POST, com o <code>_csrf</code>
            . Não desligue o CSRF da rota para contornar.
          </p>
        </Alert>
      </Section>

      <Section title="4. Listagem com ordenação e paginação">
        <p>
          A tabela remota usa a URL como contrato: <code>page</code> (a partir de 1),{' '}
          <code>size</code>, <code>sort</code> (<code>-</code> na frente para decrescente),{' '}
          <code>q</code> e <code>filter[campo]</code>, que se repete na escolha múltipla e chega ao
          Spring como lista. O formato difere do <code>sort=campo,desc</code> do Spring Data, por
          isso a conversão fica no controller (ver{' '}
          <a href={toHref('/componentes/table-avancada')}>Table avançada</a>).
        </p>
        <CodeBlock code={listagem} label="Código Java: listagem" />
        <CodeBlock code={tabela} label="Código Thymeleaf: tabela ordenável e paginação" />
      </Section>

      <Section title="5. Autocompletar com dados do servidor">
        <p>
          O markup do campo é o do <a href={toHref('/componentes/combobox')}>Combobox</a> com{' '}
          <code>data-eds-source=&quot;/cidades/buscar?q=&quot;</code>; o valor escolhido vai no
          hidden. O endpoint responde uma lista de <code>value</code> e <code>label</code>.
        </p>
        <CodeBlock code={combobox} label="Código Java: autocompletar" />
      </Section>

      <Section title="6. Exclusão com confirmação">
        <CodeBlock code={excluir} label="Código Thymeleaf: excluir" />
      </Section>

      <Section title="Próximos passos">
        <ul className="docs-list">
          <li>
            <a href={toHref('/comecar/comportamento')}>Comportamento (JS)</a>: configuração pela tag
            e o modo manual.
          </li>
          <li>
            <a href={toHref('/comecar/servidor-arquivos')}>Servidor de arquivos</a>: a API que o
            gerenciador de arquivos espera.
          </li>
        </ul>
      </Section>
    </>
  );
}
