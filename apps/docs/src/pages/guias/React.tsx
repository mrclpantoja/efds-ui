import { Alert } from '@efds-ui/react';
import { CodeBlock } from '../../components/CodeBlock';
import { Section } from '../../components/Section';
import { toHref } from '../../router';

// Guia em código: um sistema administrativo com Vite + React. Dados fictícios.

const instalar = `pnpm create vite meu-sistema --template react-ts
cd meu-sistema
pnpm add @efds-ui/core @efds-ui/themes @efds-ui/react @efds-ui/icons @fontsource-variable/inter`;

const indexHtml = `<!doctype html>
<!-- Os quatro eixos ficam no <html>: trocar um deles troca a aparência inteira, sem rerender. -->
<html lang="pt-BR" data-theme="blue" data-mode="light" data-density="comfortable" data-shape="soft">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Meu sistema</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>`;

const main = `import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '@efds-ui/core/index.css';
import '@efds-ui/themes/index.css';
import { DialogProvider, PageLoaderProvider, ToastProvider } from '@efds-ui/react';
import { App } from './App';

// Uma vez na raiz: avisos (useToast), diálogos rápidos (useDialog) e o carregamento bloqueante
// automático em fetch e navegação (auto liga por padrão; passe auto={false} para desligar).
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider>
      <DialogProvider>
        <PageLoaderProvider>
          <App />
        </PageLoaderProvider>
      </DialogProvider>
    </ToastProvider>
  </StrictMode>,
);`;

const shell = `import { useEffect } from 'react';
import {
  AppShell,
  AppShellHeader,
  AppShellNavToggle,
  Sidebar,
  SidebarItem,
  SidebarSection,
  useAppShell,
} from '@efds-ui/react';

// Em SPA, ao trocar de rota: fecha o menu móvel e leva o foco ao conteúdo novo.
function FocoAoNavegar({ rota }: { rota: string }) {
  const { closeNav, mainId } = useAppShell();
  useEffect(() => {
    closeNav();
    document.getElementById(mainId)?.focus();
  }, [rota, closeNav, mainId]);
  return null;
}

export function Layout({ rota, children }: { rota: string; children: React.ReactNode }) {
  return (
    <AppShell
      header={
        <AppShellHeader aria-label="Aplicação">
          <AppShellNavToggle texts={{ label: 'Abrir menu' }} />
          <span className="eds-text-label">Compras Exemplo</span>
        </AppShellHeader>
      }
      sidebar={
        <Sidebar aria-label="Menu principal">
          <SidebarSection title="Cadastros">
            <SidebarItem href="/fornecedores" current={rota === '/fornecedores'}>
              Fornecedores
            </SidebarItem>
            <SidebarItem href="/contratos" current={rota === '/contratos'}>
              Contratos
            </SidebarItem>
          </SidebarSection>
        </Sidebar>
      }
    >
      <FocoAoNavegar rota={rota} />
      {children}
    </AppShell>
  );
}`;

const formulario = `import {
  Button,
  ErrorSummary,
  Field,
  Input,
  useFormValidation,
  useSubmit,
  useToast,
} from '@efds-ui/react';

export function NovoFornecedor() {
  const toast = useToast();
  // Envio: bloqueia o duplo clique, mostra o andamento no botão e anuncia o resultado.
  const submit = useSubmit(
    async (data) => {
      const resposta = await fetch('/api/fornecedores', {
        method: 'POST',
        body: data,
        edsLoader: false, // o botão já mostra o envio; sem isto o PageLoader cobriria a tela
      } as RequestInit);
      if (!resposta.ok) throw new Error(\`HTTP \${resposta.status}\`);
    },
    { onSuccess: () => toast.show({ tone: 'success', message: 'Fornecedor cadastrado.' }) },
  );
  // Validação no navegador (required, máscara, CPF/CNPJ...) com resumo de erros acessível.
  const { formProps, errorOf, summaryProps } = useFormValidation({
    onSubmit: submit.handleSubmit,
  });

  return (
    <form {...formProps} aria-label="Novo fornecedor" className="eds-stack eds-gap-4">
      <ErrorSummary {...summaryProps} />
      <Field label="Razão social" required error={errorOf('razaoSocial')}>
        <Input name="razaoSocial" minLength={3} />
      </Field>
      <Field label="CNPJ" required error={errorOf('cnpj')}>
        <Input name="cnpj" mask="cnpj" validate="cnpj" />
      </Field>
      <div>
        <Button type="submit" variant="primary" {...submit.buttonProps}>
          Salvar
        </Button>
      </div>
    </form>
  );
}`;

