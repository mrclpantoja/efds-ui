import { Alert } from '@efds-ui/react';
import { CodeBlock } from '../../components/CodeBlock';
import { Section } from '../../components/Section';
import { toHref } from '../../router';

// Guia em código: um cadastro de fornecedores com ASP.NET Core Razor Pages. Dados fictícios.

const pacote = `{
  "private": true,
  "scripts": {
    "efds": "node -e \\"const fs=require('fs');const d='wwwroot/lib/efds/';for(const p of ['core','themes','behavior'])fs.cpSync('node_modules/@efds-ui/'+p+'/dist',d+p,{recursive:true});fs.cpSync('node_modules/@fontsource-variable/inter',d+'inter',{recursive:true})\\""
  },
  "dependencies": {
    "@efds-ui/behavior": "^1.4.0",
    "@efds-ui/core": "^1.4.0",
    "@efds-ui/themes": "^1.4.0",
    "@fontsource-variable/inter": "^5.3.0"
  }
}`;

const instalar = `npm install
npm run efds   # copia os arquivos para wwwroot/lib/efds/ (rode a cada atualização)`;

const layout = `@* Pages/Shared/_Layout.cshtml *@
<!doctype html>
<html lang="pt-BR" data-theme="blue" data-mode="light" data-density="comfortable" data-shape="soft">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>@ViewData["Title"] · Compras Exemplo</title>
  <link rel="stylesheet" href="~/lib/efds/inter/index.css" asp-append-version="true">
  <link rel="stylesheet" href="~/lib/efds/core/index.css" asp-append-version="true">
  <link rel="stylesheet" href="~/lib/efds/themes/index.css" asp-append-version="true">
  <script src="~/lib/efds/behavior/eds-behavior.js" asp-append-version="true" defer></script>
  <script src="~/js/app.js" asp-append-version="true" defer></script>
</head>
<body>
  <div class="eds-app">
    <a class="eds-skip-link" href="#conteudo">Pular para o conteúdo</a>
    <partial name="_Menu" />
    <main class="eds-app-main" id="conteudo" tabindex="-1">
      @RenderBody()
    </main>
  </div>

  @if (TempData["Aviso"] is string aviso)
  {
    @* O System.Text.Json escapa <, > e & por padrão: seguro dentro de <script>. *@
    <script type="application/json" id="eds-flash">@Html.Raw(aviso)</script>
  }
</body>
</html>`;

const appJs = `// wwwroot/js/app.js — roda depois do eds-behavior.js (os dois com defer).
document.addEventListener('DOMContentLoaded', () => {
  const flash = document.getElementById('eds-flash');
  if (flash) EDS.toast(JSON.parse(flash.textContent));
});`;

const formulario = `@* Pages/Fornecedores/Novo.cshtml *@
@page
@model NovoModel
@{ ViewData["Title"] = "Novo fornecedor"; }
<h1 class="eds-text-h1">Novo fornecedor</h1>

@* O form tag helper com method="post" acrescenta o token antiforgery. Envio nativo. *@
<form method="post" enctype="multipart/form-data" class="eds-stack eds-gap-4" data-eds-validate-form>
  <partial name="_ResumoErros" /> @* veja "Receitas de formulário" *@

  <div class="eds-field">
    <label class="eds-label" asp-for="Form.RazaoSocial" data-required>Razão social</label>
    <input class="eds-input" asp-for="Form.RazaoSocial" required minlength="3"
           aria-invalid="@(ModelState.HasError("Form.RazaoSocial") ? "true" : null)"
           aria-describedby="@(ModelState.HasError("Form.RazaoSocial") ? "razao-erro" : null)" />
    <span class="eds-error" id="razao-erro" asp-validation-for="Form.RazaoSocial"></span>
  </div>

  <div class="eds-field">
    <label class="eds-label" asp-for="Form.Cnpj" data-required>CNPJ</label>
    <input class="eds-input" asp-for="Form.Cnpj" required
           data-eds-mask="cnpj" data-eds-mask-unmask data-eds-validate="cnpj"
           aria-invalid="@(ModelState.HasError("Form.Cnpj") ? "true" : null)"
           aria-describedby="@(ModelState.HasError("Form.Cnpj") ? "cnpj-erro" : null)" />
    <span class="eds-error" id="cnpj-erro" asp-validation-for="Form.Cnpj"></span>
  </div>

  @* Upload no modo formulário: os arquivos seguem com o POST, junto do token antiforgery. *@
  <div class="eds-field">
    <span class="eds-label" id="anexos-l">Contrato social</span>
    <div class="eds-upload" data-eds-upload>
      <input id="anexos" class="eds-upload-input" type="file" name="Anexos" multiple
             accept="application/pdf" aria-labelledby="anexos-l" aria-describedby="anexos-h" />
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
</form>`;

