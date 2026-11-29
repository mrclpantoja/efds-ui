import { Alert } from '@efds-ui/react';
import { CodeBlock } from '../../components/CodeBlock';
import { Section } from '../../components/Section';
import { toHref } from '../../router';

// Guia em código: um cadastro de fornecedores com Laravel + Blade. Dados fictícios.

const instalar = `npm install @efds-ui/core @efds-ui/themes @efds-ui/behavior @fontsource-variable/inter`;

const appJs = `// resources/js/app.js — o Vite do Laravel empacota tudo; nada vem de CDN de terceiros.
import '@fontsource-variable/inter';
import '@efds-ui/core/index.css';
import '@efds-ui/themes/index.css';
import { init, toast } from '@efds-ui/behavior';

// Liga Tabs, Modal, Table, máscaras, validação, PageLoader... em toda a página.
init();

// Aviso de sessão (flash) vindo do servidor: lido de um JSON, sem script inline (CSP).
const flash = document.getElementById('eds-flash');
if (flash) toast(JSON.parse(flash.textContent));`;

const layout = `{{-- resources/views/layouts/app.blade.php --}}
<!doctype html>
<html lang="pt-BR" data-theme="blue" data-mode="light" data-density="comfortable" data-shape="soft">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>@yield('titulo') · Compras Exemplo</title>
  @vite('resources/js/app.js')
</head>
<body>
  <div class="eds-app">
    <a class="eds-skip-link" href="#conteudo">Pular para o conteúdo</a>
    @include('partials.menu') {{-- nav.eds-sidebar + header.eds-app-header --}}
    <main class="eds-app-main" id="conteudo" tabindex="-1">
      @yield('conteudo')
    </main>
  </div>

  @if (session('aviso'))
    {{-- @json escapa <, >, & e aspas: seguro dentro de <script>. --}}
    <script type="application/json" id="eds-flash">@json(session('aviso'))</script>
  @endif
</body>
</html>`;

const menu = `{{-- resources/views/partials/menu.blade.php: o item atual leva aria-current="page". --}}
<nav class="eds-sidebar" id="nav" popover aria-label="Principal">
  <div class="eds-sidebar-section">
    <p class="eds-sidebar-section-title">Cadastros</p>
    <a class="eds-sidebar-item" href="{{ route('fornecedores.index') }}"
       @if (request()->routeIs('fornecedores.*')) aria-current="page" @endif>
      <span class="eds-sidebar-label">Fornecedores</span>
    </a>
  </div>
</nav>
<header class="eds-app-header eds-navbar">
  <button type="button" class="eds-button eds-button-ghost eds-button-icon eds-app-nav-toggle"
          popovertarget="nav" aria-label="Abrir navegação" aria-expanded="false">☰</button>
</header>`;

const formulario = `{{-- resources/views/fornecedores/create.blade.php --}}
@extends('layouts.app')
@section('titulo', 'Novo fornecedor')
@section('conteudo')
<h1 class="eds-text-h1">Novo fornecedor</h1>

{{-- Envio nativo (POST + redirect): funciona sem JavaScript e o erro do servidor volta na página. --}}
<form method="post" action="{{ route('fornecedores.store') }}" enctype="multipart/form-data"
      class="eds-stack eds-gap-4" data-eds-validate-form>
  @csrf
  @include('partials.resumo-erros') {{-- veja "Receitas de formulário" --}}

  <div class="eds-field">
    <label class="eds-label" for="razao_social" data-required>Razão social</label>
    <input class="eds-input" id="razao_social" name="razao_social" required minlength="3"
           value="{{ old('razao_social') }}"
           @error('razao_social') aria-invalid="true" aria-describedby="razao_social-erro" @enderror>
    @error('razao_social') <p class="eds-error" id="razao_social-erro">{{ $message }}</p> @enderror
  </div>

  <div class="eds-field">
    <label class="eds-label" for="cnpj" data-required>CNPJ</label>
    {{-- Máscara e validação no navegador; data-eds-mask-unmask envia só os dígitos e letras. --}}
    <input class="eds-input" id="cnpj" name="cnpj" required value="{{ old('cnpj') }}"
           data-eds-mask="cnpj" data-eds-mask-unmask data-eds-validate="cnpj"
           @error('cnpj') aria-invalid="true" aria-describedby="cnpj-erro" @enderror>
    @error('cnpj') <p class="eds-error" id="cnpj-erro">{{ $message }}</p> @enderror
  </div>

  {{-- Upload no modo formulário: os arquivos seguem com o POST, junto do @csrf. --}}
  <div class="eds-field">
    <span class="eds-label" id="anexos-l">Contrato social</span>
    <div class="eds-upload" data-eds-upload>
      <input id="anexos" class="eds-upload-input" type="file" name="anexos[]" multiple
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
@endsection`;

