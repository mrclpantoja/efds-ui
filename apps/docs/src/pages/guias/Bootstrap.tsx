import type { ReactNode } from 'react';
import {
  Alert,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@efds-ui/react';
import { CodeBlock } from '../../components/CodeBlock';
import { Section } from '../../components/Section';
import { toHref } from '../../router';

// Guia para quem conhece o Bootstrap. Toda classe e atributo do efDS.ui citado aqui existe em
// `packages/core/src` ou `packages/behavior/src`. Os nomes do Bootstrap são os da versão 5.

type Row = readonly [bootstrap: ReactNode, eds: ReactNode, note?: ReactNode];

function Equivalencias({
  caption,
  rows,
  headers = ['Bootstrap 5', 'efDS.ui', 'Observação'],
}: {
  caption: string;
  rows: readonly Row[];
  headers?: readonly [string, string, string];
}) {
  return (
    <Table caption={caption}>
      <TableHead>
        <TableRow>
          <TableHeaderCell>{headers[0]}</TableHeaderCell>
          <TableHeaderCell>{headers[1]}</TableHeaderCell>
          <TableHeaderCell>{headers[2]}</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {rows.map((row, i) => (
          <TableRow key={i}>
            <TableCell className="eds-table-wrap-text">{row[0]}</TableCell>
            <TableCell className="eds-table-wrap-text">{row[1]}</TableCell>
            <TableCell className="eds-table-wrap-text">{row[2] ?? ''}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

const modalBootstrap = `<button class="btn btn-danger" data-bs-toggle="modal" data-bs-target="#excluir">Excluir</button>

<div class="modal fade" id="excluir" tabindex="-1" aria-labelledby="excluir-t" aria-hidden="true">
  <div class="modal-dialog modal-sm">
    <div class="modal-content">
      <div class="modal-header">
        <h2 class="modal-title" id="excluir-t">Excluir projeto?</h2>
        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Fechar"></button>
      </div>
      <div class="modal-body">Esta ação não pode ser desfeita.</div>
      <div class="modal-footer">
        <button class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
        <button class="btn btn-danger">Excluir</button>
      </div>
    </div>
  </div>
</div>`;

const modalEds = `<button type="button" class="eds-button eds-button-danger" data-eds-open="excluir">Excluir</button>

<dialog class="eds-modal eds-modal-sm" id="excluir" aria-labelledby="excluir-t">
  <header class="eds-modal-header">
    <h2 class="eds-modal-title" id="excluir-t">Excluir projeto?</h2>
  </header>
  <div class="eds-modal-body">Esta ação não pode ser desfeita.</div>
  <footer class="eds-modal-footer">
    <form method="dialog" class="eds-stack eds-stack-row eds-gap-3">
      <button class="eds-button eds-button-secondary" value="cancelar" data-autofocus>Cancelar</button>
      <button class="eds-button eds-button-danger" value="excluir">Excluir</button>
    </form>
  </footer>
</dialog>`;

const carregar = `<!-- Bootstrap -->
<link rel="stylesheet" href=".../bootstrap.min.css">
<script src=".../bootstrap.bundle.min.js"></script>

<!-- efDS.ui: os endereços com integridade (SRI) estão em Instalação -->
<link rel="stylesheet" href=".../@efds-ui/core@<versão>/dist/index.css">
<link rel="stylesheet" href=".../@efds-ui/themes@<versão>/dist/index.css">
<script src=".../@efds-ui/behavior@<versão>/dist/eds-behavior.js" defer></script>`;

const eixos = `<!-- Bootstrap: <html data-bs-theme="dark"> -->
<html lang="pt-BR" data-theme="blue" data-mode="dark" data-density="compact" data-shape="soft">`;

export default function GuiaBootstrap() {
  return (
    <>
      <p className="eds-text-body-lg">
        Mapa das classes e dos atributos do Bootstrap 5 para o efDS.ui, para quem já sabe o que quer
        montar e procura o nome. Onde não há equivalente, a página diz.
      </p>

      <Alert tone="info" title="Como ler">
        <p>
          O efDS.ui não é um clone do Bootstrap: os nomes mudam e, em alguns casos, a ideia também.
          A coluna &ldquo;Observação&rdquo; aponta onde a equivalência é aproximada. Os exemplos
          completos de cada componente estão nas páginas de componente.
        </p>
      </Alert>

      <Section title="Diferenças de filosofia">
        <ul className="docs-list">
          <li>
            <strong>Tokens e eixos no lugar de variáveis Sass.</strong> Cores, espaços, raios e
            tipografia são variáveis CSS <code>--eds-*</code> em três níveis (primitivo, semântico e
            de componente). Não há Sass nem compilação para personalizar: veja{' '}
            <a href={toHref('/fundamentos/tokens')}>Tokens</a>.
          </li>
          <li>
            <strong>Tema, modo, densidade e forma por atributo.</strong> Quatro atributos no{' '}
            <code>&lt;html&gt;</code> (<code>data-theme</code>, <code>data-mode</code>,{' '}
            <code>data-density</code>, <code>data-shape</code>) trocam a aparência inteira, sem
            JavaScript e sem recompilar. O <code>data-bs-theme</code> do Bootstrap equivale só ao{' '}
            <code>data-mode</code>. Veja{' '}
            <a href={toHref('/fundamentos/temas-e-eixos')}>Temas e eixos</a>.
          </li>
          <li>
            <strong>Sem utilitários atômicos.</strong> Não existem classes de margem, preenchimento,
            cor, display ou largura. O espaçamento entre blocos vem de <code>.eds-stack</code> e{' '}
            <code>.eds-gap-*</code>; a cor, do componente. É de propósito: a tela fica consistente
            com a densidade e o tema sem cada autor decidir um valor.
          </li>
          <li>
            <strong>Plataforma primeiro.</strong> Modal e Drawer usam <code>&lt;dialog&gt;</code>,
            Dropdown e Popover usam a Popover API, o Accordion usa <code>&lt;details&gt;</code>. Em
            vez de um plugin com API própria, você usa o elemento do navegador.
          </li>
          <li>
            <strong>Estado por atributo, não por classe.</strong> <code>disabled</code>,{' '}
            <code>aria-invalid</code>, <code>aria-busy</code>, <code>aria-current</code>,{' '}
            <code>aria-selected</code>, <code>open</code>. Não há <code>.active</code>,{' '}
            <code>.is-invalid</code> ou <code>.show</code>.
          </li>
          <li>
            <strong>Grid por contêiner.</strong> As colunas respondem à largura do contêiner onde
            estão (container queries), não à da janela: o mesmo bloco funciona numa coluna estreita
            de painel.
          </li>
          <li>
            <strong>Acessibilidade como padrão.</strong> Meta WCAG 2.2 AA: foco visível, teclado e
            ARIA já no markup dos exemplos, que é copiável.
          </li>
        </ul>
      </Section>

      <Section title="Carregar os arquivos">
        <CodeBlock code={carregar} label="Código HTML: Bootstrap e efDS.ui" />
        <p>
          O JavaScript é opcional e separado: o CSS não depende dele. Modal, Drawer, Tabs, Toast,
          ordenação da tabela e os campos avançados é que precisam do{' '}
          <a href={toHref('/comecar/comportamento')}>behavior</a>. Em React, use o{' '}
          <a href={toHref('/comecar/uso-com-react')}>@efds-ui/react</a>, que já o traz.
        </p>
        <CodeBlock code={eixos} label="Código HTML: eixos no lugar de data-bs-theme" />
      </Section>

      <Section title="Layout">
        <Equivalencias
          caption="Layout: Bootstrap e efDS.ui"
          rows={[
            [
              <code key="a">.container</code>,
              <>
                <code>.eds-container</code>
              </>,
              <>
                Tamanhos <code>.eds-container-sm</code> a <code>.eds-container-2xl</code>,{' '}
                <code>.eds-container-fluid</code> e <code>.eds-container-flush</code>.
              </>,
            ],
            [
              <>
                <code>.row</code> + <code>.col-md-6</code>
              </>,
              <>
                <code>.eds-grid</code> + <code>.eds-col-span-md-6</code>
              </>,
              <>
                Doze colunas. Prefixos <code>-sm-</code>, <code>-md-</code> e <code>-lg-</code>; sem
                prefixo vale em qualquer largura. Não há <code>.col</code> sem número: para colunas
                que se ajustam, use <code>.eds-grid-auto</code>.
              </>,
            ],
            [
              <>
                <code>.d-flex</code>, <code>.flex-row</code>
              </>,
              <>
                <code>.eds-stack</code> <code>.eds-stack-row</code>
              </>,
              <>
                <code>.eds-stack</code> sozinho é coluna. Quebra de linha com{' '}
                <code>.eds-stack-wrap</code>.
              </>,
            ],
            [
              <>
                <code>.justify-content-between</code>, <code>.align-items-center</code>
              </>,
              <>
                <code>.eds-stack-justify-between</code>, <code>.eds-stack-align-center</code>
              </>,
              <>
                Também <code>-start</code>, <code>-end</code>, <code>-center</code>,{' '}
                <code>-stretch</code> e <code>-baseline</code> (alinhamento).
              </>,
            ],
            [
              <>
                <code>.gap-3</code>
              </>,
              <code>.eds-gap-3</code>,
              <>
                Escala de <code>.eds-gap-0</code> a <code>.eds-gap-9</code>.
              </>,
            ],
            [
              <code key="b">.ms-auto</code>,
              <code>.eds-push-end</code>,
              'Empurra o item para o fim da linha.',
            ],
            [
              <>
                <code>.d-none</code>
              </>,
              <>
                atributo <code>hidden</code>
              </>,
              'HTML nativo. Não existe versão por breakpoint (.d-md-none).',
            ],
          ]}
        />
        <p>
          Mais em <a href={toHref('/fundamentos/layout')}>Layout</a>.
        </p>
      </Section>

      <Section title="Botões">
        <Equivalencias
          caption="Botões: Bootstrap e efDS.ui"
          rows={[
            [
              <>
                <code>.btn .btn-primary</code>
              </>,
              <code>.eds-button .eds-button-primary</code>,
              'Ação principal da região.',
            ],
            [
              <>
                <code>.btn-secondary</code>, <code>.btn-outline-secondary</code>
              </>,
              <code>.eds-button-secondary</code>,
              'Com borda; é o botão comum.',
            ],
            [
              <code key="c">.btn-link</code>,
              <>
                <code>.eds-button-tertiary</code> ou <code>.eds-button-ghost</code>
              </>,
              <>
                Com <code>href</code>, o Button do React renderiza um link com aparência de botão.
              </>,
            ],
            [
              <code key="d">.btn-danger</code>,
              <code>.eds-button-danger</code>,
              'Ações destrutivas.',
            ],
            [
              <>
                <code>.btn-sm</code>, <code>.btn-lg</code>
              </>,
              <>
                <code>.eds-button-sm</code>, <code>.eds-button-lg</code>
              </>,
              'O tamanho padrão acompanha a densidade.',
            ],
            [
              <code key="e">.btn-group</code>,
              <code>.eds-button-group</code>,
              <>
                Com <code>role=&quot;group&quot;</code> e <code>aria-label</code>.
              </>,
            ],
            [
              <code key="f">.btn-close</code>,
              <>
                <code>.eds-button .eds-button-ghost .eds-button-icon</code> +{' '}
                <code>aria-label</code>
              </>,
              'Botão só de ícone exige o nome acessível.',
            ],
            [
              <>
                <code>.disabled</code> / spinner dentro do botão
              </>,
              <>
                <code>disabled</code> / <code>aria-busy=&quot;true&quot;</code>
              </>,
              'O estado de carregamento é o atributo.',
            ],
          ]}
        />
      </Section>

      <Section title="Formulários">
        <Equivalencias
          caption="Formulários: Bootstrap e efDS.ui"
          rows={[
            [
              <>
                <code>.mb-3</code> em volta do campo
              </>,
              <code>.eds-field</code>,
              'Agrupa rótulo, controle, ajuda e erro.',
            ],
            [
              <code key="g">.form-label</code>,
              <code>.eds-label</code>,
              <>
                Obrigatório: <code>data-required</code> no rótulo.
              </>,
            ],
            [<code key="h">.form-control</code>, <code>.eds-input</code>, ''],
            [
              <>
                <code>.form-control</code> em <code>&lt;textarea&gt;</code>
              </>,
              <code>.eds-textarea</code>,
            ],
            [<code key="j">.form-select</code>, <code>.eds-select</code>, 'Select nativo.'],
            [
              <>
                <code>.form-control-sm</code>, <code>.form-control-lg</code>
              </>,
              <>
                <code>.eds-input-sm</code>, <code>.eds-input-lg</code>
              </>,
            ],
            [
              <>
                <code>.form-check</code> + <code>.form-check-input</code>
              </>,
              <>
                <code>label.eds-check</code> com <code>input.eds-checkbox</code> ou{' '}
                <code>input.eds-radio</code>
              </>,
              'O rótulo envolve o input.',
            ],
            [
              <code key="k">.form-switch</code>,
              <>
                <code>input.eds-switch</code> com <code>role=&quot;switch&quot;</code>
              </>,
            ],
            [<code key="l">.form-text</code>, <code>.eds-helper</code>],
            [
              <>
                <code>.is-invalid</code> + <code>.invalid-feedback</code>
              </>,
              <>
                <code>aria-invalid=&quot;true&quot;</code> + <code>p.eds-error</code>
              </>,
              <>
                Ligue o erro com <code>aria-describedby</code>. Não há <code>.was-validated</code>.
              </>,
            ],
            [
              <code key="m">.input-group</code>,
              <>
                <code>.eds-input-group</code>, <code>.eds-input-group-text</code>
              </>,
            ],
            [
              <code key="n">fieldset</code>,
              <>
                <code>.eds-fieldset</code>, <code>.eds-legend</code>
              </>,
            ],
          ]}
        />
        <p>
          Máscara, validação de CPF/CNPJ, datas e envio já vêm prontos: veja{' '}
          <a href={toHref('/comecar/mascara')}>Máscara</a> e{' '}
          <a href={toHref('/comecar/validacao')}>Validação</a>.
        </p>
      </Section>

      <Section title="Modal, Offcanvas e Dropdown">
        <Equivalencias
          caption="Sobreposições: Bootstrap e efDS.ui"
          rows={[
            [
              <>
                <code>.modal</code> + <code>.modal-dialog</code> + <code>.modal-content</code>
              </>,
              <>
                <code>&lt;dialog class=&quot;eds-modal&quot;&gt;</code>
              </>,
              'Um elemento só: sem camadas de wrapper.',
            ],
            [
              <>
                <code>.modal-header</code>, <code>.modal-title</code>, <code>.modal-body</code>,{' '}
                <code>.modal-footer</code>
              </>,
              <>
                <code>.eds-modal-header</code>, <code>.eds-modal-title</code>,{' '}
                <code>.eds-modal-body</code>, <code>.eds-modal-footer</code>
              </>,
            ],
            [
              <>
                <code>.modal-sm</code>, <code>.modal-lg</code>, <code>.modal-fullscreen</code>
              </>,
              <>
                <code>.eds-modal-sm</code>, <code>.eds-modal-lg</code>, <code>.eds-modal-full</code>
              </>,
            ],
            [<code key="o">.fade</code>, 'sem equivalente', 'Não há classe de transição.'],
            [
              <code key="p">.offcanvas</code>,
              <>
                <code>&lt;dialog class=&quot;eds-drawer&quot;&gt;</code>
              </>,
              <>
                <code>.eds-drawer-header</code>, <code>-title</code>, <code>-body</code>,{' '}
                <code>-footer</code>; <code>.eds-drawer-start</code> para entrar pelo início.
              </>,
            ],
            [
              <>
                <code>.dropdown</code> + <code>.dropdown-menu</code> + <code>.dropdown-item</code>
              </>,
              <>
                <code>.eds-dropdown</code> (com <code>popover=&quot;auto&quot;</code>) +{' '}
                <code>.eds-dropdown-item</code>
              </>,
              <>
                Separador <code>.eds-dropdown-separator</code>, rótulo{' '}
                <code>.eds-dropdown-label</code>, item perigoso{' '}
                <code>.eds-dropdown-item-danger</code>. Menu com <code>role=&quot;menu&quot;</code>{' '}
                só com <code>data-eds-menu</code>.
              </>,
            ],
          ]}
        />
        <p>Lado a lado, o mesmo modal de confirmação:</p>
        <CodeBlock code={modalBootstrap} label="Código HTML: modal no Bootstrap" />
        <CodeBlock code={modalEds} label="Código HTML: modal no efDS.ui" />
        <p>
          O foco preso, o Esc e a devolução do foco ao gatilho vêm do <code>&lt;dialog&gt;</code>.
          Os botões do rodapé dentro de <code>&lt;form method=&quot;dialog&quot;&gt;</code> fecham o
          modal e devolvem o <code>value</code> em <code>dialog.returnValue</code>.
        </p>
      </Section>

      <Section title="Tabs, Accordion, Alert e Toast">
        <Equivalencias
          caption="Navegação e avisos: Bootstrap e efDS.ui"
          rows={[
            [
              <>
                <code>.nav-tabs</code> + <code>.tab-content</code>
              </>,
              <>
                <code>.eds-tabs</code>, <code>.eds-tablist</code>, <code>.eds-tab</code>,{' '}
                <code>.eds-tabpanel</code>
              </>,
              <>
                Papéis <code>tablist</code>, <code>tab</code> e <code>tabpanel</code> no markup; o
                behavior liga setas e <code>aria-selected</code>.
              </>,
            ],
            [
              <>
                <code>.accordion</code> + <code>.collapse</code>
              </>,
              <>
                <code>.eds-accordion</code> com{' '}
                <code>&lt;details class=&quot;eds-accordion-item&quot;&gt;</code>
              </>,
              <>
                Sem JavaScript. Abertura exclusiva: o atributo <code>name</code> do{' '}
                <code>&lt;details&gt;</code>.
              </>,
            ],
            [
              <>
                <code>.alert .alert-info</code>
              </>,
              <>
                <code>.eds-alert .eds-alert-info</code>
              </>,
              <>
                Tons <code>-info</code>, <code>-success</code>, <code>-warning</code> e{' '}
                <code>-danger</code>. Não há <code>-primary</code>, <code>-light</code> ou{' '}
                <code>-dark</code>. Conteúdo em <code>.eds-alert-content</code>.
              </>,
            ],
            [
              <>
                <code>.alert-dismissible</code> + <code>.btn-close</code>
              </>,
              <>
                botão com <code>.eds-alert-close</code> e <code>data-eds-close</code>
              </>,
              'Fechar devolve o foco para um lugar útil.',
            ],
            [
              <>
                <code>.toast</code> + <code>new bootstrap.Toast(el).show()</code>
              </>,
              <code>EDS.toast({'{ tone, title, message, duration }'})</code>,
              <>
                Sem markup: a região <code>aria-live</code> nasce sob demanda. Em React,{' '}
                <code>useToast()</code>.
              </>,
            ],
            [
              <>
                <code>.tooltip</code> / <code>data-bs-toggle=&quot;tooltip&quot;</code>
              </>,
              <>
                <code>data-eds-tooltip</code> + <code>aria-describedby</code>
              </>,
              'Só texto, nunca interativo.',
            ],
            [<code key="r">.popover</code>, <code>.eds-popover</code>, 'Popover API nativa.'],
          ]}
        />
      </Section>

      <Section title="Tabela e outros componentes">
        <Equivalencias
          caption="Tabela e demais componentes: Bootstrap e efDS.ui"
          rows={[
            [
              <>
                <code>.table</code>, <code>.table-responsive</code>
              </>,
              <>
                <code>.eds-table-wrap</code> &gt; <code>table.eds-table</code>
              </>,
              <>
                O wrap já rola na horizontal. Numérico à direita: <code>.eds-table-num</code>;
                ações: <code>.eds-table-actions</code>; legenda: <code>.eds-table-caption</code>.
              </>,
            ],
            [
              <>
                <code>.table-hover</code>, <code>.table-striped</code>, <code>.table-sm</code>
              </>,
              'sem classe',
              <>
                O destaque ao passar o mouse é padrão; não há zebrado; a compactação vem do eixo{' '}
                <code>data-density</code>.
              </>,
            ],
            [
              <>
                <code>.sticky-top</code> no <code>thead</code>
              </>,
              <code>.eds-table-sticky</code>,
              'Cabeçalho fixo; exige altura limitada.',
            ],
            [
              <code key="s">.card</code>,
              <>
                <code>.eds-card</code>, <code>-header</code>, <code>-body</code>,{' '}
                <code>-footer</code>, <code>-title</code>
              </>,
              <>
                Variantes <code>.eds-card-outlined</code>, <code>.eds-card-elevated</code> e{' '}
                <code>.eds-card-interactive</code>.
              </>,
            ],
            [
              <>
                <code>.badge .text-bg-success</code>
              </>,
              <code>.eds-badge .eds-badge-success</code>,
              <>
                Tons <code>-neutral</code>, <code>-info</code>, <code>-success</code>,{' '}
                <code>-warning</code>, <code>-danger</code>; <code>.eds-badge-dot</code>.
              </>,
            ],
            [
              <code key="t">.navbar</code>,
              <>
                <code>.eds-navbar</code>, <code>-brand</code>, <code>-nav</code>, <code>-link</code>
                , <code>-actions</code>
              </>,
              <>
                Para aplicação com menu lateral, veja o <code>AppShell</code> e a{' '}
                <code>.eds-sidebar</code>.
              </>,
            ],
            [
              <>
                <code>.breadcrumb</code>, <code>.pagination</code>
              </>,
              <>
                <code>.eds-breadcrumb</code>, <code>.eds-pagination</code>
              </>,
            ],
            [
              <>
                <code>.spinner-border</code>
              </>,
              <>
                <code>.eds-spinner</code> (<code>-sm</code>, <code>-lg</code>)
              </>,
            ],
            [
              <code key="u">.placeholder</code>,
              <>
                <code>.eds-skeleton</code>
              </>,
            ],
            [
              <code key="v">.progress</code>,
              <>
                <code>.eds-progress</code>
              </>,
              <>
                Veja <a href={toHref('/componentes/progress')}>Progress</a>.
              </>,
            ],
            [<code key="w">.visually-hidden</code>, <code>.eds-visually-hidden</code>],
          ]}
        />
      </Section>

      <Section title="Tipografia">
        <Equivalencias
          caption="Tipografia: Bootstrap e efDS.ui"
          rows={[
            [
              <>
                <code>.h1</code> a <code>.h4</code>, <code>.display-1</code>
              </>,
              <>
                <code>.eds-text-h1</code> a <code>.eds-text-h4</code>,{' '}
                <code>.eds-text-display</code>
              </>,
              <>
                O core não estiliza <code>h1</code>–<code>h4</code> pela tag: a hierarquia visual
                vem da classe, e a semântica, da tag.
              </>,
            ],
            [
              <>
                <code>.lead</code>, <code>.small</code>
              </>,
              <>
                <code>.eds-text-body-lg</code>, <code>.eds-text-small</code>
              </>,
              <>
                Também <code>.eds-text-body</code>, <code>.eds-text-label</code>,{' '}
                <code>.eds-text-mono</code> e <code>.eds-text-tabular</code>.
              </>,
            ],
          ]}
        />
        <p>
          O efDS.ui não carrega fonte: o projeto carrega a Inter (veja{' '}
          <a href={toHref('/fundamentos/tipografia')}>Tipografia</a>).
        </p>
      </Section>

      <Section title="data-bs-* para data-eds-*">
        <Equivalencias
          caption="Atributos de dados: Bootstrap e efDS.ui"
          headers={['Bootstrap', 'efDS.ui', 'Observação']}
          rows={[
            [
              <>
                <code>data-bs-toggle=&quot;modal&quot; data-bs-target=&quot;#id&quot;</code>
              </>,
              <code>data-eds-open=&quot;id&quot;</code>,
              <>
                O valor é o id, sem <code>#</code>. Vale para Modal e Drawer.
              </>,
            ],
            [
              <code key="x">data-bs-dismiss=&quot;modal&quot;</code>,
              <>
                <code>data-eds-close</code> ou <code>&lt;form method=&quot;dialog&quot;&gt;</code>
              </>,
            ],
            [
              <code key="y">data-bs-dismiss=&quot;alert&quot;</code>,
              <>
                <code>data-eds-close</code> dentro de <code>.eds-alert</code>
              </>,
            ],
            [
              <code key="z">data-bs-backdrop=&quot;static&quot;</code>,
              <code>data-eds-backdrop=&quot;static&quot;</code>,
              'Clicar fora não fecha.',
            ],
            [
              <code key="aa">data-bs-toggle=&quot;dropdown&quot;</code>,
              <>
                <code>popovertarget=&quot;id&quot;</code> no botão e{' '}
                <code>popover=&quot;auto&quot;</code> no menu
              </>,
              'Atributos do HTML, não do efDS.ui.',
            ],
            [
              <code key="ab">data-bs-toggle=&quot;tab&quot;</code>,
              'sem atributo',
              <>
                O behavior liga qualquer <code>.eds-tabs</code>.
              </>,
            ],
            [
              <code key="ac">data-bs-toggle=&quot;collapse&quot;</code>,
              <code>&lt;details&gt;</code>,
            ],
            [
              <code key="ad">data-bs-toggle=&quot;tooltip&quot;</code>,
              <code>data-eds-tooltip</code>,
            ],
            [
              <code key="ae">data-bs-theme=&quot;dark&quot;</code>,
              <code>data-mode=&quot;dark&quot;</code>,
              <>
                No <code>&lt;html&gt;</code> ou numa subárvore que também declare{' '}
                <code>data-theme</code>.
              </>,
            ],
            [
              <>
                <code>new bootstrap.Modal(el).show()</code>
              </>,
              <code>dialog.showModal()</code>,
              <>
                Método nativo do <code>&lt;dialog&gt;</code>; o evento <code>eds:modal-open</code>{' '}
                também dispara.
              </>,
            ],
            [
              <>
                eventos <code>show.bs.modal</code>, <code>hidden.bs.modal</code>
              </>,
              <>
                <code>eds:modal-open</code>, <code>eds:modal-close</code>
              </>,
              <>
                Padrão <code>eds:&lt;componente&gt;-&lt;ação&gt;</code>. Lista em{' '}
                <a href={toHref('/comecar/eventos')}>Eventos</a>.
              </>,
            ],
          ]}
        />
      </Section>

      <Section title="O que não tem equivalente">
        <ul className="docs-list">
          <li>
            <strong>Utilitários:</strong> margem e preenchimento (<code>m-*</code>, <code>p-*</code>
            ), cor de texto e fundo (<code>text-muted</code>, <code>bg-*</code>), display e
            visibilidade por breakpoint (<code>d-md-none</code>), largura e altura (
            <code>w-100</code>
            ), posicionamento, bordas e sombras. Use o componente, o <code>stack</code> e o token.
          </li>
          <li>
            <strong>Tons de botão e de alerta:</strong> <code>success</code>, <code>warning</code> e{' '}
            <code>info</code> existem em Alert e Badge, mas não em Button: o botão tem a hierarquia
            (primary a ghost) e o tom <code>danger</code>.
          </li>
          <li>
            <strong>Tabela:</strong> zebrado e <code>.table-sm</code> (a compactação é o eixo de
            densidade).
          </li>
          <li>
            <strong>Componentes sem correspondente no efDS.ui:</strong> ScrollSpy, List group,
            Jumbotron e Floating labels. O <code>Carousel</code> do Bootstrap corresponde ao{' '}
            <a href={toHref('/componentes/carousel')}>Carrossel</a> (rolagem por encaixe, sem efeito
            de transição); a <a href={toHref('/componentes/gallery')}>Galeria</a> com visualizador é
            outra coisa.
          </li>
          <li>
            <strong>Sass:</strong> mixins, mapas e funções. A personalização é por variáveis CSS e
            por <a href={toHref('/fundamentos/temas-e-eixos')}>tema por cor</a>.
          </li>
          <li>
            <strong>Plugins por JavaScript:</strong> não há <code>new bootstrap.X()</code>. O
            behavior liga os atributos <code>data-eds-*</code>, e o objeto <code>window.EDS</code>{' '}
            traz as chamadas (como <code>EDS.toast()</code>).
          </li>
        </ul>
      </Section>

      <Section title="Próximos passos">
        <ul className="docs-list">
          <li>
            <a href={toHref('/comecar/instalacao')}>Instalação</a>: npm, pnpm ou CDN com SRI.
          </li>
          <li>
            <a href={toHref('/comecar/uso-com-html')}>Uso com HTML</a>: a página mínima.
          </li>
          <li>
            <a href={toHref('/componentes/button')}>Button</a> e as demais páginas de componente:
            exemplos completos em HTML e React.
          </li>
        </ul>
      </Section>
    </>
  );
}