const pageModel = `// Pages/Fornecedores/Novo.cshtml.cs
public class NovoModel(CadastroFornecedores cadastro) : PageModel
{
    [BindProperty] public FornecedorForm Form { get; set; } = new();
    [BindProperty] public List<IFormFile> Anexos { get; set; } = [];

    public async Task<IActionResult> OnPostAsync()
    {
        // As DataAnnotations repetem as regras do navegador: a validação do cliente é conveniência.
        if (!ModelState.IsValid) return Page(); // mesma página, com os erros e os valores digitados

        await cadastro.SalvarAsync(Form, Anexos);
        TempData["Aviso"] = JsonSerializer.Serialize(new { tone = "success", message = "Fornecedor cadastrado." });
        return RedirectToPage("Index");
    }
}

// Extensão usada no .cshtml
public static class ModelStateExtensions
{
    public static bool HasError(this ModelStateDictionary estado, string campo) =>
        estado.TryGetValue(campo, out var entrada) && entrada.Errors.Count > 0;
}`;

const listagem = `// Pages/Fornecedores/Index.cshtml.cs — formato da tabela remota:
// ?page=2&size=20&sort=razaoSocial,-criadoEm&q=papelaria&filter[situacao]=Ativo&filter[situacao]=Suspenso
public class IndexModel(AppDbContext db) : PageModel
{
    // Só colunas permitidas: nunca monte o ORDER BY com o texto da URL.
    private static readonly Dictionary<string, Expression<Func<Fornecedor, object>>> Ordenaveis = new()
    {
        ["razaoSocial"] = f => f.RazaoSocial,
        ["cidade"] = f => f.Cidade,
        ["criadoEm"] = f => f.CriadoEm,
    };

    public List<Fornecedor> Itens { get; private set; } = [];
    public int Total { get; private set; }
    public string Sort { get; private set; } = "razaoSocial";

    public async Task OnGetAsync(int page = 1, int size = 20, string? sort = null, string? q = null)
    {
        IQueryable<Fornecedor> consulta = db.Fornecedores;
        if (!string.IsNullOrWhiteSpace(q))
            consulta = consulta.Where(f => f.RazaoSocial.Contains(q.Trim()) || f.Cnpj.Contains(q.Trim()));

        // Escolha múltipla repete a chave; o Request.Query junta todos os valores.
        var situacoes = Request.Query["filter[situacao]"].Where(v => !string.IsNullOrEmpty(v)).ToList();
        if (situacoes.Count > 0) consulta = consulta.Where(f => situacoes.Contains(f.Situacao));

        Sort = sort ?? Sort;
        IOrderedQueryable<Fornecedor>? ordenada = null;
        foreach (var criterio in Sort.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
        {
            var desc = criterio.StartsWith('-');
            if (!Ordenaveis.TryGetValue(criterio.TrimStart('-'), out var chave)) continue;
            ordenada = ordenada is null
                ? (desc ? consulta.OrderByDescending(chave) : consulta.OrderBy(chave))
                : (desc ? ordenada.ThenByDescending(chave) : ordenada.ThenBy(chave));
        }
        consulta = ordenada ?? consulta.OrderBy(f => f.RazaoSocial);

        size = Math.Clamp(size, 10, 100);
        Total = await consulta.CountAsync();
        Itens = await consulta.Skip((Math.Max(page, 1) - 1) * size).Take(size).ToListAsync();
    }
}`;

const tabela = `@* Cabeçalho ordenável: aria-sort no th e o link da próxima ordenação. *@
@{
    string Estado(string c) => Model.Sort == c ? "ascending" : Model.Sort == "-" + c ? "descending" : "none";
    string Proxima(string c) => Model.Sort == c ? "-" + c : c;
}
<table class="eds-table" id="fornecedores" data-eds-table-remote="navigate" data-total="@Model.Total">
  <caption class="eds-table-caption eds-visually-hidden">Fornecedores</caption>
  <thead>
    <tr>
      <th scope="col" aria-sort="@Estado("razaoSocial")">
        <a class="eds-table-sort" asp-page="Index" asp-route-sort="@Proxima("razaoSocial")"
           asp-route-q="@Request.Query["q"]">Razão social</a>
      </th>
      <th scope="col">CNPJ</th>
    </tr>
  </thead>
  <tbody>
    @foreach (var f in Model.Itens)
    {
      <tr><td>@f.RazaoSocial</td><td>@f.CnpjFormatado</td></tr>
    }
    @if (Model.Itens.Count == 0)
    {
      <tr><td colspan="2">Nenhum fornecedor encontrado.</td></tr>
    }
  </tbody>
</table>
@* Paginação: nav.eds-pagination com links ?page=N e aria-current="page" na atual (ver Pagination). *@`;

const combobox = `// Program.cs — o Combobox chama "/cidades/buscar?q=<texto>" e espera [{ value, label }].
app.MapGet("/cidades/buscar", async (string q, AppDbContext db) =>
    await db.Cidades
        .Where(c => c.Nome.StartsWith(q.Trim()))
        .OrderBy(c => c.Nome).Take(20)
        .Select(c => new { value = c.Id.ToString(), label = c.Nome + "/" + c.Uf })
        .ToListAsync());`;

