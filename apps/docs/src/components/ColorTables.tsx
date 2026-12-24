import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '@efds-ui/react';
import blue from '../../../../packages/themes/tokens/theme-blue.json';
import green from '../../../../packages/themes/tokens/theme-green.json';
import neutral from '../../../../packages/themes/tokens/theme-neutral.json';
import orange from '../../../../packages/themes/tokens/theme-orange.json';
import purple from '../../../../packages/themes/tokens/theme-purple.json';
import dark from '../../../../packages/themes/tokens/mode-dark.json';
import light from '../../../../packages/themes/tokens/mode-light.json';
import primitives from '../../../../packages/core/tokens/primitives/colors.json';
import semantic from '../../../../packages/core/tokens/semantic/colors.json';
import {
  colorOf,
  contrast,
  MODES,
  THEMES,
  tokensFor,
  type ModeName,
  type ThemeName,
  type TokenSources,
} from '../../../../scripts/tokens/color';
import { MODE_PAIRS, THEME_PAIRS, type ColorPair } from '../../../../scripts/tokens/color-pairs';

const sources: TokenSources = {
  primitives,
  semantic,
  themes: { blue, green, purple, orange, neutral },
  modes: { light, dark },
};

const themeLabels: Record<ThemeName, string> = {
  blue: 'Azul',
  green: 'Verde',
  purple: 'Roxo',
  orange: 'Laranja',
  neutral: 'Neutro',
};

const modeLabels: Record<ModeName, string> = { light: 'claro', dark: 'escuro' };

const ratioText = (ratio: number) =>
  `${(Math.floor(ratio * 100) / 100).toFixed(2).replace('.', ',')}:1`;

/** Amostra ao vivo (decorativa), valor hexadecimal e contraste do par, sempre em texto. */
function ColorCell({ theme, mode, pair }: { theme: ThemeName; mode: ModeName; pair: ColorPair }) {
  const tokens = tokensFor(sources, theme, mode);
  const value = colorOf(tokens, pair.token);
  const ratio = contrast(value, colorOf(tokens, pair.against));
  return (
    <TableCell>
      <span className="docs-color-cell">
        <span className="docs-color-sample" data-theme={theme} data-mode={mode} aria-hidden="true">
          <span className={`docs-swatch-chip docs-sw-${pair.token.replace('color-', '')}`} />
        </span>
        <code>{value}</code>
        <span>
          {ratioText(ratio)} {ratio >= pair.min ? 'passa AA' : 'abaixo de AA'}
        </span>
      </span>
    </TableCell>
  );
}

function PairHeader({ pair }: { pair: ColorPair }) {
  return (
    <TableHeaderCell scope="row" className="eds-table-wrap-text">
      <code>{`--eds-${pair.token}`}</code>
      <span className="docs-color-pair">
        {pair.use}: contra <code>{pair.against.replace('color-', '')}</code>, mínimo{' '}
        {String(pair.min).replace('.', ',')}:1
      </span>
    </TableHeaderCell>
  );
}

/** Cores que dependem do tema: uma tabela por modo, um tema por coluna. */
export function ThemeColorTables() {
  return (
    <>
      {MODES.map((mode) => (
        <Table key={mode} caption={`Cores por tema, modo ${modeLabels[mode]}`}>
          <TableHead>
            <TableRow>
              <TableHeaderCell>Token e par</TableHeaderCell>
              {THEMES.map((theme) => (
                <TableHeaderCell key={theme}>
                  {themeLabels[theme]} ({modeLabels[mode]})
                </TableHeaderCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {THEME_PAIRS.map((pair) => (
              <TableRow key={pair.token}>
                <PairHeader pair={pair} />
                {THEMES.map((theme) => (
                  <ColorCell key={theme} theme={theme} mode={mode} pair={pair} />
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ))}
    </>
  );
}

/** Cores iguais em todos os temas: um modo por coluna. */
export function ModeColorTable() {
  return (
    <Table caption="Cores comuns a todos os temas, por modo">
      <TableHead>
        <TableRow>
          <TableHeaderCell>Token e par</TableHeaderCell>
          <TableHeaderCell>Modo claro</TableHeaderCell>
          <TableHeaderCell>Modo escuro</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {MODE_PAIRS.map((pair) => (
          <TableRow key={pair.token}>
            <PairHeader pair={pair} />
            {MODES.map((mode) => (
              <ColorCell key={mode} theme="blue" mode={mode} pair={pair} />
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
