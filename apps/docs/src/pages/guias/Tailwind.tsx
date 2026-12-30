import { Alert } from '@efds-ui/react';
import { CodeBlock } from '../../components/CodeBlock';
import { Section } from '../../components/Section';
import { toHref } from '../../router';

const instalar = 'pnpm add @efds-ui/core @efds-ui/themes @fontsource-variable/inter';

const css = `/* src/index.css */
@layer theme, base, eds, components, utilities;

@import 'tailwindcss';
@import '@efds-ui/core/index.css';
@import '@efds-ui/themes/mode-dark-class.css'; /* .dark e .light */
@import '@efds-ui/themes/mode-light.css';      /* data-mode="light" em um trecho */
@import '@efds-ui/themes/shadcn.css';          /* só com shadcn/ui */
@import '@fontsource-variable/inter';

@custom-variant dark (&:is(.dark *));`;

const tema = `/* Classes do Tailwind com as cores do efDS.ui (sem shadcn/ui) */
@theme inline {
  --color-background: var(--eds-color-bg-page);
  --color-surface: var(--eds-color-bg-surface);
  --color-foreground: var(--eds-color-text-primary);
  --color-muted-foreground: var(--eds-color-text-muted);
  --color-primary: var(--eds-color-action-primary);
  --color-primary-foreground: var(--eds-color-text-on-action);
  --color-border: var(--eds-color-border-default);
  --color-ring: var(--eds-color-focus-ring);
  --radius-md: var(--eds-radius-md);
  --radius-lg: var(--eds-radius-lg);
  --font-sans: var(--eds-font-family);
}`;

const raio = `/* No :root, fora de camada, para vencer o shadcn.css */
:root {
  /* Estilos novos (Nova): botões e campos usam rounded-lg, que é o próprio --radius */
  --radius: var(--eds-radius-md);

  /* Estilos com rounded-md, conforme o --radius-md que está no seu @theme:
     calc(var(--radius) * 0.8)  ->  --radius: calc(var(--eds-radius-md) / 0.8);
     calc(var(--radius) - 2px)  ->  --radius: calc(var(--eds-radius-md) + 2px); */
}`;

const status = `@theme inline {
  --color-success: var(--success);
  --color-success-foreground: var(--success-foreground);
  --color-warning: var(--warning);
  --color-warning-foreground: var(--warning-foreground);
  --color-info: var(--info);
  --color-info-foreground: var(--info-foreground);
}`;

const dezesseis = `:root {
  --eds-font-size-base: 1rem;
  --eds-line-height-base: 1.5rem;
}`;

const shell = `<div class="eds-app">
  <a class="eds-skip-link" href="#conteudo">Pular para o conteúdo</a>
  <nav class="eds-sidebar" id="nav" popover aria-label="Principal">…</nav>
  <header class="eds-app-header eds-navbar">…</header>
  <main class="eds-app-main" id="conteudo" tabindex="-1">
    <!-- as telas atuais, com Tailwind e shadcn/ui -->
  </main>
</div>`;

const altura = `/* Um aviso fixo de 2.5rem acima do app: o shell ocupa o resto da janela */
:root {
  --eds-layout-app-height: calc(100dvh - 2.5rem);
}`;