const controller = `// app/Http/Controllers/FornecedorController.php
public function store(SalvarFornecedorRequest $request)
{
    // O FormRequest repete as regras do navegador: a validação do cliente é só conveniência.
    $fornecedor = Fornecedor::create($request->validated());

    foreach ($request->file('anexos', []) as $arquivo) {
        $fornecedor->anexos()->create(['caminho' => $arquivo->store('anexos')]);
    }

    return redirect()
        ->route('fornecedores.index')
        ->with('aviso', ['tone' => 'success', 'message' => 'Fornecedor cadastrado.']);
}`;

const listagemController = `// Ordenação, busca e paginação no servidor, no formato da tabela remota:
// ?page=2&size=20&sort=razao_social,-criado_em&q=papelaria&filter[situacao]=ativo
public function index(Request $request)
{
    // Só colunas permitidas: nunca use o texto da URL direto no ORDER BY.
    $ordenaveis = ['razao_social', 'cidade', 'criado_em'];
    $consulta = Fornecedor::query();

    if ($q = trim((string) $request->query('q'))) {
        $consulta->where(fn ($w) => $w->where('razao_social', 'like', "%{$q}%")
            ->orWhere('cnpj', 'like', "%{$q}%"));
    }

    // Escolha múltipla. A partir da próxima versão, data-eds-table-array-format="brackets" manda
    // filter[situacao][]=a&filter[situacao][]=b e o PHP já devolve a lista:
    //   $situacoes = (array) ($request->query('filter')['situacao'] ?? []);
    // Nas anteriores (e no formato padrão) a chave se repete e o PHP guarda só o último valor:
    // este helper lê a query bruta e atende os dois formatos.
    $situacoes = valoresDaQuery($request, 'filter[situacao]');
    if ($situacoes) {
        $consulta->whereIn('situacao', $situacoes);
    }

    $ordem = array_filter(explode(',', (string) $request->query('sort', 'razao_social')));
    foreach ($ordem as $criterio) {
        $coluna = ltrim($criterio, '-');
        if (in_array($coluna, $ordenaveis, true)) {
            $consulta->orderBy($coluna, str_starts_with($criterio, '-') ? 'desc' : 'asc');
        }
    }

    $tamanho = min(max((int) $request->query('size', 20), 10), 100);
    $fornecedores = $consulta->paginate($tamanho)->withQueryString();

    return view('fornecedores.index', compact('fornecedores', 'ordem'));
}

// app/helpers.php
function valoresDaQuery(Request $request, string $chave): array
{
    $valores = [];
    foreach (explode('&', $request->server('QUERY_STRING', '')) as $par) {
        [$nome, $valor] = array_pad(explode('=', $par, 2), 2, '');
        if (in_array(urldecode($nome), [$chave, $chave . '[]'], true) && $valor !== '') {
            $valores[] = urldecode($valor);
        }
    }
    return $valores;
}`;

