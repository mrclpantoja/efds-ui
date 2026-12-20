import { Alert } from '@efds-ui/react';
import { CodeBlock } from '../../components/CodeBlock';
import { Section } from '../../components/Section';
import { toHref } from '../../router';

// Receita em código: carga, erro, repetição e cache com TanStack Query. Dados fictícios.

const instalar = `pnpm add @tanstack/react-query`;

const cliente = `// src/main.tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000, // por 30 s a volta à tela usa o cache, sem nova requisição
      retry: 1,          // uma repetição silenciosa; depois, o erro aparece na tela
    },
  },
});

<QueryClientProvider client={queryClient}>
  <App />
</QueryClientProvider>;`;

const api = `// src/api.ts
export type Fornecedor = { id: number; nome: string; cidade: string };
export type Pagina = { total: number; linhas: Fornecedor[] };

// edsLoader: false, porque a própria tela mostra a carga. Sem isso, o PageLoader cobriria a página.
export async function buscar<T>(url: string, init: RequestInit = {}): Promise<T> {
  const resposta = await fetch(url, { ...init, edsLoader: false } as RequestInit);
  if (!resposta.ok) throw new Error(\`HTTP \${resposta.status}\`);
  return resposta.json() as Promise<T>;
}`;

const lista = `import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  EmptyState, ErrorState, Pagination, Table, TableBody, TableCell, TableHead, TableHeaderCell,
  TableRow, useTableQuery,
} from '@efds-ui/react';
import { buscar, type Pagina } from './api';

export function ListaFornecedores() {
  const consulta = useTableQuery({ initial: { size: 20 }, syncUrl: 'search' });
  const parametros = consulta.searchParams.toString();

  const { data, error, isPending, isFetching, refetch } = useQuery({
    // A consulta inteira na chave: cada combinação de página, ordem e filtro tem seu cache.
    queryKey: ['fornecedores', parametros],
    queryFn: ({ signal }) => buscar<Pagina>(\`/api/fornecedores?\${parametros}\`, { signal }),
    // Ao trocar de página, as linhas anteriores ficam na tela até a resposta chegar.
    placeholderData: keepPreviousData,
  });

  // Sem dados para mostrar: o erro ocupa o lugar da tabela.
  if (error && !data) {
    return (
      <ErrorState
        announce
        title="Não foi possível carregar os fornecedores"
        description="Verifique a conexão e tente de novo."
        onRetry={() => refetch()}
        retrying={isFetching}
      />
    );
  }
  if (data?.total === 0) return <EmptyState title="Nenhum fornecedor encontrado" />;

  return (
    <>
      <Table
        caption="Fornecedores"
        loading={isPending}
        loadingOverlay={isFetching && !isPending}
        sort={consulta.sortState}
        onSortChange={consulta.setSortState}
        multiSort
      >
        <TableHead>
          <TableRow>
            <TableHeaderCell sortKey="nome">Nome</TableHeaderCell>
            <TableHeaderCell sortKey="cidade">Cidade</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {data?.linhas.map((f) => (
            <TableRow key={f.id}>
              <TableCell>{f.nome}</TableCell>
              <TableCell>{f.cidade}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Pagination
        page={consulta.query.page}
        pageCount={Math.max(1, Math.ceil((data?.total ?? 0) / consulta.query.size))}
        onPageChange={consulta.setPage}
      />
    </>
  );
}`;

const gravar = `import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, Field, Input, useSubmit, useToast } from '@efds-ui/react';
import { buscar } from './api';

export function NovoFornecedor() {
  const cache = useQueryClient();
  const toast = useToast();
  const criar = useMutation({
    mutationFn: (dados: FormData) => buscar('/api/fornecedores', { method: 'POST', body: dados }),
    // Toda lista de fornecedores em cache passa a ser considerada velha e é buscada de novo.
    onSuccess: () => cache.invalidateQueries({ queryKey: ['fornecedores'] }),
  });

  // mutateAsync lança em caso de erro, e o useSubmit mostra o resultado no botão.
  const envio = useSubmit((dados) => criar.mutateAsync(dados), {
    onSuccess: () => toast.show({ tone: 'success', message: 'Fornecedor cadastrado.' }),
  });

  return (
    <form onSubmit={envio.handleSubmit} className="eds-stack eds-gap-4">
      <Field label="Nome" required>
        <Input name="nome" />
      </Field>
      <div>
        <Button type="submit" variant="primary" {...envio.buttonProps}>Salvar</Button>
      </div>
    </form>
  );
}`;

