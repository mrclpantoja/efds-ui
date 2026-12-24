import { Alert } from '@efds-ui/react';
import { CodeBlock } from '../../components/CodeBlock';
import { Section } from '../../components/Section';
import { toHref } from '../../router';

// Guia do pacote experimental @efds-ui/vue. A doc é React: o código Vue aparece só como texto.

const instalar = `pnpm add @efds-ui/core @efds-ui/themes @efds-ui/behavior @efds-ui/vue vue`;

const main = `import { createApp } from 'vue';
import '@efds-ui/core/index.css';
import '@efds-ui/themes/index.css';
import App from './App.vue';

// Os quatro eixos ficam no <html> do index.html (data-theme, data-mode, data-density, data-shape).
createApp(App).mount('#app');`;

const montagem = `<script setup lang="ts">
import { ref } from 'vue';
import { Button, Input, Field, Modal } from '@efds-ui/vue';

const nome = ref('');
const aberto = ref(false);
</script>

<template>
  <!-- Cada componente liga só o comportamento de que precisa: initTabs, initDropdown... -->
  <Field label="Nome" :error="nome === '' ? 'Informe o nome' : undefined">
    <Input v-model="nome" autocomplete="off" />
  </Field>

  <Button variant="primary" @click="aberto = true">Abrir</Button>

  <Modal v-model:open="aberto" title="Confirmar cadastro" size="sm">
    <p>Salvar {{ nome }}?</p>
    <template #footer>
      <Button @click="aberto = false">Cancelar</Button>
      <Button variant="primary" @click="aberto = false">Salvar</Button>
    </template>
  </Modal>
</template>`;

const modelos = `<script setup lang="ts">
import { ref } from 'vue';
import {
  Input, Select, Checkbox, Switch, Combobox, DatePicker,
  Tabs, TabList, Tab, TabPanel, Dropdown, DropdownItem, Button,
} from '@efds-ui/vue';

const cpf = ref('');                 // com mask, o v-model recebe o valor mascarado
const uf = ref('RS');
const aceite = ref(false);
const cidade = ref('');              // value da opção escolhida
const vencimento = ref('');          // data em ISO: 2026-12-26
const aba = ref('dados');
const menuAberto = ref(false);
const cidades = [
  { value: 'poa', label: 'Porto Alegre' },
  { value: 'pel', label: 'Pelotas' },
];
</script>

<template>
  <Input v-model="cpf" mask="cpf" @mask-change="(mascarado, limpo) => console.log(limpo)" />
  <Select v-model="uf"><option value="RS">RS</option><option value="SC">SC</option></Select>
  <Checkbox v-model="aceite">Li e aceito</Checkbox>
  <Switch v-model="aceite">Notificações ligadas</Switch>
  <Combobox v-model="cidade" :options="cidades" list-label="Cidade" name="cidade" />
  <DatePicker v-model="vencimento" name="vencimento" min="2026-01-01" />

  <Tabs v-model="aba">
    <TabList aria-label="Seções">
      <Tab value="dados">Dados</Tab>
      <Tab value="historico">Histórico</Tab>
    </TabList>
    <TabPanel value="dados">...</TabPanel>
    <TabPanel value="historico">...</TabPanel>
  </Tabs>

  <Dropdown v-model:open="menuAberto">
    <template #trigger><Button>Ações</Button></template>
    <DropdownItem>Editar</DropdownItem>
    <DropdownItem variant="danger">Excluir</DropdownItem>
  </Dropdown>
</template>`;

const eventos = `<script setup lang="ts">
import { ref } from 'vue';
import { FileUpload, useEdsBehavior, useToast, useDialog } from '@efds-ui/vue';
import { initCopy } from '@efds-ui/behavior';

const toast = useToast();
const dialogo = useDialog();

async function excluir() {
  if (await dialogo.confirm('Excluir o cadastro?', 'Atenção', 'danger')) {
    toast.show({ tone: 'success', message: 'Cadastro excluído.' });
  }
}

// Qualquer componente do behavior: ligue no elemento e ouça os eventos eds:*.
const raiz = ref<HTMLElement | null>(null);
useEdsBehavior(raiz, {
  init: initCopy,
  events: { 'copy-success': () => toast.show({ message: 'Copiado.' }) },
});
</script>

<template>
  <div ref="raiz">
    <!-- Componentes emitem os eventos do behavior como eventos Vue. -->
    <FileUpload label="Laudo" accept=".pdf" @change="(arquivos) => console.log(arquivos.length)" />
    <button type="button" data-eds-copy-text="CODIGO-123">Copiar código</button>
  </div>
</template>`;