export default function GuiaTailwind() {
  return (
    <>
      <p className="eds-text-body-lg">
        Como adotar o efDS.ui aos poucos num app React com Tailwind CSS 4 e shadcn/ui, sem
        reescrever as telas que já existem.
      </p>

      <Section title="1. Instalar">
        <CodeBlock code={instalar} label="Instalação" />
      </Section>

      <Section title="2. Declarar a ordem das camadas antes dos imports">
        <p>
          O efDS.ui fica inteiro em camadas <code>eds.*</code> e o Tailwind usa <code>theme</code>,{' '}
          <code>base</code>, <code>components</code> e <code>utilities</code>. Vale a ordem em que
          as camadas aparecem pela primeira vez, então a declaração tem de vir antes de qualquer
          import.
        </p>
        <CodeBlock code={css} label="CSS de entrada com Tailwind 4" />
        <ul className="docs-list">
          <li>
            <code>eds</code> depois de <code>base</code>: os componentes vencem o preflight (que
            zera fundo, borda e recuo de botões).
          </li>
          <li>
            <code>eds</code> antes de <code>utilities</code>: <code>hidden</code>, <code>p-0</code>{' '}
            e as demais utilitárias continuam vencendo o componente.
          </li>
          <li>
            Sem a declaração, ou com ela depois do import do Tailwind, <code>eds</code> fica por
            último e passa a vencer as utilitárias.
          </li>
          <li>
            Importe o CSS do efDS.ui por este arquivo, e não pelo JavaScript: assim a ordem não
            depende da ordem dos imports dos módulos.
          </li>
        </ul>
        <p>
          O <code>body</code> passa a usar o fundo, a cor e a fonte do efDS.ui, que vencem as regras
          de <code>@layer base</code> do app. Com o <code>shadcn.css</code> as cores são as mesmas.
        </p>
      </Section>

      <Section title="3. Usar os tokens nas classes do Tailwind">
        <p>
          Com o shadcn/ui, o mapeamento de <code>@theme inline</code> que ele já traz continua
          valendo. Sem ele, mapeie o que for usar:
        </p>
        <CodeBlock code={tema} label="@theme inline com os tokens do efDS.ui" />
      </Section>

      <Section title="4. Modo escuro pela classe .dark">
        <p>
          O <code>mode-dark-class.css</code> liga o modo escuro do efDS.ui na mesma classe que o
          Tailwind e o shadcn/ui usam, inclusive num trecho da página. O <code>.light</code> volta
          ao claro dentro de uma área escura, e um atributo <code>data-mode</code> no mesmo elemento
          sempre vence a classe. Para seguir o sistema operacional sem classe nenhuma, há o{' '}
          <code>mode-system.css</code> (veja{' '}
          <a href={toHref('/fundamentos/temas-e-eixos')}>Temas e eixos</a>).
        </p>
      </Section>

      <Section title="5. As variáveis do shadcn/ui">
        <p>
          O <code>shadcn.css</code> aponta <code>--background</code>, <code>--primary</code>,{' '}
          <code>--border</code>, <code>--sidebar-*</code>, <code>--chart-1</code> a{' '}
          <code>--chart-5</code>, <code>--radius</code> e as demais para tokens do efDS.ui. Apague
          do <code>globals.css</code> os blocos <code>:root</code> e <code>.dark</code> que as
          definem: o que ficar ali, fora de camada, continua vencendo (útil para manter uma cor só
          sua). O tema escolhido em <code>data-theme</code> passa a colorir os componentes do
          shadcn/ui.
        </p>
        <ul className="docs-list">
          <li>
            Os pares de texto e fundo foram conferidos (4,5:1) nos cinco temas e nos dois modos; o
            anel de foco e a borda de campo, em 3:1.
          </li>
          <li>
            <code>--input</code> usa a borda forte, mais escura que a do tema padrão do shadcn/ui,
            para o campo ter contorno de 3:1.
          </li>
          <li>
            <code>--border</code> é decorativa e não atinge 3:1. Não a use como único limite de um
            controle.
          </li>
          <li>
            Classes com transparência (<code>bg-destructive/60</code>,{' '}
            <code>bg-destructive/10</code>, <code>ring-ring/50</code>) criam cores que o efDS.ui não
            mede: confira o contraste das variantes que o seu app usa.
          </li>
        </ul>
        <h3 className="eds-text-h4">Cores de status</h3>
        <p>
          O shadcn/ui padrão só tem <code>--destructive</code>. O arquivo também define{' '}
          <code>--success</code>, <code>--warning</code>, <code>--info</code> e os respectivos{' '}
          <code>-foreground</code>. A mesma cor serve de texto (<code>text-success</code>) e de
          fundo (<code>bg-success text-success-foreground</code>), com 4,5:1 nos dois usos. Declare
          as classes no seu tema:
        </p>
        <CodeBlock code={status} label="Cores de status nas classes do Tailwind" />
        <h3 className="eds-text-h4">Mesmos cantos e mesma altura</h3>
        <p>
          O <code>--radius</code> do arquivo é 12px, o raio dos cartões do efDS.ui; os botões e
          campos do efDS.ui usam 8px. Para igualar botões e campos dos dois lados, troque o valor
          conforme o estilo do shadcn/ui no seu <code>components.json</code>:
        </p>
        <CodeBlock code={raio} label="Raio igual ao dos controles do efDS.ui" />
        <p>
          A altura também difere. O botão e o campo padrão do shadcn/ui têm 32px (<code>h-8</code>)
          no estilo Nova e 36px (<code>h-9</code>) no New York e no Vega. Os do efDS.ui têm 38px na
          densidade padrão, 32px na <code>compact</code> e 44px na <code>spacious</code>. Lado a
          lado, use <code>data-density=&quot;compact&quot;</code> no trecho ou, no componente do
          shadcn/ui, <code>h-(--eds-control-height-md)</code>, que acompanha a densidade.
        </p>
      </Section>

      <Section title="6. Texto de 16px no body">
        <p>
          O efDS.ui usa 14px no <code>body</code>; o Tailwind, 16px. Se as telas atuais contam com
          16px, troque só o body. Os componentes do efDS.ui têm tamanho próprio e não mudam.
        </p>
        <CodeBlock code={dezesseis} label="Body em 16px" />
      </Section>

      <Section title="7. Adoção gradual: primeiro o shell">
        <p>
          Um começo de baixo risco é trocar só a estrutura (Sidebar, Navbar e área de conteúdo) e
          manter as telas como estão.
        </p>
        <CodeBlock code={shell} label="Shell do efDS.ui em volta das telas atuais" />
        <p>
          A altura do shell é o token <code>--eds-layout-app-height</code> (padrão{' '}
          <code>100dvh</code>):
        </p>
        <CodeBlock code={altura} label="Altura do app shell" />
        <Alert tone="info" title="Misturar componentes">
          <p>
            Os componentes React do <code>@efds-ui/react</code> só aplicam classes{' '}
            <code>.eds-*</code>: convivem com os do shadcn/ui e aceitam <code>className</code> com
            utilitárias. Troque um de cada vez.
          </p>
        </Alert>
      </Section>
    </>
  );
}
