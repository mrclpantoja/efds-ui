import { Alert } from '@efds-ui/react';
import { CodeBlock } from '../../components/CodeBlock';
import { Section } from '../../components/Section';
import { toHref } from '../../router';

// Guia em código: Angular sobre o core e o behavior, sem adaptador. Dados fictícios.

const instalar = `ng new meu-sistema --style css
cd meu-sistema
npm install @efds-ui/core @efds-ui/themes @efds-ui/behavior`;

const angularJson = `"styles": [
  "node_modules/@efds-ui/core/dist/index.css",
  "node_modules/@efds-ui/themes/dist/index.css",
  "src/styles.css"
]`;

const indexHtml = `<html lang="pt-BR" data-theme="blue" data-mode="light" data-density="comfortable" data-shape="soft">`;

const raiz = `// src/app/app.ts
import { afterNextRender, Component, DestroyRef, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { init } from '@efds-ui/behavior';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: '<main class="eds-container"><router-outlet /></main>',
})
export class App {
  constructor() {
    const aoDestruir = inject(DestroyRef);
    // Uma vez, na raiz: o behavior observa o documento e liga o que cada rota acrescentar.
    // afterNextRender não roda no servidor, então serve também com SSR.
    afterNextRender(() => {
      const desligar = init(document);
      aoDestruir.onDestroy(desligar);
    });
  }
}`;

const diretiva = `// src/app/eds-evento.ts
import { DestroyRef, Directive, ElementRef, inject, input, OnInit, output } from '@angular/core';

/** Uso: <table edsEvento="eds:table-sort" (edsDisparo)="ordenar($event)"> */
@Directive({ selector: '[edsEvento]' })
export class EdsEvento implements OnInit {
  readonly edsEvento = input.required<string>();
  readonly edsDisparo = output<CustomEvent>();

  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly aoDestruir = inject(DestroyRef);

  ngOnInit() {
    const nome = this.edsEvento();
    const ouvir = (evento: Event) => this.edsDisparo.emit(evento as CustomEvent);
    this.elemento.addEventListener(nome, ouvir);
    this.aoDestruir.onDestroy(() => this.elemento.removeEventListener(nome, ouvir));
  }
}`;

const listagem = `// src/app/fornecedores.ts
import { Component, computed, signal } from '@angular/core';
import { EdsEvento } from './eds-evento';

interface Fornecedor { id: number; nome: string; cidade: string }

@Component({
  selector: 'app-fornecedores',
  imports: [EdsEvento],
  template: \`
    <div class="eds-table-wrap">
      <table class="eds-table" data-eds-table edsEvento="eds:table-sort" (edsDisparo)="ordenar($event)">
        <caption class="eds-table-caption eds-visually-hidden">Fornecedores</caption>
        <thead>
          <tr>
            <th scope="col" [attr.aria-sort]="sentido()">
              <button type="button" class="eds-table-sort">Nome</button>
            </th>
            <th scope="col">Cidade</th>
          </tr>
        </thead>
        <tbody>
          @for (f of linhas(); track f.id) {
            <tr><td>{{ f.nome }}</td><td>{{ f.cidade }}</td></tr>
          }
        </tbody>
      </table>
    </div>
  \`,
})
export class Fornecedores {
  private readonly dados = signal<Fornecedor[]>([
    { id: 1, nome: 'Papelaria Exemplo', cidade: 'Pelotas' },
    { id: 2, nome: 'Transportes Modelo', cidade: 'Bagé' },
  ]);
  protected readonly sentido = signal<'ascending' | 'descending' | 'none'>('none');

  protected readonly linhas = computed(() => {
    if (this.sentido() === 'none') return this.dados();
    const sinal = this.sentido() === 'ascending' ? 1 : -1;
    return [...this.dados()].sort((a, b) => sinal * a.nome.localeCompare(b.nome, 'pt-BR'));
  });

  protected ordenar(evento: CustomEvent) {
    // As linhas são do Angular: cancela a ordenação feita no DOM, ordena os dados e o aria-sort acompanha.
    evento.preventDefault();
    this.sentido.set(evento.detail.direction);
  }
}`;