const grade = `import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toTableSearchParams } from '@efds-ui/behavior/export';
import type { DataGridSource } from '@efds-ui/datagrid';
import { DataGrid } from '@efds-ui/datagrid/react';
import { buscar, type Pagina } from './api';

const colunas = [
  { key: 'nome', label: 'Nome' },
  { key: 'cidade', label: 'Cidade' },
];

export function GradeFornecedores() {
  const cache = useQueryClient();
  // A grade pede os blocos conforme a rolagem; o cache evita repetir os que já vieram.
  const fonte = useCallback<DataGridSource>(
    async (consulta, sinal) => {
      const parametros = toTableSearchParams(consulta).toString();
      const pagina = await cache.fetchQuery({
        queryKey: ['fornecedores', 'grade', parametros],
        queryFn: () => buscar<Pagina>(\`/api/fornecedores?\${parametros}\`, { signal: sinal }),
      });
      return { rows: pagina.linhas, total: pagina.total };
    },
    [cache],
  );
  return <DataGrid label="Fornecedores" source={fonte} columns={colunas} />;
}`;

export default function GuiaTanStackQuery() {
  return (
    <>
      <p className="eds-text-body-lg">
        O efDS.ui não busca dados por você: os componentes recebem <code>loading</code> e linhas
        prontas. Esta receita liga o TanStack Query a esses pontos, sem dependência nova na
        biblioteca.
      </p>

      <Section title="1. Preparar">
        <CodeBlock code={instalar} label="Terminal: instalar o TanStack Query" />
        <CodeBlock code={cliente} label="Código TypeScript: cliente na raiz" />
        <CodeBlock code={api} label="Código TypeScript: função de busca" />
      </Section>

      <Section title="2. Listagem: carga, erro, vazio e troca de página">
        <p>Cada estado tem um lugar próprio na tela:</p>
        <ul className="docs-list">
          <li>
            <strong>Primeira carga</strong> (<code>isPending</code>): linhas de esqueleto, com{' '}
            <code>loading</code>.
          </li>
          <li>
            <strong>Nova consulta com dados na tela</strong> (<code>isFetching</code>): as linhas
            ficam, e <code>loadingOverlay</code> avisa que estão sendo trocadas.
          </li>
          <li>
            <strong>Erro sem dados:</strong> <code>ErrorState</code> com &ldquo;Tentar de
            novo&rdquo;. Se já havia dados, mantenha-os e avise com um Alert.
          </li>
          <li>
            <strong>Nenhum resultado:</strong> <code>EmptyState</code>.
          </li>
        </ul>
        <CodeBlock code={lista} label="Código TypeScript: listagem com cache" />
      </Section>

      <Section title="3. Gravar e atualizar a lista">
        <CodeBlock code={gravar} label="Código TypeScript: cadastro com mutação" />
      </Section>

      <Section title="4. DataGrid com fonte remota">
        <p>
          A grade já cuida de página, rolagem e cancelamento. O TanStack Query entra só como cache
          dentro da função <code>source</code>. Para buscar de novo depois de gravar, invalide a
          chave e chame <code>refresh()</code> na grade.
        </p>
        <CodeBlock code={grade} label="Código TypeScript: DataGrid com cache" />
      </Section>

      <Alert tone="info" title="Dado pessoal em cache">
        <p>
          O cache vive na memória da aba e some ao recarregar. Não o grave no{' '}
          <code>localStorage</code> se as respostas tiverem dado pessoal, e chame{' '}
          <code>queryClient.clear()</code> quando a pessoa sair do sistema.
        </p>
      </Alert>

      <Section title="Próximos passos">
        <ul className="docs-list">
          <li>
            <a href={toHref('/componentes/table-avancada')}>Table avançada</a>: o formato da
            consulta na URL.
          </li>
          <li>
            <a href={toHref('/comecar/receitas-formulario')}>Receitas de formulário</a>: React Hook
            Form, Zod e erros vindos do servidor.
          </li>
        </ul>
      </Section>
    </>
  );
}
