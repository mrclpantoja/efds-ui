import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '@efds-ui/react';
import { full, recipes } from 'virtual:eds-css-sizes';
import { CSS_DEPS, filesFor } from '../../../../../scripts/css-deps-map';
import { CodeBlock } from '../../components/CodeBlock';
import { Section } from '../../components/Section';

const base = `import '@efds-ui/core/tokens.css';
import '@efds-ui/core/base.css';
import '@efds-ui/core/layout/stack.css';
import '@efds-ui/core/layout/utilities.css';
/* só no app shell */
import '@efds-ui/core/layout/app.css';`;

const exemplo = `/* DatePicker: o input, o calendário e o botão do calendário */
import '@efds-ui/core/components/button.css';
import '@efds-ui/core/components/calendar.css';
import '@efds-ui/core/components/input.css';
import '@efds-ui/core/components/datepicker.css';`;

const kb = (bytes: number | null) =>
  bytes === null
    ? 'não medido (compile o core)'
    : `${(bytes / 1024).toFixed(1).replace('.', ',')} kB`;

const list = (names: readonly string[]) =>
  names.length === 0 ? '—' : names.map((name) => `${name}.css`).join(', ');

export default function ImportacaoSeletiva() {
  return (
    <>
      <p className="eds-text-body-lg">
        Importar só o CSS que a aplicação usa. Para a maioria dos sistemas, o{' '}
        <code>@efds-ui/core/index.css</code> é o caminho mais simples; a importação seletiva vale
        quando cada kilobyte conta ou quando o efDS.ui entra aos poucos num app existente.
      </p>

      <Section title="A base, sempre">
        <p>
          Tokens e base entram em qualquer recorte. Os eixos (tema, modo, densidade e forma) vêm do{' '}
          <code>@efds-ui/themes</code>, um arquivo por valor.
        </p>
        <CodeBlock code={base} label="Importação da base" />
      </Section>

      <Section title="Componente e arquivos necessários">
        <p>
          “Necessários” já inclui as dependências das dependências, na ordem de import. “Opcionais”
          só entram quando você usa o recurso ou a composição (um botão dentro do alerta, o campo em
          volta do input).
        </p>
        <CodeBlock code={exemplo} label="Exemplo: DatePicker" />
        <Table caption="Arquivos CSS por componente (em @efds-ui/core/components/)">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Componente</TableHeaderCell>
              <TableHeaderCell>Arquivos necessários</TableHeaderCell>
              <TableHeaderCell>Opcionais</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {Object.entries(CSS_DEPS).map(([name, { optional = [] }]) => (
              <TableRow key={name}>
                <TableHeaderCell scope="row">
                  <code>{name}</code>
                </TableHeaderCell>
                <TableCell className="eds-table-wrap-text">{list(filesFor(name))}</TableCell>
                <TableCell className="eds-table-wrap-text">{list(optional)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>

      <Section title="Quanto pesa">
        <p>
          Medido com gzip sobre os arquivos publicados desta versão, no momento em que o site é
          compilado. O <code>index.css</code> completo tem {kb(full)}. Cada recorte inclui a base
          acima.
        </p>
        <Table caption="Tamanho comprimido de alguns recortes">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Recorte</TableHeaderCell>
              <TableHeaderCell>Componentes</TableHeaderCell>
              <TableHeaderCell numeric>CSS comprimido</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {recipes.map((recipe) => (
              <TableRow key={recipe.name}>
                <TableHeaderCell scope="row">{recipe.name}</TableHeaderCell>
                <TableCell className="eds-table-wrap-text">
                  {recipe.files
                    .filter((file) => file.startsWith('components/'))
                    .map((file) => file.slice('components/'.length))
                    .join(', ')}
                </TableCell>
                <TableCell numeric>{kb(recipe.bytes)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>
    </>
  );
}