export default function GuiaAngular() {
  return (
    <>
      <p className="eds-text-body-lg">
        O efDS.ui não tem adaptador para Angular, e não precisa de um para a maior parte das telas:
        o visual é CSS, e o comportamento se liga aos atributos <code>data-eds-*</code> do markup
        que o Angular renderiza.
      </p>

      <Alert tone="info" title="Guia de integração, sem teste automatizado">
        <p>
          Os trechos abaixo usam componentes independentes, signals e controle de fluxo no template,
          mas não passam pela nossa suíte de testes, que cobre HTML, React e Vue. Se encontrar uma
          divergência, abra uma issue no repositório.
        </p>
      </Alert>

      <Section title="1. Instalar">
        <CodeBlock code={instalar} label="Terminal: criar o projeto e instalar" />
        <p>
          No <code>angular.json</code>, ponha o CSS em <code>styles</code>, antes do seu. Os eixos
          de aparência vão no <code>&lt;html&gt;</code> do <code>src/index.html</code>.
        </p>
        <CodeBlock code={angularJson} label="angular.json: estilos" />
        <CodeBlock code={indexHtml} label="Código HTML: src/index.html" />
      </Section>

      <Section title="2. Ligar o comportamento uma vez">
        <p>
          <code>init</code> liga o que já está na página e observa o que entrar depois. Por isso uma
          chamada na raiz basta, inclusive com rotas carregadas sob demanda. Ela devolve a função
          que desliga tudo.
        </p>
        <CodeBlock code={raiz} label="Código TypeScript: componente raiz" />
      </Section>

      <Section title="3. Ouvir os eventos">
        <p>
          No template do Angular, <code>(eds:table-sort)</code> não funciona: o trecho antes dos
          dois pontos é lido como um alvo global, como em <code>(window:resize)</code>. Uma diretiva
          pequena resolve para todos os eventos <code>eds:*</code>.
        </p>
        <CodeBlock code={diretiva} label="Código TypeScript: diretiva para eventos eds" />
      </Section>

      <Section title="4. Deixar o Angular dono das linhas">
        <p>
          Quando o framework renderiza a lista, o behavior não deve mover nem apagar as mesmas
          linhas. Cancele o evento e mude os dados.
        </p>
        <CodeBlock code={listagem} label="Código TypeScript: listagem ordenável" />
      </Section>

      <Section title="Cuidados">
        <ul className="docs-list">
          <li>
            <strong>Componentes que mexem na própria estrutura</strong> (Table, Sortable, Kanban,
            Tree, FileUpload): use os eventos canceláveis e atualize o estado, como no passo 4.
          </li>
          <li>
            <strong>Formulários reativos:</strong> Input, Select, Checkbox e Textarea são elementos
            nativos e aceitam <code>formControlName</code>. Combobox e DatePicker guardam o valor
            num campo oculto: ouça <code>eds:combobox-change</code> ou <code>eds:date-change</code>{' '}
            e chame <code>setValue</code> no controle.
          </li>
          <li>
            <strong>Estilos do componente:</strong> o encapsulamento padrão do Angular não
            atrapalha, porque as classes <code>.eds-*</code> são globais. Evite{' '}
            <code>ViewEncapsulation.ShadowDom</code>: o CSS global não entra nele.
          </li>
          <li>
            <strong>DataGrid e gráficos:</strong> crie-os com <code>createDataGrid</code> e{' '}
            <code>createChart</code> dentro de <code>afterNextRender</code>, e chame{' '}
            <code>destroy()</code> ao destruir o componente.
          </li>
        </ul>
      </Section>

      <Section title="Próximos passos">
        <ul className="docs-list">
          <li>
            <a href={toHref('/comecar/eventos')}>Eventos</a>: nome, <code>detail</code> e quais são
            canceláveis.
          </li>
          <li>
            <a href={toHref('/comecar/comportamento')}>Comportamento</a>: as opções de{' '}
            <code>init</code> e de <code>configure</code>.
          </li>
        </ul>
      </Section>
    </>
  );
}