const listagemBlade = `{{-- Cabeçalho ordenável: aria-sort no th e o link da próxima ordenação. --}}
@php
  $atual = $ordem[0] ?? '';
  $estado = fn ($c) => $atual === $c ? 'ascending' : ($atual === "-$c" ? 'descending' : 'none');
  $proxima = fn ($c) => request()->fullUrlWithQuery(['sort' => $atual === $c ? "-$c" : $c, 'page' => 1]);
@endphp
<table class="eds-table" id="fornecedores" data-eds-table-remote="navigate"
       data-total="{{ $fornecedores->total() }}">
  <caption class="eds-table-caption eds-visually-hidden">Fornecedores</caption>
  <thead>
    <tr>
      <th scope="col" aria-sort="{{ $estado('razao_social') }}">
        <a class="eds-table-sort" href="{{ $proxima('razao_social') }}">Razão social</a>
      </th>
      <th scope="col">CNPJ</th>
    </tr>
  </thead>
  <tbody>
    @forelse ($fornecedores as $f)
      <tr><td>{{ $f->razao_social }}</td><td>{{ $f->cnpj_formatado }}</td></tr>
    @empty
      <tr><td colspan="2">Nenhum fornecedor encontrado.</td></tr>
    @endforelse
  </tbody>
</table>
{{ $fornecedores->links('partials.paginacao') }} {{-- nav.eds-pagination com aria-current="page" --}}`;

const combobox = `{{-- Autocompletar com busca no servidor: o texto digitado é acrescentado ao fim da URL. --}}
<div class="eds-field">
  <label class="eds-label" for="cidade">Cidade</label>
  <div class="eds-combobox" data-eds-source="{{ route('cidades.buscar') }}?q=" data-eds-min-chars="2">
    <input id="cidade" class="eds-input" type="text" role="combobox" aria-autocomplete="list"
           aria-expanded="false" aria-controls="cidade-lista" autocomplete="off">
    <input type="hidden" name="cidade_id" value="{{ old('cidade_id') }}">
    <div class="eds-combobox-popup" popover="manual">
      <ul id="cidade-lista" class="eds-combobox-listbox" role="listbox" aria-label="Cidades"></ul>
      <p class="eds-combobox-empty" hidden>Nenhum resultado</p>
      <p class="eds-combobox-loading" hidden>Carregando…</p>
    </div>
    <span class="eds-visually-hidden" role="status"></span>
  </div>
</div>

// routes/web.php — responde [{ "value": "...", "label": "..." }]
Route::get('/cidades/buscar', fn (Request $r) => Cidade::query()
    ->where('nome', 'like', $r->string('q')->trim() . '%')
    ->orderBy('nome')->limit(20)
    ->get()->map(fn ($c) => ['value' => (string) $c->id, 'label' => "{$c->nome}/{$c->uf}"]))
    ->name('cidades.buscar');`;

const excluir = `{{-- Exclusão: POST com @method('DELETE'); a pergunta vem antes do envio. --}}
<form method="post" action="{{ route('fornecedores.destroy', $f) }}"
      data-eds-confirm="Excluir o fornecedor {{ $f->razao_social }}?" data-eds-confirm-tone="danger"
      data-eds-confirm-ok="Excluir">
  @csrf
  @method('DELETE')
  <button class="eds-button eds-button-ghost eds-button-sm" type="submit">Excluir</button>
</form>`;