const formulario = `<script setup lang="ts">
import { reactive, ref } from 'vue';
import { Alert, Button, Combobox, DatePicker, Field, Input, Switch, useToast } from '@efds-ui/vue';

const toast = useToast();
const form = reactive({ nome: '', cnpj: '', cidade: '', abertura: '', ativo: true });
const erros = ref<Record<string, string>>({});
const enviando = ref(false);
const cidades = [{ value: 'poa', label: 'Porto Alegre' }, { value: 'pel', label: 'Pelotas' }];

async function enviar() {
  erros.value = {};
  if (form.nome.trim() === '') erros.value.nome = 'Informe a razão social.';
  if (form.cnpj.replace(/\\D/g, '').length !== 14) erros.value.cnpj = 'Informe um CNPJ com 14 dígitos.';
  if (Object.keys(erros.value).length > 0) return;
  enviando.value = true;
  try {
    const resposta = await fetch('/api/fornecedores', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    if (!resposta.ok) throw new Error('falhou');
    toast.show({ tone: 'success', message: 'Fornecedor cadastrado.' });
  } catch {
    toast.show({ tone: 'danger', title: 'Erro:', message: 'Não foi possível salvar.' });
  } finally {
    enviando.value = false;
  }
}
</script>

<template>
  <form novalidate class="eds-stack eds-gap-4" @submit.prevent="enviar">
    <Alert v-if="Object.keys(erros).length > 0" tone="danger" role="alert">
      <template #title>Corrija os campos destacados</template>
    </Alert>

    <Field label="Razão social" required :error="erros.nome">
      <Input v-model="form.nome" required autocomplete="off" />
    </Field>
    <Field label="CNPJ" required :error="erros.cnpj" helper="Somente números">
      <Input v-model="form.cnpj" mask="cnpj" required autocomplete="off" />
    </Field>
    <Field label="Cidade">
      <Combobox v-model="form.cidade" :options="cidades" name="cidade" />
    </Field>
    <Field label="Abertura">
      <DatePicker v-model="form.abertura" name="abertura" />
    </Field>
    <Switch v-model="form.ativo">Fornecedor ativo</Switch>

    <Button type="submit" variant="primary" :loading="enviando">Cadastrar</Button>
  </form>
</template>`;

const tabela = `<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  Checkbox, Pagination, Table, TableFilter, TableSortHeader,
  type TableSort, type TableSortDetail,
} from '@efds-ui/vue';

interface Pedido { codigo: string; cliente: string; total: number }
const pedidos = ref<Pedido[]>([
  { codigo: 'PED-0001', cliente: 'Atelier Exemplo', total: 1280.5 },
  { codigo: 'PED-0002', cliente: 'Comércio Modelo', total: 459 },
  { codigo: 'PED-0003', cliente: 'Oficina Fictícia', total: 8920.9 },
]);

// Linhas vêm de dados reativos: quem ordena é o Vue, não o behavior.
const ordem = ref<{ campo: keyof Pedido; direcao: TableSort }>({ campo: 'codigo', direcao: 'ascending' });
const ordenados = computed(() =>
  [...pedidos.value].sort((a, b) => {
    const r = String(a[ordem.value.campo]).localeCompare(String(b[ordem.value.campo]), 'pt-BR', { numeric: true });
    return ordem.value.direcao === 'ascending' ? r : -r;
  }),
);
function ordenar(detalhe: TableSortDetail, evento: CustomEvent) {
  evento.preventDefault(); // cancela a reordenação do DOM pelo behavior
  const campo = detalhe.key as keyof Pedido;
  const sobe = ordem.value.campo === campo && ordem.value.direcao === 'ascending';
  ordem.value = { campo, direcao: sobe ? 'descending' : 'ascending' };
}
const direcao = (campo: keyof Pedido): TableSort => (ordem.value.campo === campo ? ordem.value.direcao : 'none');
const pagina = ref(1);
</script>

<template>
  <TableFilter for="pedidos" aria-label="Buscar pedidos" placeholder="Buscar…" />

  <Table id="pedidos" caption="Pedidos recentes, ordenáveis por código e cliente" @sort="ordenar">
    <thead>
      <tr>
        <th scope="col"><Checkbox aria-label="Selecionar todos" data-eds-select-all /></th>
        <TableSortHeader column="codigo" :sort="direcao('codigo')">Código</TableSortHeader>
        <TableSortHeader column="cliente" :sort="direcao('cliente')">Cliente</TableSortHeader>
        <TableSortHeader column="total" numeric :sort="direcao('total')">Total</TableSortHeader>
      </tr>
    </thead>
    <tbody>
      <tr v-for="p in ordenados" :key="p.codigo">
        <td><Checkbox :aria-label="'Selecionar ' + p.codigo" data-eds-select-row /></td>
        <td>{{ p.codigo }}</td>
        <td>{{ p.cliente }}</td>
        <td class="eds-table-num">{{ p.total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) }}</td>
      </tr>
    </tbody>
  </Table>

  <Pagination v-model:page="pagina" :page-count="3" />
</template>`;