const excluir = `@* Exclusão: POST para o handler (com o token antiforgery); a pergunta vem antes do envio. *@
<form method="post" asp-page-handler="Excluir" asp-route-id="@f.Id"
      data-eds-confirm="Excluir o fornecedor @f.RazaoSocial?"
      data-eds-confirm-tone="danger" data-eds-confirm-ok="Excluir">
  <button class="eds-button eds-button-ghost eds-button-sm" type="submit">Excluir</button>
</form>`;

export default function GuiaAspNet() {
  return (
    <>
      <p className="eds-text-body-lg">
        Um cadastro de fornecedores com ASP.NET Core Razor Pages: arquivos estáticos, layout,
        formulário com validação nos dois lados, aviso depois de salvar, listagem paginada no
        servidor, autocompletar e exclusão com confirmação. O mesmo vale para MVC (controllers e
        views). Tudo funciona sem JavaScript; com o <code>eds-behavior.js</code>, ganha teclado,
        máscaras e validação antes do envio.
      </p>

      <Section title="1. Arquivos estáticos">
        <p>
          Use o npm só para baixar e copiar os arquivos para <code>wwwroot/</code>: o ASP.NET os
          serve com <code>asp-append-version</code> (cache longo, sem arquivo velho), sem CDN de
          terceiros. Para usar o CDN com integridade, veja a{' '}
          <a href={toHref('/comecar/instalacao')}>Instalação</a>.
        </p>
        <CodeBlock code={pacote} label="Código JSON: package.json na raiz do projeto" />
        <CodeBlock code={instalar} label="Terminal: baixar e copiar" />
      </Section>

      <Section title="2. Layout">
        <p>
          Os eixos (tema, modo, densidade e forma) vão no <code>&lt;html&gt;</code>. O{' '}
          <code>eds-behavior.js</code> liga tudo sozinho e expõe <code>window.EDS</code>; o menu
          lateral segue o markup do <a href={toHref('/componentes/app-shell')}>AppShell</a>. Não é
          preciso o jQuery Validation do modelo padrão: a validação no navegador vem do efDS.ui.
        </p>
        <CodeBlock code={layout} label="Código Razor: _Layout.cshtml" />
        <CodeBlock code={appJs} label="Código JavaScript: wwwroot/js/app.js" />
      </Section>

      <Section title="3. Formulário">
        <p>
          O envio é o nativo: as DataAnnotations conferem, a página volta com os erros ou
          redireciona com o aviso (Post/Redirect/Get). O <code>data-eds-validate-form</code> confere
          no navegador antes, com as mesmas regras de CPF, CNPJ e datas; o resumo de erros do
          servidor está nas{' '}
          <a href={toHref('/comecar/receitas-formulario')}>receitas de formulário</a>.
        </p>
        <CodeBlock code={formulario} label="Código Razor: formulário" />
        <CodeBlock code={pageModel} label="Código C#: salvar e avisar" />
        <Alert tone="info" title="Upload imediato e antiforgery">
          <p>
            A partir da próxima versão, o modo imediato (<code>data-eds-upload-url</code>) aceita
            cabeçalhos extras em <code>data-eds-upload-headers</code> (JSON) ou em{' '}
            <code>{'configure({ upload: { headers } })'}</code>, enviados só para a mesma origem. No
            ASP.NET, defina o nome do cabeçalho do antiforgery (por exemplo{' '}
            <code>X-XSRF-TOKEN</code>) e entregue o token da página no atributo. Nas versões
            anteriores, essa requisição não leva o token: use o modo formulário, do exemplo, em que
            os arquivos vão no próprio POST, com o token. Não desligue a verificação para contornar.
          </p>
        </Alert>
      </Section>

      <Section title="4. Listagem com ordenação e paginação">
        <p>
          A tabela remota usa a URL como contrato: <code>page</code> (a partir de 1),{' '}
          <code>size</code>, <code>sort</code> (<code>-</code> na frente para decrescente),{' '}
          <code>q</code> e <code>filter[campo]</code>, que se repete na escolha múltipla e o{' '}
          <code>Request.Query</code> junta (ver{' '}
          <a href={toHref('/componentes/table-avancada')}>Table avançada</a>).
        </p>
        <CodeBlock code={listagem} label="Código C#: listagem" />
        <CodeBlock code={tabela} label="Código Razor: tabela ordenável" />
      </Section>

      <Section title="5. Autocompletar com dados do servidor">
        <p>
          O markup do campo é o do <a href={toHref('/componentes/combobox')}>Combobox</a> com{' '}
          <code>data-eds-source=&quot;/cidades/buscar?q=&quot;</code>; o valor escolhido vai no
          hidden. O endpoint responde uma lista de <code>value</code> e <code>label</code>.
        </p>
        <CodeBlock code={combobox} label="Código C#: autocompletar" />
      </Section>

      <Section title="6. Exclusão com confirmação">
        <CodeBlock code={excluir} label="Código Razor: excluir" />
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