const tabela = `import { useEffect, useState } from 'react';
import { Pagination, Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow,
  useTableQuery } from '@efds-ui/react';

interface Fornecedor { id: number; nome: string; cidade: string }

export function ListaFornecedores() {
  // page, size, sort, q e filter[campo]: o mesmo formato de URL da tabela remota do HTML.
  const consulta = useTableQuery({ initial: { size: 20 }, syncUrl: 'search' });
  const [dados, setDados] = useState<{ total: number; linhas: Fornecedor[] } | null>(null);

  useEffect(() => {
    const controle = new AbortController();
    fetch(\`/api/fornecedores?\${consulta.searchParams}\`, { signal: controle.signal })
      .then((r) => r.json())
      .then(setDados)
      .catch(() => {});
    return () => controle.abort(); // descarta respostas de consultas antigas
  }, [consulta.searchParams.toString()]);

  return (
    <>
      <Table
        caption="Fornecedores"
        loading={!dados}
        multiSort
        sort={consulta.sortState}
        onSortChange={consulta.setSortState}
      >
        <TableHead>
          <TableRow>
            <TableHeaderCell sortKey="nome">Nome</TableHeaderCell>
            <TableHeaderCell sortKey="cidade">Cidade</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {dados?.linhas.map((f) => (
            <TableRow key={f.id}>
              <TableCell>{f.nome}</TableCell>
              <TableCell>{f.cidade}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Pagination
        page={consulta.query.page}
        pageCount={Math.max(1, Math.ceil((dados?.total ?? 0) / consulta.query.size))}
        onPageChange={consulta.setPage}
      />
    </>
  );
}`;

const nextLayout = `// app/layout.tsx (Server Component): CSS e eixos uma vez, na raiz.
import '@fontsource-variable/inter';
import '@efds-ui/core/index.css';
import '@efds-ui/themes/index.css';
import { Providers } from './providers';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" data-theme="blue" data-mode="light" data-density="comfortable" data-shape="soft">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}`;

const nextProviders = `// app/providers.tsx
'use client';

import { DialogProvider, ToastProvider } from '@efds-ui/react';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <DialogProvider>{children}</DialogProvider>
    </ToastProvider>
  );
}`;

const nextUi = `// app/ui.tsx: ponte de reexportação, marcada como cliente (só nas versões anteriores).
'use client';

export {
  Button,
  Field,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@efds-ui/react';`;

const nextPage = `// app/fornecedores/page.tsx (Server Component): importa pela ponte (versões anteriores);
// a partir da 1.5.0 pode importar direto de '@efds-ui/react'.
import { Button } from '../ui';

export default async function Page() {
  // Busque os dados aqui, no servidor. A esses componentes passe só dados serializáveis:
  // funções (onClick) só podem nascer num Client Component.
  return (
    <Button variant="primary" type="submit">
      Salvar
    </Button>
  );
}`;