export default function GuiaLaravel() {
  return (
    <>
      <p className="eds-text-body-lg">
        Um cadastro de fornecedores com Laravel e Blade: layout, formulário com validação nos dois
        lados, aviso depois de salvar, listagem com ordenação e paginação no servidor, autocompletar
        e exclusão com confirmação. Tudo funciona sem JavaScript; com o{' '}
        <code>@efds-ui/behavior</code>, ganha teclado, máscaras e validação antes do envio.
      </p>

      <Section title="1. Instalação pelo Vite">
        <p>
          O Laravel já vem com Vite: instale os pacotes e importe-os no <code>app.js</code>. Os
          arquivos saem do seu servidor, sem depender de CDN de terceiros (bom para órgãos públicos
          e para a LGPD). Sem Vite, copie o <code>dist/</code> para <code>public/</code> e use as
          tags da <a href={toHref('/comecar/instalacao')}>Instalação</a>.
        </p>
        <CodeBlock code={instalar} label="Terminal: instalar os pacotes" />
        <CodeBlock code={appJs} label="Código JavaScript: resources/js/app.js" />
      </Section>

      <Section title="2. Layout e menu">
        <p>
          Os eixos (tema, modo, densidade e forma) vão no <code>&lt;html&gt;</code>. O menu lateral
          vira menu móvel sozinho em tela estreita (ver{' '}
          <a href={toHref('/componentes/app-shell')}>AppShell</a>).
        </p>
        <CodeBlock code={layout} label="Código Blade: layout" />
        <CodeBlock code={menu} label="Código Blade: menu" />
      </Section>

      <Section title="3. Formulário">
        <p>
          O envio é o nativo do navegador: o Laravel valida, devolve a página com os erros (e os
          valores em <code>old()</code>) ou redireciona com o aviso. O{' '}
          <code>data-eds-validate-form</code> confere no navegador antes, com as mesmas regras de
          CPF, CNPJ e datas, e o resumo de erros do servidor está nas{' '}
          <a href={toHref('/comecar/receitas-formulario')}>receitas de formulário</a>.
        </p>
        <CodeBlock code={formulario} label="Código Blade: formulário" />
        <CodeBlock code={controller} label="Código PHP: salvar e avisar" />
        <Alert tone="info" title="Upload imediato e CSRF">
          <p>
            A partir da próxima versão, o modo imediato (<code>data-eds-upload-url</code>) lê o{' '}
            <code>&lt;meta name=&quot;csrf-token&quot;&gt;</code> da página (
            <code>{'content="{{ csrf_token() }}"'}</code>) e envia o <code>X-CSRF-TOKEN</code> em
            cada arquivo, só para a mesma origem. Nas versões anteriores, essa requisição não leva o
            token e o Laravel a recusa com 419: use o modo formulário, do exemplo, em que os
            arquivos vão no próprio POST, protegidos pelo <code>@csrf</code>. Não tire a rota da
            verificação de CSRF para contornar.
          </p>
        </Alert>
      </Section>

      <Section title="4. Listagem com ordenação e paginação">
        <p>
          A tabela remota usa a URL como contrato: o Laravel lê <code>page</code>, <code>size</code>
          , <code>sort</code>, <code>q</code> e <code>filter[campo]</code> e devolve a página
          pronta. A partir da próxima versão,{' '}
          <code>data-eds-table-array-format=&quot;brackets&quot;</code> (ou{' '}
          <code>{"configure({ table: { arrayFormat: 'brackets' } })"}</code>) faz o filtro de
          escolha múltipla sair como <code>filter[campo][]</code>, que o PHP lê como lista. Sem
          JavaScript, os links e o formulário de busca bastam; com ele, o{' '}
          <code>eds:table-query</code> permite carregar sem recarregar a página (ver{' '}
          <a href={toHref('/componentes/table-avancada')}>Table avançada</a>).
        </p>
        <CodeBlock code={listagemController} label="Código PHP: listagem" />
        <CodeBlock code={listagemBlade} label="Código Blade: tabela ordenável" />
      </Section>

      <Section title="5. Autocompletar com dados do servidor">
        <p>
          O <a href={toHref('/componentes/combobox')}>Combobox</a> chama a URL do{' '}
          <code>data-eds-source</code> com o texto digitado no fim e espera uma lista de{' '}
          <code>value</code> e <code>label</code>. O valor escolhido vai no hidden.
        </p>
        <CodeBlock code={combobox} label="Código Blade e PHP: autocompletar" />
      </Section>

      <Section title="6. Exclusão com confirmação">
        <CodeBlock code={excluir} label="Código Blade: excluir" />
      </Section>

      <Section title="Próximos passos">
        <ul className="docs-list">
          <li>
            <a href={toHref('/comecar/comportamento')}>Comportamento (JS)</a>: o que o{' '}
            <code>init()</code> liga e como configurar.
          </li>
          <li>
            <a href={toHref('/comecar/servidor-arquivos')}>Servidor de arquivos</a>: o gerenciador
            de arquivos tem um servidor de referência em Laravel.
          </li>
          <li>
            <a href={toHref('/templates')}>Templates</a>: o Cadastro gratuito tem versão HTML pronta
            para virar Blade.
          </li>
        </ul>
      </Section>
    </>
  );
}