export default function UsoComVue() {
  return (
    <>
      <p className="eds-text-body-lg">
        O <code>@efds-ui/vue</code> traz componentes Vue 3 finos sobre o <code>@efds-ui/core</code>{' '}
        (o visual) e o <code>@efds-ui/behavior</code> (teclado, foco, máscara, calendário). Cada
        componente monta o mesmo markup dos exemplos em HTML e liga o comportamento no próprio
        elemento; nenhum tem identidade visual própria.
      </p>

      <Alert tone="warning" title="Pacote experimental">
        <p>
          A API pode mudar em versão menor, sem aviso de depreciação, até o pacote sair do estado
          experimental. A cobertura desta rodada é a lista abaixo; o que falta continua disponível
          pelo HTML do <a href={toHref('/comecar/uso-com-html')}>uso com HTML</a>.
        </p>
      </Alert>

      <Section title="1. Instalação">
        <p>
          O <code>vue</code> (3.4 ou mais novo) é peer dependency. O CSS do core e dos temas é
          importado uma vez, e os quatro eixos (<code>data-theme</code>, <code>data-mode</code>,{' '}
          <code>data-density</code>, <code>data-shape</code>) ficam no <code>&lt;html&gt;</code>,
          como nas outras camadas. Carregue a fonte Inter no seu projeto.
        </p>
        <CodeBlock code={instalar} label="Terminal: instalar" />
        <CodeBlock code={main} label="Código TypeScript: src/main.ts" />
      </Section>

      <Section title="2. Montagem e comportamento">
        <p>
          Não há provider nem plugin: cada componente chama <code>init(elemento)</code> do behavior
          ao montar e <code>destroy()</code> antes de desmontar, só no próprio elemento (o
          composable é o <code>useEdsBehavior</code>). Os componentes usam as funções estreitas (
          <code>initTabs</code>, <code>initDropdown</code>...), então o bundler descarta o resto do
          behavior. Textos em português do Brasil por padrão, trocáveis pela prop <code>texts</code>{' '}
          (e por <code>configure</code> do behavior).
        </p>
        <CodeBlock code={montagem} label="Código Vue: campo, botão e modal" />
      </Section>

      <Section title="3. v-model e eventos">
        <p>
          O <code>v-model</code> segue o valor do controle nativo (ou do hidden, nos campos
          compostos) e o <code>v-model:open</code> segue o estado do <code>&lt;dialog&gt;</code>, do
          popover ou do <code>&lt;details&gt;</code>. Esc, clique fora e o botão Fechar devolvem o
          estado ao modelo. Combobox e DatePicker guardam o <code>value</code> da opção e a data em
          ISO (<code>aaaa-mm-dd</code>).
        </p>
        <CodeBlock code={modelos} label="Código Vue: v-model e v-model:open" />
        <p>
          Os eventos <code>eds:*</code> do behavior viram eventos Vue nos componentes que os têm (
          <code>change</code>, <code>sort</code>, <code>select-change</code>, <code>progress</code>
          ...). Para qualquer outro componente do behavior, use <code>useEdsBehavior</code> com{' '}
          <code>events</code>. Avisos e diálogos rápidos não precisam de provider:{' '}
          <code>useToast()</code> e <code>useDialog()</code> chamam <code>toast</code>,{' '}
          <code>alert</code>, <code>confirm</code> e <code>prompt</code> do behavior.
        </p>
        <CodeBlock code={eventos} label="Código Vue: eventos, toast e diálogos" />
      </Section>

      <Section title="4. Exemplo: formulário">
        <p>
          O <code>Field</code> liga rótulo, ajuda e erro ao controle por{' '}
          <code>aria-describedby</code> e <code>aria-invalid</code>. A validação aqui é a sua; a
          máscara de CNPJ só formata (não confere o dígito verificador).
        </p>
        <CodeBlock code={formulario} label="Código Vue: formulário de cadastro" />
      </Section>

      <Section title="5. Exemplo: tabela">
        <p>
          A <code>Table</code> monta o contêiner, a legenda oculta e a região de status; as linhas
          são suas. O behavior ordena reordenando as linhas no DOM: com dados reativos do Vue,
          cancele o evento <code>sort</code> (<code>preventDefault</code>), ordene o array e passe{' '}
          <code>sort</code> ao <code>TableSortHeader</code>. A seleção (
          <code>data-eds-select-all</code> e <code>data-eds-select-row</code>) e o{' '}
          <code>TableFilter</code> funcionam como no HTML, mas o filtro só alcança linhas que estão
          no DOM.
        </p>
        <CodeBlock code={tabela} label="Código Vue: tabela com ordenação, seleção e busca" />
      </Section>

      <Section title="6. O que o pacote cobre hoje">
        <p>
          Lista exata de <code>packages/vue/src/index.ts</code>. O que não aparece aqui continua
          disponível: o core é só HTML e CSS, e o behavior liga o comportamento pelos atributos{' '}
          <code>data-eds-*</code>, com ou sem Vue.
        </p>
        <ul className="docs-list">
          <li>
            <strong>Ações e formulários:</strong> <code>Button</code>, <code>Field</code>,{' '}
            <code>Fieldset</code>, <code>Input</code> (com máscara), <code>Textarea</code>,{' '}
            <code>Select</code>, <code>Checkbox</code>, <code>Radio</code>, <code>Switch</code>,{' '}
            <code>Combobox</code>, <code>DatePicker</code> e <code>FileUpload</code>.
          </li>
          <li>
            <strong>Feedback e superfícies:</strong> <code>Alert</code>, <code>Badge</code>,{' '}
            <code>Tag</code>, <code>Card</code> (com <code>CardHeader</code>, <code>CardTitle</code>
            , <code>CardBody</code>, <code>CardFooter</code>, <code>CardActions</code>,{' '}
            <code>CardLink</code>), <code>Modal</code> e <code>Drawer</code>.
          </li>
          <li>
            <strong>Navegação e disclosure:</strong> <code>Tabs</code> (<code>TabList</code>,{' '}
            <code>Tab</code>, <code>TabPanel</code>), <code>Dropdown</code> (
            <code>DropdownItem</code>, <code>DropdownSeparator</code>), <code>Tooltip</code>,{' '}
            <code>Popover</code>, <code>Accordion</code> (<code>AccordionItem</code>),{' '}
            <code>Breadcrumb</code> (<code>BreadcrumbItem</code>), <code>Pagination</code> (e{' '}
            <code>getPaginationSlots</code>), <code>AppShell</code> (<code>AppShellHeader</code>,{' '}
            <code>AppShellNavToggle</code>), <code>Sidebar</code> (<code>SidebarSection</code>,{' '}
            <code>SidebarGroup</code>, <code>SidebarItem</code>).
          </li>
          <li>
            <strong>Dados:</strong> <code>Table</code>, <code>TableSortHeader</code> e{' '}
            <code>TableFilter</code>.
          </li>
          <li>
            <strong>Funções:</strong> <code>useEdsBehavior</code>, <code>useToast</code> e{' '}
            <code>useDialog</code>.
          </li>
        </ul>
        <p>
          <strong>Só em HTML com behavior (e em React), sem componente Vue:</strong>
        </p>
        <ul className="docs-list">
          <li>
            Campos: <code>DateRangePicker</code>, <code>MultiSelect</code>, <code>TimePicker</code>,{' '}
            <code>Lookup</code>, <code>PasswordInput</code>, <code>OtpInput</code>,{' '}
            <code>NumberInput</code>, <code>InputGroup</code>, <code>FileInput</code>,{' '}
            <code>SegmentedControl</code>, <code>OptionCard</code>.
          </li>
          <li>
            Formulário: resumo de erros (<code>ErrorSummary</code>), validação declarativa (
            <code>data-eds-validate</code>), estado de envio, <code>Stepper</code> e{' '}
            <code>Wizard</code>.
          </li>
          <li>
            Interação: <code>Tree</code>, <code>Sortable</code>, <code>Kanban</code>,{' '}
            <code>CommandPalette</code>, <code>NotificationBell</code>, <code>ConfirmButton</code>,{' '}
            <code>TableExport</code> e o carregamento bloqueante (<code>PageLoader</code>).
          </li>
          <li>
            Páginas e dados: <code>PageHeader</code>, <code>Navbar</code>, <code>FilterBar</code>,{' '}
            <code>Stat</code>, <code>Timeline</code>, <code>Agenda</code>,{' '}
            <code>DescriptionList</code>, <code>Banner</code>, <code>Avatar</code>,{' '}
            <code>Divider</code>, <code>Progress</code>, <code>Skeleton</code>, <code>Spinner</code>
            , <code>EmptyState</code>, <code>ErrorState</code>, <code>CopyButton</code>,{' '}
            <code>SecretField</code>.
          </li>
          <li>
            Imagem e arquivos: <code>Image</code>, <code>Figure</code>, <code>Gallery</code>,{' '}
            <code>ImageCropper</code>, <code>FileViewer</code>, <code>FileManager</code>.
          </li>
          <li>
            Pacotes à parte, sem camada Vue: o editor (<code>@efds-ui/editor</code>), o{' '}
            <code>@efds-ui/datagrid</code> e o <code>@efds-ui/charts</code>, que funcionam em
            JavaScript puro e se montam num elemento do template.
          </li>
        </ul>
        <Alert tone="info" title="Saída recomendada">
          <p>
            Para o que não tem componente Vue, escreva o markup do core (copie da aba HTML das
            páginas de componente) dentro de um elemento seu e chame{' '}
            <code>useEdsBehavior(ref)</code> nesse elemento: o behavior liga tudo o que houver
            dentro dele ao montar e desliga ao desmontar. Os componentes Vue e o HTML com{' '}
            <code>data-eds-*</code> convivem na mesma página. Se o conteúdo muda com o estado do
            Vue, o behavior liga também os elementos que aparecerem depois.
          </p>
        </Alert>
      </Section>

      <Section title="7. Limites desta versão">
        <ul className="docs-list">
          <li>
            <strong>Acessibilidade no tipo:</strong> o Vue não força props obrigatórias por
            combinação. <code>Button</code> só ícone sem <code>aria-label</code> e{' '}
            <code>Popover</code> sem título nem nome avisam no console.
          </li>
          <li>
            <strong>Valor trocado por código:</strong> Combobox e DatePicker recriam o campo quando
            o <code>modelValue</code> muda por fora (o behavior lê o valor inicial do hidden). O que
            o usuário digita não passa por aí.
          </li>
          <li>
            <strong>Tabela e dados reativos:</strong> a ordenação do behavior mexe no DOM; veja o
            exemplo acima. Paginação no servidor filtra e ordena no servidor.
          </li>
          <li>
            <strong>IDs:</strong> são gerados por um contador do pacote. Em renderização no servidor
            (SSR, Nuxt), passe <code>id</code> nos campos para o HTML do servidor e do cliente
            coincidirem.
          </li>
          <li>
            <strong>Fora desta rodada:</strong> o que a seção 6 lista como sem componente Vue. Use o
            HTML com <code>data-eds-*</code> e o behavior; eles convivem com os componentes Vue.
          </li>
          <li>
            <strong>Sidebar:</strong> o botão de recolher (<code>data-eds-sidebar-collapse</code>)
            ainda não tem componente; o menu móvel (off-canvas) funciona.
          </li>
        </ul>
      </Section>

      <Section title="Próximos passos">
        <ul className="docs-list">
          <li>
            <a href={toHref('/comecar/uso-com-html')}>Uso com HTML</a>: os atributos{' '}
            <code>data-eds-*</code> de tudo o que o behavior liga.
          </li>
          <li>
            <a href={toHref('/comecar/eventos')}>Eventos</a>: a lista dos eventos <code>eds:*</code>{' '}
            e seus <code>detail</code>.
          </li>
          <li>
            <a href={toHref('/comecar/idiomas')}>Idiomas e textos</a>: trocar os textos internos.
          </li>
        </ul>
      </Section>
    </>
  );
}