export default function GuiaReact() {
  return (
    <>
      <p className="eds-text-body-lg">
        Um sistema administrativo com Vite e React, do zero ao formulário e à listagem com consulta
        no servidor. Para a referência de cada componente, use as páginas de componente; aqui fica a
        montagem do conjunto.
      </p>

      <Section title="1. Projeto e pacotes">
        <p>
          O <code>@efds-ui/react</code> já traz o comportamento (teclado, foco, máscara, validação):
          com React você não carrega o <code>eds-behavior.js</code>. Os ícones são opcionais.
        </p>
        <CodeBlock code={instalar} label="Terminal: criar o projeto e instalar" />
      </Section>

      <Section title="2. Eixos, CSS e provedores">
        <p>
          Os eixos (tema, modo, densidade e forma) vão no <code>&lt;html&gt;</code>. O CSS do core e
          dos temas é importado uma vez, na entrada. O React não importa CSS sozinho.
        </p>
        <CodeBlock code={indexHtml} label="Código HTML: index.html" />
        <CodeBlock code={main} label="Código TypeScript: src/main.tsx" />
        <p>
          Para o usuário escolher tema e modo, troque os atributos do <code>&lt;html&gt;</code> e
          guarde a escolha (veja <a href={toHref('/fundamentos/temas-e-eixos')}>Temas e eixos</a>).
        </p>
      </Section>

      <Section title="3. Esqueleto da aplicação">
        <p>
          O <code>AppShell</code> monta cabeçalho, menu lateral (que vira menu móvel abaixo de 1024
          px) e a área principal com o link &ldquo;Pular para o conteúdo&rdquo;. Ligue-o ao seu
          roteador marcando o item atual com <code>current</code>.
        </p>
        <CodeBlock code={shell} label="Código TypeScript: Layout com AppShell" />
      </Section>

      <Section title="4. Formulário com validação e envio">
        <p>
          <code>useFormValidation</code> valida no navegador com as mesmas regras do HTML (CPF,
          CNPJ, datas, máscaras) e monta o resumo de erros; <code>useSubmit</code> cuida do envio.
          Erros que só o servidor detecta (ex.: &ldquo;CNPJ já cadastrado&rdquo;) voltam como
          resposta e entram no resumo, como mostram as{' '}
          <a href={toHref('/comecar/receitas-formulario')}>receitas de formulário</a> (com React
          Hook Form e Zod, se o projeto já usa).
        </p>
        <CodeBlock code={formulario} label="Código TypeScript: formulário de cadastro" />
      </Section>

      <Section title="5. Listagem com consulta no servidor">
        <p>
          <code>useTableQuery</code> guarda página, tamanho, ordenação, busca e filtros, e devolve a
          consulta já no formato de URL (<code>?page=2&amp;size=20&amp;sort=nome,-cidade</code>). O
          servidor responde com o total e as linhas da página. O contrato completo está na{' '}
          <a href={toHref('/componentes/table-avancada')}>Table avançada</a>.
        </p>
        <CodeBlock code={tabela} label="Código TypeScript: listagem remota" />
      </Section>

      <Section title="6. Next.js (App Router)">
        <p>
          Os componentes do <code>@efds-ui/react</code> usam estado e efeitos do React e, por isso,
          rodam no cliente: a partir da 1.5.0 o pacote já marca isso; nas anteriores, use-os em
          Client Components (arquivos com <code>&apos;use client&apos;</code>). O CSS e os eixos
          ficam no layout raiz, que continua sendo Server Component; o HTML renderizado no servidor
          já sai com o visual certo, sem piscar.
        </p>
        <CodeBlock code={nextLayout} label="Código TypeScript: app/layout.tsx" />
        <CodeBlock code={nextProviders} label="Código TypeScript: app/providers.tsx" />
        <p>
          Para os links da Sidebar, da Navbar e dos demais componentes não recarregarem a página,
          ponha o <code>LinkProvider</code> no mesmo <code>providers.tsx</code>: veja{' '}
          <a href={toHref('/comecar/uso-com-react')}>Links e roteador</a>, com o código para
          Next.js, React Router e Inertia.
        </p>
        <Alert tone="info" title="Server Components e a diretiva use client">
          <p>
            A partir da 1.5.0, os componentes do <code>@efds-ui/react</code> já trazem a diretiva{' '}
            <code>&apos;use client&apos;</code> em cada módulo: dá para importá-los direto do
            pacote, inclusive num Server Component (o que usa estado e efeitos roda no cliente; as
            props que chegam a eles precisam ser serializáveis). Nas versões anteriores, o pacote
            não traz a diretiva e os componentes com estado ou efeitos (a maioria) falham se
            importados num Server Component: importe-os a partir de um arquivo seu que comece com{' '}
            <code>&apos;use client&apos;</code> (o <code>providers.tsx</code> acima já é um) e, para
            os demais, use o reexport abaixo.
          </p>
        </Alert>
        <CodeBlock code={nextUi} label="Código TypeScript: app/ui.tsx (versões anteriores)" />
        <CodeBlock code={nextPage} label="Código TypeScript: uso num Server Component" />
        <p>
          O comportamento também só roda no cliente. Em React ele já vem nos componentes e liga ao
          montar. Se você usar o <code>@efds-ui/behavior</code> (HTML com <code>data-eds-*</code>)
          em vez dos componentes, chame <code>init()</code> dentro de um <code>useEffect</code> de
          um Client Component e use o <code>destroy()</code> que ele devolve na limpeza; no servidor
          o markup sai pronto e sem comportamento até a hidratação.
        </p>
        <Alert tone="info" title="Tema escolhido pelo usuário em SSR">
          <p>
            Se o tema vem da preferência salva, leia-a no servidor (cookie) e grave os atributos no{' '}
            <code>&lt;html&gt;</code> já na resposta. Ler do <code>localStorage</code> só no cliente
            faz a página aparecer no tema padrão e trocar em seguida.
          </p>
        </Alert>
      </Section>

      <Section title="Próximos passos">
        <ul className="docs-list">
          <li>
            <a href={toHref('/comecar/uso-com-react')}>Uso com React</a>: convenções da API (
            <code>tone</code>, <code>variant</code>, <code>texts</code>).
          </li>
          <li>
            <a href={toHref('/comecar/idiomas')}>Idiomas e textos</a>: trocar os textos internos.
          </li>
          <li>
            <a href={toHref('/templates')}>Templates</a>: o Cadastro e o Painel gratuitos têm versão
            em React completa, com rotas, formulários e listagens.
          </li>
        </ul>
      </Section>
    </>
  );
}
